import { GameGuide } from "@/components/GameGuide";
import { OnceGame } from "@/components/OnceGame";
export const metadata = { title: "Armá el 11 · Fútbol de Primera", description: "Armá un once con jugadores que cumplan cada consigna. Un desafío de fútbol nuevo todos los días.", alternates: { canonical: "/once" } };
export default function Page() {
  return (
    <>
      <OnceGame />
      <GameGuide id="once" />
    </>
  );
}
