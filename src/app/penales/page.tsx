import { GameGuide } from "@/components/GameGuide";
import { PenalesGame } from "@/components/PenalesGame";
import { BackLink } from "@/components/GameParts";

export const metadata = {
  title: "Penales 1 vs 1 online · Fútbol de Primera",
  description: "Desafiá a un amigo por link: uno elige a dónde y con qué potencia patear, el otro a dónde tirarse. Tanda de penales online.",
  alternates: { canonical: "/penales" },
};

export default function Page() {
  return (
    <div className="game tateti-page">
      <BackLink />
      <h1 className="hero-title tt-title">Penales <span className="hl">1 vs 1</span></h1>
      <PenalesGame />
      <GameGuide id="penales" />
    </div>
  );
}
