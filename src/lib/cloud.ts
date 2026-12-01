/**
 * Cuentas (opcional): iniciar sesión con Google y guardar el progreso en la nube con Supabase.
 * Se activa solo si están las variables públicas NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
 * (la "anon key" es pública por diseño: la seguridad la dan las reglas de la tabla, ver supabase/schema.sql).
 * Sin cuenta, todo sigue funcionando como siempre, guardado en el dispositivo.
 *
 * Qué se guarda: todas las claves del juego en localStorage ("primera:v1:*"), como un único documento por usuario.
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Acepta la dirección del proyecto aunque la hayan copiado de "Data API" (con /rest/v1 al final).
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const cloudEnabled = !!(URL && KEY);
/** Para llamadas sueltas (métricas con keepalive al cerrar la pestaña). */
export const cloudConfig = { url: URL ?? "", key: KEY ?? "" };
const PREFIX = "primera:v1:";
/** Claves que no se sincronizan (preferencias del dispositivo). */
const LOCAL_ONLY = new Set(["lang", "theme", "sound", "cloud:last", "cloud:user", "metrics:device", "metrics:first", "metrics:lastVisit", "push:on"]);
export const CLOUD_EVENT = "primera:cloud";

let client: SupabaseClient | null = null;
export async function sb(): Promise<SupabaseClient | null> {
  if (!cloudEnabled) return null;
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  return client;
}

export type Snapshot = Record<string, string>;
/** Foto de todo el progreso guardado en este dispositivo. */
export function localSnapshot(): Snapshot {
  const out: Snapshot = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(PREFIX)) continue;
      const short = k.slice(PREFIX.length);
      if (LOCAL_ONLY.has(short)) continue;
      out[short] = localStorage.getItem(k)!;
    }
  } catch { /* sin almacenamiento */ }
  return out;
}
/** Reemplaza el progreso del dispositivo por el de la cuenta (las preferencias locales se mantienen). */
export function restoreSnapshot(s: Snapshot) {
  try {
    const mine = Object.keys(localSnapshot());
    mine.forEach((k) => localStorage.removeItem(PREFIX + k));
    Object.entries(s).forEach(([k, v]) => localStorage.setItem(PREFIX + k, v));
  } catch { /* noop */ }
}
/** Un resumen para comparar dos progresos (lo que la persona reconoce). */
export function summary(s: Snapshot) {
  const j = <T,>(k: string, f: T): T => { try { return s[k] ? (JSON.parse(s[k]) as T) : f; } catch { return f; } };
  const profile = j<{ reputation?: number; results?: Record<string, unknown> }>("profile", {});
  const album = j<{ pasted?: string[] }>("album", {});
  const career = j<{ season?: number; name?: string } | null>("career", null);
  return { reputation: profile.reputation ?? 0, days: Object.keys(profile.results ?? {}).length, stickers: album.pasted?.length ?? 0, career: career ? `${career.name} (temporada ${career.season})` : null };
}

export async function currentUser(): Promise<User | null> {
  const c = await sb();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user ?? null;
}
export async function onAuth(cb: (u: User | null) => void) {
  const c = await sb();
  if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange((_e, session) => cb(session?.user ?? null));
  return () => data.subscription.unsubscribe();
}
export async function signInWithGoogle() {
  const c = await sb();
  if (!c) return;
  await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/perfil` } });
}
/** Borra la cuenta y el progreso guardado en la nube (lo de este dispositivo queda). */
export async function deleteAccount(): Promise<boolean> {
  const c = await sb();
  if (!c) return false;
  const { error } = await c.rpc("delete_my_account");
  if (error) return false;
  await c.auth.signOut();
  return true;
}
export async function signOut() {
  const c = await sb();
  await c?.auth.signOut();
}

/** Progreso guardado en la cuenta (null si nunca se guardó). */
export async function fetchRemote(): Promise<{ data: Snapshot; updated: string } | null> {
  const c = await sb(); const u = await currentUser();
  if (!c || !u) return null;
  const { data, error } = await c.from("saves").select("data, updated_at").eq("user_id", u.id).maybeSingle();
  if (error || !data) return null;
  return { data: data.data as Snapshot, updated: data.updated_at as string };
}
/** Sube el progreso de este dispositivo a la cuenta. */
export async function pushLocal(): Promise<boolean> {
  const c = await sb(); const u = await currentUser();
  if (!c || !u) return false;
  const { error } = await c.from("saves").upsert({ user_id: u.id, data: localSnapshot(), updated_at: new Date().toISOString() });
  if (!error) { try { localStorage.setItem(PREFIX + "cloud:last", JSON.stringify(Date.now())); } catch { /* noop */ } }
  return !error;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let signedIn = false;
/** Lo marca la cuenta cuando hay sesión y ya se eligió qué progreso usar. */
export const setSyncing = (v: boolean) => { signedIn = v; };
/** Guardado automático: unos segundos después de cada cambio, y al salir de la página. */
export function scheduleSync() {
  if (!cloudEnabled || !signedIn) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; pushLocal().then((ok) => ok && window.dispatchEvent(new Event(CLOUD_EVENT))); }, 4000);
}
export function flushSync() {
  if (timer && signedIn) { clearTimeout(timer); timer = null; void pushLocal(); }
}
