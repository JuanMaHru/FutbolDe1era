import { GameGuide } from "@/components/GameGuide";
import { CareerApp } from "@/components/career/CareerApp";
export const metadata = { alternates: { canonical: "/carrera" }, title: "Modo Carrera · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <CareerApp />
      <GameGuide id="carrera" />
    </>
  );
}
