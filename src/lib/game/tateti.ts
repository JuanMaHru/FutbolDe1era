/**
 * Tateti futbolero (1 contra 1): un tablero de 3×3 con clubes y países en los costados.
 * Por turno, cada uno elige un casillero y nombra a un jugador que cumpla las dos condiciones
 * (jugó en ese club / es de ese país). Si acierta, el casillero es suyo; si no, pierde el turno.
 * Gana el que hace tres en línea. Un jugador ya usado no se puede repetir.
 */
import { rng } from "./daily";
import { COUNTRIES } from "./meta";
import { clubName } from "../clubs";

export type Axis = { kind: "club"; id: string } | { kind: "nat"; id: string };
export type Cell = { o: 0 | 1; id: string; n: string } | null;
export interface TatetiState {
  game: "tateti";
  rows: Axis[];
  cols: Axis[];
  players: string[];
  status: "waiting" | "playing" | "done";
  turn: 0 | 1;
  turnAt?: string;
  cells: Cell[];
  used: string[];
  last?: { seat: 0 | 1; cell?: number; id?: string; n?: string; ok?: boolean; timeout?: boolean };
  winner?: 0 | 1 | "draw";
  line?: number[];
  rematch?: string;
  score?: [number, number];
}

export const TURN_SECONDS = 45;
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

const CLUBS = ["Real Madrid", "Barcelona", "Atlético de Madrid", "Manchester United", "Manchester City", "Chelsea", "Arsenal", "Liverpool", "Tottenham",
  "Juventus", "Inter", "Milan", "Napoli", "Roma", "Paris Saint-Germain", "Bayern Múnich", "Borussia Dortmund", "Benfica", "Porto", "Sporting CP", "Ajax",
  "River Plate", "Boca Juniors", "Racing Club", "Independiente", "San Lorenzo", "Estudiantes", "Vélez Sarsfield", "Newell's Old Boys", "Rosario Central",
  "Valencia", "Sevilla", "Villarreal", "Olympique de Marsella", "Lyon", "Flamengo", "Palmeiras", "Santos", "Lazio", "Fiorentina", "Bayer Leverkusen", "Everton", "Newcastle", "Aston Villa"];
const NATIONS = ["ARG", "BRA", "URU", "ESP", "FRA", "ENG", "ITA", "GER", "POR", "NED", "COL", "BEL"];

/** Jugador de la base del tateti (Wikidata: todos los que pasaron por los clubes del tablero). */
export interface TPlayer { id: string; name: string; nats: string[]; year: number; fame: number; clubs: Set<string>; hint: string; /** Líneas en las que jugó: A, D, M, F. */ lines?: string }
type Raw = { clubs: string[]; players: [string, string[], number, number, number[], string?][] };
let cache: Promise<TPlayer[]> | null = null;
export function loadTatetiPool(): Promise<TPlayer[]> {
  cache ??= import("@/data/tateti.json").then((m) => {
    const d = (m.default ?? m) as unknown as Raw;
    return d.players.map(([name, nats, year, fame, cl, lines], i) => ({
      id: `t${i}`, name, nats, year, fame, lines: lines || undefined, clubs: new Set(cl.map((k) => d.clubs[k])),
      hint: [nats.map((n) => COUNTRIES[n]?.flag ?? n).join(" "), year ? `nació en ${year}` : ""].filter(Boolean).join(" · "),
    }));
  });
  return cache;
}

export const axisLabel = (a: Axis) => (a.kind === "club" ? clubName(a.id) : COUNTRIES[a.id]?.name ?? a.id);
export const fits = (p: TPlayer, a: Axis) => (a.kind === "club" ? p.clubs.has(a.id) : p.nats.includes(a.id));
export const fitsCell = (p: TPlayer, s: Pick<TatetiState, "rows" | "cols">, cell: number) => fits(p, s.rows[Math.floor(cell / 3)]) && fits(p, s.cols[cell % 3]);
/** Conocido: con artículo en muchas Wikipedias (así cada casillero tiene respuestas que la gente sabe). */
const KNOWN = 25;

/**
 * Arma un tablero: filas = 3 clubes; columnas = 3 clubes o 2 clubes y un país.
 * Cada casillero tiene que tener al menos 4 jugadores conocidos que lo cumplan, y entre todos, respuestas distintas.
 */
export function buildBoard(pool: TPlayer[], seed: number): Pick<TatetiState, "rows" | "cols"> {
  const famous = pool.filter((p) => p.fame >= KNOWN);
  const r = rng(seed);
  const pick = <T,>(arr: T[], n: number, avoid: T[] = []) => {
    const a = arr.filter((x) => !avoid.includes(x)); const out: T[] = [];
    while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
    return out;
  };
  for (let tries = 0; tries < 600; tries++) {
    const rowClubs = pick(CLUBS, 3);
    const withNation = r() < 0.6;
    const colClubs = pick(CLUBS, withNation ? 2 : 3, rowClubs);
    const rows: Axis[] = rowClubs.map((id) => ({ kind: "club", id }));
    const cols: Axis[] = [...colClubs.map((id) => ({ kind: "club" as const, id })), ...(withNation ? [{ kind: "nat" as const, id: pick(NATIONS, 1)[0] }] : [])];
    // Mezcla el orden de las columnas para que el país no quede siempre al final.
    if (withNation) { const k = Math.floor(r() * 3); [cols[k], cols[2]] = [cols[2], cols[k]]; }
    const s = { rows, cols };
    const counts = Array.from({ length: 9 }, (_, c) => famous.filter((p) => fitsCell(p, s, c)).length);
    if (counts.every((n) => n >= 4)) return s;
  }
  // Respaldo seguro: clubes muy grandes.
  return { rows: ["Real Madrid", "Barcelona", "Juventus"].map((id) => ({ kind: "club" as const, id })), cols: [{ kind: "nat", id: "ARG" }, { kind: "nat", id: "BRA" }, { kind: "nat", id: "FRA" }] };
}

export function newTateti(pool: TPlayer[], seed: number, players: string[], status: TatetiState["status"], score?: [number, number]): TatetiState {
  return { game: "tateti", ...buildBoard(pool, seed), players, status, turn: 0, cells: Array(9).fill(null), used: [], ...(score ? { score } : {}) };
}

function judge(s: TatetiState): TatetiState {
  for (const l of LINES) {
    const [a, b, c] = l.map((i) => s.cells[i]);
    if (a && b && c && a.o === b.o && b.o === c.o) {
      const score: [number, number] = [...(s.score ?? [0, 0])] as [number, number]; score[a.o]++;
      return { ...s, status: "done", winner: a.o, line: l, score };
    }
  }
  if (s.cells.every(Boolean)) return { ...s, status: "done", winner: "draw" };
  return s;
}

/** Aplica una jugada (acierto, error o tiempo agotado) y pasa el turno. */
export function play(s: TatetiState, seat: 0 | 1, move: { cell?: number; player?: TPlayer; ok: boolean; timeout?: boolean }): TatetiState {
  const cells = [...s.cells];
  let used = s.used;
  if (move.ok && move.player && move.cell !== undefined && !cells[move.cell]) {
    cells[move.cell] = { o: seat, id: move.player.id, n: move.player.name };
    used = [...used, move.player.id];
  }
  const next: TatetiState = {
    ...s, cells, used, turn: (1 - seat) as 0 | 1, turnAt: new Date().toISOString(),
    last: { seat, cell: move.cell, id: move.player?.id, n: move.player?.name, ok: move.ok, ...(move.timeout ? { timeout: true } : {}) },
  };
  return judge(next);
}
