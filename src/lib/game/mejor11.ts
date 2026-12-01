/**
 * ¿Quién arma el mejor 11? (1 contra 1). Por turnos, cada uno gira la ruleta, le toca un club y elige un jugador
 * que haya pasado por ese club (o del plantel actual, según el modo) para un puesto libre de su 4-3-3.
 * El arquero solo va al arco y nadie de campo puede atajar; un jugador fuera de su línea rinde menos y baja la química.
 * Con los dos equipos completos se juega un partido simulado: gana el que mete más goles (si empatan, penales).
 */
import { rng } from "./daily";
import { COUNTRIES } from "./meta";
import type { TPlayer } from "./tateti";

export type Era = "actuales" | "leyendas";
/** Línea: A arquero, D defensa, M medio, F delantero. */
export type Line = "A" | "D" | "M" | "F";
export interface Pick { id: string; n: string; l: string; r: number; c: string; slot: number }
export interface Cand { id: string; name: string; l: string; r: number; hint: string; known: boolean }
export interface Mejor11State {
  game: "mejor11";
  players: string[];
  status: "waiting" | "playing" | "done";
  turn: 0 | 1;
  turnAt?: string;
  era: Era;
  teams: [(Pick | null)[], (Pick | null)[]];
  /** Club que le tocó al que está jugando (null: todavía no giró). */
  club: string | null;
  spins: number;
  rerolls: [number, number];
  match?: Match;
  winner?: 0 | 1;
  rematch?: string;
  score?: [number, number];
  last?: { seat: 0 | 1; timeout?: boolean; id?: string };
  /** Contra la compu: nivel del rival (el asiento 1). */
  bot?: Level;
}
export type Level = "facil" | "normal" | "dificil";
export interface Match { goals: [number, number]; events: { min: number; side: 0 | 1; n: string }[]; pens?: [number, number]; strength: [number, number]; chem: [number, number] }

export const SLOTS: { k: string; l: Line }[] = [
  { k: "ARQ", l: "A" }, { k: "LI", l: "D" }, { k: "DFC", l: "D" }, { k: "DFC", l: "D" }, { k: "LD", l: "D" },
  { k: "MC", l: "M" }, { k: "MC", l: "M" }, { k: "MC", l: "M" }, { k: "EI", l: "F" }, { k: "DC", l: "F" }, { k: "ED", l: "F" },
];
/** Posición en la cancha (x, y en %) de cada puesto, de abajo (arco) hacia arriba. */
export const SLOT_XY: [number, number][] = [[50, 90], [14, 70], [38, 74], [62, 74], [86, 70], [24, 48], [50, 52], [76, 48], [18, 22], [50, 16], [82, 22]];
export const TURN_SECONDS = 45;
export const REROLLS = 2;
const LINE_NAME: Record<Line, string> = { A: "Arquero", D: "Defensor", M: "Mediocampista", F: "Delantero" };
export const lineName = (l: string) => l.split("").map((x) => LINE_NAME[x as Line]).filter(Boolean).join(" / ") || "Jugador de campo";

/** Clubes de la ruleta: los 50 grandes (con historia en Wikidata y plantel actual). */
export const WHEEL = ["Real Madrid", "Barcelona", "Atlético de Madrid", "Valencia", "Sevilla", "Villarreal", "Manchester United", "Manchester City", "Chelsea", "Arsenal",
  "Liverpool", "Tottenham", "Everton", "Newcastle", "Aston Villa", "Juventus", "Inter", "Milan", "Napoli", "Roma", "Lazio", "Fiorentina", "Paris Saint-Germain",
  "Olympique de Marsella", "Lyon", "Bayern Múnich", "Borussia Dortmund", "Bayer Leverkusen", "Benfica", "Porto", "Sporting CP", "Ajax", "River Plate", "Boca Juniors",
  "Racing Club", "Independiente", "San Lorenzo", "Estudiantes", "Vélez Sarsfield", "Newell's Old Boys", "Rosario Central", "Flamengo", "Palmeiras", "Santos",
  "São Paulo", "Corinthians", "Peñarol", "Nacional", "Club América", "Inter Miami"];

/** Cuánto rinde un jugador en un puesto: 1 en su línea, 0.9 en la de al lado, 0.8 lejos; null si no puede (arco). */
export function fitFactor(lines: string, slot: Line): number | null {
  const l = lines || "DMF";
  if (slot === "A") return l.includes("A") ? 1 : null;
  if (l === "A") return null;
  if (l.includes(slot)) return 1;
  const ord = "DMF";
  const d = Math.min(...l.replace("A", "").split("").map((x) => Math.abs(ord.indexOf(x) - ord.indexOf(slot))));
  return d === 1 ? 0.9 : 0.8;
}
export const openSlots = (team: (Pick | null)[]) => team.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
export const canPlace = (c: { l: string }, team: (Pick | null)[]) => openSlots(team).some((i) => fitFactor(c.l, SLOTS[i].l) !== null);
/** El mejor puesto libre para un jugador (el de su línea si hay). */
export function bestSlot(c: { l: string }, team: (Pick | null)[]): number | null {
  let best: number | null = null, bf = 0;
  for (const i of openSlots(team)) { const f = fitFactor(c.l, SLOTS[i].l); if (f !== null && f > bf) { bf = f; best = i; } }
  return best;
}

