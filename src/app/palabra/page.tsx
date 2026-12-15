import { GameGuide } from "@/components/GameGuide";
import { PalabraGame } from "@/components/PalabraGame";
export const metadata = { title: "Palabra Crack · Fútbol de Primera", description: "Adiviná el apellido del jugador en seis intentos, como el Wordle pero de fútbol.", alternates: { canonical: "/palabra" } };
export default function Page() {
  return (
    <>
      <PalabraGame />
      <GameGuide id="palabra" />
    </>
  );
}
