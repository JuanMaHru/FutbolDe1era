"use client";
import { useEffect, useState } from "react";
import type { Player } from "./types";

/**
 * Base ampliada de jugadores (Wikidata, ~2.600) + todos los de los planteles (~7.000). Se carga aparte, solo en los juegos que la usan,
 * y no participa en la generación de los retos del día (así los retos publicados no cambian).
 */
type Raw = { clubs: string[]; leagues: string[]; rows: [string, number, number, string, string, number, string, number[], number, string][] };
type L4 = "ARQ" | "DEF" | "MED" | "DEL";
const LINE_OF: Record<string, L4> = { A: "ARQ", D: "DEF", M: "MED", F: "DEL" };
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let cache: Player[] | null = null;
let pending: Promise<Player[]> | null = null;
export function loadExtraPlayers(): Promise<Player[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= import("@/data/players-extra.json").then((m) => {
    const d = (m.default ?? m) as unknown as Raw;
    const list: Player[] = d.rows.map(([name, club, league, nationality, position, number, birthDate, clubs, fame, lines]) => ({
      id: slugify(name), name, club: d.clubs[club], league: d.leagues[league], nationality, position, number, birthDate,
      clubs: clubs.map((i) => d.clubs[i]), fame, extra: true, lines: lines ? [...lines].map((c) => LINE_OF[c]) : undefined,
    }));
    return list;
  }).then(async (list) => {
    // Además, todos los jugadores de los planteles (Wikipedia/Wikidata) como OPCIONES para responder.
    // Nunca son la respuesta de un reto: los retos se eligen de la base curada.
    try {
      const [sq, world] = await Promise.all([import("@/data/squads.json"), import("../career/world")]);
      const raw = (sq.default ?? sq) as unknown as { squads: Record<string, [string, string, number, string, number, number, number, string, string?][]> };
      const seen = new Set(list.map((p) => p.id));
      const year = new Date().getFullYear();
      for (const [club, rows] of Object.entries(raw.squads)) {
        const league = world.LEAGUES[world.clubInfo(club).league]?.name ?? "";
        for (const [name, pos, age, nat, num, , , , birth] of rows) {
          const id = slugify(name);
          if (seen.has(id)) continue;
          seen.add(id);
          list.push({ id, name, club, league, nationality: nat, position: pos, number: num, birthDate: birth || `${year - age}-07-01`, clubs: [club], fame: 0, extra: true } as Player);
        }
      }
    } catch { /* sin planteles: queda la base ampliada */ }
    cache = list;
    return list;
  });
  return pending;
}

/** Jugadores de la base ampliada (vacío hasta que cargan). */
export function useExtraPlayers(enabled = true): Player[] {
  const [list, setList] = useState<Player[]>(cache ?? []);
  useEffect(() => {
    if (!enabled || cache) { if (cache) setList(cache); return; }
    let alive = true;
    loadExtraPlayers().then((l) => alive && setList(l)).catch(() => {});
    return () => { alive = false; };
  }, [enabled]);
  return list;
}
