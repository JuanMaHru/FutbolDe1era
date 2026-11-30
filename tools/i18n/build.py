"""Arma src/i18n/dict.json y patterns.json a partir de los .tsv (es<TAB>en<TAB>pt)."""
import json, os, re, glob
H = os.path.dirname(__file__); ROOT = os.path.join(H, "..", "..")
norm = lambda s: re.sub(r"\s+", " ", s).strip()
d = {}
for f in sorted(glob.glob(os.path.join(H, "*.tsv"))):
    if f.endswith("patterns.tsv"): continue
    for i, line in enumerate(open(f), 1):
        if not line.strip(): continue
        parts = line.rstrip("\n").split("\t")
        if len(parts) != 3: raise SystemExit(f"{f}:{i}: se esperaban 3 columnas, hay {len(parts)}: {line!r}")
        d[norm(parts[0])] = [parts[1], parts[2]]
pats = []
for i, line in enumerate(open(os.path.join(H, "patterns.tsv")), 1):
    if not line.strip(): continue
    p = line.rstrip("\n").split("\t")
    if len(p) != 3: raise SystemExit(f"patterns.tsv:{i}: 3 columnas")
    re.compile(p[0]); pats.append(p)
# Frases con variables (${...}) del código: se vuelven patrones; la traducción usa $1, $2…
tpl = []
for k in [k for k in d if "${" in k]:
    en, pt = d.pop(k)
    parts = re.split(r"\$\{[^}]*\}", k)
    rx = "(.+?)".join(re.escape(x) for x in parts)
    tpl.append([rx, en, pt])
pats = tpl + pats
json.dump(d, open(os.path.join(ROOT, "src/i18n/dict.json"), "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(pats, open(os.path.join(ROOT, "src/i18n/patterns.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(d), "frases,", len(pats), "patrones")