// ── Jugadores por club ────────────────────────────────────────────────────────────────────────────
type SquadRow = [string, string, number, string, number, number, number, string, string];
const POS2LINE: Record<string, Line> = { ARQ: "A", DFC: "D", LAT: "D", MC: "M", MCO: "M", EXT: "F", DC: "F" };
/** Nivel histórico a partir de la fama (cantidad de Wikipedias con artículo): ~70 un conocido, ~95 un ídolo mundial. */
export const fameRating = (fame: number) => Math.round(Math.min(97, Math.max(58, 56 + 9.2 * Math.log(Math.max(fame, 6) / 5))));

export function candidates(era: Era, club: string, tateti: TPlayer[], squads: Record<string, SquadRow[]>): Cand[] {
  if (era === "actuales") {
    return (squads[club] ?? []).map((r) => ({ id: `s:${r[7]}`, name: r[0], l: POS2LINE[r[1]] ?? "M", r: r[5], hint: `${COUNTRIES[r[3]]?.flag ?? r[3]} · ${r[1]} · ${r[2]} años`, known: r[5] >= 72 }));
  }
  return tateti.filter((p) => p.clubs.has(club)).map((p) => ({ id: p.id, name: p.name, l: p.lines ?? "", r: fameRating(p.fame), hint: `${p.hint}${p.lines ? ` · ${lineName(p.lines)}` : ""}`, known: p.fame >= 25 }));
}

// ── Turnos ────────────────────────────────────────────────────────────────────────────────────────
const now = () => new Date().toISOString();
const other = (s: 0 | 1) => (1 - s) as 0 | 1;
const used = (s: Mejor11State) => new Set(s.teams.flat().filter(Boolean).map((p) => p!.id));
const avail = (s: Mejor11State, cands: Cand[], seat: 0 | 1) => { const u = used(s); return cands.filter((c) => !u.has(c.id) && canPlace(c, s.teams[seat])); };

export function newMejor11(players: string[], era: Era, status: Mejor11State["status"], score?: [number, number], bot?: Level): Mejor11State {
  return { game: "mejor11", players, status, turn: 0, era, teams: [Array(11).fill(null), Array(11).fill(null)], club: null, spins: 0, rerolls: [REROLLS, REROLLS],
    ...(score ? { score } : {}), ...(bot ? { bot } : {}) };
}

/** Gira la ruleta: un club con al menos 3 jugadores conocidos que entren en los puestos libres. */
export function spin(s: Mejor11State, poolFor: (club: string) => Cand[], seed: number, reroll = false): Mejor11State {
  const r = rng(seed);
  const seat = s.turn;
  let club = WHEEL[Math.floor(r() * WHEEL.length)];
  for (let i = 0; i < 60; i++) {
    const c = WHEEL[Math.floor(r() * WHEEL.length)];
    if (c === s.club) continue;
    if (avail(s, poolFor(c), seat).filter((x) => x.known).length >= 3) { club = c; break; }
  }
  const rerolls: [number, number] = [...s.rerolls] as [number, number];
  if (reroll) rerolls[seat] = Math.max(0, rerolls[seat] - 1);
  return { ...s, club, spins: s.spins + 1, rerolls, turnAt: now() };
}

/** Pone al jugador elegido en un puesto y pasa el turno (o juega el partido si ya están los 22). */
export function place(s: Mejor11State, c: Cand, slot: number, seed: number): Mejor11State {
  const seat = s.turn;
  if (s.teams[seat][slot] || fitFactor(c.l, SLOTS[slot].l) === null || used(s).has(c.id)) return s;
  const teams: [(Pick | null)[], (Pick | null)[]] = [[...s.teams[0]], [...s.teams[1]]];
  teams[seat][slot] = { id: c.id, n: c.name, l: c.l, r: c.r, c: s.club ?? "", slot };
  const next: Mejor11State = { ...s, teams, club: null, last: { seat, id: c.id }, turn: other(seat), turnAt: now() };
  if (teams.every((t) => t.every(Boolean))) return finish(next, seed);
  // Si el otro ya completó (no debería pasar con turnos alternados), sigue el mismo.
  if (teams[other(seat)].every(Boolean)) next.turn = seat;
  return next;
}

/** Se le acabó el tiempo: se le asigna el peor jugador disponible del club (o de uno nuevo si no giró). */
export function autoPick(s: Mejor11State, poolFor: (club: string) => Cand[], seed: number): Mejor11State {
  const st = s.club ? s : spin(s, poolFor, seed);
  const opts = avail(st, poolFor(st.club!), st.turn).sort((a, b) => a.r - b.r);
  const c = opts[0];
  if (!c) {
    // Nadie del club entra en lo que falta: un juvenil del club en el primer puesto libre.
    const slot = openSlots(st.teams[st.turn])[0];
    return place(st, { id: `juv${seed}`, name: `Juvenil de ${st.club}`, l: SLOTS[slot].l, r: 55, hint: "", known: false }, slot, seed);
  }
  return { ...place(st, c, bestSlot(c, st.teams[st.turn])!, seed), last: { seat: st.turn, timeout: true, id: c.id } };
}

