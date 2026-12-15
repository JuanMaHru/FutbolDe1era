import { GameGuide } from "@/components/GameGuide";
import { AniosGame } from "@/components/AniosGame";
export const metadata = { alternates: { canonical: "/en-que-anio" }, title: "¿En qué año? · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <AniosGame />
      <GameGuide id="en-que-anio" />
    </>
  );
}
