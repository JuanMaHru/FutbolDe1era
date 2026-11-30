/**
 * Modo DT: dirigís un club con su plantel real. El calendario (ligas, copas, torneos continentales,
 * ascensos y descensos) es el mismo motor de la carrera de jugador; acá se suma el plantel, la táctica,
 * el partido minuto a minuto, la directiva y la hinchada.
 *
 * Dos ritmos, cambiables en cualquier momento:
 *  - Express: dirigís solo los partidos clave, con 2-3 decisiones por partido. El resto se simula.
 *  - Completo: dirigís todos, con formación, once, cambios y estilo durante el partido.
 */
import {
  applyOne, endSeason, needsPens, newCareer, nextFixture, standings, placeIn, annualPlace, startNextSeason, currentYear,
  type CareerState, type Fixture, type MatchResult, TALENTS,
} from "../career/engine";
import { CLUBS_W, LEAGUES, NATIONS, clubInfo, clubsInLeague, isDerby, leagueOf, strengthOf, INTL_CLUBS } from "../career/world";
import { buildSquads, evolveYear, genericSquad, teamRating, type Pos, type SquadPlayer, type Squads } from "../world/squads";
import { applyMoves, clubBudget, expireContracts, initialContract, seasonIncome } from "./market";
import { nationalRival, nationalTournament } from "../career/world";

export type Formation = "4-3-3" | "4-4-2" | "4-2-3-1" | "3-5-2" | "5-3-2";
export type Style = "ataque" | "equilibrio" | "defensa";
export const FORMATIONS: Record<Formation, Pos[]> = {
  "4-3-3": ["ARQ", "LAT", "DFC", "DFC", "LAT", "MC", "MC", "MCO", "EXT", "DC", "EXT"],
  "4-4-2": ["ARQ", "LAT", "DFC", "DFC", "LAT", "EXT", "MC", "MC", "EXT", "DC", "DC"],
  "4-2-3-1": ["ARQ", "LAT", "DFC", "DFC", "LAT", "MC", "MC", "EXT", "MCO", "EXT", "DC"],
  "3-5-2": ["ARQ", "DFC", "DFC", "DFC", "LAT", "MC", "MCO", "MC", "LAT", "DC", "DC"],
  "5-3-2": ["ARQ", "LAT", "DFC", "DFC", "DFC", "LAT", "MC", "MCO", "MC", "DC", "DC"],
};
/** Lo que aporta cada formación: ataque y defensa (multiplicadores de goles a favor / en contra). */
export const FORMATION_FX: Record<Formation, [number, number]> = {
  "4-3-3": [1.06, 1.03], "4-4-2": [1, 0.98], "4-2-3-1": [1.02, 0.97], "3-5-2": [1.04, 1.04], "5-3-2": [0.9, 0.88],
};
export const STYLE_FX: Record<Style, [number, number]> = { ataque: [1.22, 1.18], equilibrio: [1, 1], defensa: [0.78, 0.74] };
export const STYLE_LABEL: Record<Style, string> = { ataque: "🔥 Al ataque", equilibrio: "⚖️ Equilibrado", defensa: "🧱 Bien cerrado" };

export interface DTPlayer extends SquadPlayer {
  /** Estado físico 0-100. */
  fit?: number;
  /** Partidos que le faltan por lesión. */
  inj?: number;
  /** Años de contrato que le quedan. */
  contract?: number;
}
export interface DTSeason {
  year: number; club: string; league: string; place: number; size: number; cup: string; intl?: string;
  titles: string[]; top?: [string, number]; board: number; record: [number, number, number];
}
export interface NatGame { stage: string; rival: string; gf: number; ga: number; pens?: [number, number]; scorers: string[] }
export interface NatCup { name: string; code: string; stages: string[]; games: NatGame[]; alive: boolean; done: boolean; won?: boolean }
export interface LastMatch { comp: string; stage: string; rival: string; home: boolean; gf: number; ga: number; pens?: [number, number]; scorers: string[]; board: number; text: string }

export interface DTState {
  v: 1;
  name: string; nat: string; seed: number;
  cal: CareerState;
  squad: DTPlayer[];
  formation: Formation; style: Style;
  /** Once elegido a mano (ids por puesto de la formación). Sin definir = automático. */
  lineup?: string[];
  playAll?: boolean;
  board: number; fans: number; prestige: number;
  /** Estadísticas de la temporada por jugador: [partidos, goles, asistencias]. */
  pstats: Record<string, [number, number, number]>;
  record: [number, number, number];
  totals: [number, number, number];
  history: DTSeason[];
  trophies: string[];
  news: string[];
  phase: "hub" | "season-end" | "fired";
  offers?: string[];
  last?: LastMatch;
  /** Partidos simulados desde el último dirigido (líneas "G|comp|rival|2-1"). */
  autoLog: string[];
  firedFrom?: string;
  /** Año del último festejo de liga ya mostrado. */
  liftSeen?: number;
  /** Partido en curso (para seguirlo si salís de la página) y festejo de copa que falta mostrar. */
  liveMatch?: { m: Live; base: DTState };
  pendingLift?: string;
  /** Mercado: presupuesto (millones de euros), pases hechos (id → club) y llegadas a otros clubes. */
  budget?: number;
  moves?: Record<string, string>;
  arrivals?: Record<string, SquadPlayer[]>;
  /** Selección que dirigís además del club (código de país), la oferta pendiente y el torneo en curso. */
  national?: string;
  natOffer?: string;
  natCup?: NatCup;
  /** Objetivo de la directiva para esta temporada (se fija al empezarla). */
  goal?: { place: number; label: string; size: number };
}

// ---------------------------------------------------------------- utilidades
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const won = (r: { gf: number; ga: number; pens?: [number, number] }) => r.gf > r.ga || (!!r.pens && r.pens[0] > r.pens[1]);
export const myClub = (s: DTState) => s.cal.club;
export const dtYear = (s: DTState) => currentYear(s.cal);
export const surname = (n: string) => { const p = n.split(" "); return p.length > 1 ? p.slice(1).join(" ") : n; };

