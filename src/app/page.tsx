import type { Metadata } from "next";
export const metadata: Metadata = { alternates: { canonical: "/" } };
import { InstallApp } from "@/components/InstallApp";
import { HomeCards } from "@/components/HomeCards";
import { ClubBanner } from "@/components/ClubBanner";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";

const LD = [
  { "@context": "https://schema.org", "@type": "WebSite", name: "Fútbol de Primera", alternateName: ["Futbol de Primera", "Fútbol de 1era", "Futbol de 1era"], url: SITE_URL, inLanguage: "es", sameAs: ["https://www.instagram.com/futbol.de1era/"] },
  { "@context": "https://schema.org", "@type": "VideoGame", name: "Fútbol de Primera", url: SITE_URL, genre: ["Trivia", "Deportes"], gamePlatform: "Web", applicationCategory: "Game", operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "ARS" }, description: "Juegos de fútbol diarios: adiviná el jugador, el DT y la trayectoria, desafiá a tus amigos 1 vs 1 y armá tu carrera." },
];

export default function Home() {
  return (
    <>
      <h1 className="hero-title">El que sabe, <span className="hl">juega.</span></h1>
      <p className="lead">
        Retos diarios iguales para todos. Tu conocimiento de fútbol es tu stat: cada acierto suma para tu liga y para tu carrera.
      </p>
      <HomeCards after={<><InstallApp /><ClubBanner /></>} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD) }} />
      <section className="seo-about">
        <h2>Fútbol de Primera: juegos de fútbol todos los días</h2>
        <p>
          Adiviná el jugador misterioso y el DT del día, descubrí de quién es la trayectoria, completá el bingo futbolero y armá tu once.
          Desafiá a tus amigos al <Link href="/tateti">tateti futbolero</Link> o al <Link href="/mentiroso">Mentiroso</Link>, jugá tu propia carrera
          y llená el álbum de figuritas. Gratis, sin apuestas y sin instalar nada. Mirá también las <Link href="/jugadores">trayectorias de jugadores y clubes</Link>.
        </p>
      </section>
    </>
  );
}
