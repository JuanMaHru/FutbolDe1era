/**
 * Modo DT: mercado de pases y contratos.
 * - Presupuesto por club (según su nivel) que se recarga cada temporada y crece con los títulos.
 * - Valor de cada jugador según nivel, edad y potencial; el club vendedor pide un poco más por sus figuras.
 * - Express: fichajes sugeridos (tarjetas con precio cerrado). Completo: negociación (ofertás, te pueden contraofertar).
 * - Contratos en años: al terminar se van libres, salvo que los renueves.
 * El mercado está abierto en el cierre de temporada y en las primeras fechas de la siguiente.
 */
import { clubInfo, CLUBS_W } from "../career/world";
import { worldSquads, type DTPlayer, type DTState, autoLineup, FORMATIONS, rng } from "./engine";
import type { Pos, SquadPlayer } from "../world/squads";

export const MAX_SQUAD = 30;
export const MIN_SQUAD = 18;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Valor de mercado (millones de euros). */
export function playerValue(p: { ovr: number; age: number; pot: number }): number {
  const base = 0.3 * Math.exp((p.ovr - 55) / 6.4);
  const age = p.age <= 21 ? 1.35 : p.age <= 24 ? 1.2 : p.age <= 28 ? 1 : p.age <= 31 ? 0.65 : p.age <= 33 ? 0.4 : 0.2;
  return Math.max(0.05, base * age * (1 + Math.max(0, p.pot - p.ovr) / 40));
}
export const fmtM = (m: number) => (m >= 1 ? `€${m >= 10 ? Math.round(m) : m.toFixed(1)}M` : `€${Math.max(10, Math.round(m * 100) * 10)}K`);

/** Plata para fichajes que recibe un club por temporada. */
export const clubBudget = (club: string) => Math.round(1.2 * Math.exp((clubInfo(club).strength - 55) / 7) * 10) / 10;

/** Años de contrato iniciales (determinístico por jugador). */
export const initialContract = (id: string) => 1 + (hash(id) % 4);

/** ¿Se pueden hacer fichajes ahora? En el cierre de temporada y en las primeras fechas. */
export function marketOpen(s: DTState): boolean {
  if (s.phase === "season-end") return true;
  if (s.phase !== "hub") return false;
  const played = s.cal.fixtures.filter((f) => f.result).length;
  return played < 5;
}

/** Los jugadores de un club con los pases ya hechos (salen los vendidos/comprados, entran los que llegaron). */
export function applyMoves(s: DTState, club: string, list: SquadPlayer[]): SquadPlayer[] {
  const moves = s.moves ?? {};
  const kept = list.filter((p) => !moves[p.id] || moves[p.id] === club);
  return [...kept, ...(s.arrivals?.[club] ?? [])];
}

export interface Target { p: SquadPlayer; club: string; value: number; asking: number; willing: boolean }

/** Precio que pide el club: más si es de sus mejores jugadores. */
function asking(p: SquadPlayer, rank: number): number {
  const v = playerValue(p);
  return v * (rank < 3 ? 1.35 : rank < 8 ? 1.15 : 1);
}
/** ¿El jugador quiere venir? Un crack no baja mucho de categoría, salvo que tu prestigio lo convenza. */
function willing(s: DTState, from: string): boolean {
  return clubInfo(s.cal.club).strength + s.prestige / 8 >= clubInfo(from).strength - 4;
}

/** Jugadores disponibles en el mundo (sin los de tu club), con su precio. */
export function marketList(s: DTState, filter: { pos?: Pos | ""; maxPrice?: number; q?: string } = {}): Target[] {
  const world = worldSquads(s.seed, s.cal.season);
  const out: Target[] = [];
  const q = (filter.q ?? "").toLowerCase();
  for (const c of CLUBS_W) {
    if (c.name === s.cal.club) continue;
    const list = applyMoves(s, c.name, world[c.name] ?? []).sort((a, b) => b.ovr - a.ovr);
    list.forEach((p, rank) => {
      if (filter.pos && p.pos !== filter.pos) return;
      if (q && !p.name.toLowerCase().includes(q)) return;
      const a = asking(p, rank);
      if (filter.maxPrice !== undefined && a > filter.maxPrice) return;
      out.push({ p, club: c.name, value: playerValue(p), asking: a, willing: willing(s, c.name) });
    });
  }
  return out.sort((a, b) => b.p.ovr - a.p.ovr);
}

