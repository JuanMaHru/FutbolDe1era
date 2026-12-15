import { GameGuide } from "@/components/GameGuide";
import { DTApp } from "@/components/dt/DTApp";
export const metadata = { alternates: { canonical: "/modo-dt" }, title: "Modo DT · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <DTApp />
      <GameGuide id="modo-dt" />
    </>
  );
}
