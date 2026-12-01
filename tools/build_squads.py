"""
Planteles reales por club del mundo de la carrera (para el Modo DT y la carrera de jugador).
Lee players.json + players-extra.json, empareja el club con los clubes del mundo (tools/world_clubs.json),
calcula nivel y potencial y escribe src/data/squads.json (compacto). También arma los nombres por país
(src/data/names.json) para generar juveniles y completar planteles.
"""
import json, math, os, re, unicodedata, collections, datetime
H = os.path.dirname(__file__); ROOT = os.path.join(H, "..")
TODAY = datetime.date(2026, 12, 1)

world = json.load(open(os.path.join(H, "world_clubs.json")))  # [name, league, strength, country]
W = {c[0]: c for c in world}
base = json.load(open(os.path.join(ROOT, "src/data/players.json")))
ex = json.load(open(os.path.join(ROOT, "src/data/players-extra.json")))
fame = json.load(open(os.path.join(ROOT, "src/data/fame.json")))
values = json.load(open(os.path.join(ROOT, "src/data/values.json")))

def norm(s):
    s = "".join(ch for ch in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9 ]", " ", s)
STOP = {"club", "fc", "cf", "ca", "cd", "sc", "ac", "afc", "de", "del", "la", "el", "futbol", "football", "futebol", "real", "sociedad", "deportivo", "sport", "the", "royal", "royale", "kv", "krc", "rsc", "1", "s", "a", "c", "ss", "us", "calcio", "spor", "kulubu", "sporting", "atletico", "united", "city"}
toks = lambda s: {t for t in norm(s).split() if t not in STOP and len(t) > 1}
ALIAS = {"Club de Foot Montréal": "CF Montréal", "Red Bull New York": "New York Red Bulls", "New York City": "New York City FC", "Real Espanyol de Barcelona": "Espanyol",
         "Los Ángeles": "LAFC", "Deportivo La Coruña": None}

def to_world(club):
    if club in W: return club
    if club in ALIAS: return ALIAS[club] if ALIAS[club] in W else None
    t = toks(club)
    if not t: return None
    best, score = None, 0
    for w in W:
        u = toks(w)
        if not u: continue
        j = len(t & u) / len(t | u)
        if j > score: best, score = w, j
    return best if score >= 0.5 else None

def age(b):
    y, m, d = map(int, b[:10].split("-"))
    return TODAY.year - y - ((TODAY.month, TODAY.day) < (m, d))

players = []
for p in base:
    players.append({"id": p["id"], "name": p["name"], "club": p["club"], "pos": p["position"], "nat": p["nationality"], "num": p.get("number") or 0,
                    "birth": p["birthDate"], "fame": fame.get(p["id"], 8), "val": (values.get(p["id"]) or [None])[0]})
for r in ex["rows"]:
    name, club, lg, nat, pos, num, birth, clubs, fm, lines = r
    pid = re.sub(r"[^a-z0-9]+", "-", "".join(ch for ch in unicodedata.normalize("NFD", name.lower()) if unicodedata.category(ch) != "Mn")).strip("-")
    players.append({"id": pid, "name": name, "club": ex["clubs"][club], "pos": pos, "nat": nat, "num": num, "birth": birth, "fame": fm, "val": None})

def rating(p, S):
    a = age(p["birth"])
    est = 62 + 6.2 * math.log1p(p["val"]) if p["val"] else 58 + 7 * math.log1p(p["fame"])
    r = 0.6 * est + 0.4 * (S + 2)
    if a >= 33: r -= 1.6 * (a - 32)
    if a <= 20: r -= (21 - a) * 1.2
    return int(max(48, min(94, round(r))))
def potential(ovr, a, fm):
    if a <= 21: g = (22 - a) * 2.6 + min(6, fm / 12)
    elif a <= 25: g = (26 - a) * 1.2 + min(3, fm / 25)
    else: g = 0
    return int(min(95, round(ovr + g)))

squads = collections.defaultdict(list)
seen = set()
unmatched = collections.Counter()
for p in players:
    w = to_world(p["club"])
    if not w: unmatched[p["club"]] += 1; continue
    if p["id"] in seen: continue
    seen.add(p["id"])
    S = W[w][2]
    a = age(p["birth"])
    if a > 40 or a < 15: continue
    o = rating(p, S)
    squads[w].append([p["name"], p["pos"], a, p["nat"], p["num"], o, potential(o, a, p["fame"]), p["id"], p["birth"][:10]])
