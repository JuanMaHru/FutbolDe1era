// Service worker de Fútbol de Primera: abre rápido y funciona sin conexión.
const VERSION = "fdp-v4";
const SHELL = ["/", "/carrera", "/album", "/ligas", "/perfil", "/icons/icon-192-v2.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Archivos estáticos (JS, CSS, imágenes, fuentes): primero el caché.
  const isStatic = url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/img/") || url.pathname.startsWith("/icons/") || url.hostname.includes("fonts.g");
  if (isStatic) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })));
    return;
  }
  // Páginas del sitio: primero la red (datos frescos) y, sin conexión, lo guardado.
  if (url.origin === location.origin && req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((hit) => hit || caches.match("/"))));
  }
});

// Avisos (push): muestra la notificación y, al tocarla, abre (o enfoca) el sitio en la página indicada.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const title = d.title || "Fútbol de Primera";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "¡Ya están los retos de hoy!",
    icon: d.icon || "/icons/icon-192-v2.png",
    badge: "/icons/badge-96-v2.png",
    image: d.image || undefined,
    actions: [{ action: "jugar", title: d.cta || "Jugar" }],
    vibrate: [80, 40, 80],
    tag: d.tag || "fdp",
    renotify: !!d.tag,
    data: { url: d.url || "/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.location.origin));
    if (open) { open.navigate(url); return open.focus(); }
    return self.clients.openWindow(url);
  }));
});
