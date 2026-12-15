import { GameGuide } from "@/components/GameGuide";
import type { Metadata } from "next";
import { GuessGame } from "@/components/GuessGame";

export const metadata: Metadata = { alternates: { canonical: "/dt" }, title: "Adiviná el DT · Fútbol de Primera" };

export default function Page() {
  return (
    <>
      <GuessGame gameId="dt" />
      <GameGuide id="dt" />
    </>
  );
}
