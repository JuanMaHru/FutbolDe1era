import { GameGuide } from "@/components/GameGuide";
import { MentirosoGame } from "@/components/MentirosoGame";
import { BackLink } from "@/components/GameParts";

export const metadata = {
  title: "Mentiroso futbolero 1 vs 1 · Fútbol de Primera",
  description: "Apostá cuántos jugadores podés nombrar. Si no te creen, demostralo. Desafiá a un amigo por link.",
  alternates: { canonical: "/mentiroso" },
};

export default function Page() {
  return (
    <div className="game tateti-page">
      <BackLink />
      <h1 className="hero-title tt-title">Mentiroso <span className="hl">1 vs 1</span></h1>
      <MentirosoGame />
      <GameGuide id="mentiroso" />
    </div>
  );
}
