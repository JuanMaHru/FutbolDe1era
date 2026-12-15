import { GameGuide } from "@/components/GameGuide";
import { ConexionGame } from "@/components/ConexionGame";
export const metadata = { alternates: { canonical: "/conexion" }, title: "¿Quién jugó con quién? · Fútbol de Primera" };
export default function Page() {
  return (
    <>
      <ConexionGame />
      <GameGuide id="conexion" />
    </>
  );
}
