"""
Base del Tateti futbolero: para cada club grande, todos los jugadores (actuales e históricos) que pasaron por él
según Wikidata (P54), con país, año de nacimiento y fama (cantidad de artículos en Wikipedia).
Escribe src/data/tateti.json (compacto): { clubs: [nombre], players: [[nombre, [países], año, fama, [índices de clubes], líneas "ADMF"]] }.
Uso: python3 tools/build_tateti.py   (con caché en tools/.wdcache; se puede volver a correr)
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from sparql import sparql, qid

H = os.path.dirname(__file__)
# Clubes del tablero (nombre del juego → QID de Wikidata).
CLUBS = {  # QIDs verificados contra el artículo de Wikipedia en inglés de cada club
    "Real Madrid": "Q8682",
    "Barcelona": "Q7156",
    "Atlético de Madrid": "Q8701",
    "Valencia": "Q10333",
    "Sevilla": "Q10329",
    "Villarreal": "Q12297",
    "Manchester United": "Q18656",
    "Manchester City": "Q50602",
    "Chelsea": "Q9616",
    "Arsenal": "Q9617",
    "Liverpool": "Q1130849",
    "Tottenham": "Q18741",
    "Everton": "Q5794",
    "Newcastle": "Q18716",
    "Aston Villa": "Q18711",
    "Juventus": "Q1422",
    "Inter": "Q631",
    "Milan": "Q1543",
    "Napoli": "Q2641",
    "Roma": "Q2739",
    "Lazio": "Q2609",
    "Fiorentina": "Q2052",
    "Paris Saint-Germain": "Q483020",
    "Olympique de Marsella": "Q132885",
    "Lyon": "Q704",
    "Bayern Múnich": "Q15789",
    "Borussia Dortmund": "Q41420",
    "Bayer Leverkusen": "Q104761",
    "Benfica": "Q131499",
    "Porto": "Q128446",
    "Sporting CP": "Q75729",
    "Ajax": "Q81888",
    "River Plate": "Q15799",
    "Boca Juniors": "Q170703",
    "Racing Club": "Q276533",
    "Independiente": "Q214978",
    "San Lorenzo": "Q218282",
    "Estudiantes": "Q214940",
    "Vélez Sarsfield": "Q215163",
    "Newell's Old Boys": "Q221882",
    "Rosario Central": "Q318307",
    "Flamengo": "Q17479",
    "Palmeiras": "Q80964",
    "Santos": "Q80955",
    "São Paulo": "Q38568",
    "Corinthians": "Q35933",
    "Peñarol": "Q16320",
    "Nacional": "Q499616",
    "Club América": "Q459090",
    "Inter Miami": "Q16844931",
}
# Código de país: FIFA (como usa el juego). ISO 3166 alfa-3 → FIFA cuando difieren.
ISO2FIFA = {"DEU": "GER", "NLD": "NED", "PRT": "POR", "URY": "URU", "CHL": "CHI", "PRY": "PAR", "CHE": "SUI", "DNK": "DEN", "HRV": "CRO", "GRC": "GRE",
            "BGR": "BUL", "SVN": "SVN", "ZAF": "RSA", "DZA": "ALG", "CRI": "CRC", "SLV": "SLV", "HND": "HON", "GTM": "GUA", "NGA": "NGA", "IRN": "IRN",
            "SAU": "KSA", "TUR": "TUR", "PHL": "PHI", "IDN": "IDN", "MYS": "MAS", "VNM": "VIE", "ARE": "UAE", "TZA": "TAN", "ZMB": "ZAM", "ZWE": "ZIM",
            "MDG": "MAD", "AGO": "ANG", "GIN": "GUI", "GNB": "GNB", "TGO": "TOG", "LBY": "LBA", "LBN": "LIB", "KWT": "KUW", "OMN": "OMA", "BHR": "BHR",
            "IRL": "IRL", "PRK": "PRK", "KOR": "KOR", "JPN": "JPN", "CHN": "CHN", "TWN": "TPE", "HTI": "HAI", "TTO": "TRI", "BRB": "BRB", "CUW": "CUW"}
UK = {"Q21": "ENG", "Q22": "SCO", "Q25": "WAL", "Q26": "NIR"}

def fetch(club_q):
    q = f'''SELECT ?p ?pLabel ?links ?birth ?iso ?c1 WHERE {{
      ?p p:P54/ps:P54 wd:{club_q} ; wdt:P106 wd:Q937857 ; wikibase:sitelinks ?links .
      FILTER(?links >= 6)
      OPTIONAL {{ ?p wdt:P569 ?birth }}
      OPTIONAL {{ ?p wdt:P1532 ?c1 }}
      OPTIONAL {{ ?p wdt:P27 ?c2 . ?c2 wdt:P298 ?iso }}
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "es,en". }}
    }}'''
    return sparql(q)

# Puesto (P413) → línea: A arquero, D defensa, M medio, F delantero.
POS = {"Q201330": "A", "Q336286": "D", "Q268258": "D", "Q90173132": "D", "Q1489923": "D", "Q193592": "M", "Q8025128": "M",
       "Q90326494": "M", "Q18691898": "M", "Q280658": "F", "Q3446915": "F", "Q6037916": "F", "Q11681748": "F", "Q1385516": "F", "Q9731197": "F"}

def fetch_pos(club_q):
    return sparql(f'''SELECT ?p ?pos WHERE {{ ?p p:P54/ps:P54 wd:{club_q} ; wdt:P106 wd:Q937857 ; wikibase:sitelinks ?links ; wdt:P413 ?pos . FILTER(?links >= 6) }}''')

def main():
    names = list(CLUBS)
    people = {}
    for i, (name, q) in enumerate(CLUBS.items()):
        rows = fetch(q)
        n0 = len(people)
        for r in rows:
            pq = qid(r["p"])
            label = r.get("pLabel", "")
            if re.match(r"^Q\d+$", label): continue  # sin nombre legible
            e = people.setdefault(pq, {"n": label, "nats": set(), "y": 0, "f": int(r.get("links", 0)), "c": set()})
            e["c"].add(i)
            if r.get("birth"): e["y"] = int(r["birth"][:4]) if r["birth"][:4].isdigit() else 0
            c1 = qid(r["c1"]) if r.get("c1") else None
            if c1 in UK: e["nats"].add(UK[c1])
            iso = r.get("iso")
            if iso and iso != "GBR": e["nats"].add(ISO2FIFA.get(iso, iso))
        for r in fetch_pos(q):
            pq = qid(r["p"]); l = POS.get(qid(r["pos"]))
            if pq in people and l: people[pq].setdefault("l", set()).add(l)
        print(f"  {name}: {len(rows)} filas, {len(people) - n0} nuevos (total {len(people)})", flush=True)
    out = []
    for pq, e in people.items():
        if not e["nats"]: continue
        out.append([e["n"], sorted(e["nats"]), e["y"], e["f"], sorted(e["c"]), "".join(sorted(e.get("l", set()), key="ADMF".index))])
    out.sort(key=lambda x: -x[3])
    path = os.path.join(H, "..", "src", "data", "tateti.json")
    json.dump({"clubs": names, "players": out}, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    print("jugadores:", len(out), "→", os.path.getsize(path) // 1024, "KB")

if __name__ == "__main__":
    main()
