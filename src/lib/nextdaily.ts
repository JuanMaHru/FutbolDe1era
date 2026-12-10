/** Qué reto del día sigue: primero los más fáciles de arrancar, después el resto. Se usa en la home y al terminar un juego. */
import { DAILY, type DailyMeta } from "./game/daily-games";
import { dateKey } from "./game/daily";
import { loadState, type BaseState } from "./progress";

const ORDER = ["tray", "jugador", "intruso", "palabra", "anios", "club", "masomenos", "piramide", "dt", "traydt", "conexion", "once", "bingo"];
const rank = (id: string) => { const i = ORDER.indexOf(id); return i < 0 ? 99 : i; };

export function isDone(id: DailyMeta["id"], key = dateKey()): boolean {
  return !!loadState<BaseState>(id, key, { done: false, won: false }).done;
}

/** Retos de hoy que todavía no terminaste, en orden recomendado (el que dejaste a medias va primero). */
export function remainingToday(skip?: string): DailyMeta[] {
  const key = dateKey();
  const left = DAILY.filter((g) => g.id !== skip && !isDone(g.id, key));
  const started = (g: DailyMeta) => { const s = loadState<BaseState>(g.id, key, { done: false, won: false }); return (s.guesses?.length ?? 0) > 0 || !!s.summary; };
  return left.sort((a, b) => Number(started(b)) - Number(started(a)) || rank(a.id) - rank(b.id));
}
