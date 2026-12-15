import { GameGuide } from "@/components/GameGuide";
import { BingoGame } from "@/components/BingoGame";
export const metadata = { title: "Bingo futbolero · Fútbol de Primera", description: "Completá el cartón con jugadores que cumplan cada casilla. Un bingo de fútbol nuevo todos los días.", alternates: { canonical: "/bingo" } };
export default function Page() {
  return (
    <>
      <BingoGame />
      <GameGuide id="bingo" />
    </>
  );
}
