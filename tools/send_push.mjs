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

// Aviso diario: cambia el texto según el día para que no sea siempre igual.
const DAILY = [
  ["¡Ya están los retos de hoy!", "Jugador, DT, Trayectoria y más. ¿Cuántos sacás hoy?"],
  ["Nuevo día, nuevos retos", "Hay un jugador misterioso esperándote. No cortes la racha."],
  ["¿Quién es el de hoy?", "Los retos diarios se renovaron. Entrá y demostrá que sabés."],
  ["Se renovaron los retos", "Sumá reputación y abrí sobres para tu álbum."],
  ["Tu racha te espera", "Ya están los desafíos del día. ¡A jugar!"],
  ["Retos nuevos en la cancha", "Armá el 11, adiviná la trayectoria y más."],
  ["¡Arrancó el día de fútbol!", "Nuevos desafíos diarios, iguales para todos."],
];
const [argTitle, argBody, argUrl] = process.argv.slice(2).map((x) => (x ?? "").trim());
const day = Math.floor(Date.now() / 86400000);
const [dTitle, dBody] = DAILY[day % DAILY.length];
const payload = JSON.stringify({
  title: argTitle || dTitle,
  body: argBody || dBody,
  url: argUrl || "/",
  tag: argTitle ? "novedad" : "retos-del-dia",
});

webpush.setVapidDetails("https://futbol-de1era.vercel.app", VAPID_PUBLIC, VAPID_PRIVATE_KEY);
const headers = { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };
const base = SUPABASE_URL.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");

let subs = [], from = 0;
for (;;) {
  const r = await fetch(`${base}/rest/v1/push_subs?select=endpoint,p256dh,auth&order=endpoint`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
  if (!r.ok) { console.error("No se pudo leer push_subs:", r.status, await r.text()); process.exit(1); }
  const page = await r.json();
  subs = subs.concat(page);
  if (page.length < 1000) break;
  from += 1000;
}
console.log(`Enviando a ${subs.length} dispositivos: ${payload}`);

let ok = 0, gone = 0, fail = 0;
const dead = [];
for (let i = 0; i < subs.length; i += 50) {
  await Promise.all(subs.slice(i, i + 50).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: "normal" });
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
console.log(`Listo: ${ok} enviados, ${gone} dados de baja, ${fail} con error.`);
