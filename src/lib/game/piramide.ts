/**
 * Pirámide: ordenar 10 jugadores (o clubes) según la consigna del día.
 * Arriba va el #1 (el que más tiene); la pirámide tiene filas de 1, 2, 3 y 4 lugares.
 */
import { rng, shuffled } from "./daily";
import { THEMES, usableThemes, type HolItem, type Theme } from "./masomenos";
import { poolFor, type Level } from "../difficulty";

export const SIZE = 10;
/** Filas de la pirámide: índices de puesto (0 = #1). */
export const ROWS = [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]];
/** Consignas pensadas para ordenar de mayor a menor (la edad va de más grande a más joven). */
const ORDER_LABEL: Record<string, string> = {
  valor: "Mayor valor de mercado actual",
  valormax: "Mayor valor de mercado de su carrera",
  edad: "Más grande de edad",
  altura: "Más alto",
  partidos: "Más partidos con su selección",
  goles: "Más goles con su selección",
  clubes: "Más clubes en su carrera",
  fundacion: "Club más antiguo",
  estadio: "Estadio más grande",
};
export const orderLabel = (t: Theme) => ORDER_LABEL[t.id] ?? t.label;
/** En "fundación", el #1 es el más antiguo (menor año). */
const asc = (t: Theme) => t.id === "fundacion";

export interface Pyramid { theme: string; items: HolItem[]; /** ids en el orden correcto (#1 primero). */ answer: string[] }

export function buildPyramid(seed: number, today: Date, level: Level): Pyramid {
  const r = rng(seed);
  const themes = usableThemes(today);
  const th = themes[Math.floor(r() * themes.length)];
  const all = th.kind === "jugador" ? poolFor(th.items(today), level) : th.items(today);
  const pool = shuffled(all, Math.floor(r() * 1e9));
  const pick: HolItem[] = [];
  for (const it of pool) {
    if (pick.length >= SIZE) break;
    // Sin empates y sin valores casi iguales (sería pura suerte).
    if (pick.some((p) => p.value === it.value || (th.approx && Math.abs(p.value - it.value) / Math.max(p.value, it.value) < 0.06))) continue;
    pick.push(it);
  }
  const answer = [...pick].sort((a, b) => (asc(th) ? a.value - b.value : b.value - a.value)).map((x) => x.id);
  return { theme: th.id, items: shuffled(pick, Math.floor(r() * 1e9)), answer };
}

/** Cuántos están en su lugar exacto. placed[slot] = id. */
export const correctCount = (p: Pyramid, placed: (string | null)[]) => placed.filter((id, i) => id && p.answer[i] === id).length;
export const themeById = (id: string) => THEMES.find((t) => t.id === id)!;
