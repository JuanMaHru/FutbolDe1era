// Exporta las piezas para redes a PNG (1080×1350 posteo, 1080×1920 historia).
// Uso: node tools/make_promos.mjs [url-base] [carpeta]   (por defecto http://localhost:3000 y promos/)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "promos";
mkdirSync(out, { recursive: true });
const T = (process.argv[4] ?? "juegos,trofeos,carrera,album,dt,reto,hoy,dato,encuesta").split(",");
const DAY = (process.argv[5] ?? "").trim();
const F = { post: [540, 675], story: [540, 960] };
const b = await chromium.launch();
for (const [f, [w, h]] of Object.entries(F)) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  for (const t of T) {
    await p.goto(`${base}/promo?t=${t}&f=${f}${DAY && t === "hoy" ? `&d=${DAY}` : ""}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/${t}-${f}.png` });
    console.log(`${out}/${t}-${f}.png`);
  }
  await p.close();
}
await b.close();
