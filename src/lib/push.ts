/**
 * Avisos al celular (Web Push): "¡Ya están los retos de hoy!", novedades, etc.
 * El dispositivo se anota en Supabase (supabase/schema.sql → push_subs) y el envío lo hace
 * tools/send_push.mjs desde GitHub Actions (.github/workflows/avisos.yml).
 * En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o más).
 */
import { sb, cloudEnabled } from "./cloud";
import { read, write } from "./storage";
import { loadProfile } from "./progress";
import { loadAlbum } from "./album";
import { dateKey, keyToDate } from "./game/daily";

/** Clave pública VAPID (es pública por diseño; la privada vive como secreto en GitHub). */
export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "BMRpQTq-x2vp_0RNbW5eyZMNrMOYWoI7Nn8akWm34P59UrW1AZFnb2Ek05dDQat3JQL_BBTok1lMF-NmwmV3Dxw";

export type PushState = "unsupported" | "ios-install" | "denied" | "off" | "on";

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function pushSupported(): boolean {
  return typeof window !== "undefined" && cloudEnabled && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function pushState(): Promise<PushState> {
  if (typeof window === "undefined") return "unsupported";
  if (isIOS() && !standalone()) return "ios-install";
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub && read<boolean>("push:on", false) ? "on" : "off";
}

function keyBytes(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Pide permiso y anota el dispositivo. true si quedó activado. */
export async function enablePush(lang = "es"): Promise<boolean> {
  if (!pushSupported()) return false;
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return false;
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) as BufferSource }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const c = await sb();
  const { error } = (await c?.rpc("subscribe_push", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_lang: lang })) ?? { error: new Error("sin nube") };
  if (error) return false;
  write("push:on", true);
  void syncPushState(true);
  return true;
}

export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    const c = await sb();
    await c?.rpc("unsubscribe_push", { p_endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  write("push:on", false);
}

/** Días seguidos jugando al menos un reto (cuenta hasta hoy o hasta ayer, si hoy todavía no jugó). */
export function playStreak(): { last: string | null; streak: number } {
  const days = new Set(Object.keys(loadProfile().results ?? {}));
  if (!days.size) return { last: null, streak: 0 };
  const last = [...days].sort().pop()!;
  const prev = (k: string) => { const d = keyToDate(k); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const today = dateKey();
  if (last !== today && last !== prev(today)) return { last, streak: 0 };
  let n = 0;
  for (let k = last; days.has(k); k = prev(k)) n++;
  return { last, streak: n };
}

let lastSync = 0;
/** Avisa al servidor cuándo jugó, su racha y cuántos sobres tiene (para las notificaciones personalizadas). */
export async function syncPushState(force = false) {
  if (typeof window === "undefined" || !read<boolean>("push:on", false) || !("serviceWorker" in navigator)) return;
  if (!force && Date.now() - lastSync < 60_000) return;
  lastSync = Date.now();
  try {
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (!sub) return;
    const { last, streak } = playStreak();
    const c = await sb();
    await c?.rpc("push_state", { p_endpoint: sub.endpoint, p_last_play: last, p_streak: streak, p_packs: loadAlbum().packs.length });
  } catch { /* sin conexión: se manda la próxima vez */ }
}