// ---------------------------------------------------------------- planteles del mundo (en memoria, deterministas)
const WORLD = new Map<string, Squads>();
/** Planteles de todos los clubes en la temporada `season` (1 = la primera). */
export function worldSquads(seed: number, season: number): Squads {
  const key = `${seed}:${season}`;
  const hit = WORLD.get(key);
  if (hit) return hit;
  let w = season <= 1 ? buildSquads(seed) : evolveYear(worldSquads(seed, season - 1), seed + season - 1).squads;
  if (WORLD.size > 6) WORLD.clear();
  WORLD.set(key, w);
  return w;
}
/** Plantel del rival (base real si es del mundo; generado si es un club o selección de afuera). */
export function rivalSquad(s: DTState, rival: string): SquadPlayer[] {
  const w = worldSquads(s.seed, s.cal.season)[rival];
  if (w) return applyMoves(s, rival, w);
  const nat = Object.entries(NATIONS).find(([, n]) => n.team === rival);
  const intl = INTL_CLUBS.find((c) => c.name === rival);
  const country = nat ? nat[0] : intl ? ({ CONMEBOL: "BRA", UEFA: "ESP", CONCACAF: "MEX", AFC: "KSA" } as Record<string, string>)[intl.continent] ?? "ARG" : "ARG";
  return genericSquad(rival, country, strengthOf(rival), s.seed);
}
/** Nivel real de un rival en la misma escala que tu once. */
export function rivalPower(s: DTState, rival: string): number {
  // Los rivales también rotan y se cansan: rinden apenas por debajo de su mejor once.
  return teamRating(rivalSquad(s, rival)) * 0.975;
}

// ---------------------------------------------------------------- once y poder del equipo
const SAME_LINE: Record<Pos, Pos[]> = { ARQ: [], DFC: ["LAT"], LAT: ["DFC", "EXT"], MC: ["MCO"], MCO: ["MC", "EXT"], EXT: ["DC", "MCO"], DC: ["EXT"] };
/** Qué tan cómodo está un jugador en un puesto (1 = el suyo). */
export function posFit(p: Pos, slot: Pos): number {
  if (p === slot) return 1;
  if (p === "ARQ" || slot === "ARQ") return 0.35;
  return SAME_LINE[p].includes(slot) ? 0.92 : 0.78;
}
export const available = (p: DTPlayer) => !(p.inj && p.inj > 0);
const eff = (p: DTPlayer, slot: Pos) => p.ovr * posFit(p.pos, slot) * (0.9 + 0.1 * ((p.fit ?? 100) / 100));

/** Once automático: el mejor disponible para cada puesto, cuidando a los cansados. */
export function autoLineup(squad: DTPlayer[], formation: Formation): string[] {
  const slots = FORMATIONS[formation];
  const used = new Set<string>();
  const out: string[] = new Array(slots.length).fill("");
  // Primero los puestos más específicos (arquero, centrales) para no gastar jugadores.
  const order = slots.map((p, i) => [p, i] as const).sort((a, b) => (a[0] === "ARQ" ? -1 : b[0] === "ARQ" ? 1 : 0));
  for (const [slot, i] of order) {
    const best = squad.filter((p) => available(p) && !used.has(p.id)).sort((a, b) => eff(b, slot) - eff(a, slot))[0];
    if (best) { out[i] = best.id; used.add(best.id); }
  }
  return out;
}
/** El once que va a jugar: el elegido a mano (corrigiendo lesionados) o el automático. */
export function currentLineup(s: DTState): string[] {
  if (!s.playAll || !s.lineup || s.lineup.length !== FORMATIONS[s.formation].length) return autoLineup(s.squad, s.formation);
  const byId = new Map(s.squad.map((p) => [p.id, p]));
  const auto = autoLineup(s.squad.filter((p) => !s.lineup!.includes(p.id) || !available(p)), s.formation);
  const used = new Set<string>();
  return s.lineup.map((id, i) => {
    const p = byId.get(id);
    if (p && available(p) && !used.has(id)) { used.add(id); return id; }
    const alt = auto.find((x, j) => j === i && x && !used.has(x)) ?? auto.find((x) => x && !used.has(x)) ?? "";
    used.add(alt);
    return alt;
  });
}
/** Poder del once (promedio efectivo de cada jugador en su puesto). */
export function xiPower(squad: DTPlayer[], ids: string[], formation: Formation, minute = 0, fresh: Set<string> = new Set()): number {
  const slots = FORMATIONS[formation];
  const byId = new Map(squad.map((p) => [p.id, p]));
  let sum = 0;
  ids.forEach((id, i) => {
    const p = byId.get(id);
    if (!p) { sum += 30; return; }
    // El cansancio pesa en el segundo tiempo; los que entraron frescos no lo sienten.
    const tired = fresh.has(id) ? 0 : Math.max(0, minute - 55) * (110 - (p.fit ?? 100)) / 2200;
    sum += eff(p, slots[i]) - tired;
  });
  return sum / slots.length;
}

// ---------------------------------------------------------------- creación
export function newDT(input: { name: string; nat: string; club: string; playAll: boolean }, seed = Math.floor(Math.random() * 2 ** 31)): DTState {
  const r = rng(seed);
  const cal = newCareer({ name: input.name, nick: "", nationality: "DT", position: "MC", archetype: "", foot: "derecho", number: 0, age: 20, club: input.club, repBonus: 0, talent: TALENTS[0].id }, r);
  cal.phase = "match"; cal.pendingEvent = undefined; cal.ovr = 0; cal.log = [];
  const squad = (worldSquads(seed, 1)[input.club] ?? []).map((p) => ({ ...p, fit: 100, contract: initialContract(p.id) }));
  const s: DTState = {
    v: 1, name: input.name.trim() || "DT sin nombre", nat: input.nat, seed, cal, squad, formation: "4-3-3", style: "equilibrio", playAll: input.playAll || undefined,
    board: 60, fans: 55, prestige: 15, pstats: {}, record: [0, 0, 0], totals: [0, 0, 0], history: [], trophies: [], news: [`✍️ Firmaste como DT de ${input.club}. La directiva espera: ${expectation(cal).label.toLowerCase()}.`],
    phase: "hub", autoLog: [], goal: expectation(cal), budget: clubBudget(input.club),
  };
  s.formation = bestFormation(s.squad);
  return advance(s, r);
}

/** La formación que mejor le queda al plantel. */
export function bestFormation(squad: DTPlayer[]): Formation {
  return (Object.keys(FORMATIONS) as Formation[]).map((f) => [f, xiPower(squad, autoLineup(squad, f), f) * FORMATION_FX[f][0] / FORMATION_FX[f][1]] as const).sort((a, b) => b[1] - a[1])[0][0];
}

