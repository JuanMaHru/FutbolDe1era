"""
Paso 3: arma src/data/players-extra.json (y countries-extra.json) desde tools/expand_raw.json.
Solo entra un jugador si su pase más reciente (sin fecha de fin, desde 2019) es a un club de las ligas del sitio.
"""
import json, os, re, sys, unicodedata, collections, datetime
from sparql import sparql, qid
sys.argv = sys.argv[:1]
from clubnames import our_name  # noqa: E402

H = os.path.dirname(__file__)
ROOT = os.path.join(H, "..")
raw = json.load(open(os.path.join(H, "expand_raw.json")))
CLUBS = json.load(open(os.path.join(H, "expand_clubs.json")))
club_league = {cq: lg for lg, cs in CLUBS.items() for cq, *_ in cs}
TODAY = datetime.date(2026, 11, 29)

def slug(s):
    s = "".join(ch for ch in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
year = lambda v: int(v[:4]) if v else None

# ---------- datos base por jugador ----------
P = {}
for r in raw["base"]:
    q = qid(r["p"]); d = P.setdefault(q, {"pos": set(), "nat": [], "natsp": []})
    d["es"] = d.get("es") or r.get("es"); d["en"] = d.get("en") or r.get("en"); d["b"] = d.get("b") or r.get("b")
    if r.get("pos"): d["pos"].add(qid(r["pos"]))
    if r.get("nat") and qid(r["nat"]) not in d["nat"]: d["nat"].append(qid(r["nat"]))
    if r.get("natsp") and qid(r["natsp"]) not in d["natsp"]: d["natsp"].append(qid(r["natsp"]))
ST = collections.defaultdict(list)
seen = set()
for r in raw["stints"]:
    k = (r["p"], r["c"], r.get("st"), r.get("en"))
    if k in seen: continue
    seen.add(k)
    ST[qid(r["p"])].append({"c": qid(r["c"]), "from": year(r.get("st")), "to": year(r.get("en")), "num": r.get("num"), "loan": bool(r.get("loan"))})

# ---------- datos auxiliares: clubes, países, puestos ----------
def labels(qs, extra=""):
    out = {}
    qs = sorted(qs)
    for i in range(0, len(qs), 200):
        vals = " ".join("wd:" + q for q in qs[i:i + 200])
        for r in sparql(f'''SELECT ?x ?es ?en ?t {extra and "?e"} WHERE {{ VALUES ?x {{ {vals} }}
          OPTIONAL {{ ?x rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?x rdfs:label ?en FILTER(lang(?en)="en") }}
          OPTIONAL {{ ?x wdt:P31 ?t }} {extra} }}'''):
            d = out.setdefault(qid(r["x"]), {"es": r.get("es"), "en": r.get("en"), "t": set(), "e": set()})
            if r.get("t"): d["t"].add(qid(r["t"]))
            if r.get("e"): d["e"].add(r["e"])
    return out

all_clubs = {s["c"] for v in ST.values() for s in v}
CL = labels(all_clubs)
NATIONAL = {"Q6979593", "Q1194951", "Q23759293", "Q21284878", "Q20738811", "Q11902879"}
BAD = re.compile(r"(\bB\b|\bII\b|\bU-?\d\d|sub-?\d\d|\bsub\b|reserv|juvenil|youth|academy|femen|women|selecci|national|olímpic|olympic|\bjunior team)", re.I)
def is_senior_club(c):
    d = CL.get(c)
    if not d: return False
    if d["t"] & NATIONAL: return False
    return not BAD.search(f'{d["es"] or ""} {d["en"] or ""}')

countries = {q for d in P.values() for q in d["nat"] + d["natsp"]}
CT = labels(countries, "OPTIONAL { ?x wdt:P3441 ?e }")
iso2 = {r["x"]: r["c"] for r in [{"x": qid(z["x"]), "c": z["c"]} for z in sparql(
    "SELECT ?x ?c WHERE { VALUES ?x { " + " ".join("wd:" + q for q in sorted(countries)) + " } ?x wdt:P297 ?c }")]}
cont = collections.defaultdict(set)
for z in sparql("SELECT ?x ?k WHERE { VALUES ?x { " + " ".join("wd:" + q for q in sorted(countries)) + " } ?x wdt:P30 ?k }"):
    cont[qid(z["x"])].add(qid(z["k"]))
CONT = {"Q18": "CONMEBOL", "Q46": "UEFA", "Q49": "CONCACAF", "Q15": "CAF", "Q48": "AFC", "Q538": "AFC", "Q55643": "AFC"}
SPECIAL = {"Q21": ("ENG", "Inglaterra", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "UEFA"), "Q22": ("SCO", "Escocia", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "UEFA"), "Q25": ("WAL", "Gales", "🏴󠁧󠁢󠁷󠁬󠁳󠁿", "UEFA"), "Q26": ("NIR", "Irlanda del Norte", "🇬🇧", "UEFA")}
flag = lambda c2: "".join(chr(0x1F1E6 + ord(ch) - 65) for ch in c2.upper()) if c2 and len(c2) == 2 else "🏳️"
src = open(os.path.join(ROOT, "src/lib/game/meta.ts")).read()
OUR = set(re.findall(r"^  ([A-Z]{3}): \{ name:", src, re.M))
def country(q):
    if q in SPECIAL: return SPECIAL[q]
    d = CT.get(q)
    if not d or not d["e"]: return None
    code = sorted(d["e"])[0]
    conf = next((CONT[k] for k in ("Q18", "Q49", "Q15", "Q48", "Q538", "Q46") if k in cont[q]), None)
    # Rusia, Turquía, Kazajistán… están en Europa y Asia: van a UEFA.
    if "Q46" in cont[q]: conf = "UEFA"
    if q in ("Q30", "Q16", "Q96") or "Q49" in cont[q]: conf = "CONCACAF" if conf != "CONMEBOL" else conf
    if code == "AUS": conf = "AFC"
    if not conf: return None
    return (code, d["es"] or d["en"], flag(iso2.get(q)), conf)

POSQ = {q for d in P.values() for q in d["pos"]}
PL = labels(POSQ)
def position(qs):
    labs = " | ".join(f'{(PL.get(q) or {}).get("en") or ""} {(PL.get(q) or {}).get("es") or ""}'.lower() for q in qs)
    order = [("ARQ", r"goalkeeper|portero|arquero|guardameta"), ("LAT", r"full-?back|wing-?back|lateral|left back|right back"),
             ("DFC", r"centre-?back|center-?back|defensa central|sweeper|líbero|\bdefender\b|defensa"),
             ("MCO", r"attacking midfielder|playmaker|mediapunta|enganche|media punta"),
             ("EXT", r"winger|extremo|wide midfielder|interior"), ("MC", r"midfielder|centrocampista|mediocampista|pivote|volante"),
             ("DC", r"forward|striker|delantero|centre-?forward|ariete")]
    for code, rx in order:
        if re.search(rx, labs): return code
    return None

# ---------- armado ----------
base_players = json.load(open(os.path.join(ROOT, "src/data/players.json")))
base_ids = {p["id"] for p in base_players}
wid_path = os.path.join(H, "wikidata_ids.json")
base_q = set(json.load(open(wid_path)).values()) if os.path.exists(wid_path) else set()
base_names = {slug(p["name"]) for p in base_players}

new_countries = {}
out, careers, skipped = [], {}, collections.Counter()
for q, links in raw["links"].items():
    d = P.get(q)
    if not d or not d.get("b"): skipped["sin datos"] += 1; continue
    if q in base_q: skipped["ya está"] += 1; continue
    name = d.get("es") or d.get("en")
    if not name or re.match(r"^Q\d+$", name): skipped["sin nombre"] += 1; continue
    sts = [s for s in ST[q] if is_senior_club(s["c"])]
    if not sts: skipped["sin clubes"] += 1; continue
    open_ = [s for s in sts if s["to"] is None and s["from"]]
    if not open_: skipped["sin pase abierto"] += 1; continue
    cur = max(open_, key=lambda s: (s["from"], s["loan"]))
    later = [s for s in sts if s["from"] and s["from"] > cur["from"]]
    if later or cur["from"] < 2019 or cur["c"] not in club_league: skipped["club actual dudoso"] += 1; continue
    # Si dejó de figurar (otros pases cerrados después del actual), afuera.
    if any(s["to"] and s["to"] > TODAY.year for s in sts if s is not cur): pass
    pos = position(d["pos"])
    if not pos: skipped["sin puesto"] += 1; continue
    nats = d["natsp"] + [n for n in d["nat"] if n not in d["natsp"]]
    nat = None
    for n in nats:
        c = country(n)
        if c: nat = c; break
    if not nat: skipped["sin país"] += 1; continue
    if nat[0] not in OUR: new_countries[nat[0]] = {"name": nat[1], "flag": nat[2], "confed": nat[3]}
    cl = CL[cur["c"]]
    club = our_name(cl["es"] or cl["en"], cl["en"])
    pid = slug(name)
    if pid in base_ids or pid in base_names: skipped["ya está"] += 1; continue
    num = cur["num"]
    try: num = int(num) if num else 0
    except ValueError: num = 0
    # Trayectoria (clubes mayores, ordenada, sin repetir tramos seguidos).
    car = []
    for s in sorted([s for s in sts if s["from"]], key=lambda s: (s["from"], s["to"] or 9999)):
        c2 = CL[s["c"]]
        nm = our_name(c2["es"] or c2["en"], c2["en"])
        if car and car[-1]["club"] == nm: car[-1]["to"] = s["to"]; continue
        car.append({"club": nm, "from": s["from"], "to": s["to"]})
    out.append({"id": pid, "name": name, "club": club, "league": club_league[cur["c"]], "nationality": nat[0], "position": pos,
                "number": num, "birthDate": d["b"][:10], "clubs": sorted({c["club"] for c in car}), "fame": links})

# ids únicos
cnt = collections.Counter(p["id"] for p in out)
out = [p for p in out if cnt[p["id"]] == 1]
out.sort(key=lambda p: -p["fame"])
print("jugadores:", len(out), "| descartados:", dict(skipped))
print("por liga:", dict(collections.Counter(p["league"] for p in out)))
print("con dorsal:", sum(1 for p in out if p["number"]), "| países nuevos:", len(new_countries))
json.dump(out, open(os.path.join(ROOT, "src/data/players-extra.json"), "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(new_countries, open(os.path.join(ROOT, "src/data/countries-extra.json"), "w"), ensure_ascii=False, indent=0)
