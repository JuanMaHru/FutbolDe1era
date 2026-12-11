/**
 * Penales 1 contra 1. En cada tiro, el arquero elige a dónde tirarse (oculto) y el pateador elige zona y potencia.
 * Tandas de 5 y muerte súbita. El turno lo manda el servidor: primero el arquero, después el pateador.
 */
export type Zone = "TL" | "TR" | "BL" | "BR" | "C";
export type Dive = "L" | "C" | "R";
export type Why = "gol" | "atajo" | "afuera";
export interface Shot { kicker: 0 | 1; zone: Zone; power: number; dive: Dive; goal: boolean; why: Why }
export interface PenState {
  game: "penales";
  players: string[];
  status: "waiting" | "playing" | "done";
  turn: 0 | 1;
  turnAt?: string;
  rematch?: string;
  last?: { seat?: number; timeout?: boolean };
  shots: Shot[];
  /** Quién patea el próximo tiro (si no está definido, patea el que NO tiene el turno al arrancar). */
  next?: 0 | 1;
  /** Elección oculta del arquero para el tiro en curso. */
  cur: { kicker: 0 | 1; dive: Dive } | null;
  winner?: 0 | 1;
  bot?: "facil" | "normal" | "dificil";
}

export const TURN_SECONDS = 25;
export const REGULATION = 5;
export const sideOf = (z: Zone): Dive => (z === "TL" || z === "BL" ? "L" : z === "TR" || z === "BR" ? "R" : "C");
export const isHigh = (z: Zone) => z === "TL" || z === "TR";
/** Potencia ideal: entre 0.55 y 0.85. Más floja la ataja cualquiera; más fuerte puede irse afuera. */
export const SWEET: [number, number] = [0.55, 0.85];

export const newPen = (players: string[], status: PenState["status"], bot?: PenState["bot"]): PenState =>
  ({ game: "penales", players, status, turn: 0, shots: [], cur: null, ...(bot ? { bot } : {}) });

/** Cuántos tiros hizo cada uno y cuántos goles. */
export function tally(shots: Shot[]) {
  const g: [number, number] = [0, 0], t: [number, number] = [0, 0];
  for (const s of shots) { t[s.kicker]++; if (s.goal) g[s.kicker]++; }
  return { g, t };
}

/** ¿Ya está definido? Devuelve el ganador o null. */
export function decided(shots: Shot[]): 0 | 1 | null {
  const { g, t } = tally(shots);
  if (t[0] === t[1] && t[0] >= REGULATION && g[0] !== g[1]) return g[0] > g[1] ? 0 : 1;
  if (t[0] <= REGULATION && t[1] <= REGULATION) {
    const r0 = REGULATION - t[0], r1 = REGULATION - t[1];
    if (g[0] > g[1] + r1) return 0;
    if (g[1] > g[0] + r0) return 1;
  }
  return null;
}

/** Quién ataja el tiro que viene (el que elige primero). */
export const keeperSeat = (s: PenState): 0 | 1 => (s.next === undefined ? s.turn : ((1 - s.next) as 0 | 1));
/** Quién tiene que jugar ahora. */
export const actorOf = (s: PenState): 0 | 1 => (s.cur ? s.cur.kicker : keeperSeat(s));

/** Resultado de un tiro. r1 y r2 son números al azar (0 a 1). */
export function resolve(zone: Zone, power: number, dive: Dive, r1: number, r2: number): { goal: boolean; why: Why } {
  const side = sideOf(zone);
  // Fuerte de más: se va afuera (más en los ángulos).
  const outP = power > 0.9 ? (isHigh(zone) ? 0.5 : zone === "C" ? 0.12 : 0.28) : power > 0.85 ? 0.08 : power < 0.12 ? 0.06 : isHigh(zone) ? 0.03 : 0;
  if (r1 < outP) return { goal: false, why: "afuera" };
  if (dive !== side) {
    // Se tiró al otro lado. Un tiro muy flojo al medio todavía la puede tapar con la pierna.
    return { goal: !(zone === "C" && power < 0.35 && r2 < 0.5) && !(side !== "C" && power < 0.25 && r2 < 0.2), why: "gol" };
  }
  if (zone === "C") return { goal: r2 > 0.9, why: r2 > 0.9 ? "gol" : "atajo" };
  const base = isHigh(zone) ? 0.34 : 0.6;
  const save = Math.max(0.08, Math.min(0.93, base + (0.62 - power) * 0.7));
  return r2 < save ? { goal: false, why: "atajo" } : { goal: true, why: "gol" };
}

const stamp = <T extends PenState>(s: T): T => ({ ...s, turnAt: new Date().toISOString() });

/** El arquero elige (oculto): pasa el turno al pateador. */
export function keeperPick(s: PenState, dive: Dive): PenState {
  const keeper = keeperSeat(s), kicker = (1 - keeper) as 0 | 1;
  return stamp({ ...s, cur: { kicker, dive }, next: kicker, turn: kicker, last: undefined });
}

/** El pateador remata: se resuelve el tiro y el turno vuelve a él (que ahora ataja el próximo). */
export function kick(s: PenState, zone: Zone, power: number, r1 = Math.random(), r2 = Math.random()): PenState {
  if (!s.cur) return s;
  const { kicker, dive } = s.cur;
  const out = resolve(zone, power, dive, r1, r2);
  const shots = [...s.shots, { kicker, zone, power: Math.round(power * 100) / 100, dive, ...out }];
  const w = decided(shots);
  return stamp({ ...s, shots, cur: null, next: (1 - kicker) as 0 | 1, turn: kicker, last: undefined, ...(w === null ? {} : { status: "done" as const, winner: w }) });
}

/** Jugada al azar cuando se le acabó el tiempo a quien tenía que jugar. */
export function autoPlay(s: PenState, r = Math.random): PenState {
  if (!s.cur) return keeperPick(s, (["L", "C", "R"] as Dive[])[Math.floor(r() * 3)]);
  const zones: Zone[] = ["TL", "TR", "BL", "BR", "C"];
  return kick(s, zones[Math.floor(r() * zones.length)], 0.5 + r() * 0.3);
}

/** El rival (la compu) juega su turno. Difícil: se tira donde más pateaste. */
export function botStep(s: PenState, r = Math.random): PenState {
  const lvl = s.bot ?? "normal";
  if (!s.cur) {
    const mine = s.shots.filter((x) => x.kicker === 0);
    const c = { L: 0, C: 0, R: 0 };
    mine.forEach((x) => { c[sideOf(x.zone)]++; });
    const fav = (Object.keys(c) as Dive[]).sort((a, b) => c[b] - c[a])[0];
    const follow = lvl === "dificil" ? 0.5 : lvl === "normal" ? 0.25 : 0;
    const d: Dive = mine.length >= 2 && r() < follow ? fav : (["L", "C", "R"] as Dive[])[Math.floor(r() * 3)];
    return keeperPick(s, d);
  }
  const zones: Zone[] = lvl === "facil" ? ["BL", "BR", "C", "TL", "TR"] : ["TL", "TR", "BL", "BR", "BL", "BR", "C"];
  const power = lvl === "facil" ? 0.3 + r() * 0.7 : 0.58 + r() * 0.27;
  return kick(s, zones[Math.floor(r() * zones.length)], power);
}
