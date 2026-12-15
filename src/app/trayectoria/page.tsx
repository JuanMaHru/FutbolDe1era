import { GameGuide } from "@/components/GameGuide";
import { TrayectoriaGame } from "@/components/TrayectoriaGame";
export const metadata = { alternates: { canonical: "/trayectoria" }, title: "Trayectoria · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <TrayectoriaGame kind="jugador" />
      <GameGuide id="trayectoria" />
    </>
  );
}
