/**
 * Planteles del mundo: jugadores reales (src/data/squads.json) + generados para completar.
 * Evolucionan cada temporada: los jóvenes crecen hacia su potencial, los veteranos bajan y se retiran,
 * y aparecen juveniles nuevos ("regens") con nombres del país del club. Determinístico con la semilla.
 */
import { CLUBS_W, LEAGUES } from "../career/world";

export type Pos = "ARQ" | "DFC" | "LAT" | "MC" | "MCO" | "EXT" | "DC";
export interface SquadPlayer {
  id: string; name: string; pos: Pos; age: number; nat: string; num: number;
  ovr: number; pot: number;
  /** true = futbolista real (de la base); false = generado. */
  real: boolean;
}
export type Squads = Record<string, SquadPlayer[]>;

type Raw = { squads: Record<string, [string, string, number, string, number, number, number, string][]> };
type Names = Record<string, { f: string[]; l: string[] }>;
let RAW: Raw | null = null, NAMES: Names | null = null;
/** Carga los datos (se piden aparte para no pesar en el resto del sitio). */
export async function loadSquadData() {
  if (RAW && NAMES) return;
  const [a, b] = await Promise.all([import("@/data/squads.json"), import("@/data/names.json")]);
  RAW = (a.default ?? a) as unknown as Raw;
  NAMES = (b.default ?? b) as unknown as Names;
}
/** Para tests/herramientas: pasar los datos ya cargados. */
export function setSquadData(raw: unknown, names: unknown) { RAW = raw as Raw; NAMES = names as Names; }

export const SQUAD_SIZE = 24;
const QUOTA: [Pos, number][] = [["ARQ", 3], ["DFC", 5], ["LAT", 4], ["MC", 4], ["MCO", 2], ["EXT", 3], ["DC", 3]];
export const LINE: Record<Pos, "ARQ" | "DEF" | "MED" | "DEL"> = { ARQ: "ARQ", DFC: "DEF", LAT: "DEF", MC: "MED", MCO: "MED", EXT: "DEL", DC: "DEL" };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 2166136261);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const gauss = (r: () => number) => (r() + r() + r() - 1.5) / 1.5;
let GEN = 0;

/** Nombre inventado coherente con el país (nombre + apellido de nuestra base de ese país). */
export function randomName(country: string, r: () => number): string {
  const pool = NAMES?.[country] ?? NAMES?.ARG ?? { f: ["Juan"], l: ["Pérez"] };
  const f = pool.f[Math.floor(r() * pool.f.length)], l = pool.l[Math.floor(r() * pool.l.length)];
  return `${f} ${l}`;
}

function makePlayer(pos: Pos, country: string, strength: number, r: () => number, youth = false): SquadPlayer {
  const age = youth ? 17 + Math.floor(r() * 3) : 19 + Math.floor(r() * 15);
  let pot: number, ovr: number;
  if (youth) {
    // El potencial depende del nivel del club; de vez en cuando sale un crack (más seguido en clubes grandes).
    const x = r();
    const jump = x < 0.015 + strength / 4000 ? 14 + Math.floor(r() * 8) : x < 0.12 ? 6 + Math.floor(r() * 6) : 0;
    pot = clamp(Math.round(strength - 2 + gauss(r) * 6 + jump), 52, 94);
    ovr = clamp(pot - 10 - Math.floor(r() * 10), 42, 80);
  } else {
    ovr = clamp(Math.round(strength - 4 + gauss(r) * 5 - (age >= 33 ? (age - 32) * 1.5 : 0)), 45, 88);
    pot = age <= 23 ? clamp(ovr + (24 - age) * 2 + Math.floor(r() * 5), ovr, 92) : ovr;
  }
  return { id: `g${(GEN++).toString(36)}${Math.floor(r() * 1e6).toString(36)}`, name: randomName(country, r), pos, age, nat: country, num: 0, ovr, pot, real: false };
}

/** Planteles iniciales de los 268 clubes del mundo: reales + generados hasta completar 24. */
export function buildSquads(seed: number): Squads {
  if (!RAW || !NAMES) throw new Error("loadSquadData() primero");
  const out: Squads = {};
  for (const c of CLUBS_W) {
    const r = rng(seed ^ hash(c.name));
    const country = LEAGUES[c.league].country;
    const real: SquadPlayer[] = (RAW.squads[c.name] ?? []).slice(0, SQUAD_SIZE).map(([name, pos, age, nat, num, ovr, pot, id]) => ({ id, name, pos: pos as Pos, age, nat, num, ovr, pot, real: true }));
    const list = [...real];
    for (const [pos, n] of QUOTA) {
      const have = list.filter((p) => p.pos === pos).length;
      for (let i = have; i < n && list.length < SQUAD_SIZE; i++) list.push(makePlayer(pos, country, c.strength, r));
    }
    while (list.length < SQUAD_SIZE) list.push(makePlayer(QUOTA[Math.floor(r() * QUOTA.length)][0], country, c.strength, r));
    // Calibrar: los generados se ajustan para que el once rinda como el nivel del club.
    const gen = list.filter((p) => !p.real);
    if (gen.length) {
      for (let k = 0; k < 3; k++) {
        const delta = c.strength + 2 - teamRating(list);
        if (Math.abs(delta) < 1) break;
        gen.forEach((p) => { p.ovr = clamp(p.ovr + Math.round(delta), 42, 90); p.pot = Math.max(p.pot + Math.round(delta), p.ovr); });
      }
    }
    assignNumbers(list, r);
    out[c.name] = list.sort((a, b) => b.ovr - a.ovr);
  }
  return out;
}

