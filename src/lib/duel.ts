/**
 * Duelos 1 contra 1 en línea (Supabase): crear, sumarse, jugar y escuchar al rival en vivo.
 * La clave de cada lugar se guarda en este dispositivo (duel:seat:<id>) y nunca se muestra.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { cloudEnabled, sb } from "./cloud";
import { read, write } from "./storage";

export type Seat = { seat: 0 | 1; token: string };
export type DuelRow<S> = { id: string; version: number; state: S };

export const duelsEnabled = () => cloudEnabled;
export const mySeat = (id: string) => read<Seat | null>(`duel:seat:${id}`, null);
const saveSeat = (id: string, s: Seat) => write(`duel:seat:${id}`, s);

export async function createDuel<S>(game: string, state: S): Promise<string | null> {
  const c = await sb(); if (!c) return null;
  const { data, error } = await c.rpc("duel_create", { p_game: game, p_state: state });
  if (error || !data) return null;
  const { id, token } = data as { id: string; token: string };
  saveSeat(id, { seat: 0, token });
  return id;
}

export async function joinDuel(id: string, name: string): Promise<boolean> {
  const c = await sb(); if (!c) return false;
  const { data, error } = await c.rpc("duel_join", { p_id: id, p_name: name });
  if (error || !data) return false;
  saveSeat(id, { seat: 1, token: data as string });
  return true;
}

export async function loadDuel<S>(id: string): Promise<DuelRow<S> | null> {
  const c = await sb(); if (!c) return null;
  const { data } = await c.from("duels").select("id,version,state").eq("id", id).maybeSingle();
  return (data as DuelRow<S> | null) ?? null;
}

/** Guarda una jugada. false si no era tu turno o alguien jugó antes (hay que recargar). */
export async function pushDuel<S>(id: string, version: number, state: S): Promise<boolean> {
  const seat = mySeat(id); const c = await sb();
  if (!seat || !c) return false;
  const { data, error } = await c.rpc("duel_update", { p_id: id, p_token: seat.token, p_version: version, p_state: state });
  return !error && data === true;
}

export async function skipDuel(id: string): Promise<boolean> {
  const seat = mySeat(id); const c = await sb();
  if (!seat || !c) return false;
  const { data } = await c.rpc("duel_skip", { p_id: id, p_token: seat.token });
  return data === true;
}

/** Revancha: devuelve el id de la partida nueva (la misma si el otro ya la había pedido). */
export async function rematchDuel<S>(id: string, state: S): Promise<string | null> {
  const seat = mySeat(id); const c = await sb();
  if (!seat || !c) return null;
  const { data } = await c.rpc("duel_rematch", { p_id: id, p_token: seat.token, p_state: state });
  if (!data) return null;
  saveSeat(data as string, seat);
  return data as string;
}

/** Escucha los cambios de la partida (en vivo, y cada 4 s por si el canal en vivo falla). */
export function watchDuel<S>(id: string, onRow: (r: DuelRow<S>) => void): () => void {
  let stop = false, ch: RealtimeChannel | null = null, last = -1;
  const emit = (r: DuelRow<S> | null) => { if (r && r.version > last) { last = r.version; onRow(r); } };
  const poll = async () => { if (!stop) emit(await loadDuel<S>(id)); };
  void poll();
  const timer = setInterval(poll, 4000);
  void sb().then((c) => {
    if (!c || stop) return;
    ch = c.channel(`duel-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "duels", filter: `id=eq.${id}` }, (p) => emit(p.new as DuelRow<S>))
      .subscribe();
  });
  return () => { stop = true; clearInterval(timer); if (ch) void sb().then((c) => c?.removeChannel(ch!)); };
}