/** Qué espera la directiva: según el nivel del club dentro de su liga. */
export function expectation(cal: CareerState): { place: number; label: string; size: number } {
  const lg = leagueOf(cal.club, cal.leagueOverride);
  const list = clubsInLeague(lg.id, cal.leagueOverride).sort((a, b) => b.strength - a.strength);
  const rank = Math.max(1, list.findIndex((c) => c.name === cal.club) + 1);
  const size = list.length;
  const label = rank <= 2 ? "Salir campeón" : lg.promote && rank <= 5 ? "Pelear el ascenso" : rank <= Math.max(4, lg.top[0] || 4) ? "Clasificar a la copa internacional" : rank <= size * 0.6 ? "Terminar en la mitad de arriba" : "Salvarse del descenso";
  return { place: rank, label, size };
}

// ---------------------------------------------------------------- el partido
export interface MatchEvent { min: number; us: boolean; kind: "goal" | "chance" | "card" | "inj" | "sub" | "talk" | "save"; text: string; who?: string }
export interface Live {
  idx: number; fx: Fixture; rival: string; home: boolean;
  min: number; gf: number; ga: number;
  xi: string[]; subsLeft: number; fresh: string[]; out: string[];
  style: Style; formation: Formation; morale: number;
  rivalPow: number; rivalStyle: Style;
  events: MatchEvent[];
  /** Decisión pendiente (Express): entretiempo, cambio o final caliente. */
  ask?: "ht" | "sub" | "late";
  asked: string[];
  pens?: [number, number];
  done: boolean;
  /** Para los resultados reproducibles de la simulación. */
  seed: number;
}

export function interactive(s: DTState, fx: Fixture) {
  return !!s.playAll || fx.key || fx.final || fx.kind === "national";
}

export function startLive(s: DTState, rand: () => number): Live | null {
  const nx = nextFixture(s.cal);
  if (!nx) return null;
  const rp = rivalPower(s, nx.fx.rival);
  const mine = xiPower(s.squad, currentLineup(s), s.formation);
  return {
    idx: nx.idx, fx: nx.fx, rival: nx.fx.rival, home: nx.fx.home, min: 0, gf: 0, ga: 0,
    xi: currentLineup(s), subsLeft: 5, fresh: [], out: [], style: s.style, formation: s.formation, morale: 0,
    rivalPow: rp, rivalStyle: rp > mine + 4 ? "ataque" : rp < mine - 4 ? "defensa" : "equilibrio",
    events: [], asked: [], done: false, seed: Math.floor(rand() * 2 ** 31),
  };
}

const SCORE_W: Record<Pos, number> = { ARQ: 0, DFC: 0.55, LAT: 0.7, MC: 1.5, MCO: 3, EXT: 3.4, DC: 5.2 };
const ASSIST_W: Record<Pos, number> = { ARQ: 0.05, DFC: 0.4, LAT: 1.4, MC: 1.8, MCO: 3.2, EXT: 3, DC: 1.4 };
function weighted<T extends { pos: Pos; ovr: number }>(list: T[], w: Record<Pos, number>, r: () => number, not?: T): T | undefined {
  const c = list.filter((p) => p !== not);
  const tot = c.reduce((a, p) => a + w[p.pos] * (p.ovr / 70) ** 2, 0);
  let x = r() * tot;
  for (const p of c) { x -= w[p.pos] * (p.ovr / 70) ** 2; if (x <= 0) return p; }
  return c[0];
}

/** Goles esperados por partido de cada lado con el estado actual. */
export function rates(s: DTState, m: Live): [number, number] {
  const P = xiPower(s.squad, m.xi, m.formation, m.min, new Set(m.fresh));
  const d = (P - m.rivalPow) * 0.05;
  const [fa, fd] = FORMATION_FX[m.formation];
  const [sa, sd] = STYLE_FX[m.style];
  const [ra, rd] = STYLE_FX[m.rivalStyle];
  const home = m.home ? 0.18 : -0.05;
  const red = (us: boolean) => m.events.filter((e) => e.kind === "card" && e.us === us && e.text.startsWith("🟥")).length;
  const us = (1.3 + d + home + m.morale * 0.25) * fa * sa * rd * (1 - 0.18 * red(true)) * (1 + 0.12 * red(false));
  const them = (1.2 - d - home * 0.6 - m.morale * 0.1) * fd * sd * ra * (1 - 0.18 * red(false)) * (1 + 0.15 * red(true));
  return [Math.max(0.15, us), Math.max(0.12, them)];
}

const GOAL_TXT = ["definió cruzado", "la clavó al ángulo", "empujó la pelota en el área chica", "cabeceó solo", "metió un zurdazo desde afuera", "picó la pelota ante la salida del arquero", "la mandó a guardar de volea"];

