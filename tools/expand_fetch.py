"""Paso 2: candidatos por club y detalle de cada jugador (Wikidata). Guarda tools/expand_raw.json."""
import json, os, sys
from sparql import sparql, qid
H = os.path.dirname(__file__)
CLUBS = json.load(open(os.path.join(H, "expand_clubs.json")))

def candidates(cq):
    rows = sparql(f'''SELECT DISTINCT ?p ?l WHERE {{
      ?p p:P54 ?m. ?m ps:P54 wd:{cq}. FILTER NOT EXISTS {{ ?m pq:P582 [] }}
      OPTIONAL {{ ?m pq:P580 ?st }} FILTER(!BOUND(?st) || YEAR(?st) >= 2019)
      ?p wdt:P106 wd:Q937857; wdt:P21 wd:Q6581097; wdt:P569 ?b. FILTER(YEAR(?b) >= 1984)
      ?p wikibase:sitelinks ?l. FILTER(?l >= 5)
    }}''')
    return {qid(r["p"]): int(r["l"]) for r in rows}

def details(ps):
    vals = " ".join("wd:" + p for p in ps)
    base = sparql(f'''SELECT ?p ?es ?en ?b ?nat ?natsp ?pos WHERE {{ VALUES ?p {{ {vals} }}
      OPTIONAL {{ ?p rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?p rdfs:label ?en FILTER(lang(?en)="en") }}
      OPTIONAL {{ ?p wdt:P569 ?b }} OPTIONAL {{ ?p wdt:P27 ?nat }} OPTIONAL {{ ?p wdt:P1532 ?natsp }} OPTIONAL {{ ?p wdt:P413 ?pos }} }}''')
    stints = sparql(f'''SELECT ?p ?c ?st ?en ?num ?loan WHERE {{ VALUES ?p {{ {vals} }}
      ?p p:P54 ?m. ?m ps:P54 ?c. OPTIONAL {{ ?m pq:P580 ?st }} OPTIONAL {{ ?m pq:P582 ?en }} OPTIONAL {{ ?m pq:P1618 ?num }}
      OPTIONAL {{ ?m pq:P1642 ?loan }} }}''')
    return base, stints

if __name__ == "__main__":
    cand = {}
    for lg, cs in CLUBS.items():
        for cq, es, en, n in cs:
            for p, l in candidates(cq).items():
                cand[p] = max(l, cand.get(p, 0))
        print(lg, len(cand), flush=True)
    ps = sorted(cand)
    raw = {"links": cand, "base": [], "stints": []}
    for i in range(0, len(ps), 80):
        b, s = details(ps[i:i + 80])
        raw["base"] += b; raw["stints"] += s
        print("detalle", i + 80, "/", len(ps), flush=True)
    json.dump(raw, open(os.path.join(H, "expand_raw.json"), "w"))