/** Elección de la compu: según el nivel, elige entre los mejores o al azar entre los conocidos. */
export function botPick(s: Mejor11State, cands: Cand[], level: Level, seed: number): { c: Cand; slot: number } | null {
  const r = rng(seed);
  const opts = avail(s, cands, s.turn).filter((c) => c.known || level === "dificil");
  if (!opts.length) return null;
  const scored = opts.map((c) => { const slot = bestSlot(c, s.teams[s.turn])!; return { c, slot, v: c.r * (fitFactor(c.l, SLOTS[slot].l) ?? 0) }; }).sort((a, b) => b.v - a.v);
  const top = level === "dificil" ? 2 : level === "normal" ? 8 : scored.length;
  const k = Math.floor(r() * Math.min(top, scored.length));
  return scored[k];
}

// ── Puntaje y partido ─────────────────────────────────────────────────────────────────────────────
export function teamValue(team: (Pick | null)[]) {
  const ps = team.filter(Boolean) as Pick[];
  let adj = 0, far = 0;
  const eff = ps.map((p) => { const f = fitFactor(p.l, SLOTS[p.slot].l) ?? 0.7; if (f === 0.9) adj++; if (f === 0.8) far++; return p.r * f; });
  const strength = eff.length ? eff.reduce((a, b) => a + b, 0) / eff.length : 0;
  const chem = Math.max(0, 100 - adj * 7 - far * 14);
  const line = (l: Line) => { const x = ps.filter((p) => SLOTS[p.slot].l === l).map((p) => p.r * (fitFactor(p.l, SLOTS[p.slot].l) ?? 0.7)); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : 50; };
  return { strength: Math.round(strength * 10) / 10, chem, att: line("F") * 0.6 + line("M") * 0.4, def: line("A") * 0.35 + line("D") * 0.45 + line("M") * 0.2 };
}

function poisson(r: () => number, lambda: number) { let k = 0, p = 1; const L = Math.exp(-lambda); do { k++; p *= r(); } while (p > L); return k - 1; }

export function simulate(teams: [(Pick | null)[], (Pick | null)[]], seed: number): Match {
  const r = rng(seed);
  const v = [teamValue(teams[0]), teamValue(teams[1])];
  // La química suma o resta: un equipo con química perfecta rinde un poco más.
  const power = (i: 0 | 1) => v[i].att + (v[i].chem - 85) / 10;
  const lam = (i: 0 | 1) => Math.min(4, Math.max(0.25, 1.35 * Math.exp((power(i) - v[1 - i].def) / 7)));
  const goals: [number, number] = [poisson(r, lam(0)), poisson(r, lam(1))];
  const events: Match["events"] = [];
  ([0, 1] as const).forEach((side) => {
    const ps = teams[side].filter(Boolean) as Pick[];
    const w = ps.map((p) => ({ p, w: (SLOTS[p.slot].l === "F" ? 3 : SLOTS[p.slot].l === "M" ? 1.4 : SLOTS[p.slot].l === "D" ? 0.3 : 0) * (p.r / 80) ** 3 }));
    const tot = w.reduce((a, b) => a + b.w, 0);
    for (let g = 0; g < goals[side]; g++) {
      let x = r() * tot; const who = w.find((y) => (x -= y.w) <= 0)?.p ?? ps[ps.length - 1];
      events.push({ min: 1 + Math.floor(r() * 90), side, n: who.n });
    }
  });
  events.sort((a, b) => a.min - b.min);
  let pens: [number, number] | undefined;
  if (goals[0] === goals[1]) {
    pens = [0, 0];
    const pr = (i: 0 | 1) => 0.72 + (v[i].strength - v[1 - i].strength) / 200;
    for (let k = 0; k < 5 || pens[0] === pens[1]; k++) { if (r() < pr(0)) pens[0]++; if (r() < pr(1)) pens[1]++; if (k > 15) { pens[r() < 0.5 ? 0 : 1]++; break; } }
  }
  return { goals, events, pens, strength: [v[0].strength, v[1].strength], chem: [v[0].chem, v[1].chem] };
}

function finish(s: Mejor11State, seed: number): Mejor11State {
  const match = simulate(s.teams, seed);
  const a = match.pens ? match.pens[0] : match.goals[0], b = match.pens ? match.pens[1] : match.goals[1];
  const winner: 0 | 1 = a > b ? 0 : 1;
  const score = s.score ? ([...s.score] as [number, number]) : undefined;
  if (score) score[winner]++;
  return { ...s, status: "done", match, winner, ...(score ? { score } : {}) };
}

/** 11 del día: la ruleta ya viene girada (11 clubes iguales para todos) y se juega solo, contra el puntaje. */
export function dailyClubs(day: number): string[] {
  const r = rng(day * 7919 + 11);
  const out: string[] = [];
  while (out.length < 11) { const c = WHEEL[Math.floor(r() * WHEEL.length)]; if (!out.includes(c)) out.push(c); }
  return out;
}
