export type Status = "hit" | "near" | "miss";
export type Arrow = "up" | "down";

/** Resultado de comparar un atributo del intento contra el objetivo. */
export interface Cell {
  status: Status;
  display: string;
  /** Si el objetivo es mayor ("up") o menor ("down") que el intento. */
  arrow?: Arrow;
}

export interface Attribute<T> {
  key: string;
  label: string;
  compare: (guess: T, target: T, today: Date) => Cell;
  /** Qué significa el amarillo en este atributo (para las instrucciones). */
  nearHint: string;
  /** Versión de 1-2 palabras para el ejemplo visual. */
  nearShort: string;
  /** Si el valor es numérico, con flechas ▲▼. */
  numeric?: boolean;
}

export interface Entity {
  id: string;
  name: string;
  /** Dato a verificar: se puede adivinar pero nunca es la respuesta del día. */
  check?: boolean;
}

export interface Player extends Entity {
  club: string;
  league: string;
  nationality: string;
  position: string;
  number: number;
  birthDate: string;
  /** Clubes de toda su carrera (de la trayectoria), para consignas tipo "Jugó en…". */
  clubs?: string[];
  /** Viene de la base ampliada (no se usa para generar retos). */
  extra?: boolean;
  /** Líneas en las que también juega (base ampliada). */
  lines?: ("ARQ" | "DEF" | "MED" | "DEL")[];
  fame?: number;
}

export interface Coach extends Entity {
  team: string;
  league: string;
  nationality: string;
  birthDate: string;
  /** Puesto que jugaba como futbolista ("NJ" = no llegó a profesional). */
  playedAs: string;
  debutYear: number;
}

/** Juegos diarios. Los ids se usan en rutas, almacenamiento y ligas. */
export type GameId = "jugador" | "dt" | "tray" | "traydt" | "once" | "palabra" | "bingo" | "masomenos" | "piramide" | "intruso" | "conexion" | "anios" | "club";

export interface GameDefinition<T extends Entity> {
  id: GameId;
  title: string;
  noun: string;
  maxGuesses: number;
  /** Semilla para el orden diario; cambiarla reordena todo el calendario. */
  seed: number;
  items: T[];
  /** Posibles respuestas del día (sin datos marcados para revisar). */
  targets: T[];
  attributes: Attribute<T>[];
  subtitle: (item: T) => string;
}
