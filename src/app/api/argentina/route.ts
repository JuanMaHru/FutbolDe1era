/**
 * Tablas de la Liga Profesional (Argentina), leídas del artículo de la temporada en Wikipedia (en inglés).
 * football-data.org no la trae en su plan gratis. Se renueva cada hora.
 */
import { NextResponse } from "next/server";
import { parseSportsTables } from "@/lib/data/sportsTable";
import { CLUBS_W } from "@/lib/career/world";

export const revalidate = 3600;
const UA = "futbol-de-primera/1.0 (https://futbol-de1era.vercel.app)";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ");
const STOP = new Set(["club", "atletico", "de", "la", "el", "y", "cd", "ca", "fc"]);
const toks = (s: string) => new Set(norm(s).split(/\s+/).filter((t) => t && !STOP.has(t)));
const ARG = CLUBS_W.filter((c) => c.league === "ARG1" || c.league === "ARG2").map((c) => ({ name: c.name, t: toks(c.name) }));
/** Nombre de Wikipedia ("Estudiantes (LP)", "Gimnasia y Esgrima (M)") → nombre del juego (para el escudo). */
function ours(name: string): string {
  const fixes: Record<string, string> = { "Estudiantes (LP)": "Estudiantes", "Gimnasia y Esgrima (LP)": "Gimnasia y Esgrima LP", "Gimnasia y Esgrima (M)": "Gimnasia de Mendoza", "Central Córdoba (SdE)": "Central Córdoba", "Estudiantes (RC)": "Estudiantes de Río Cuarto", "Newell's Old Boys": "Newell's Old Boys" };
  if (fixes[name]) return ARG.some((c) => c.name === fixes[name]) ? fixes[name] : name.replace(/\s*\((M|RC)\)/, (_, x) => (x === "M" ? " de Mendoza" : " de Río Cuarto"));
  const t = toks(name.replace(/\(.*?\)/g, ""));
  let best = { name, score: 0 };
  for (const c of ARG) { const s = [...t].filter((x) => c.t.has(x)).length / Math.max(t.size, c.t.size); if (s > best.score) best = { name: c.name, score: s }; }
  return best.score >= 0.5 ? best.name : name;
}
const label = (t: string) => t.replace(/Aggregate table/i, "Tabla anual").replace(/Zone/g, "Zona").replace(/Relegation table/i, "Promedios").replace(/\s+/g, " ").trim();

async function raw(year: number) {
  const r = await fetch(`https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(`${year} AFA Liga Profesional de Fútbol`)}&action=raw&redirect=yes`, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
  return r.ok ? r.text() : "";
}

export async function GET() {
  try {
    const year = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric" }).format(new Date()));
    let txt = await raw(year), season = year;
    if (!/Sports table/i.test(txt)) { txt = await raw(year - 1); season = year - 1; }
    const tables = parseSportsTables(txt);
    if (!tables.length) return NextResponse.json({ error: "sin-datos" }, { status: 502 });
    // Primero la tabla anual, después el torneo más reciente (Clausura antes que Apertura).
    const rank = (t: { title: string }) => (/aggregate/i.test(t.title) ? 0 : /clausura/i.test(t.title) ? 1 : /apertura/i.test(t.title) ? 2 : 3);
    const order = tables.map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i).map((x) => x.t);
    return NextResponse.json({
      comp: "Liga Profesional", season: String(season), source: "Wikipedia",
      tables: order.map((t) => ({ group: label(t.title), rows: t.rows.map((r, i) => ({ pos: i + 1, team: { id: r.code.split("").reduce((h, c) => h * 31 + c.charCodeAt(0), 7) % 1e6, name: ours(r.name), crest: "" }, pj: r.pj, g: r.g, e: r.e, p: r.p, gf: r.gf, gc: r.gc, pts: r.pts })) })),
      matches: [],
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" } });
  } catch {
    return NextResponse.json({ error: "red" }, { status: 502 });
  }
}
