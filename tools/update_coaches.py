"""
Equipo actual de cada DT (src/data/coaches.json) según Wikidata: el club o selección que hoy lo tiene como
entrenador (propiedad P286 "head coach" del equipo, sin fecha de fin). Solo cambia el equipo y la liga cuando el
dato es claro (un único equipo actual que reconocemos). Si un DT quedó libre, no se toca.
Escribe el resumen en tools/coaches_log.txt.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from sparql import sparql, qid
from wikidata import entities, label
from clubnames import our_name

H = os.path.dirname(__file__); ROOT = os.path.join(H, "..")
C = f"{ROOT}/src/data/coaches.json"
coaches = json.load(open(C))
ids = json.load(open(os.path.join(H, "wikidata_ids.json")))
players = json.load(open(f"{ROOT}/src/data/players.json"))
league_of_club = {}
for p in players: league_of_club.setdefault(p["club"], p["league"])
for c in coaches: league_of_club.setdefault(c["team"], c["league"])
NATIONS = {c["team"]: c for c in coaches if c["league"] == "Selecciones"}

by_q = {ids[c["id"]]["qid"]: c for c in coaches if ids.get(c["id"], {}).get("qid")}
values = " ".join(f"wd:{q}" for q in by_q)
rows = sparql(f"""
SELECT ?coach ?team ?start WHERE {{
  VALUES ?coach {{ {values} }}
  ?team p:P286 ?st . ?st ps:P286 ?coach .
  OPTIONAL {{ ?st pq:P580 ?start }}
  FILTER NOT EXISTS {{ ?st pq:P582 ?end }}
  {{ ?team wdt:P31/wdt:P279* wd:Q476028 }} UNION {{ ?team wdt:P31 wd:Q6979593 }}
  FILTER NOT EXISTS {{ ?team wdt:P31 wd:Q20639847 }}
}}""", cache=False)
current = {}
for r in rows: current.setdefault(qid(r["coach"]), []).append((qid(r["team"]), r.get("start", "")[:10]))
team_ents = entities(sorted({t for v in current.values() for t, _ in v}), props="labels")

changes = []
for q, teams in current.items():
    c = by_q[q]
    names = {}
    for t, start in teams:
        e = team_ents.get(t, {})
        n = our_name(label(e, "es"), label(e, "en"))
        if n: names[n] = start
    # Selección: el nombre del sitio ("Selección de X") lo resolvemos por la etiqueta del país.
    if len(names) != 1: continue
    team, start = next(iter(names.items()))
    if team == c["team"] or (start and start < "2025-06-01"): continue
    league = league_of_club.get(team)
    if not league: continue
    changes.append(f"DT {c['name']}: {c['team']} → {team} (desde {start or '?'})")
    c["team"], c["league"] = team, league

json.dump(coaches, open(C, "w"), ensure_ascii=False, indent=1)
open(os.path.join(H, "coaches_log.txt"), "w").write("\n".join(changes) + "\n")
print(f"DTs con equipo nuevo: {len(changes)}"); print("\n".join(changes))
