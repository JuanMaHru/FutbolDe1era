"""Baja las fotos candidatas de trofeos (Wikimedia Commons), les quita el fondo y las deja en tools/trophies/out/.
Se corre en GitHub Actions (workflow "trofeos"): desde ahí Commons no limita las descargas.
Uso: python tools/trophies/fetch.py tools/trophies/candidates.json
"""
import io, json, os, re, sys, time, urllib.request
from PIL import Image
from rembg import remove, new_session

UA = {"User-Agent": "futbol-de-primera-datacheck/1.0 (https://futbol-de1era.vercel.app)"}
OUT = "tools/trophies/out"
os.makedirs(OUT, exist_ok=True)
session = new_session("isnet-general-use")

def thumb(c, w=500):
    m = re.match(r"https://upload.wikimedia.org/wikipedia/commons/(\w)/(\w\w)/([^?]+)", c["url"])
    a, b, n = m.groups()
    if c["w"] <= w:
        return c["url"].split("?")[0]
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{a}/{b}/{n}/{w}px-{n}"

def get(u):
    for i in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get("retry-after", "5")) + 3 * i)
    raise RuntimeError("429 " + u)

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("ã", "a").replace("ç", "c").replace("ñ", "n").replace("é", "e").replace("ó", "o").replace("í", "i").replace("á", "a")).strip("-")

C = json.load(open(sys.argv[1]))
meta = {}
for key, L in C.items():
    for i, c in enumerate(L):
        name = f"{slug(key)}-{i}"
        try:
            img = Image.open(io.BytesIO(get(thumb(c)))).convert("RGBA")
        except Exception as e:
            print("ERR", key, i, e, flush=True); continue
        # Si ya viene sin fondo (PNG con transparencia), se respeta; si no, se le quita.
        alpha = img.getchannel("A")
        if alpha.getextrema()[0] > 250:
            img = remove(img, session=session)
        bbox = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        if bbox:
            img = img.crop(bbox)
        img.thumbnail((360, 400))
        img.save(f"{OUT}/{name}.webp", "WEBP", quality=86, method=6)
        meta[name] = {"key": key, "title": c["title"].removeprefix("File:"), "license": c["lic"],
                      "artist": re.sub(r"<[^>]+>", "", c.get("artist", "")).strip(), "source": c.get("desc") or c["url"]}
        print("ok", name, flush=True)
        time.sleep(1)
json.dump(meta, open(f"{OUT}/meta.json", "w"), ensure_ascii=False, indent=1)
