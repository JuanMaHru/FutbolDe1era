import playersData from "@/data/players.json";
import extraData from "@/data/players-extra.json";
import coachesData from "@/data/coaches.json";
import type { Coach, GameDefinition, GameId, Player } from "./types";
import { coachAttributes, playerAttributes } from "./compare";
import { COUNTRIES, POSITIONS } from "./meta";
import { careerOf } from "./bios";

export const BRAND = "Fútbol de Primera";

/** Jugadores con los clubes de toda su carrera (para consignas como "Jugó en River"). */
export const PLAYERS: Player[] = (playersData as Player[]).map((p) => ({ ...p, clubs: careerOf(p.id).map((s) => s.club) }));

/**
 * Base ampliada (Wikidata): sirven como respuesta válida en Armá el 11 y como intento en Jugador,
 * pero no se usan para generar los retos del día (así los retos ya publicados no cambian).
 */
export const EXTRA_PLAYERS: Player[] = (extraData as Player[]).map((p) => ({ ...p, extra: true }));
export const ALL_PLAYERS: Player[] = [...PLAYERS, ...EXTRA_PLAYERS];

export const playerGame: GameDefinition<Player> = {
  id: "jugador",
  title: "Jugador",
  noun: "jugador",
  maxGuesses: 8,
  seed: 20261101,
  items: ALL_PLAYERS,
  targets: PLAYERS.filter((p) => !p.check),
  attributes: playerAttributes,
  subtitle: (p) => `${POSITIONS[p.position]?.label ?? p.position} · ${p.club} · ${COUNTRIES[p.nationality]?.flag ?? ""}`,
};

export const coachGame: GameDefinition<Coach> = {
  id: "dt",
  title: "DT",
  noun: "entrenador",
  maxGuesses: 8,
  seed: 19781986,
  items: coachesData as Coach[],
  targets: (coachesData as Coach[]).filter((c) => !c.check),
  attributes: coachAttributes,
  subtitle: (c) => `${c.team} · ${c.playedAs === "NJ" ? "No jugó profesionalmente" : `Jugó de ${POSITIONS[c.playedAs]?.label.toLowerCase()}`} · ${COUNTRIES[c.nationality]?.flag ?? ""}`,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GuessGameId = "jugador" | "dt";
export const GAMES: Record<GuessGameId, GameDefinition<any>> = { jugador: playerGame, dt: coachGame };
export const GAME_IDS: GuessGameId[] = ["jugador", "dt"];
