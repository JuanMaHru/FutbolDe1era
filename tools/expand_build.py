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
def year(v):
    # Valores desconocidos de Wikidata llegan como URI: fecha que existe pero no se sabe.
    if not v: return None
    return int(v[:4]) if v[:4].isdigit() else 0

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
    f, t = year(r.get("st")), year(r.get("en"))
    if t == 0: t = f or 1  # terminó, sin fecha conocida
    ST[qid(r["p"])].append({"c": qid(r["c"]), "from": f or None, "to": t, "num": r.get("num"), "loan": bool(r.get("loan"))})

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
CT = labels(countries, "OPTIONAL { ?x wdt:P298 ?e }")
iso2 = {r["x"]: r["c"] for r in [{"x": qid(z["x"]), "c": z["c"]} for z in sparql(
    "SELECT ?x ?c WHERE { VALUES ?x { " + " ".join("wd:" + q for q in sorted(countries)) + " } ?x wdt:P297 ?c }")]}
cont = collections.defaultdict(set)
for z in sparql("SELECT ?x ?k WHERE { VALUES ?x { " + " ".join("wd:" + q for q in sorted(countries)) + " } ?x wdt:P30 ?k }"):
    cont[qid(z["x"])].add(qid(z["k"]))
CONT = {"Q18": "CONMEBOL", "Q46": "UEFA", "Q49": "CONCACAF", "Q15": "CAF", "Q48": "AFC", "Q538": "AFC", "Q55643": "AFC"}
SPECIAL = {"Q145": ("ENG", "Inglaterra", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "UEFA"), "Q21": ("ENG", "Inglaterra", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "UEFA"), "Q22": ("SCO", "Escocia", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "UEFA"), "Q25": ("WAL", "Gales", "🏴󠁧󠁢󠁷󠁬󠁳󠁿", "UEFA"), "Q26": ("NIR", "Irlanda del Norte", "🇬🇧", "UEFA")}
ISO2FIFA = {"DEU": "GER", "NLD": "NED", "CHE": "SUI", "PRT": "POR", "HRV": "CRO", "URY": "URU", "CHL": "CHI", "PRY": "PAR", "DZA": "ALG",
    "DNK": "DEN", "GRC": "GRE", "BGR": "BUL", "CRI": "CRC", "GTM": "GUA", "HND": "HON", "ZAF": "RSA", "SAU": "KSA", "ARE": "UAE", "MYS": "MAS",
    "PHL": "PHI", "VNM": "VIE", "TGO": "TOG", "GIN": "GUI", "GMB": "GAM", "AGO": "ANG", "ZMB": "ZAM", "ZWE": "ZIM", "MDG": "MAD", "CAF": "CTA",
    "TCD": "CHA", "NER": "NIG", "MRT": "MTN", "GNQ": "EQG", "TZA": "TAN", "HTI": "HAI", "TTO": "TRI", "XKX": "KVX", "LBN": "LIB", "IRL": "IRL",
    "SLV": "SLV", "BHR": "BHR", "KWT": "KUW", "OMN": "OMA", "IDN": "IDN", "NPL": "NEP", "BRB": "BRB", "GRD": "GRN", "SXM": "SMA", "ABW": "ARU",
    "MLT": "MLT", "LVA": "LVA", "SVN": "SVN", "SDN": "SDN", "BFA": "BFA", "CPV": "CPV", "COD": "COD", "COG": "CGO", "LBY": "LBY", "SUR": "SUR"}
flag = lambda c2: "".join(chr(0x1F1E6 + ord(ch) - 65) for ch in c2.upper()) if c2 and len(c2) == 2 else "🏳️"
src = open(os.path.join(ROOT, "src/lib/game/meta.ts")).read()
OUR = set(re.findall(r"^  ([A-Z]{3}): \{ name:", src, re.M))
def country(q):
    if q in SPECIAL: return SPECIAL[q]
    d = CT.get(q)
    if not d or not d["e"]: return None
    code = sorted(d["e"])[0]
    code = ISO2FIFA.get(code, code)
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
LINE = {"ARQ": "ARQ", "DFC": "DEF", "LAT": "DEF", "MC": "MED", "MCO": "MED", "EXT": "DEL", "DC": "DEL"}
def lines_of(qs):
    return sorted({LINE[c] for c in (position([q]) for q in qs) if c})

# ---------- armado ----------
base_players = json.load(open(os.path.join(ROOT, "src/data/players.json")))
base_ids = {p["id"] for p in base_players}
wid_path = os.path.join(H, "wikidata_ids.json")
base_q = {v["qid"] for v in json.load(open(wid_path)).values() if isinstance(v, dict) and v.get("qid")} if os.path.exists(wid_path) else set()
base_names = {slug(p["name"]) for p in base_players}
base_keys = {(slug(p["name"].split()[-1]), p.get("birthDate", "")) for p in base_players}