/** Avanza un minuto del partido. */
export function tick(s: DTState, m0: Live, rand: () => number): Live {
  let m: Live = { ...m0, events: [...m0.events], xi: [...m0.xi] };
  if (m.done || m.ask) return m;
  m.min++;
  const [us, them] = rates(s, m);
  const byId = new Map(s.squad.map((p) => [p.id, p]));
  const onPitch = m.xi.map((id) => byId.get(id)).filter(Boolean) as DTPlayer[];
  const rsq = rivalSquad(s, m.rival).slice(0, 14);
  const x = rand();
  if (x < us / 90) {
    m.gf++;
    const sc = weighted(onPitch, SCORE_W, rand);
    const as = rand() < 0.7 ? weighted(onPitch, ASSIST_W, rand, sc) : undefined;
    m.events.push({ min: m.min, us: true, kind: "goal", who: sc?.id, text: `⚽ ¡Gol! ${sc ? surname(sc.name) : "Tu equipo"} ${pick(GOAL_TXT, rand)}${as ? ` tras el pase de ${surname(as.name)}` : ""}.` });
    if (as) m.events[m.events.length - 1].text += `|a:${as.id}`;
  } else if (x < us / 90 + them / 90) {
    m.ga++;
    const sc = weighted(rsq, SCORE_W, rand);
    m.events.push({ min: m.min, us: false, kind: "goal", text: `😖 Gol de ${m.rival}: ${sc ? surname(sc.name) : "su delantero"} ${pick(GOAL_TXT, rand)}.` });
  } else if (rand() < 0.035) {
    const usSide = rand() < us / (us + them);
    const who = usSide ? weighted(onPitch, SCORE_W, rand) : weighted(rsq, SCORE_W, rand);
    const kp = usSide ? rsq.find((p) => p.pos === "ARQ") : onPitch.find((p) => p.pos === "ARQ");
    m.events.push({ min: m.min, us: usSide, kind: rand() < 0.5 ? "save" : "chance", text: usSide ? `😱 ¡Casi! ${who ? surname(who.name) : "Tu equipo"} ${rand() < 0.5 ? "la tiró apenas afuera" : `se la sacó ${kp ? surname(kp.name) : "el arquero"}`}.` : `🧤 ${kp ? surname(kp.name) : "Tu arquero"} le tapó un mano a mano a ${who ? surname(who.name) : "su delantero"}.` });
  } else if (rand() < 0.018) {
    const usSide = rand() < 0.5;
    const who = usSide ? pick(onPitch.filter((p) => p.pos !== "ARQ"), rand) : pick(rsq.filter((p) => p.pos !== "ARQ"), rand);
    const red = rand() < 0.07;
    m.events.push({ min: m.min, us: usSide, kind: "card", who: usSide ? who?.id : undefined, text: `${red ? "🟥 Roja" : "🟨 Amarilla"} para ${who ? surname(who.name) : "un jugador"}${usSide ? "" : ` (${m.rival})`}.` });
    if (red && usSide && who) m.xi = m.xi.map((id) => (id === who.id ? "" : id));
  } else if (rand() < 0.0035) {
    const who = pick(onPitch.filter((p) => !m.fresh.includes(p.id)), rand);
    if (who) m.events.push({ min: m.min, us: true, kind: "inj", who: who.id, text: `🩹 ${surname(who.name)} se tocó el muslo y pide el cambio.` });
  }
  // Decisiones de Express: entretiempo, el cambio de los 65' y el final caliente.
  if (!s.playAll) {
    if (m.min === 45 && !m.asked.includes("ht")) { m.ask = "ht"; m.asked.push("ht"); }
    else if (m.min === 65 && !m.asked.includes("sub")) { m.ask = "sub"; m.asked.push("sub"); }
    else if (m.min === 82 && Math.abs(m.gf - m.ga) <= 1 && !m.asked.includes("late")) { m.ask = "late"; m.asked.push("late"); }
  } else if (m.min === 45 && !m.asked.includes("ht")) { m.ask = "ht"; m.asked.push("ht"); }
  // Lesión: entra el mejor del banco para ese puesto (en Completo después podés cambiarlo).
  const injured = m.events.find((e) => e.kind === "inj" && e.min === m.min);
  if (injured?.who && m.xi.includes(injured.who)) m = autoSub(s, m, injured.who, "same");
  if (m.min >= 90) m.done = true;
  return m;
}

/** Hace un cambio: sale `outId`, entra el mejor del banco para ese puesto (o el pedido). */
export function substitute(s: DTState, m: Live, outId: string, inId: string): Live {
  if (m.subsLeft <= 0) return m;
  const i = m.xi.indexOf(outId);
  if (i < 0) return m;
  const xi = [...m.xi]; xi[i] = inId;
  const pIn = s.squad.find((p) => p.id === inId), pOut = s.squad.find((p) => p.id === outId);
  return { ...m, xi, subsLeft: m.subsLeft - 1, fresh: [...m.fresh, inId], out: [...m.out, outId], events: [...m.events, { min: m.min, us: true, kind: "sub", text: `🔁 Entra ${pIn ? surname(pIn.name) : "?"}, sale ${pOut ? surname(pOut.name) : "?"}.` }] };
}
export function bench(s: DTState, m: Live): DTPlayer[] {
  return s.squad.filter((p) => !m.xi.includes(p.id) && !m.out.includes(p.id) && available(p) && !redCarded(m, p.id));
}
const redCarded = (m: Live, id: string) => m.events.some((e) => e.kind === "card" && e.who === id && e.text.startsWith("🟥"));
/** Cambio automático: "same" = mismo puesto, "attack" = un delantero más, "defend" = un defensor más. */
export function autoSub(s: DTState, m: Live, outId: string, kind: "same" | "attack" | "defend"): Live {
  const slots = FORMATIONS[m.formation];
  const i = m.xi.indexOf(outId);
  const slot = slots[i] ?? "MC";
  const want: Pos[] = kind === "attack" ? ["DC", "EXT", "MCO"] : kind === "defend" ? ["DFC", "LAT", "MC"] : [slot];
  const b = bench(s, m).sort((a, c) => (want.includes(c.pos) ? 10 : 0) + c.ovr * posFit(c.pos, slot) - ((want.includes(a.pos) ? 10 : 0) + a.ovr * posFit(a.pos, slot)))[0];
  return b ? substitute(s, m, outId, b.id) : m;
}
/** El más cansado (o el de peor rendimiento) del once, sin contar al arquero. */
export function tiredest(s: DTState, m: Live, pos?: Pos[]): string | undefined {
  const byId = new Map(s.squad.map((p) => [p.id, p]));
  return m.xi.filter((id) => id && !m.fresh.includes(id) && byId.get(id)?.pos !== "ARQ" && (!pos || pos.includes(byId.get(id)!.pos)))
    .sort((a, b) => (byId.get(a)!.fit ?? 100) - (byId.get(b)!.fit ?? 100) || byId.get(a)!.ovr - byId.get(b)!.ovr)[0];
}

