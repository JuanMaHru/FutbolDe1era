/**
 * Avisa a Bing/Yandex (IndexNow) de todas las páginas del sitemap para que las indexen rápido.
 * La clave es pública a propósito: el archivo /9b05886d7c92ccc29b8746f4b05407ce.txt prueba que el sitio es nuestro.
 */
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";

const KEY = "9b05886d7c92ccc29b8746f4b05407ce";

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("no", { status: 401 });
  const urlList = sitemap().map((u) => u.url);
  const r = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList }),
  });
  return Response.json({ status: r.status, urls: urlList.length });
}