/** Fichajes sugeridos (Express): para los puestos más flojos del once, lo mejor que podés pagar. */
export function suggestions(s: DTState, n = 3): Target[] {
  const slots = FORMATIONS[s.formation];
  const xi = autoLineup(s.squad, s.formation);
  const byId = new Map(s.squad.map((p) => [p.id, p]));
  const weak = slots.map((pos, i) => ({ pos, ovr: byId.get(xi[i])?.ovr ?? 0 })).sort((a, b) => a.ovr - b.ovr);
  const budget = s.budget ?? 0;
  const out: Target[] = [];
  const seenPos = new Set<Pos>();
  for (const w of weak) {
    if (out.length >= n || seenPos.has(w.pos)) continue;
    seenPos.add(w.pos);
    const cands = marketList(s, { pos: w.pos, maxPrice: budget }).filter((t) => t.willing && t.p.ovr > w.ovr + 1 && !out.some((o) => o.p.id === t.p.id));
    // Mejor jugadores en edad de rendir varios años; a los veteranos solo si no hay otra.
    const prime = cands.filter((t) => t.p.age <= 30);
    const best = (prime.length ? prime : cands)
      .sort((a, b) => (b.p.ovr - w.ovr) / Math.sqrt(b.asking + 0.5) - (a.p.ovr - w.ovr) / Math.sqrt(a.asking + 0.5))[0];
    if (best) out.push(best);
  }
  return out;
}

export type OfferAnswer = { kind: "accepted" } | { kind: "counter"; price: number } | { kind: "rejected"; why: string };
/** Respuesta del club (y del jugador) a una oferta. */
export function evaluateOffer(s: DTState, t: Target, offer: number): OfferAnswer {
  if (!t.willing) return { kind: "rejected", why: `${t.p.name} no quiere bajar de categoría. Con más prestigio quizás lo convenzas.` };
  if ((s.budget ?? 0) < offer) return { kind: "rejected", why: "No te alcanza el presupuesto." };
  if (s.squad.length >= MAX_SQUAD) return { kind: "rejected", why: `Tu plantel ya tiene ${MAX_SQUAD} jugadores: vendé o liberá a alguno.` };
  if (offer >= t.asking) return { kind: "accepted" };
  if (offer >= t.asking * 0.82) return { kind: "counter", price: Math.round(((offer + t.asking) / 2) * 100) / 100 };
  return { kind: "rejected", why: `${t.club} ni contesta: piden cerca de ${fmtM(t.asking)}.` };
}

/** Cerrar un fichaje. */
export function sign(s: DTState, t: Target, price: number): DTState {
  const p: DTPlayer = { ...t.p, fit: 100, inj: 0, contract: 3 + (t.p.age <= 26 ? 1 : 0) };
  return {
    ...s,
    budget: Math.round(((s.budget ?? 0) - price) * 100) / 100,
    squad: [...s.squad, p],
    moves: { ...(s.moves ?? {}), [p.id]: s.cal.club },
    news: [`✍️ ¡Fichaje! ${p.name} llega desde ${t.club} por ${fmtM(price)}.`, ...s.news].slice(0, 30),
  };
}

