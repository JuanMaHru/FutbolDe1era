import { GameGuide } from "@/components/GameGuide";
import { PyramidGame } from "@/components/PyramidGame";
export const metadata = { alternates: { canonical: "/piramide" }, title: "Pirámide · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <PyramidGame />
      <GameGuide id="piramide" />
    </>
  );
}