new_countries = {}
OTHER = collections.Counter()
out, careers, skipped = [], {}, collections.Counter()
for q, links in raw["links"].items():
    d = P.get(q)
    if not d or not d.get("b"): skipped["sin datos"] += 1; continue
    if q in base_q: skipped["ya está"] += 1; continue
    # Nombre corto: entre la etiqueta en español y en inglés, la de menos palabras (mínimo 2).
    opts = [x for x in (d.get("es"), d.get("en")) if x and not re.match(r"^Q\d+$", x)]
    two = [x for x in opts if len(x.split()) >= 2]
    name = min(two, key=lambda x: len(x.split())) if two else (opts[0] if opts else None)
    if not name or re.match(r"^Q\d+$", name): skipped["sin nombre"] += 1; continue
    sts = [s for s in ST[q] if is_senior_club(s["c"])]
    if not sts: skipped["sin clubes"] += 1; continue
    open_ = [s for s in sts if s["to"] is None and s["from"]]
    if not open_:
        # Pase actual sin fecha de inicio: vale si es el único abierto y todos los demás ya terminaron (desde 2019).
        nostart = [s for s in sts if s["to"] is None and not s["from"]]
        ends = [s["to"] for s in sts if s["to"]]
        if len(nostart) == 1 and ends and max(ends) >= 2019 and nostart[0]["c"] in club_league:
            nostart[0]["from"] = max(ends); open_ = nostart
        else:
            skipped["sin pase abierto"] += 1; continue
    cur = max(open_, key=lambda s: (s["from"], s["loan"]))
    later = [s for s in sts if s["from"] and s["from"] > cur["from"]]
    if later: skipped["dudoso: pase posterior"] += 1; continue
    if cur["c"] not in club_league: skipped["dudoso: otra liga"] += 1; OTHER[cur["c"]] += 1; continue
    if cur["from"] < 2019 and not (cur["from"] >= 2015 and int(d["b"][:4]) >= 1990): skipped["dudoso: pase viejo"] += 1; continue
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
    club = our_name(cl["es"] or cl["en"] or "?", cl["en"])
    pid = slug(name)
    if pid in base_ids or pid in base_names or (slug(name.split()[-1]), d["b"][:10]) in base_keys: skipped["ya está"] += 1; continue
    num = cur["num"]
    try: num = int(num) if num else 0
    except ValueError: num = 0
    # Trayectoria (clubes mayores, ordenada, sin repetir tramos seguidos).
    car = []
    for s in sorted([s for s in sts if s["from"]], key=lambda s: (s["from"], s["to"] or 9999)):
        c2 = CL[s["c"]]
        nm = our_name(c2["es"] or c2["en"] or "?", c2["en"])
        if car and car[-1]["club"] == nm: car[-1]["to"] = s["to"]; continue
        car.append({"club": nm, "from": s["from"], "to": s["to"]})
    out.append({"id": pid, "name": name, "club": club, "league": club_league[cur["c"]], "nationality": nat[0], "position": pos,
                "number": num, "birthDate": d["b"][:10], "clubs": sorted({c["club"] for c in car}), "fame": links, "lines": lines_of(d["pos"])})

# ids únicos
cnt = collections.Counter(p["id"] for p in out)
out = [p for p in out if cnt[p["id"]] == 1]
out.sort(key=lambda p: -p["fame"])
print("jugadores:", len(out), "| descartados:", dict(skipped))
print("por liga:", dict(collections.Counter(p["league"] for p in out)))
print("con dorsal:", sum(1 for p in out if p["number"]), "| países nuevos:", len(new_countries))
# Formato compacto: tabla de clubes + filas [nombre, club, liga, país, puesto, dorsal, nacimiento, clubes, fama, líneas].
CLUB_IDX, LG = {}, sorted({p["league"] for p in out})
ci = lambda c: CLUB_IDX.setdefault(c, len(CLUB_IDX))
rows = [[p["name"], ci(p["club"]), LG.index(p["league"]), p["nationality"], p["position"], p["number"], p["birthDate"],
         [ci(c) for c in p["clubs"]], p["fame"], "".join({"ARQ": "A", "DEF": "D", "MED": "M", "DEL": "F"}[l] for l in p["lines"]) if len(p["lines"]) > 1 else ""] for p in out]
json.dump({"clubs": list(CLUB_IDX), "leagues": LG, "rows": rows}, open(os.path.join(ROOT, "src/data/players-extra.json"), "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(new_countries, open(os.path.join(ROOT, "src/data/countries-extra.json"), "w"), ensure_ascii=False, indent=0)

json.dump(OTHER.most_common(), open(os.path.join(H, "expand_other.json"), "w"))
