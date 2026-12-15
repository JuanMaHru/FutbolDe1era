import { GameGuide } from "@/components/GameGuide";
import { IntrusoGame } from "@/components/IntrusoGame";
export const metadata = { alternates: { canonical: "/intruso" }, title: "El intruso · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <IntrusoGame />
      <GameGuide id="intruso" />
    </>
  );
}
