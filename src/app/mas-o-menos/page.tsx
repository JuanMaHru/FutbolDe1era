import { GameGuide } from "@/components/GameGuide";
import { MasOMenosGame } from "@/components/MasOMenosGame";
export const metadata = { alternates: { canonical: "/mas-o-menos" }, title: "Más o Menos · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <MasOMenosGame />
      <GameGuide id="mas-o-menos" />
    </>
  );
}
