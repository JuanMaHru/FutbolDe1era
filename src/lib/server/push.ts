/**
 * Envío de notificaciones (Web Push) desde el servidor de Vercel.
 * Variables (solo servidor): SUPABASE_SERVICE_ROLE_KEY, VAPID_PRIVATE_KEY. La URL de Supabase es la pública.
 * Tipos: diario (retos nuevos), racha (a la noche, a quien no jugó hoy), semanal (lunes), sobres (sábado), manual.
 */
import webpush from "web-push";
import { VAPID_PUBLIC } from "../push";

export type Modo = "diario" | "racha" | "semanal" | "sobres" | "manual";
type Sub = { endpoint: string; p256dh: string; auth: string; last_play: string | null; streak: number; packs: number };
type Msg = { title: string; body: string; url: string; tag: string; image?: string; cta?: string };

const DAILY: [string, string][] = [
  ["¡Ya están los retos de hoy!", "Jugador, DT, Trayectoria y más. ¿Cuántos sacás hoy?"],
  ["Nuevo día, nuevos retos", "Hay un jugador misterioso esperándote. No cortes la racha."],
  ["¿Quién es el de hoy?", "Los retos diarios se renovaron. Entrá y demostrá que sabés."],
  ["Se renovaron los retos", "Sumá reputación y abrí sobres para tu álbum."],
  ["Tu racha te espera", "Ya están los desafíos del día. ¡A jugar!"],
  ["Retos nuevos en la cancha", "Armá el 11, adiviná la trayectoria y más."],
  ["¡Arrancó el día de fútbol!", "Nuevos desafíos diarios, iguales para todos."],
];
const WEEKLY: [string, string][] = [
  ["Arrancó la semana ⚽", "Retos nuevos todos los días y las tablas de la liga actualizadas."],
  ["Semana nueva, cancha nueva", "¿Esta semana la completás sin cortar la racha?"],
  ["Lunes de fútbol", "Mirá cómo quedó la fecha y jugá el reto de hoy."],
];

