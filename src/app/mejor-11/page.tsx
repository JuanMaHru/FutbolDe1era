import { GameGuide } from "@/components/GameGuide";
import { Mejor11Game } from "@/components/Mejor11Game";
import { BackLink } from "@/components/GameParts";

export const metadata = {
  title: "¿Quién arma el mejor 11? Ruleta 1 vs 1 · Fútbol de Primera",
  description: "Girá la ruleta, te toca un club y elegí un jugador para tu 11. Desafiá a un amigo, jugá contra la compu o armá el 11 del día.",
  alternates: { canonical: "/mejor-11" },
};

export default function Page() {
  return (
    <div className="game tateti-page">
      <BackLink />
      <h1 className="hero-title tt-title">El mejor <span className="hl">11</span></h1>
      <Mejor11Game />
      <GameGuide id="mejor-11" />
    </div>
  );
}