/** Opciones de cada decisión de Express. */
export const ASK: Record<NonNullable<Live["ask"]>, { title: string; options: [string, string][] }> = {
  ht: { title: "Entretiempo: ¿qué les decís en el vestuario?", options: [["fire", "🔥 Los arengo fuerte"], ["tactic", "🧠 Corrijo lo táctico"], ["calm", "😌 Les pido tranquilidad"]] },
  sub: { title: "Minuto 65: ¿movés el banco?", options: [["attack", "⚡ Meto un delantero más"], ["fresh", "🔋 Cambio a los cansados"], ["defend", "🧱 Meto un defensor y cierro"]] },
  late: { title: "Minuto 82, partido caliente: ¿cómo lo cerrás?", options: [["all", "🚀 Vamos con todo"], ["keep", "⏳ Lo aguantamos así"]] },
};
export function answer(s: DTState, m0: Live, choice: string, rand: () => number): Live {
  let m: Live = { ...m0, ask: undefined, events: [...m0.events] };
  const diff = m.gf - m.ga;
  const say = (text: string) => m.events.push({ min: m.min, us: true, kind: "talk", text });
  switch (choice) {
    case "fire": m.morale += diff < 0 ? 0.5 : diff === 0 ? 0.25 : -0.1; say(diff < 0 ? "🔥 Pateaste un termo en el vestuario. Salieron a comerse la cancha." : diff > 0 ? "🔥 La arenga los aceleró de más: salieron desordenados." : "🔥 Los arengaste y salieron con otra cara."); break;
    case "tactic": m.morale += 0.15; m.rivalStyle = m.rivalStyle === "ataque" ? "equilibrio" : m.rivalStyle; say("🧠 Pizarrón en mano, ajustaste las marcas. El equipo salió más ordenado."); break;
    case "calm": m.morale += diff > 0 ? 0.3 : 0.05; say(diff > 0 ? "😌 Les pediste cabeza fría: manejan el partido con la pelota." : "😌 Les pediste paciencia. El gol va a llegar…"); break;
    case "attack": { const o = tiredest(s, m, ["DFC", "LAT", "MC"]); if (o) m = autoSub(s, m, o, "attack"); m.style = "ataque"; break; }
    case "fresh": { for (let k = 0; k < 2; k++) { const o = tiredest(s, m); if (o) m = autoSub(s, m, o, "same"); } break; }
    case "defend": { const o = tiredest(s, m, ["DC", "EXT", "MCO"]); if (o) m = autoSub(s, m, o, "defend"); m.style = "defensa"; break; }
    case "all": m.style = "ataque"; m.morale += 0.2; say("🚀 Mandaste a todos arriba. ¡Hasta el arquero mira el área rival!"); break;
    case "keep": m.style = "defensa"; say("⏳ Hiciste tiempo y cerraste todos los caminos."); break;
  }
  void rand;
  return m;
}

/** Simula lo que queda sin interrupciones (Express "simular" o partidos no dirigidos). */
export function simToEnd(s: DTState, m0: Live, rand: () => number): Live {
  let m: Live = { ...m0, ask: undefined };
  let g = 0;
  while (!m.done && g++ < 200) {
    m = tick({ ...s, playAll: true }, m, rand);
    if (m.ask) m = answer(s, m, m.ask === "ht" ? "tactic" : m.ask === "sub" ? "fresh" : "keep", rand);
  }
  return m;
}

/** Penales: la calidad de los dos equipos inclina un poco la balanza. */
export function penalties(s: DTState, m: Live, rand: () => number): [number, number] {
  const p = 0.75 + (xiPower(s.squad, m.xi, m.formation) - m.rivalPow) * 0.004;
  let a = 0, b = 0;
  for (let i = 0; i < 5; i++) { a += rand() < p ? 1 : 0; b += rand() < 1.5 - p ? 1 : 0; }
  let g = 0;
  while (a === b && g++ < 20) { a += rand() < 0.74 ? 1 : 0; b += rand() < 0.74 ? 1 : 0; }
  if (a === b) a++;
  return [a, b];
}

// ---------------------------------------------------------------- después del partido
function toResult(m: Live): MatchResult {
  return { gf: m.gf, ga: m.ga, rating: 6, goals: 0, assists: 0, saves: 0, started: true, played: true, note: "", pens: m.pens, timeline: m.events.filter((e) => e.kind === "goal").map((e) => ({ min: e.min, us: e.us })) };
}

/** Cierra un partido (dirigido o simulado): tabla, estado físico, estadísticas, directiva e hinchada. */
export function finishMatch(s0: DTState, m: Live, rand: () => number, auto = false): DTState {
  const s: DTState = { ...s0, squad: s0.squad.map((p) => ({ ...p })), pstats: { ...s0.pstats }, news: [...s0.news] };
  if (needsPens(s.cal, m.fx, m) && !m.pens) m = { ...m, pens: penalties(s, m, rand) };
  const res = toResult(m);
  let cal = applyOne(s.cal, m.idx, res, rand, true);
  if (cal.national && cal.phase === "event") cal = { ...cal, phase: "national", pendingEvent: undefined };
  s.cal = cal;

  // Jugadores: minutos, goles, cansancio y lesiones.
  const played = new Set([...m.xi.filter(Boolean), ...m.out]);
  for (const p of s.squad) {
    if (p.inj && p.inj > 0) { p.inj--; p.fit = Math.min(100, (p.fit ?? 100) + 6); continue; }
    if (played.has(p.id)) { p.fit = clamp((p.fit ?? 100) - (m.fresh.includes(p.id) ? 6 : 13) + Math.floor(rand() * 4)); const st = s.pstats[p.id] ?? [0, 0, 0]; s.pstats[p.id] = [st[0] + 1, st[1], st[2]]; }
    else p.fit = Math.min(100, (p.fit ?? 100) + 14);
  }
  for (const e of m.events) {
    if (e.kind === "goal" && e.us && e.who) { const st = s.pstats[e.who] ?? [1, 0, 0]; s.pstats[e.who] = [st[0], st[1] + 1, st[2]]; const a = e.text.match(/\|a:(.+)$/)?.[1]; if (a) { const sa = s.pstats[a] ?? [1, 0, 0]; s.pstats[a] = [sa[0], sa[1], sa[2] + 1]; } }
    if (e.kind === "inj" && e.who) { const p = s.squad.find((x) => x.id === e.who); if (p) { p.inj = 1 + Math.floor(rand() * 4); s.news.unshift(`🩹 ${p.name} se lesionó: ${p.inj} ${p.inj === 1 ? "partido" : "partidos"} afuera.`); } }
  }
  // Récord, directiva e hinchada.
  const w = won(res), d = res.gf === res.ga && !res.pens;
  s.record = [s.record[0] + (w ? 1 : 0), s.record[1] + (d ? 1 : 0), s.record[2] + (!w && !d ? 1 : 0)];
  s.totals = [s.totals[0] + (w ? 1 : 0), s.totals[1] + (d ? 1 : 0), s.totals[2] + (!w && !d ? 1 : 0)];
  const gap = (m.rivalPow - xiPower(s.squad, m.xi, m.formation)) / 10; // >0 = rival mejor
  const weight = m.fx.final ? 2.5 : m.fx.kind === "intl" || m.fx.knockout ? 1.5 : 1;
  const derby = isDerby(s.cal.club, m.rival);
  let db = (w ? 2 + Math.max(0, gap) : d ? (gap > 0 ? 0.5 : -1) : -3.2 + Math.min(1, Math.max(0, gap)) * 1.5) * weight;
  // En la liga, la directiva mira la tabla: estar muy por debajo del objetivo desgasta.
  if (m.fx.kind === "league" && s.goal) {
    const t = s.cal.tables.find((x) => x.id === m.fx.table);
    if (t && t.played >= 5) db += Math.max(-3, Math.min(1.5, ((s.goal.place - placeIn(t, s.cal.club)) / Math.max(8, Object.keys(t.rows).length)) * 6));
  }
  s.board = clamp(s.board + db);
  s.fans = clamp(s.fans + db * 1.3 + (derby ? (w ? 6 : !d ? -6 : 0) : 0) + (m.style === "ataque" ? 0.5 : 0));
  s.prestige = clamp(s.prestige + (w ? 0.25 : 0) * weight);
  const scorers = m.events.filter((e) => e.kind === "goal" && e.us && e.who).map((e) => surname(s.squad.find((p) => p.id === e.who)?.name ?? ""));
  const line = `${w ? "G" : d ? "E" : "P"}|${m.fx.comp} · ${m.fx.stage}|${m.rival}|${m.gf}-${m.ga}${m.pens ? ` (${m.pens[0]}-${m.pens[1]} pen.)` : ""}`;
  if (auto) s.autoLog = [...s.autoLog, line];
  else s.last = { comp: m.fx.comp, stage: m.fx.stage, rival: m.rival, home: m.home, gf: m.gf, ga: m.ga, pens: m.pens, scorers, board: Math.round(db), text: reaction(w, d, gap, derby, m) };
  // Títulos ganados en este partido (el motor de calendario ya los sumó).
  const newT = cal.trophies.slice(s0.cal.trophies.length);
  if (newT.length && !s.firedFrom) { s.trophies = [...s.trophies, ...newT]; s.prestige = clamp(s.prestige + 6 * newT.length); s.board = clamp(s.board + 12); s.fans = clamp(s.fans + 15); newT.forEach((t) => s.news.unshift(`🏆 ¡Campeón! ${t.replace(/ \(.*\)$/, "")}`)); }
  s.news = s.news.slice(0, 30);
  return s;
}

