/**
 * Congela una edición nueva del álbum con los datos de hoy: `npm run album:freeze -- 2027`.
 * Escribe src/data/album-<id>.json. Después hay que sumarla a EDITIONS (src/lib/album.ts) con su fecha de inicio.
 * Con `--since AAAA-MM-DD --section Fichajes --ids a,b,c --into 2026` agrega figuritas nuevas a una edición existente
 * (la sección de fichajes de mitad de temporada): aparecen recién desde esa fecha y no cambian las demás.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { buildStickers } from "@/lib/album";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const into = arg("--into");
if (into) {
  const file = `src/data/album-${into}.json`;
  const rows: unknown[][] = JSON.parse(readFileSync(file, "utf8"));
  const since = arg("--since"), section = arg("--section") ?? "Fichajes", ids = (arg("--ids") ?? "").split(",").filter(Boolean);
  if (!since || !ids.length) throw new Error("Faltan --since y --ids");
  const all = new Map(buildStickers().map((s) => [s.id, s]));
  for (const id of ids) {
    const s = all.get(id);
    if (!s) { console.log("no está en la base:", id); continue; }
    rows.push([s.id, s.name, s.club, s.nationality, s.rarity === "leyenda" ? "especial" : s.rarity, section, "", since]);
  }
  writeFileSync(file, JSON.stringify(rows));
  console.log(`${file}: ${rows.length} figuritas`);
} else {
  const id = process.argv[2];
  if (!id) throw new Error("Uso: npm run album:freeze -- 2027");
  const file = `src/data/album-${id}.json`;
  if (existsSync(file)) throw new Error(`${file} ya existe: una edición congelada no se pisa.`);
  const rows = buildStickers().map((s) => [s.id, s.name, s.club, s.nationality, s.rarity, s.section, s.note ?? ""]);
  writeFileSync(file, JSON.stringify(rows));
  console.log(`${file}: ${rows.length} figuritas`);
}
