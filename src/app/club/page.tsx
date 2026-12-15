import { GameGuide } from "@/components/GameGuide";
import { ClubGame } from "@/components/ClubGame";
export const metadata = { alternates: { canonical: "/club" }, title: "¿De qué club es? · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <ClubGame />
      <GameGuide id="club" />
    </>
  );
}
