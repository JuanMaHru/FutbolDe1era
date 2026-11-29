"""Consultas SPARQL a Wikidata con caché local (tools/.wdcache/sq_*.json)."""
import hashlib, json, os, time, urllib.parse, urllib.request, urllib.error
UA = "futbol-de-primera-datacheck/1.0 (https://futbol-de1era.vercel.app)"
CACHE = os.path.join(os.path.dirname(__file__), ".wdcache")
os.makedirs(CACHE, exist_ok=True)

def sparql(q, cache=True):
    key = hashlib.sha1(q.encode()).hexdigest()
    path = os.path.join(CACHE, f"sq_{key}.json")
    if cache and os.path.exists(path):
        return json.load(open(path))
    data = urllib.parse.urlencode({"query": q}).encode()
    for i in range(8):
        try:
            req = urllib.request.Request("https://query.wikidata.org/sparql", data=data, headers={"User-Agent": UA, "Accept": "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=120) as r:
                rows = json.load(r)["results"]["bindings"]
            out = [{k: v["value"] for k, v in row.items()} for row in rows]
            json.dump(out, open(path, "w"))
            time.sleep(0.8)
            return out
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("retry-after", "20")) + 2
                print(f"  (esperando {wait}s)", flush=True); time.sleep(wait); continue
            print("  HTTP", e.code, flush=True); time.sleep(5 * (i + 1))
        except Exception as e:
            print("  error", e, flush=True); time.sleep(5 * (i + 1))
    raise RuntimeError("SPARQL falló")

qid = lambda uri: uri.rsplit("/", 1)[-1]