function reaction(w: boolean, d: boolean, gap: number, derby: boolean, m: Live): string {
  if (m.fx.final) return w ? "🏆 ¡Campeones! La gente te levanta en andas." : "💔 Se escapó la final. Duele, pero el equipo dejó todo.";
  if (derby) return w ? "😈 ¡Ganaste el clásico! La ciudad es tuya por una semana." : d ? "🤝 Empate en el clásico. Nadie se va contento." : "😡 Perder el clásico se paga caro. La hinchada está furiosa.";
  if (w && gap > 0.5) return "🌟 Batacazo: le ganaste a un equipo mejor. La directiva aplaude.";
  if (w) return m.gf - m.ga >= 3 ? "💥 Goleada. Tu equipo juega de memoria." : "✅ Tres puntos que valen oro.";
  if (d) return gap > 0.5 ? "👍 Buen punto ante un rival más fuerte." : "😐 Empate con gusto a poco.";
  return gap > 0.5 ? "😕 Derrota esperable contra un rival superior." : "📉 Derrota dolorosa. Empiezan a mirarte de reojo.";
}

// ---------------------------------------------------------------- avanzar el calendario
/** Simula los partidos que no dirigís hasta el próximo que sí (o el final de la temporada). */
export function advance(s0: DTState, rand: () => number): DTState {
  let s: DTState = { ...s0 };
  let g = 0;
  while (g++ < 400) {
    if (s.board <= 0 && s.phase === "hub" && s.record[0] + s.record[1] + s.record[2] >= 6) return fire(s);
    if (s.cal.phase === "event" && s.cal.national) s = { ...s, cal: { ...s.cal, phase: "national", pendingEvent: undefined } };
    if (s.cal.phase === "season-end" || s.cal.phase === "retired") return closeSeason(s, rand);
    const nx = nextFixture(s.cal);
    if (!nx) {
      const cal = endSeason({ ...s.cal, phase: "match" }, rand, []);
      s = { ...s, cal: cal.phase === "event" && cal.national ? { ...cal, phase: "national", pendingEvent: undefined } : cal };
      continue;
    }
    if (s.phase === "hub" && interactive(s, nx.fx) && s.firedFrom === undefined) return s;
    // Simular este partido con el once automático.
    const live = startLive({ ...s, lineup: undefined }, rand)!;
    const m = simToEnd(s, { ...live, xi: autoLineup(s.squad, s.formation) }, rand);
    s = finishMatch(s, m, rand, true);
  }
  return s;
}

/** Te echan: el resto de la temporada se simula sin vos (sumando para el club, no para tu récord). */
function fire(s: DTState): DTState {
  return { ...s, phase: "fired", firedFrom: s.cal.club, news: [`📰 La directiva de ${s.cal.club} decidió rescindir tu contrato.`, ...s.news] };
}
/** Después de ver el despido: simular hasta fin de temporada. */
export function afterFired(s: DTState, rand: () => number): DTState {
  return advance({ ...s, phase: "fired" }, rand);
}