# Planteles actuales de Wikipedia (tools/wiki_squads.json): reemplazan a los de la base cuando existen.
WIKI = os.path.join(H, "wiki_squads.json")
if os.path.exists(WIKI):
    wk = json.load(open(WIKI))
    import sys; sys.path.insert(0, H)
    from wikidata import _get
    qids = sorted({q for v in wk["people"].values() for q in v.get("pos", [])})
    labels = {}
    for i in range(0, len(qids), 50):
        d = _get({"action": "wbgetentities", "ids": "|".join(qids[i:i + 50]), "props": "labels", "languages": "en"})
        for q, e in d.get("entities", {}).items(): labels[q] = e.get("labels", {}).get("en", {}).get("value", "").lower()
    def fine_pos(group, qs):
        for q in qs:
            l = labels.get(q, "")
            if group == "GK" or "goalkeeper" in l: return "ARQ"
            if group == "DF":
                if any(k in l for k in ("full-back", "fullback", "left-back", "right-back", "wing-back", "left back", "right back")): return "LAT"
                if "back" in l or "defender" in l: return "DFC"
            if group == "MF":
                if "attacking" in l: return "MCO"
                if "winger" in l or "wide" in l: return "EXT"
                if "midfielder" in l: return "MC"
            if group == "FW":
                if "winger" in l: return "EXT"
                if "forward" in l or "striker" in l: return "DC"
        return {"GK": "ARQ", "DF": "DFC", "MF": "MC", "FW": "DC"}.get(group, "MC")
    by_name = {norm(p["name"]).strip(): p for p in players}
    replaced = 0
    # El buscador a veces trae otro club (o la filial): el artículo tiene que compartir alguna palabra con el nombre.
    TITLE_OK = {"Colonia": "Köln", "Olympique de Marsella": "Marseille", "Hamburgo": "Hamburger", "Chivas": "Guadalajara", "Lyon": "Lyonnais", "Rennes": "Rennais", "Brest": "Brestois", "LAFC": "Los Angeles"}
    MUST = {"Manchester City": "City", "Manchester United": "United", "Cerro Largo": "Largo", "Gimnasia y Esgrima LP": "La Plata", "Gimnasia de Jujuy": "Jujuy", "Racing de Córdoba": "Córdoba", "Estudiantes de Buenos Aires": "Buenos Aires", "San Martín de Tucumán": "Tucumán", "San Martín de San Juan": "San Juan"}
    SURE = {"Real Sociedad"}  # nombres que quedan vacíos al sacar palabras comunes
    def same_club(club, title):
        if club in SURE: return title == club
        if club in MUST and MUST[club] not in title: return False
        if re.search(r"\b(II|B|2|U\d\d|reserves|women)\b", title.replace("F.C.", "")): return False
        return bool(toks(TITLE_OK.get(club, club)) & toks(title))
    for club, sq in wk["squads"].items():
        if club not in W or len(sq) < 15: continue
        if not same_club(club, wk["titles"].get(club, "")): print("  descartado:", club, "->", wk["titles"].get(club)); continue
        S = W[club][2]
        out, used = [], set()
        for x in sq:
            info = wk["people"].get(x["title"] or "", {})
            known = by_name.get(norm(x["name"]).strip())
            birth = info.get("birth") or (known or {}).get("birth")
            # Sin fecha de nacimiento en Wikidata: edad estimada (mejor que perder al jugador).
            if not birth or not re.match(r"\d{4}-\d\d-\d\d", birth): birth = "2000-07-01"
            a = age(birth)
            if a > 40 or a < 15: continue
            pid = known["id"] if known else re.sub(r"[^a-z0-9]+", "-", norm(x["name"])).strip("-")
            if pid in used: continue
            used.add(pid)
            p = {"birth": birth, "fame": known["fame"] if known else max(1, info.get("fame", 1)), "val": known["val"] if known else None}
            o = rating(p, S)
            pos = known["pos"] if known else fine_pos(x["pos"], info.get("pos", []))
            out.append([known["name"] if known else x["name"], pos, a, x["nat"] or (known or {}).get("nat", ""), x["no"], o, potential(o, a, p["fame"]), pid, birth if birth != "2000-07-01" else ""])
        if len(out) >= 15:
            squads[club] = out; replaced += 1
    # Quien figura en un plantel de Wikipedia no puede seguir en otro club por datos viejos de la base.
    wiki_ids = {x[7] for c in wk["squads"] if c in squads for x in squads[c]}
    wiki_clubs = {c for c in wk["squads"] if c in squads and len(wk["squads"][c]) >= 15}
    for c in squads:
        if c not in wiki_clubs: squads[c] = [x for x in squads[c] if x[7] not in wiki_ids]
    print("planteles de Wikipedia:", replaced)
for w in squads: squads[w].sort(key=lambda x: -x[5])

# Nombres por país (de nuestra base) para completar planteles y crear juveniles.
first, last = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
for p in players:
    parts = p["name"].split()
    if len(parts) < 2 or len(parts) > 3: continue
    first[p["nat"]][parts[0]] += 1; last[p["nat"]][parts[-1]] += 1
names = {n: {"f": [x for x, _ in first[n].most_common(60)], "l": [x for x, _ in last[n].most_common(120)]} for n in first if len(first[n]) >= 8}

# Homónimos (dos Luis Suárez, varios Allan…): el id queda para el de la base (su club coincide) y los demás
# reciben uno propio con el club, así no comparten foto, valor ni pases.
home = {p["id"]: p.get("club") for p in base}
seen_ids = collections.defaultdict(list)
for club, L in squads.items():
    for r in L: seen_ids[r[7]].append(club)
renamed = 0
for pid, clubs in seen_ids.items():
    if len(clubs) < 2: continue
    keep = home.get(pid) if home.get(pid) in clubs else clubs[0]
    for club in clubs:
        if club == keep: continue
        cs = re.sub(r"[^a-z0-9]+", "-", norm(club)).strip("-")
        for r in squads[club]:
            if r[7] == pid: r[7] = f"{pid}--{cs}"; renamed += 1
print("homónimos con id propio:", renamed)
json.dump({"squads": squads}, open(os.path.join(ROOT, "src/data/squads.json"), "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(names, open(os.path.join(ROOT, "src/data/names.json"), "w"), ensure_ascii=False, separators=(",", ":"))
tot = sum(len(v) for v in squads.values())
print("jugadores en planteles:", tot, "clubes con jugadores:", len(squads), "/", len(W), "| países con nombres:", len(names))
print("sin club del mundo (top):", unmatched.most_common(12))
lg = collections.defaultdict(list)
for w, c in W.items(): lg[c[1]].append(len(squads.get(w, [])))
print({k: round(sum(v) / len(v), 1) for k, v in lg.items()})
top = sorted(((p[5], p[0], w) for w, v in squads.items() for p in v), reverse=True)[:12]
print("top:", top)
