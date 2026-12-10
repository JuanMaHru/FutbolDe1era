"""Períodos de cada jugador en su SELECCIÓN MAYOR (Wikidata, P54 con inicio/fin), para "¿Quién jugó con quién?".
Escribe src/data/selecciones.json = { id: [{club: "Selección Argentina", from: 2005, to: 2024|null}] }.
Las selecciones juveniles, olímpicas y B se descartan."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import wikidata as wd
from clubnames import ROOT

ids = json.load(open(os.path.join(os.path.dirname(__file__), "wikidata_ids.json")))
pq = {pid: v["qid"] for pid, v in ids.items() if v.get("qid")}
NAT = re.compile(r"selecci[oó]n|national", re.I)
YOUNG = re.compile(r"sub|under|u-?\d|olímp|olymp|juvenil|youth|\bB\b|femen|women|futsal|playa|beach", re.I)
FIX = {"Estados Unidos": "EE.UU."}

ents = wd.entities(list(pq.values()))
rows, teams = {}, set()
for pid, q in pq.items():
    e = ents.get(q)
    if not e: continue
    for tq, st in wd._vals(e, "P54"):
        teams.add(tq); rows.setdefault(pid, []).append((tq, st))
tents = wd.entities(sorted(teams))
senior = {}
for tq, te in tents.items():
    l = wd.label(te, "es") or ""
    if not te or not NAT.search(l) or YOUNG.search(l) or YOUNG.search(wd.label(te, "en") or ""): continue
    c = wd._vals(te, "P17")
    if c: senior[tq] = (c[0][0], l)
cents = wd.entities(sorted({v[0] for v in senior.values()}))
UK = ("Inglaterra", "Escocia", "Gales", "Irlanda del Norte")
def name(val):
    cq, tl = val
    l = wd.label(cents[cq], "es") if cq in cents else None
    if l == "Reino Unido": l = next((u for u in UK if u.lower() in tl.lower()), None)  # el país de Inglaterra figura como Reino Unido
    if not l: return None
    l = FIX.get(l, l)
    return "Selección Argentina" if l == "Argentina" else f"Selección de {l}"

out = {}
for pid, lst in rows.items():
    for tq, st in lst:
        if tq not in senior: continue
        n = name(senior[tq]); f, t = wd.qual(st, "P580"), wd.qual(st, "P582")
        if not n or not f: continue
        out.setdefault(pid, []).append({"club": n, "from": int(f), "to": int(t) if t else None})
json.dump(out, open(f"{ROOT}/src/data/selecciones.json", "w"), ensure_ascii=False, indent=0, sort_keys=True)
print(len(out), "jugadores con selección;", sum(len(v) for v in out.values()), "períodos")
