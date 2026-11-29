"""
Amplía la base de jugadores con Wikidata: jugadores actuales de las ligas del sitio, con su trayectoria.
Escribe src/data/players-extra.json (no toca players.json, así los retos diarios no cambian).
"""
import json, os, re, sys, unicodedata, collections
from sparql import sparql, qid
ROOT = os.path.join(os.path.dirname(__file__), "..")

LEAGUES = {  # nombre en el sitio: (QID, tamaño)
    "Premier League": ("Q9448", 20), "LaLiga": ("Q324867", 20), "Serie A": ("Q15804", 20), "Bundesliga": ("Q82595", 18),
    "Ligue 1": ("Q13394", 18), "Primeira Liga": ("Q182994", 18), "Eredivisie": ("Q167541", 18), "MLS": ("Q18543", 30),
    "Liga MX": ("Q764690", 18), "Saudi Pro League": ("Q255633", 18), "Brasileirão": ("Q206813", 20),
    "Liga Profesional": ("Q223170", 30), "Liga Uruguaya": ("Q287453", 16), "Süper Lig": ("Q485568", 19),
    "Liga Colombiana": ("Q1033349", 20), "Primera Chile": ("Q606832", 16), "Liga Belga": ("Q216022", 16),
}
BAD_TEAM = re.compile(r"(\bB\b|\bII\b|\bU-?\d\d|\bsub-?\d\d|reserv|juvenil|youth|women|femenin|feminin|academy|\bfutsal|selecci|national|olímpic|olympic)", re.I)

def clubs_of(lq):
    rows = sparql(f'''SELECT ?c ?es ?en (COUNT(DISTINCT ?p) AS ?n) WHERE {{
      ?c p:P118 ?s. ?s ps:P118 wd:{lq}. FILTER NOT EXISTS {{ ?s pq:P582 [] }}
      ?p p:P54 ?m. ?m ps:P54 ?c; pq:P580 ?st. FILTER(YEAR(?st) >= 2023) FILTER NOT EXISTS {{ ?m pq:P582 [] }}
      ?p wdt:P106 wd:Q937857.
      OPTIONAL {{ ?c rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?c rdfs:label ?en FILTER(lang(?en)="en") }}
    }} GROUP BY ?c ?es ?en ORDER BY DESC(?n)''')
    return [(qid(r["c"]), r.get("es") or r.get("en") or "", r.get("en") or "", int(r["n"])) for r in rows]

if __name__ == "__main__":
    out = {}
    for name, (lq, size) in LEAGUES.items():
        cs = [c for c in clubs_of(lq) if not BAD_TEAM.search(c[1] + " " + c[2])]
        seen, keep = set(), []
        for c in cs:
            if c[0] in seen: continue
            seen.add(c[0]); keep.append(c)
        keep = keep[: size + 2]
        out[name] = keep
        print(f"{name}: {len(keep)} clubes · " + ", ".join(f"{c[1]}({c[3]})" for c in keep[:size + 2]), flush=True)
    json.dump(out, open(os.path.join(os.path.dirname(__file__), "expand_clubs.json"), "w"), ensure_ascii=False, indent=1)
