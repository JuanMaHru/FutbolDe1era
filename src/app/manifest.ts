import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Fútbol de Primera",
    short_name: "Fútbol de 1era",
    description: "Retos diarios de fútbol, Modo Carrera, álbum de figuritas y ligas con amigos. El que sabe, juega.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B1D3A",
    theme_color: "#0B1D3A",
    lang: "es-AR",
    categories: ["games", "sports", "entertainment"],
    icons: [
      { src: "/icons/icon-192-v2.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512-v2.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512-v2.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/screenshots/inicio.webp", sizes: "1080x1920", type: "image/webp", form_factor: "narrow", label: "Retos del día" },
      { src: "/screenshots/carrera.webp", sizes: "1080x1920", type: "image/webp", form_factor: "narrow", label: "Modo Carrera" },
      { src: "/screenshots/album.webp", sizes: "1080x1920", type: "image/webp", form_factor: "narrow", label: "Álbum de figuritas" },
    ],
    shortcuts: [
      { name: "Retos del día", url: "/", icons: [{ src: "/icons/icon-192-v2.png", sizes: "192x192" }] },
      { name: "Modo Carrera", url: "/carrera", icons: [{ src: "/icons/icon-192-v2.png", sizes: "192x192" }] },
      { name: "Álbum", url: "/album", icons: [{ src: "/icons/icon-192-v2.png", sizes: "192x192" }] },
    ],
  };
}
