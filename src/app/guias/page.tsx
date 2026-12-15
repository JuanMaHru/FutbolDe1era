import Link from "next/link";
import { ARTICLES, GAME_GUIDES } from "@/lib/guides";

export const metadata = {
  title: "Guías y trucos de fútbol · Fútbol de Primera",
  description: "Guías para jugar mejor: cómo funcionan los retos diarios, trucos para adivinar jugadores, estrategias de penales, tateti y Mentiroso futbolero.",
  alternates: { canonical: "/guias" },
};

const PATH: Record<string, string> = { jugador: "/jugador", dt: "/dt", trayectoria: "/trayectoria", once: "/once", palabra: "/palabra", bingo: "/bingo", club: "/club", conexion: "/conexion", intruso: "/intruso", "en-que-anio": "/en-que-anio", "mas-o-menos": "/mas-o-menos", piramide: "/piramide", tateti: "/tateti", mentiroso: "/mentiroso", "mejor-11": "/mejor-11", penales: "/penales", carrera: "/carrera", "modo-dt": "/modo-dt" };

export default function Page() {
  return (
    <div className="legal guide">
      <h1>Guías y trucos</h1>
      <p className="lead">Todo para jugar mejor a Fútbol de Primera: reglas, estrategias y de dónde sale cada dato.</p>
      <h2>Artículos</h2>
      <ul className="guide-list">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link href={`/guias/${a.slug}`}><b>{a.title}</b></Link>
            <span className="muted small"> · {a.readMin} min</span>
            <p>{a.description}</p>
          </li>
        ))}
      </ul>
      <h2>Cómo se juega cada juego</h2>
      <p>Cada juego tiene su guía de reglas debajo del tablero. Acá van los accesos directos:</p>
      <ul className="guide-games">
        {Object.entries(GAME_GUIDES).map(([id, g]) => <li key={id}><Link href={PATH[id] ?? `/${id}`}>{g.title}</Link></li>)}
      </ul>
    </div>
  );
}
