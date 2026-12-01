/**
 * Mentiroso futbolero (1 contra 1): sale una consigna ("Argentinos que jugaron en el Real Madrid") y se apuesta
 * por turnos cuántos jugadores puede nombrar cada uno. El que no le cree al otro dice "¡Mentiroso!" y el último
 * que apostó tiene que nombrarlos, uno por uno. Si llega, gana la ronda; si se rinde o se le acaba el tiempo,
 * la gana el otro. Gana el partido el primero que llega a 3 rondas.
 * Usa la base del tateti (16.700 jugadores de Wikidata que pasaron por 50 clubes grandes).
 */
import { rng } from "./daily";
import { COUNTRIES } from "./meta";
import { clubName } from "../clubs";
import type { TPlayer } from "./tateti";

export type Diff = "facil" | "media" | "dificil" | "mezcla";
export type Cat = { kind: "club"; a: string } | { kind: "clubnat"; a: string; n: string } | { kind: "club2"; a: string; b: string };
export interface Round {
  cat: Cat;
  /** Respuestas válidas en la base (tope de apuesta) y cuántas son de jugadores conocidos. */
  total: number;
  known: number;
  bids: { seat: 0 | 1; n: number }[];
  phase: "bid" | "prove" | "end";
  /** Quién tiene que actuar ahora (apostar/llamar o nombrar). */
  actor: 0 | 1;
  prover?: 0 | 1;
  need?: number;
  named: { id: string; n: string; ok: boolean }[];
  winner?: 0 | 1;
  reason?: "cumplio" | "rindio" | "tiempo" | "mentira";
}
export interface MentirosoState {
  game: "mentiroso";
  players: string[];
  status: "waiting" | "playing" | "done";
  turn: 0 | 1;
  turnAt?: string;
  diff: Diff;
  wins: [number, number];
  starter: 0 | 1;
  round: Round | null;
  history: { cat: Cat; winner: 0 | 1 }[];
  winner?: 0 | 1;
  rematch?: string;
  score?: [number, number];
  last?: { seat: 0 | 1; timeout?: boolean };
  /** Contra la compu (la compu es el asiento 1). */
  bot?: "facil" | "normal" | "dificil";
}

export const TARGET = 3;
export const BID_SECONDS = 30;
export const NAME_SECONDS = 25;
const KNOWN = 25;

const CLUBS_EASY = ["Real Madrid", "Barcelona", "Atlético de Madrid", "Manchester United", "Manchester City", "Chelsea", "Arsenal", "Liverpool", "Juventus", "Inter", "Milan",
  "Napoli", "Roma", "Paris Saint-Germain", "Bayern Múnich", "Borussia Dortmund", "Benfica", "Porto", "River Plate", "Boca Juniors", "Valencia", "Sevilla", "Tottenham"];
const NATS = ["ARG", "BRA", "URU", "FRA", "ESP", "ITA", "ENG", "POR", "NED", "GER", "COL", "BEL", "CHI", "PAR", "MEX"];
const GENT: Record<string, string> = { ARG: "Argentinos", BRA: "Brasileños", URU: "Uruguayos", FRA: "Franceses", ESP: "Españoles", ITA: "Italianos", ENG: "Ingleses", POR: "Portugueses",
  NED: "Neerlandeses", GER: "Alemanes", COL: "Colombianos", BEL: "Belgas", CHI: "Chilenos", PAR: "Paraguayos", MEX: "Mexicanos" };

export function catLabel(c: Cat): string {
  if (c.kind === "club") return `Jugaron en ${clubName(c.a)}`;
  if (c.kind === "clubnat") return `${GENT[c.n] ?? COUNTRIES[c.n]?.name ?? c.n} que jugaron en ${clubName(c.a)}`;
  return `Jugaron en ${clubName(c.a)} y en ${clubName(c.b)}`;
}
export const fitsCat = (p: TPlayer, c: Cat) =>
  p.clubs.has(c.a) && (c.kind === "club" || (c.kind === "clubnat" ? p.nats.includes(c.n) : p.clubs.has(c.b)));