/** Cierre de temporada: balance, historial, evolución del plantel y ofertas. */
function closeSeason(s0: DTState, rand: () => number): DTState {
  const s: DTState = { ...s0, news: [...s0.news] };
  const cal = s.cal;
  const year = dtYear(s);
  const ch = cal.history[cal.history.length - 1];
  const place = ch?.year === year ? ch.place : annualPlace(cal).place;
  const prefix = cal.tables.find((t) => t.rows[cal.club] && t.id.includes("-"))?.id.split("-")[0];
  const size = new Set(cal.tables.filter((t) => prefix && t.id.startsWith(prefix + "-")).flatMap((t) => Object.keys(t.rows))).size || annualPlace(cal).size;
  const exp = s.goal ?? expectation(cal);
  const lg = LEAGUES[Object.values(LEAGUES).find((l) => l.name === ch?.league)?.id ?? leagueOf(cal.club, cal.leagueOverride).id];
  // Títulos del cierre (liga, ascenso) que suma el calendario al terminar la temporada.
  if (!s.firedFrom) { const extra = cal.trophies.filter((t) => t.includes(` ${year} (`) && !s.trophies.includes(t)); if (extra.length) { s.trophies = [...s.trophies, ...extra]; extra.forEach((t) => s.news.unshift(t.startsWith("Ascenso") ? `⬆️ ¡${t.replace(/ \(.*\)$/, "")}!` : `🏆 ¡Campeón! ${t.replace(/ \(.*\)$/, "")}`)); s.fans = clamp(s.fans + 12); } }
  const titles = s.trophies.filter((t) => t.includes(` ${year} (`));
  const top = Object.entries(s.pstats).sort((a, b) => b[1][1] - a[1][1])[0];
  const topP = top && s.squad.find((p) => p.id === top[0]);
  const fired = s.firedFrom !== undefined;
  // Resultado frente a lo esperado.
  if (!fired) {
    const delta = ((exp.place - place) / Math.max(8, size)) * 40 + titles.length * 8;
    s.board = clamp(s.board + delta);
    s.prestige = clamp(s.prestige + Math.max(-4, delta * 0.4) + (place === 1 ? 5 : 0));
  }
  const last = s.history[s.history.length - 1];
  const already = last && last.year === year;
  if (!already) s.history = [...s.history, {
    year, club: s.firedFrom ?? cal.club, league: lg.name, place, size, cup: cal.history[cal.history.length - 1]?.cup ?? "", intl: cal.history[cal.history.length - 1]?.intl,
    titles: fired ? [] : titles.map((t) => t.replace(/ \(.*\)$/, "")), top: topP ? [topP.name, top[1][1]] : undefined, board: Math.round(s.board), record: s.record,
  }];
  // Ofertas: según tu prestigio (y si te echaron, de clubes más chicos).
  const cur = clubInfo(cal.club).strength;
  const cap = Math.min(92, 58 + s.prestige * 0.36 + (fired ? -4 : 2));
  const floor = fired ? cap - 16 : cur - 6;
  const pool = CLUBS_W.filter((c) => c.name !== cal.club && c.name !== s.firedFrom && c.strength <= cap && c.strength >= floor);
  const offers = new Set<string>();
  const sorted = [...pool].sort((a, b) => b.strength - a.strength);
  if (sorted.length) offers.add(sorted[Math.floor(rand() * Math.min(3, sorted.length))].name);
  const country = LEAGUES[lg.id].country;
  const home = pool.filter((c) => LEAGUES[c.league].country === country);
  if (home.length) offers.add(pick(home, rand).name);
  for (let i = 0; i < 10 && offers.size < 3 && pool.length; i++) offers.add(pick(pool, rand).name);
  s.offers = [...offers];
  // Selección: con prestigio, la de tu país te llama (se dirige además del club).
  if (!s.national && !s.natOffer && NATIONS[s.nat] && s.prestige >= 45 && rand() < 0.6) s.natOffer = s.nat;
  // Si dirigís una selección y ese año hay torneo, se juega ahora.
  const tour = s.national ? nationalTournament(s.national, year) : null;
  if (tour && s.national) {
    const ko = tour.rounds.filter((r) => !r.startsWith("Fase"));
    s.natCup = { name: tour.name, code: s.national, stages: ["Fase de grupos · Fecha 1", "Fase de grupos · Fecha 2", "Fase de grupos · Fecha 3", ...ko], games: [], alive: true, done: false };
  }
  s.phase = "season-end";
  return s;
}

/** Convocatoria: los mejores jugadores de ese país en todo el mundo (por puesto, como un plantel). */
export function callUp(s: DTState, code: string): DTPlayer[] {
  const world = worldSquads(s.seed, s.cal.season);
  const all = [...Object.entries(world).flatMap(([c, l]) => applyMoves(s, c, l)), ...s.squad].filter((p) => p.nat === code);
  const seen = new Set<string>();
  const uniq = all.filter((p) => !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.ovr - a.ovr);
  const need: [Pos, number][] = [["ARQ", 3], ["DFC", 4], ["LAT", 4], ["MC", 4], ["MCO", 2], ["EXT", 3], ["DC", 3]];
  const out: DTPlayer[] = [];
  for (const [pos, n] of need) out.push(...uniq.filter((p) => p.pos === pos).slice(0, n).map((p) => ({ ...p, fit: 100 })));
  for (const p of uniq) { if (out.length >= 23) break; if (!out.includes(p as DTPlayer)) out.push({ ...p, fit: 100 }); }
  if (out.length < 15) out.push(...genericSquad(NATIONS[code]?.team ?? code, code, NATIONS[code]?.strength ?? 70, s.seed).slice(0, 23 - out.length));
  return out.slice(0, 23);
}

