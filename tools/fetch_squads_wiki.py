"""
Planteles actuales desde Wikipedia (inglés): para cada club del mundo de la carrera busca su artículo,
lee el bloque {{Fs player}} del plantel y completa edad y fama con Wikidata.
Escribe tools/wiki_squads.json (lo usa build_squads.py). Con caché en tools/.wdcache.
"""
import json, os, re, sys, time, hashlib, urllib.parse, urllib.request
from sparql import sparql, qid
from wikidata import _get

H = os.path.dirname(__file__)
CACHE = os.path.join(H, ".wdcache")
UA = "futbol-de-primera-datacheck/1.0 (https://futbol-de1era.vercel.app)"
world = json.load(open(os.path.join(H, "world_clubs.json")))  # [name, league, strength, country]
COUNTRY_Q = {"ARG": ["Q414"], "BRA": ["Q155"], "URU": ["Q77"], "ESP": ["Q29"], "ENG": ["Q145", "Q21"], "ITA": ["Q38"], "GER": ["Q183"], "FRA": ["Q142", "Q235"],
             "POR": ["Q45"], "NED": ["Q55"], "MEX": ["Q96"], "USA": ["Q30", "Q16"], "KSA": ["Q851"]}

def wiki_raw(title):
    key = hashlib.sha1(("raw:" + title).encode()).hexdigest()
    path = os.path.join(CACHE, f"wr_{key}.txt")
    if os.path.exists(path): return open(path).read()
    url = "https://en.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": title, "action": "raw"})
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                txt = r.read().decode("utf-8")
            open(path, "w").write(txt); time.sleep(0.4)
            return txt
        except Exception as e:
            if "404" in str(e): open(path, "w").write(""); return ""
            time.sleep(3 * (i + 1))
    return ""

# 1) Artículo de cada club: búsqueda en Wikipedia; el primero que tenga plantel ({{Fs start}}).
COUNTRY_WORD = {"ARG": "Argentina", "BRA": "Brazil", "URU": "Uruguay", "ESP": "Spain", "ENG": "England", "ITA": "Italy", "GER": "Germany", "FRA": "France",
                "POR": "Portugal", "NED": "Netherlands", "MEX": "Mexico", "USA": "MLS", "KSA": "Saudi"}
def search(q):
    key = hashlib.sha1(("search:" + q).encode()).hexdigest()
    path = os.path.join(CACHE, f"ws_{key}.json")
    if os.path.exists(path): return json.load(open(path))
    url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "list": "search", "srsearch": q, "srlimit": 4, "format": "json"})
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                res = [x["title"] for x in json.load(r)["query"]["search"]]
            json.dump(res, open(path, "w")); time.sleep(0.3)
            return res
        except Exception:
            time.sleep(3 * (i + 1))
    return []
# Artículos fijados a mano: la búsqueda elegía otro club (City → United, Cerro → Cerro Largo, el equipo B del Sporting…).
FORCE = {
    "Manchester City": "Manchester City F.C.", "Cerro": "C.A. Cerro", "Gimnasia y Esgrima LP": "Club de Gimnasia y Esgrima La Plata",
    "Monterrey": "C.F. Monterrey", "Olympique de Marsella": "Olympique de Marseille", "Sporting CP": "Sporting CP", "Colonia": "1. FC Köln",
    "Nottingham Forest": "Nottingham Forest F.C.", "Bayern Múnich": "FC Bayern Munich", "Philadelphia Union": "Philadelphia Union", "Real Sociedad": "Real Sociedad", "Hamburgo": "Hamburger SV", "Excelsior": "Excelsior Rotterdam",
}
def club_titles():
    out = {}
    for name, lg, strength, country in world:
        if name in FORCE: out[name] = FORCE[name]; continue
        found = None
        for q in (f"{name} football club {COUNTRY_WORD.get(country, '')}", f"{name} FC"):
            for t in search(q):
                if re.search(r"\b(season|women|reserves|B team|stadium|derby|list of)\b", t, re.I): continue
                if re.search(r"\{\{\s*[Ff]s start", wiki_raw(t)): found = t; break
            if found: break
        if found: out[name] = found
        else: print("  sin artículo:", name, flush=True)
    return out

FS = re.compile(r"\{\{\s*[Ff]s player\s*\|(.*?)\}\}\s*(?=\{\{|$|<|\n)", re.S)
def parse_squad(txt):
    m = re.search(r"\{\{\s*(?:[Ff]s|[Ff]ootball squad) start[^}]*\}\}(.*?)\{\{\s*(?:[Ff]s|[Ff]ootball squad) end", txt, re.S)
    if not m: return []
    out = []
    for line in m.group(1).splitlines():
        if not re.search(r"\{\{\s*(?:[Ff]s|[Ff]ootball squad) player", line): continue
        f = dict(re.findall(r"\|\s*(no|nat|pos|name)\s*=\s*((?:\[\[[^\]]*\]\]|[^|}])*)", line))
        nm = f.get("name", "").strip()
        link = re.match(r"\[\[([^|\]]+)(?:\|([^\]]+))?\]\]", nm)
        title, shown = (link.group(1), link.group(2) or link.group(1)) if link else (None, re.sub(r"\(.*?\)", "", nm).strip())
        shown = re.sub(r"\s*\(.*?\)\s*", "", shown).strip()
        no = f.get("no", "").strip()
        out.append({"title": title, "name": shown, "no": int(no) if no.isdigit() else 0, "nat": f.get("nat", "").strip(), "pos": f.get("pos", "").strip()})
    return out

# 3) Edad y fama de cada jugador (Wikidata por título de enwiki).
def people(titles):
    out = {}
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        d = _get({"action": "wbgetentities", "sites": "enwiki", "titles": "|".join(chunk), "props": "claims|sitelinks", "languages": "en"})
        for q, e in d.get("entities", {}).items():
            if q.startswith("-") or "missing" in e: continue
            t = e.get("sitelinks", {}).get("enwiki", {}).get("title")
            b = e.get("claims", {}).get("P569", [{}])[0].get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("time", "")
            pos = [c.get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("id") for c in e.get("claims", {}).get("P413", [])]
            if t: out[t] = {"birth": b[1:11] if b else None, "fame": len(e.get("sitelinks", {})), "pos": [p for p in pos if p]}
        print("  personas", i + 50, "/", len(titles), flush=True)
    return out

if __name__ == "__main__":
    titles = club_titles()
    print("clubes con artículo:", len(titles), "/", len(world), flush=True)
    squads, all_titles = {}, set()
    for club, t in titles.items():
        sq = parse_squad(wiki_raw(t))
        if sq: squads[club] = sq; all_titles |= {p["title"] for p in sq if p["title"]}
    print("clubes con plantel:", len(squads), "jugadores:", sum(len(v) for v in squads.values()), flush=True)
    # Reutiliza lo ya descargado: solo pide a Wikidata los jugadores nuevos.
    prev = os.path.join(H, "wiki_squads.json")
    old = json.load(open(prev))["people"] if os.path.exists(prev) else {}
    info = {**old, **people(sorted(t for t in all_titles if t not in old))}
    json.dump({"titles": titles, "squads": squads, "people": info}, open(os.path.join(H, "wiki_squads.json"), "w"), ensure_ascii=False)
    print("listo", flush=True)