const PREF: Record<Pos, number[]> = { ARQ: [1, 12, 13, 25], DFC: [2, 4, 6, 5, 15, 24], LAT: [3, 4, 2, 14, 26], MC: [5, 8, 16, 18, 20], MCO: [10, 8, 20, 22], EXT: [7, 11, 17, 19, 21], DC: [9, 19, 18, 27] };
function assignNumbers(list: SquadPlayer[], r: () => number) {
  const used = new Set(list.filter((p) => p.num > 0).map((p) => p.num));
  for (const p of [...list].sort((a, b) => b.ovr - a.ovr)) {
    if (p.num > 0) continue;
    const n = PREF[p.pos].find((x) => !used.has(x)) ?? [...Array(40).keys()].map((i) => i + 14 + Math.floor(r() * 3)).find((x) => !used.has(x)) ?? 99;
    p.num = n; used.add(n);
  }
}

/** Cierre de temporada: envejecer, evolucionar, retirar y sumar juveniles. Devuelve los retirados reales (para noticias). */
export function evolveYear(squads: Squads, seed: number): { squads: Squads; retired: SquadPlayer[] } {
  const out: Squads = {};
  const retired: SquadPlayer[] = [];
  for (const c of CLUBS_W) {
    const r = rng(seed ^ hash(c.name) ^ 0x9e37);
    const country = LEAGUES[c.league].country;
    const list: SquadPlayer[] = [];
    for (const p0 of squads[c.name] ?? []) {
      const p = { ...p0, age: p0.age + 1 };
      if (p.age <= 23) p.ovr = Math.min(p.pot, p.ovr + 1 + Math.floor(r() * 4));
      else if (p.age <= 27) p.ovr = Math.min(Math.max(p.pot, p.ovr), p.ovr + Math.floor(r() * 2));
      else if (p.age <= 30) p.ovr += Math.round(gauss(r) * 1.2) - (r() < 0.3 ? 1 : 0);
      else if (p.age <= 32) p.ovr -= 1 + Math.floor(r() * 2);
      else p.ovr -= 2 + Math.floor(r() * 3);
      p.pot = Math.max(p.pot, p.ovr);
      const retire = p.age >= 39 || (p.age >= 35 && r() < 0.45) || (p.age >= 32 && p.ovr < 55 && r() < 0.5);
      if (retire) { if (p.real) retired.push(p); continue; }
      list.push(p);
    }
    // Juveniles para reponer (por puesto que haga falta).
    for (const [pos, n] of QUOTA) {
      while (list.filter((p) => p.pos === pos).length < n && list.length < SQUAD_SIZE) list.push(makePlayer(pos, country, c.strength, r, true));
    }
    while (list.length < SQUAD_SIZE) list.push(makePlayer(QUOTA[Math.floor(r() * QUOTA.length)][0], country, c.strength, r, true));
    list.forEach((p) => { if (!list.some((q) => q !== p && q.num === p.num)) return; p.num = 0; });
    assignNumbers(list, r);
    out[c.name] = list.sort((a, b) => b.ovr - a.ovr);
  }
  return { squads: out, retired };
}

/** Mejor once (1-4-3-3) y su nivel promedio: sirve como "fuerza" real del club en el Modo DT. */
export function bestEleven(list: SquadPlayer[]): SquadPlayer[] {
  const need: [Pos[], number][] = [[["ARQ"], 1], [["DFC"], 2], [["LAT"], 2], [["MC", "MCO"], 3], [["EXT", "DC"], 3]];
  const used = new Set<string>(); const xi: SquadPlayer[] = [];
  for (const [ps, n] of need) {
    const c = list.filter((p) => ps.includes(p.pos) && !used.has(p.id)).sort((a, b) => b.ovr - a.ovr).slice(0, n);
    c.forEach((p) => { used.add(p.id); xi.push(p); });
  }
  return xi;
}
export const teamRating = (list: SquadPlayer[]) => { const xi = bestEleven(list); return xi.length ? Math.round(xi.reduce((a, p) => a + p.ovr, 0) / xi.length) : 0; };

/** Plantel generado para un equipo fuera del mundo base (rivales internacionales): nombres del país y nivel del club. */
export function genericSquad(name: string, country: string, strength: number, seed: number): SquadPlayer[] {
  const r = rng(seed ^ hash(name));
  const list: SquadPlayer[] = [];
  for (const [pos, n] of QUOTA) for (let i = 0; i < n; i++) list.push(makePlayer(pos, country, strength, r));
  while (list.length < SQUAD_SIZE) list.push(makePlayer("MC", country, strength, r));
  assignNumbers(list, r);
  return list.sort((a, b) => b.ovr - a.ovr);
}
