// Manda un aviso (Web Push) a todos los dispositivos anotados en Supabase (tabla push_subs).
// Lo corre .github/workflows/avisos.yml. Necesita los secretos SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y VAPID_PRIVATE_KEY.
// Uso: node tools/send_push.mjs "Título" "Texto" "/ruta"   (sin argumentos: el aviso diario de retos nuevos)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const webpush = require("web-push");

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PRIVATE_KEY } = process.env;
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || "BMRpQTq-x2vp_0RNbW5eyZMNrMOYWoI7Nn8akWm34P59UrW1AZFnb2Ek05dDQat3JQL_BBTok1lMF-NmwmV3Dxw";
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PRIVATE_KEY) {
  console.log("Faltan secretos (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PRIVATE_KEY): no se manda nada.");
  process.exit(0);
}

// Tipos de notificación (MODO): diario (retos nuevos, a todos), racha (a la noche, a quien no jugó hoy),
// semanal (lunes, a todos), sobres (sábado, a quien tiene sobres sin abrir), manual (título y texto a mano).
const MODO = (process.env.MODO || "").trim() || (process.argv[2] ? "manual" : "diario");
const DAILY = [
  ["¡Ya están los retos de hoy!", "Jugador, DT, Trayectoria y más. ¿Cuántos sacás hoy?"],
  ["Nuevo día, nuevos retos", "Hay un jugador misterioso esperándote. No cortes la racha."],
  ["¿Quién es el de hoy?", "Los retos diarios se renovaron. Entrá y demostrá que sabés."],
  ["Se renovaron los retos", "Sumá reputación y abrí sobres para tu álbum."],
  ["Tu racha te espera", "Ya están los desafíos del día. ¡A jugar!"],
  ["Retos nuevos en la cancha", "Armá el 11, adiviná la trayectoria y más."],
  ["¡Arrancó el día de fútbol!", "Nuevos desafíos diarios, iguales para todos."],
];
const WEEKLY = [
  ["Arrancó la semana ⚽", "Retos nuevos todos los días y las tablas de la liga actualizadas."],
  ["Semana nueva, cancha nueva", "¿Esta semana la completás sin cortar la racha?"],
  ["Lunes de fútbol", "Mirá cómo quedó la fecha y jugá el reto de hoy."],
];
const [argTitle, argBody, argUrl] = process.argv.slice(2).map((x) => (x ?? "").trim());
const day = Math.floor(Date.now() / 86400000);
const todayAR = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
const daysAgo = (d) => (d ? Math.round((Date.parse(todayAR) - Date.parse(d)) / 86400000) : 999);

/** Qué le llega a cada dispositivo (null = no se le manda nada). */
function messageFor(s) {
  if (MODO === "manual" && !argTitle && !argBody) { const [t, b] = DAILY[day % DAILY.length]; return { title: t, body: b, url: "/", tag: "retos-del-dia" }; }
  if (MODO === "manual") return { title: argTitle || "Fútbol de Primera", body: argBody, url: argUrl || "/", tag: "novedad" };
  if (MODO === "diario") { const [t, b] = DAILY[day % DAILY.length]; return { title: t, body: b, url: "/", tag: "retos-del-dia" }; }
  if (MODO === "semanal") { const [t, b] = WEEKLY[Math.floor(day / 7) % WEEKLY.length]; return { title: t, body: b, url: "/ligas", tag: "semanal" }; }
  if (MODO === "racha") {
    // Solo a quien jugó hace poco (ayer o anteayer) y todavía no jugó hoy.
    const ago = daysAgo(s.last_play);
    if (ago < 1 || ago > 2) return null;
    return s.streak >= 2 && ago === 1
      ? { title: `🔥 No cortes tu racha de ${s.streak} días`, body: "Te falta jugar el reto de hoy. Te toma un minuto.", url: "/", tag: "racha" }
      : { title: "Te falta el reto de hoy", body: "El jugador misterioso te está esperando. ¿Lo sacás?", url: "/jugador", tag: "racha" };
  }
  if (MODO === "sobres") {
    if (!(s.packs > 0) || daysAgo(s.last_play) > 14) return null;
    return { title: s.packs === 1 ? "Tenés un sobre sin abrir" : `Tenés ${s.packs} sobres sin abrir`, body: "Abrilos y pegá las figuritas en tu álbum.", url: "/album", tag: "sobres" };
  }
  return null;
}

webpush.setVapidDetails("https://futbol-de1era.vercel.app", VAPID_PUBLIC, VAPID_PRIVATE_KEY);
const headers = { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };
const base = SUPABASE_URL.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");

let subs = [], from = 0;
for (;;) {
  const r = await fetch(`${base}/rest/v1/push_subs?select=endpoint,p256dh,auth,last_play,streak,packs&order=endpoint`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
  if (!r.ok) { console.error("No se pudo leer push_subs:", r.status, await r.text()); process.exit(1); }
  const page = await r.json();
  subs = subs.concat(page);
  if (page.length < 1000) break;
  from += 1000;
}
console.log(`Modo ${MODO}: ${subs.length} dispositivos anotados.`);

let ok = 0, gone = 0, fail = 0, skipped = 0;
const dead = [];
for (let i = 0; i < subs.length; i += 50) {
  await Promise.all(subs.slice(i, i + 50).map(async (s) => {
    try {
      const msg = messageFor(s);
      if (!msg) { skipped++; return; }
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 6 * 3600, urgency: "normal" });
      ok++;
    } catch (e) {
      // 404/410: el dispositivo ya no acepta avisos (desinstaló o bloqueó): se borra.
      if (e.statusCode === 404 || e.statusCode === 410) { gone++; dead.push(s.endpoint); } else { fail++; }
    }
  }));
}
for (const ep of dead) {
  await fetch(`${base}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(ep)}`, { method: "DELETE", headers });
}
console.log(`Listo: ${ok} enviados, ${skipped} sin mensaje para hoy, ${gone} dados de baja, ${fail} con error.`);
