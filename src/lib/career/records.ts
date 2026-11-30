/**
 * Récords históricos de goles que se pueden romper en la carrera.
 * Cuando te acercás aparece un evento ("¿encargás la camiseta especial?") y cuando lo superás, otro.
 */
import type { CareerState } from "./engine";

export interface GoalRecord {
  id: string;
  /** Dónde: "una edición de la Champions League", "un año calendario"… */
  where: string;
  holder: string;
  value: number;
  /** Desde cuántos goles avisamos que estás cerca. */
  near: number;
  /** Clave de competencia en `compGoals` (o "year" = todo el año). */
  key: string;
}

export const RECORDS: GoalRecord[] = [
  { id: "year", key: "year", where: "un año calendario", holder: "Lionel Messi (2012)", value: 91, near: 76 },
  { id: "ucl", key: "Champions League", where: "una edición de la Champions League", holder: "Cristiano Ronaldo (2013/14)", value: 17, near: 13 },
  { id: "lib", key: "Copa Libertadores", where: "una edición de la Copa Libertadores", holder: "Daniel Onega (1966)", value: 17, near: 13 },
  { id: "wc", key: "Mundial", where: "un Mundial", holder: "Just Fontaine (1958)", value: 13, near: 9 },
  { id: "ca", key: "Copa América", where: "una Copa América", holder: "Humberto Maschio, Javier Ambrois y Jair", value: 9, near: 6 },
  { id: "euro", key: "Eurocopa", where: "una Eurocopa", holder: "Michel Platini (1984)", value: 9, near: 6 },
  { id: "esp", key: "LaLiga", where: "una temporada de LaLiga", holder: "Lionel Messi (2011/12)", value: 50, near: 42 },
  { id: "eng", key: "Premier League", where: "una temporada de la Premier League", holder: "Erling Haaland (2022/23)", value: 36, near: 30 },
  { id: "ita", key: "Serie A", where: "una temporada de la Serie A", holder: "Ciro Immobile y Gonzalo Higuaín", value: 36, near: 30 },
  { id: "ger", key: "Bundesliga", where: "una temporada de la Bundesliga", holder: "Robert Lewandowski (2020/21)", value: 41, near: 34 },
  { id: "fra", key: "Ligue 1", where: "una temporada de la Ligue 1", holder: "Josip Skoblar (1970/71)", value: 44, near: 37 },
  { id: "bra", key: "Brasileirão", where: "un Brasileirão", holder: "Washington (2004)", value: 34, near: 28 },
  { id: "usa", key: "MLS", where: "una temporada de la MLS", holder: "Carlos Vela (2019)", value: 34, near: 28 },
  { id: "ksa", key: "Saudi Pro League", where: "una temporada de la Saudi Pro League", holder: "Cristiano Ronaldo (2023/24)", value: 35, near: 29 },
];

/** Nombre de la competencia para contar goles: liga por su nombre, torneos sin el año. */
export const compKey = (comp: string) => comp.replace(/ \d{4}$/, "").replace(/^Fase liga.*$/, "");

/** Goles que llevás para un récord (en la temporada / edición en curso). */
export function recordValue(s: CareerState, r: GoalRecord): number {
  const cg = s.compGoals ?? {};
  if (r.key === "year") return s.stats.goals + (cg["Mundial"] ?? 0) + (cg["Copa América"] ?? 0) + (cg["Eurocopa"] ?? 0);
  return cg[r.key] ?? 0;
}

export interface RecordNews { id: string; kind: "near" | "broken"; goals: number; /** Récord que superaste (el histórico o el tuyo). */ prev: number; prevHolder: string }

/** El récord vigente: el histórico o el tuyo, si ya lo rompiste. */
export function current(s: CareerState, r: GoalRecord): { value: number; holder: string; near: number; mine: boolean } {
  const b = s.recordBest?.[r.id];
  if (b && b.goals > r.value) return { value: b.goals, holder: `vos mismo (${b.year})`, near: b.goals - (r.value - r.near), mine: true };
  return { value: r.value, holder: r.holder, near: r.near, mine: false };
}

/** Compara antes/después de un partido: ¿te acercaste o rompiste algún récord? */
export function checkRecords(before: CareerState, after: CareerState): RecordNews | null {
  const year = after.startYear + after.season - 1;
  let out: RecordNews | null = null;
  for (const r of RECORDS) {
    const a = recordValue(before, r), b = recordValue(after, r);
    if (b <= a) continue;
    const tag = `${r.id}:${year}`;
    const c = current(before, r);
    if (a <= c.value && b > c.value && !(after.records ?? []).includes(tag)) return { id: r.id, kind: "broken", goals: b, prev: c.value, prevHolder: c.holder };
    if (!out && a < c.near && b >= c.near && b <= c.value && !(after.recordWarn ?? []).includes(tag)) out = { id: r.id, kind: "near", goals: b, prev: c.value, prevHolder: c.holder };
  }
  return out;
}
export const recordById = (id: string) => RECORDS.find((r) => r.id === id);
