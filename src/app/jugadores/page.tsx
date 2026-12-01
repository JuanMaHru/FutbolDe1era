import type { Metadata } from "next";
import Link from "next/link";
import { SEO_PLAYERS, seoClubs } from "@/lib/seo";
import { clubName } from "@/lib/clubs";

export const metadata: Metadata = {
  title: "Jugadores y clubes: trayectorias · Fútbol de Primera",
  description: "Trayectorias de los futbolistas más conocidos del mundo y de la Liga Argentina, y qué jugadores pasaron por cada club.",
  alternates: { canonical: "/jugadores" },
};

export default function Page() {
  const players = [...SEO_PLAYERS].sort((a, b) => a.name.localeCompare(b.name, "es"));
  return (
    <article className="seo-page">
      <h1>Jugadores y clubes</h1>
      <p className="muted">Trayectorias de {players.length} futbolistas y qué jugadores pasaron por cada club. Todos aparecen en los juegos de Fútbol de Primera.</p>
      <h2>Clubes</h2>
      <div className="seo-tags">{seoClubs().map((c) => <Link key={c.id} href={`/clubes/${c.id}`}>{clubName(c.name)}</Link>)}</div>
      <h2>Jugadores</h2>
      <div className="seo-tags">{players.map((p) => <Link key={p.id} href={`/jugadores/${p.id}`}>{p.name}</Link>)}</div>
    </article>
  );
}