/** Rangos de jugadores conocidos que cumplen, por dificultad. */
const RANGE: Record<Exclude<Diff, "mezcla">, [number, number]> = { facil: [30, 400], media: [14, 30], dificil: [8, 14] };

/** Elige una consigna jugable de la dificultad pedida (con al menos 8 respuestas conocidas). */
export function pickCat(pool: TPlayer[], diff: Diff, seed: number, avoid: Cat[] = []): { cat: Cat; total: number; known: number } {
  const r = rng(seed);
  const d: Exclude<Diff, "mezcla"> = diff === "mezcla" ? (["facil", "media", "dificil"] as const)[Math.floor(r() * 3)] : diff;
  const [lo, hi] = RANGE[d];
  const clubsAll = [...new Set(pool.flatMap((p) => [...p.clubs]))];
  const same = (x: Cat, y: Cat) => JSON.stringify(x) === JSON.stringify(y);
  let best: { cat: Cat; total: number; known: number } | null = null;
  for (let i = 0; i < 300; i++) {
    const roll = r();
    const a = (d === "facil" ? CLUBS_EASY : clubsAll)[Math.floor(r() * (d === "facil" ? CLUBS_EASY.length : clubsAll.length))];
    let cat: Cat;
    if (roll < 0.15 && d === "dificil") cat = { kind: "club", a };
    else if (roll < 0.6) cat = { kind: "clubnat", a, n: NATS[Math.floor(r() * NATS.length)] };
    else { const b = clubsAll[Math.floor(r() * clubsAll.length)]; if (b === a) continue; cat = { kind: "club2", a, b }; }
    if (avoid.some((x) => same(x, cat))) continue;
    const fit = pool.filter((p) => fitsCat(p, cat));
    const known = fit.filter((p) => p.fame >= KNOWN).length;
    if (known >= lo && known < hi) return { cat, total: fit.length, known };
    if (known >= 8 && (!best || Math.abs(known - lo) < Math.abs(best.known - lo))) best = { cat, total: fit.length, known };
  }
  return best ?? { cat: { kind: "clubnat", a: "Real Madrid", n: "ARG" }, total: 0, known: 0 };
}

export function newRound(pool: TPlayer[], s: Pick<MentirosoState, "diff" | "history" | "starter">, seed: number): Round {
  const { cat, total, known } = pickCat(pool, s.diff, seed, s.history.map((h) => h.cat));
  return { cat, total, known, bids: [], phase: "bid", actor: s.starter, named: [] };
}

export function newMentiroso(pool: TPlayer[], players: string[], diff: Diff, status: MentirosoState["status"], seed: number, score?: [number, number]): MentirosoState {
  const base = { diff, history: [], starter: 0 as const };
  return { game: "mentiroso", players, status, turn: 0, diff, wins: [0, 0], starter: 0, round: newRound(pool, base, seed), history: [], ...(score ? { score } : {}) };
}

const now = () => new Date().toISOString();
const other = (s: 0 | 1) => (1 - s) as 0 | 1;
export const currentBid = (r: Round) => r.bids[r.bids.length - 1]?.n ?? 0;

/** Termina la ronda y, si alguien llegó a 3, el partido. */
function endRound(s: MentirosoState, winner: 0 | 1, reason: Round["reason"]): MentirosoState {
  const r = s.round!;
  const wins: [number, number] = [...s.wins] as [number, number]; wins[winner]++;
  const history = [...s.history, { cat: r.cat, winner }];
  const done = wins[winner] >= TARGET;
  const score: [number, number] | undefined = done ? ([...(s.score ?? [0, 0])] as [number, number]) : s.score;
  if (done && score) score[winner]++;
  // Al terminar la ronda, el turno pasa a quien arranca la siguiente (él toca "Siguiente ronda").
  const starter = other(s.starter);
  return { ...s, wins, history, round: { ...r, phase: "end", winner, reason }, starter, turn: done ? s.turn : starter, turnAt: now(),
    ...(done ? { status: "done" as const, winner, ...(score ? { score } : {}) } : {}) };
}