/** Ofertas que recibe un jugador tuyo si lo ponés en venta. */
export function sellOffer(s: DTState, p: DTPlayer): { club: string; price: number } | null {
  const v = playerValue(p);
  const r = rng(hash(p.id) ^ s.cal.season);
  const mine = clubInfo(s.cal.club).strength;
  const buyers = CLUBS_W.filter((c) => c.name !== s.cal.club && c.strength >= Math.min(mine - 6, p.ovr - 10) && c.strength <= p.ovr + 8 && clubBudget(c.name) >= v * 0.6);
  if (!buyers.length) return null;
  const club = buyers[Math.floor(r() * buyers.length)].name;
  return { club, price: Math.round(v * (0.85 + r() * 0.3) * 100) / 100 };
}
export function sell(s: DTState, p: DTPlayer, to: string, price: number): DTState {
  const moved: SquadPlayer = { id: p.id, name: p.name, pos: p.pos, age: p.age, nat: p.nat, num: 0, ovr: p.ovr, pot: p.pot, real: p.real };
  return {
    ...s,
    budget: Math.round(((s.budget ?? 0) + price) * 100) / 100,
    squad: s.squad.filter((x) => x.id !== p.id),
    lineup: s.lineup?.filter((id) => id !== p.id),
    moves: { ...(s.moves ?? {}), [p.id]: to },
    arrivals: { ...(s.arrivals ?? {}), [to]: [...(s.arrivals?.[to] ?? []), moved] },
    news: [`💰 Vendiste a ${p.name} a ${to} por ${fmtM(price)}.`, ...s.news].slice(0, 30),
  };
}

/** Renovar: cuesta una parte de su valor por año (se paga del presupuesto). */
export const renewCost = (p: DTPlayer, years: number) => Math.round(playerValue(p) * 0.12 * years * 100) / 100;
export function renew(s: DTState, id: string, years: number): DTState {
  const p = s.squad.find((x) => x.id === id);
  if (!p) return s;
  const cost = renewCost(p, years);
  if ((s.budget ?? 0) < cost) return s;
  return {
    ...s, budget: Math.round(((s.budget ?? 0) - cost) * 100) / 100,
    squad: s.squad.map((x) => (x.id === id ? { ...x, contract: (x.contract ?? 1) + years } : x)),
    news: [`🖊️ ${p.name} renovó por ${years} ${years === 1 ? "año" : "años"}.`, ...s.news].slice(0, 30),
  };
}

/** Cambio de temporada: descuenta un año de contrato a todos; los que llegan a 0 se van libres. */
export function expireContracts(s: DTState): DTState {
  // En Express la directiva renueva sola a los jóvenes y a los que rinden; se van veteranos y suplentes flojos.
  if (!s.playAll) {
    const median = [...s.squad].sort((a, b) => b.ovr - a.ovr)[Math.floor(s.squad.length / 2)]?.ovr ?? 0;
    s = { ...s, squad: s.squad.map((p) => ((p.contract ?? 2) <= 1 && (p.age <= 22 || (p.age <= 30 && p.ovr >= median)) ? { ...p, contract: 3 } : p)) };
  }
  const leaving = s.squad.filter((p) => (p.contract ?? 2) <= 1);
  const stay = s.squad.filter((p) => (p.contract ?? 2) > 1).map((p) => ({ ...p, contract: (p.contract ?? 2) - 1 }));
  // Nunca quedarse sin plantel: si se irían demasiados, los más jóvenes renuevan solos por un año.
  const keep = Math.max(0, MIN_SQUAD - stay.length);
  const forced = leaving.sort((a, b) => b.ovr - a.ovr).slice(0, keep).map((p) => ({ ...p, contract: 1 }));
  const gone = leaving.filter((p) => !forced.some((f) => f.id === p.id));
  return {
    ...s, squad: [...stay, ...forced],
    moves: { ...(s.moves ?? {}), ...Object.fromEntries(gone.map((p) => [p.id, "libre"])) },
    news: [...gone.map((p) => `👋 ${p.name} terminó su contrato y se fue libre.`), ...s.news].slice(0, 30),
  };
}

/** Plata nueva de la temporada: base del club + premio por títulos y por cumplir el objetivo. */
export function seasonIncome(s: DTState, titles: number, metGoal: boolean): number {
  const base = clubBudget(s.cal.club);
  return Math.round((base * 0.6 + titles * base * 0.25 + (metGoal ? base * 0.15 : 0)) * 10) / 10;
}
export { clamp };
