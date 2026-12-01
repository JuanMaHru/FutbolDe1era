// Manda una notificación por cada novedad NUEVA de src/data/novedades.json (comparando con el commit anterior).
// Lo corre .github/workflows/novedades.yml cuando cambia ese archivo. Cada novedad: { id, titulo, texto, ruta }.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const now = JSON.parse(readFileSync("src/data/novedades.json", "utf8"));
let before = [];
try { before = JSON.parse(execFileSync("git", ["show", `${process.env.BEFORE || "HEAD~1"}:src/data/novedades.json`], { encoding: "utf8" })); } catch { /* el archivo es nuevo */ }
const seen = new Set(before.map((n) => n.id));
const fresh = now.filter((n) => n.id && !seen.has(n.id));
if (!fresh.length) { console.log("Sin novedades nuevas."); process.exit(0); }
for (const n of fresh.slice(0, 2)) { // como mucho 2 por vez, para no llenar de avisos
  console.log("Novedad:", n.titulo);
  execFileSync("node", ["tools/send_push.mjs", n.titulo, n.texto ?? "", n.ruta ?? "/"], { stdio: "inherit", env: { ...process.env, MODO: "manual" } });
}
