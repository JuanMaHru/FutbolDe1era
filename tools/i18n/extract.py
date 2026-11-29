"""Extrae los textos en español de los componentes y la lógica (para armar el diccionario de traducción)."""
import json, os, re, sys, glob, collections
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
SKIP = ("src/data/", "src/lib/game/words.ts", "src/lib/clubs.ts", "src/lib/i18n.ts")
ES = re.compile(r"[a-záéíóúñü]", re.I)
SPAN = re.compile(r"[áéíóúñ¿¡]|\b(el|la|los|las|de|del|que|con|para|por|tu|tus|un|una|en|y|es|no|se|te|al|más|tenés|sos|vas)\b", re.I)
out = collections.OrderedDict()
def add(s, f, kind):
    s = s.strip()
    if len(s) < 2 or not ES.search(s) or not SPAN.search(s): return
    if re.fullmatch(r"[\w\-./@:]+", s) and " " not in s and not re.search(r"[áéíóúñ]", s): return
    if s.startswith(("http", "/", "#", "@/", "./")) or re.fullmatch(r"[a-z0-9\-_.]+", s): return
    out.setdefault(s, {"files": set(), "kind": kind})["files"].add(f)
for f in glob.glob(f"{ROOT}/src/**/*.ts*", recursive=True):
    rel = os.path.relpath(f, ROOT)
    if rel.startswith(SKIP) or "/data/" in rel: continue
    src = open(f).read()
    src = re.sub(r"^\s*//.*$", "", src, flags=re.M)
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    for m in re.finditer(r'"((?:[^"\\\n]|\\.)*)"', src): add(m.group(1), rel, "str")
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'", src): add(m.group(1), rel, "str")
    for m in re.finditer(r"`((?:[^`\\]|\\.)*)`", src, re.S):
        t = m.group(1)
        add(t, rel, "tpl" if "${" in t else "str")
    for m in re.finditer(r">([^<>{}`]+)<", src): add(m.group(1), rel, "jsx")
    for m in re.finditer(r">([^<>{}`]+)\{", src): add(m.group(1), rel, "jsx")
    for m in re.finditer(r"\}([^<>{}`]+)<", src): add(m.group(1), rel, "jsx")
    for m in re.finditer(r"\}([^<>{}`]+)\{", src): add(m.group(1), rel, "jsx")
res = [{"es": k, "kind": v["kind"], "files": sorted(v["files"])} for k, v in out.items()]
json.dump(res, open(os.path.join(os.path.dirname(__file__), "strings.json"), "w"), ensure_ascii=False, indent=0)
by = collections.Counter()
for r in res:
    for f in r["files"]: by[f.split("/")[2] if f.count("/") > 2 else f] += 1
print(len(res), "frases;", sum(1 for r in res if r["kind"] == "tpl"), "con variables")
print(by.most_common(12))
print(sum(len(r["es"]) for r in res), "caracteres")
