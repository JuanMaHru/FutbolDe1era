import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { ARTICLES } from "@/lib/guides";
import { SEO_PLAYERS, seoClubs } from "@/lib/seo";

const DAILY = ["", "/jugador", "/dt", "/trayectoria", "/trayectoria/dt", "/once", "/palabra", "/bingo", "/club", "/conexion", "/intruso", "/en-que-anio", "/mas-o-menos", "/piramide"];
const OTHER = ["/tateti", "/mentiroso", "/penales", "/mejor-11", "/carrera", "/modo-dt", "/album", "/vitrina", "/ligas", "/archivo", "/jugadores", "/aviso-legal", "/privacidad", "/guias", "/sobre-nosotros", "/contacto"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...DAILY.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.8 })),
    ...OTHER.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: /privacidad|aviso|contacto/.test(p) ? 0.2 : 0.7 })),
    ...ARTICLES.map((a) => ({ url: `${SITE_URL}/guias/${a.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...SEO_PLAYERS.map((p) => ({ url: `${SITE_URL}/jugadores/${p.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...seoClubs().map((c) => ({ url: `${SITE_URL}/clubes/${c.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
