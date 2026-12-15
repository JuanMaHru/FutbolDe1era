import { GameGuide } from "@/components/GameGuide";
import { TatetiGame } from "@/components/TatetiGame";
import { BackLink } from "@/components/GameParts";

export const metadata = {
  title: "Tateti futbolero 1 vs 1 · Fútbol de Primera",
  description: "Desafiá a un amigo por link: nombren jugadores que cumplan club y país, y ganá con tres en línea.",
  alternates: { canonical: "/tateti" },
};

export default function Page() {
  return (
    <div className="game tateti-page">
      <BackLink />
      <h1 className="hero-title tt-title">Tateti <span className="hl">1 vs 1</span></h1>
      <TatetiGame />
      <GameGuide id="tateti" />
    </div>
  );
}
