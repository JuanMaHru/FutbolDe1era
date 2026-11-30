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
    squads[w].append([p["name"], p["pos"], a, p["nat"], p["num"], o, potential(o, a, p["fame"]), p["id"]])
for w in squads: squads[w].sort(key=lambda x: -x[5])

# Nombres por país (de nuestra base) para completar planteles y crear juveniles.
first, last = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
for p in players:
    parts = p["name"].split()
    if len(parts) < 2 or len(parts) > 3: continue
    first[p["nat"]][parts[0]] += 1; last[p["nat"]][parts[-1]] += 1
names = {n: {"f": [x for x, _ in first[n].most_common(60)], "l": [x for x, _ in last[n].most_common(120)]} for n in first if len(first[n]) >= 8}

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