/** Juega el próximo partido del torneo de selecciones. */
export function playNational(s0: DTState, style: Style, rand: () => number): DTState {
  const cup = s0.natCup;
  if (!cup || cup.done) return s0;
  const s: DTState = { ...s0, news: [...s0.news] };
  const k = cup.games.length;
  const stage = cup.stages[k];
  const used = cup.games.map((g) => g.rival);
  const rival = nationalRival(cup.code, cup.name, used, rand);
  const squad = callUp(s0, cup.code);
  const xi = autoLineup(squad, "4-3-3");
  const mine = xiPower(squad, xi, "4-3-3");
  // El rival también convoca a sus mejores jugadores (misma escala que la tuya).
  const rivalCode = Object.keys(NATIONS).find((c) => NATIONS[c].team === rival);
  const rsq = rivalCode ? callUp(s0, rivalCode) : [];
  const theirs = rsq.length >= 11 ? xiPower(rsq, autoLineup(rsq, "4-3-3"), "4-3-3") : (NATIONS[rivalCode ?? ""]?.strength ?? 72);
  const d = (mine - theirs) * 0.05;
  const [sa, sd] = STYLE_FX[style];
  const poisson = (l: number) => { l = Math.max(0.15, l); let n = 0, p = Math.exp(-l), F = p; const u = rand(); while (u > F && n < 8) { n++; p *= l / n; F += p; } return n; };
  const gf = poisson((1.25 + d) * sa), ga = poisson((1.1 - d) * sd);
  const onPitch = xi.map((id) => squad.find((p) => p.id === id)!).filter(Boolean);
  const scorers = Array.from({ length: gf }, () => surname((weighted(onPitch, SCORE_W, rand) ?? onPitch[0]).name));
  const knockout = !stage.startsWith("Fase");
  const pens: [number, number] | undefined = knockout && gf === ga ? (rand() < 0.5 + (mine - theirs) * 0.01 ? [4, 3] : [3, 4]) : undefined;
  const game: NatGame = { stage, rival, gf, ga, pens, scorers };
  const games = [...cup.games, game];
  let alive = true, done = false, won: boolean | undefined;
  const nation = NATIONS[cup.code]?.name ?? cup.code;
  if (!knockout && k === 2) {
    const pts = games.reduce((a, g) => a + (g.gf > g.ga ? 3 : g.gf === g.ga ? 1 : 0), 0);
    const gd = games.reduce((a, g) => a + g.gf - g.ga, 0);
    if (pts < 4 && !(pts === 3 && gd > 0)) { alive = false; done = true; s.news.unshift(`🎽 ${nation} quedó afuera en la fase de grupos de la ${cup.name}.`); }
  }
  if (knockout) {
    const pass = gf > ga || (!!pens && pens[0] > pens[1]);
    if (!pass) { alive = false; done = true; s.news.unshift(`🎽 ${nation} quedó eliminada en ${stage} de la ${cup.name}.`); }
    else if (stage === "Final") {
      done = true; won = true;
      const t = `${cup.name} con ${nation}`;
      s.trophies = [...s.trophies, t];
      s.prestige = clamp(s.prestige + 12);
      s.news.unshift(`🏆 ¡${nation} campeón de la ${cup.name}!`);
    }
  }
  s.natCup = { ...cup, games, alive, done, won };
  return s;
}

/** Nueva temporada: te quedás (o firmás con `club`). El plantel envejece, se retiran veteranos y suben juveniles. */
export function nextSeason(s0: DTState, club: string | null, rand: () => number): DTState {
  // Si te echaron, no te podés quedar: vas a la primera oferta.
  if (s0.firedFrom && (!club || club === s0.firedFrom)) club = s0.offers?.[0] ?? null;
  const moving = !!club && club !== s0.cal.club;
  const s: DTState = { ...s0, news: [...s0.news] };
  let cal = startNextSeason({ ...s.cal, phase: "season-end", age: 20 }, moving ? { club: club!, salary: 1 } : null, rand);
  cal = { ...cal, phase: "match", pendingEvent: undefined, age: 20, ovr: 0, log: [] };
  s.cal = cal;
  if (moving) {
    s.squad = applyMoves(s0, club!, worldSquads(s.seed, cal.season)[club!] ?? []).map((p) => ({ ...p, fit: 100, contract: initialContract(p.id) }));
    s.budget = clubBudget(club!);
    s.board = 60; s.fans = 55; s.lineup = undefined;
    s.formation = bestFormation(s.squad);
    s.news.unshift(`✍️ Nuevo desafío: firmaste con ${club}. Objetivo: ${expectation(cal).label.toLowerCase()}.`);
  } else {
    // Primero vencen los contratos; después suben juveniles para completar el plantel.
    const afterContracts = expireContracts({ ...s0, squad: s0.squad.map((p) => ({ ...p, contract: p.contract ?? initialContract(p.id) })) });
    s.moves = afterContracts.moves; s.news = afterContracts.news;
    const { squads, retired } = evolveYear({ [s0.cal.club]: afterContracts.squad }, s.seed + s0.cal.season * 7919);
    const before = new Set(s0.squad.map((p) => p.id));
    s.squad = (squads[s0.cal.club] ?? s0.squad).map((p) => ({ ...p, fit: 100, inj: 0 }));
    retired.forEach((p) => s.news.unshift(`👋 Se retiró ${p.name} (${p.age} años).`));
    const kids = s.squad.filter((p) => !before.has(p.id)).sort((a, b) => b.pot - a.pot);
    if (kids.length === 1) s.news.unshift(`🌱 Subió un juvenil de inferiores: ${kids[0].name} (${kids[0].pos}).`);
    else if (kids[0]) s.news.unshift(`🌱 Subieron ${kids.length} juveniles de inferiores. El que más promete: ${kids[0].name} (${kids[0].pos}).`);
    s.board = clamp(s.board * 0.6 + 30);
    // Contratos que vencen y plata nueva para el mercado.
    const h = s0.history[s0.history.length - 1];
    s.budget = Math.round(((s0.budget ?? 0) + seasonIncome(s0, h?.titles.length ?? 0, !!(s0.goal && h && h.place <= s0.goal.place))) * 10) / 10;
    s.squad = s.squad.map((p) => ({ ...p, contract: p.contract ?? initialContract(p.id) }));
    s.lineup = s.lineup?.filter((id) => s.squad.some((p) => p.id === id));
    if (s.lineup && s.lineup.length !== FORMATIONS[s.formation].length) s.lineup = undefined;
  }
  s.firedFrom = undefined;
  s.natCup = undefined;
  s.natOffer = undefined;
  s.goal = expectation(cal);
  s.offers = undefined;
  s.pstats = {};
  s.record = [0, 0, 0];
  s.autoLog = [];
  s.last = undefined;
  s.phase = "hub";
  return advance(s, rand);
}

/** Tabla de la liga en curso con tu club. */
export function myTable(s: DTState) {
  const lgT = s.cal.tables.filter((x) => x.rows[s.cal.club] && !x.id.startsWith("intl") && !x.id.startsWith("nat"));
  const t = lgT.find((x) => x.played < x.rounds.length) ?? lgT[lgT.length - 1];
  return t ? { name: t.name, rows: standings(t), place: placeIn(t, s.cal.club) } : null;
}

/** Partidas guardadas antes del mercado: les damos presupuesto y contratos (sin tocar nada más). */
export function migrateDT(s: DTState): DTState {
  if (s.budget !== undefined && s.squad.every((p) => p.contract !== undefined)) return s;
  return { ...s, budget: s.budget ?? clubBudget(s.cal.club), squad: s.squad.map((p) => ({ ...p, contract: p.contract ?? initialContract(p.id) })) };
}