export function bid(s: MentirosoState, n: number): MentirosoState {
  const r = s.round!;
  const max = Math.max(1, r.total);
  const v = Math.min(max, Math.max(currentBid(r) + 1, n));
  const actor = other(r.actor);
  return { ...s, round: { ...r, bids: [...r.bids, { seat: r.actor, n: v }], actor }, turn: actor, turnAt: now() };
}
export function callLiar(s: MentirosoState): MentirosoState {
  const r = s.round!;
  const last = r.bids[r.bids.length - 1];
  if (!last) return s;
  return { ...s, round: { ...r, phase: "prove", prover: last.seat, need: last.n, actor: last.seat }, turn: last.seat, turnAt: now() };
}
export function name(s: MentirosoState, p: TPlayer): MentirosoState {
  const r = s.round!;
  if (r.named.some((x) => x.id === p.id)) return s;
  const ok = fitsCat(p, r.cat);
  const named = [...r.named, { id: p.id, n: p.name, ok }];
  const next = { ...s, round: { ...r, named }, turnAt: now() };
  if (named.filter((x) => x.ok).length >= (r.need ?? 0)) return endRound(next, r.prover!, "cumplio");
  return next;
}
export const surrender = (s: MentirosoState) => endRound(s, other(s.round!.prover!), "rindio");
/** Se le acabó el tiempo a quien tenía que actuar: pierde la ronda. */
export const timeoutLoss = (s: MentirosoState) => endRound(s, other(s.round!.actor), "tiempo");
export function nextRound(pool: TPlayer[], s: MentirosoState, seed: number): MentirosoState {
  return { ...s, round: newRound(pool, s, seed), turn: s.starter, turnAt: now() };
}

/** Cuántos jugadores "sabe" la compu para esta consigna (los más famosos primero). */
const BOT_KNOW = { facil: 0.25, normal: 0.45, dificil: 0.7 } as const;
export function botKnows(pool: TPlayer[], r: Round, level: keyof typeof BOT_KNOW): TPlayer[] {
  const fit = pool.filter((p) => fitsCat(p, r.cat) && p.fame >= KNOWN).sort((a, b) => b.fame - a.fame);
  return fit.slice(0, Math.max(2, Math.round(fit.length * BOT_KNOW[level])));
}
/** Una acción de la compu (apostar, cantar ¡Mentiroso!, nombrar uno, rendirse o arrancar la ronda). null si no le toca. */
export function botStep(pool: TPlayer[], s: MentirosoState, seed: number): MentirosoState | null {
  const r = s.round;
  if (!s.bot || !r || s.status !== "playing") return null;
  const rnd = rng(seed);
  if (r.phase === "end") return s.turn === 1 ? nextRound(pool, s, seed) : null;
  if (r.actor !== 1) return null;
  const know = botKnows(pool, r, s.bot);
  const k = know.length;
  if (r.phase === "bid") {
    const cur = currentBid(r);
    if (cur === 0) return bid(s, Math.max(2, Math.round(k * (0.4 + rnd() * 0.3))));
    // Sospecha si la apuesta supera lo que sabe (con un poco de bluff y de duda).
    if (cur >= k + (rnd() < 0.3 ? 1 : 0)) return callLiar(s);
    const step = k - cur > 5 && rnd() < 0.5 ? 2 : 1;
    return bid(s, cur + step);
  }
  // Tiene que nombrar: dice el siguiente que sabe; si no le quedan, se rinde.
  const said = new Set(r.named.map((x) => x.id));
  const next = know.find((p) => !said.has(p.id));
  return next ? name(s, next) : surrender(s);
}
