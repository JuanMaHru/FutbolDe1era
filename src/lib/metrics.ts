/**
 * Métricas propias, anónimas: cada dispositivo tiene un id al azar; no se manda nombre, correo ni nada personal.
 * Los eventos se juntan y se mandan de a tandas a Supabase (función track_events); se leen en /metricas.
 * Sin Supabase configurado, no hace nada.
 */
import { cloudConfig, cloudEnabled } from "./cloud";
import { read, write } from "./storage";
import { dateKey } from "./game/daily";

type Ev = { d: string; n: string; p?: Record<string, string | number | boolean> };
let queue: Ev[] = [];
/** Juego diario abierto (para asociarle el "compartir"). */
let currentGame = "";
export const setMetricsGame = (g: string) => { currentGame = g; };
export const trackShare = (how: string) => track("share", { game: currentGame || location.pathname.split("/")[1] || "inicio", how });
let timer: ReturnType<typeof setTimeout> | null = null;

function device(): string {
  let id = read<string>("metrics:device", "");
  if (!id) {
    id = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/-/g, "").slice(0, 24);
    write("metrics:device", id);
    write("metrics:first", dateKey());
  }
  return id;
}

function send(evs: Ev[], beacon = false) {
  if (!evs.length) return;
  fetch(`${cloudConfig.url}/rest/v1/rpc/track_events`, {
    method: "POST",
    keepalive: beacon,
    headers: { "Content-Type": "application/json", apikey: cloudConfig.key, Authorization: `Bearer ${cloudConfig.key}` },
    body: JSON.stringify({ p_events: evs }),
  }).catch(() => {});
}
export function flushMetrics(beacon = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  const evs = queue; queue = [];
  send(evs, beacon);
}

/** Registra un evento (se manda en unos segundos, junto con otros). */
export function track(name: string, props?: Ev["p"]) {
  if (typeof window === "undefined" || !cloudEnabled || process.env.NEXT_PUBLIC_STANDALONE === "1") return;
  if (/^(localhost|127\.)/.test(location.hostname)) return; // pruebas locales: no ensucian los números
  queue.push({ d: device(), n: name, ...(props ? { p: props } : {}) });
  if (queue.length >= 20) return flushMetrics();
  if (!timer) timer = setTimeout(() => flushMetrics(), 8000);
}

/** Una visita por día y por dispositivo (con de dónde vino, si es nuevo). */
export function trackVisit() {
  if (typeof window === "undefined") return;
  const today = dateKey();
  if (read<string>("metrics:lastVisit", "") === today) return;
  const isNew = !read<string>("metrics:device", "");
  device();
  write("metrics:lastVisit", today);
  const q = new URLSearchParams(location.search);
  let src = q.get("utm_source") || q.get("ref") || "";
  if (!src && document.referrer) { try { const h = new URL(document.referrer).hostname.replace(/^www\./, ""); if (h !== location.hostname) src = h; } catch { /* */ } }
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches;
  track("visit", { new: isNew, src: src.slice(0, 40), app: !!standalone, lang: read<string>("lang", "es") });
}