export const supabaseBase = () => (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
const svcHeaders = () => { const k = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""; return { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json" }; };
export const pushConfigured = () => !!(supabaseBase() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.VAPID_PRIVATE_KEY);

const todayAR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
const daysAgo = (d: string | null) => (d ? Math.round((Date.parse(todayAR()) - Date.parse(d)) / 86400000) : 999);

const IMG: Record<string, string> = { "retos-del-dia": "retos", racha: "racha", semanal: "semanal", sobres: "sobres" };
const CTA: Record<string, string> = { "retos-del-dia": "Jugar", racha: "Jugar ahora", semanal: "Ver", sobres: "Abrir sobres" };
/** Suma la imagen grande y el botón según el tipo de aviso. */
function decorate(m: Msg | null): Msg | null {
  if (!m) return m;
  const k = IMG[m.tag];
  return { ...m, image: m.image || `/img/notif/${k ?? "novedad"}.jpg`, cta: m.cta || CTA[m.tag] || "Jugar" };
}
function messageFor(modo: Modo, s: Sub, manual?: Partial<Msg>): Msg | null { return decorate(rawMessage(modo, s, manual)); }
function rawMessage(modo: Modo, s: Sub, manual?: Partial<Msg>): Msg | null {
  const day = Math.floor(Date.now() / 86400000);
  if (modo === "manual") return { title: manual?.title || "Fútbol de Primera", body: manual?.body ?? "", url: manual?.url || "/", tag: manual?.tag || "novedad", image: manual?.image, cta: manual?.cta };
  if (modo === "diario") { const [t, b] = DAILY[day % DAILY.length]; return { title: t, body: b, url: "/", tag: "retos-del-dia" }; }
  if (modo === "semanal") { const [t, b] = WEEKLY[Math.floor(day / 7) % WEEKLY.length]; return { title: t, body: b, url: "/ligas", tag: "semanal" }; }
  if (modo === "racha") {
    const ago = daysAgo(s.last_play);
    if (ago < 1 || ago > 2) return null;
    return s.streak >= 2 && ago === 1
      ? { title: `🔥 No cortes tu racha de ${s.streak} días`, body: "Te falta jugar el reto de hoy. Te toma un minuto.", url: "/", tag: "racha" }
      : { title: "Te falta el reto de hoy", body: "El jugador misterioso te está esperando. ¿Lo sacás?", url: "/jugador", tag: "racha" };
  }
  if (modo === "sobres") {
    if (!(s.packs > 0) || daysAgo(s.last_play) > 14) return null;
    return { title: s.packs === 1 ? "Tenés un sobre sin abrir" : `Tenés ${s.packs} sobres sin abrir`, body: "Abrilos y pegá las figuritas en tu álbum.", url: "/album", tag: "sobres" };
  }
  return null;
}

export async function sendPush(modo: Modo, manual?: Partial<Msg>) {
  if (!pushConfigured()) return { error: "sin-configurar" as const };
  webpush.setVapidDetails("https://futbol-de1era.vercel.app", VAPID_PUBLIC, process.env.VAPID_PRIVATE_KEY!);
  const base = supabaseBase();
  let subs: Sub[] = [];
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${base}/rest/v1/push_subs?select=endpoint,p256dh,auth,last_play,streak,packs&order=endpoint`, { headers: { ...svcHeaders(), Range: `${from}-${from + 999}` }, cache: "no-store" });
    if (!r.ok) return { error: `supabase ${r.status}` };
    const page = (await r.json()) as Sub[];
    subs = subs.concat(page);
    if (page.length < 1000) break;
  }
  let ok = 0, skipped = 0, gone = 0, fail = 0;
  const dead: string[] = [];
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(subs.slice(i, i + 50).map(async (s) => {
      const msg = messageFor(modo, s, manual);
      if (!msg) { skipped++; return; }
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 6 * 3600, urgency: "normal" });
        ok++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { gone++; dead.push(s.endpoint); } else fail++;
      }
    }));
  }
  for (const ep of dead) await fetch(`${base}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(ep)}`, { method: "DELETE", headers: svcHeaders() });
  return { modo, total: subs.length, ok, skipped, gone, fail };
}

/** Novedades de src/data/novedades.json que todavía no se anunciaron (se anotan en la tabla news_sent). */
export async function sendNews(news: { id: string; titulo: string; texto?: string; ruta?: string; imagen?: string; boton?: string }[]) {
  if (!pushConfigured() || !news.length) return [];
  const base = supabaseBase();
  const r = await fetch(`${base}/rest/v1/news_sent?select=id`, { headers: svcHeaders(), cache: "no-store" });
  if (!r.ok) return [];
  const sent = new Set(((await r.json()) as { id: string }[]).map((x) => x.id));
  const out = [];
  for (const n of news.filter((x) => x.id && !sent.has(x.id)).slice(0, 2)) {
    await fetch(`${base}/rest/v1/news_sent`, { method: "POST", headers: { ...svcHeaders(), Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ id: n.id }) });
    out.push({ id: n.id, ...(await sendPush("manual", { title: n.titulo, body: n.texto ?? "", url: n.ruta ?? "/", tag: `novedad-${n.id}`, image: n.imagen, cta: n.boton ?? "Probar" })) });
  }
  return out;
}

/** ¿El token de sesión de Supabase es de un administrador? (para mandar notificaciones a mano desde /metricas). */
export async function isAdminToken(token: string): Promise<boolean> {
  const base = supabaseBase(), anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!token || !base) return false;
  const u = await fetch(`${base}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!u.ok) return false;
  const email = ((await u.json()) as { email?: string }).email;
  if (!email) return false;
  const a = await fetch(`${base}/rest/v1/admins?select=email&email=eq.${encodeURIComponent(email)}`, { headers: svcHeaders(), cache: "no-store" });
  return a.ok && ((await a.json()) as unknown[]).length > 0;
}
