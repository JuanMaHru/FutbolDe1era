"""
Control antes de publicar una actualización de datos (lo corre la GitHub Action "Actualizar datos").
Compara los archivos nuevos con los de la rama principal y falla si algo puede romper el juego:
- Que entren o salgan jugadores/DTs (cambiaría los retos diarios de todos los días, incluso los pasados).
- Que cambien las marcas "check" (definen quién entra en los retos).
- Archivos inválidos o planteles casi vacíos.
Uso: python3 tools/check_update.py [ref]   (ref = contra qué comparar; por defecto origin/main)
"""
import json, subprocess, sys, os

ROOT = os.path.join(os.path.dirname(__file__), "..")
REF = sys.argv[1] if len(sys.argv) > 1 else "origin/main"
errors, notes = [], []

def old(path):
    try: return json.loads(subprocess.run(["git", "show", f"{REF}:{path}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    except Exception: return None
def new(path):
    try: return json.load(open(os.path.join(ROOT, path)))
    except Exception as e: errors.append(f"{path}: no es un JSON válido ({e})"); return None

for path in ("src/data/players.json", "src/data/coaches.json"):
    a, b = old(path), new(path)
    if a is None or b is None: continue
    ia, ib = {x["id"]: x for x in a}, {x["id"]: x for x in b}
    if set(ia) != set(ib): errors.append(f"{path}: cambió la lista de ids (+{len(set(ib) - set(ia))} / -{len(set(ia) - set(ib))})")
    for k in ia.keys() & ib.keys():
        if bool(ia[k].get("check")) != bool(ib[k].get("check")): errors.append(f"{path}: cambió la marca check de {k}")
        for f in ("club", "team"):
            if ia[k].get(f) != ib[k].get(f): notes.append(f"{ib[k]['name']}: {ia[k].get(f)} → {ib[k].get(f)}")
        if not ib[k].get("name") or not (ib[k].get("club") or ib[k].get("team")): errors.append(f"{path}: {k} quedó sin nombre o sin equipo")

sq = new("src/data/squads.json")
if sq is not None:
    clubs = sq.get("squads", {})
    total = sum(len(v) for v in clubs.values())
    if len(clubs) < 200 or total < 5000: errors.append(f"squads.json: muy pocos datos ({len(clubs)} clubes, {total} jugadores)")

print(f"Cambios de equipo: {len(notes)}")
for n in notes: print("  ·", n)
if errors:
    print("\nNO SE PUBLICA:"); [print("  ✗", e) for e in errors]
    sys.exit(1)
print("\nOK para publicar.")
