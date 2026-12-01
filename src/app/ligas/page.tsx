import type { Metadata } from "next";
import { LigasTabs } from "@/components/LigasTabs";

export const metadata: Metadata = { alternates: { canonical: "/ligas" }, title: "Ligas · Fútbol de Primera" };

export default function Page() {
  return (
    <>
      <h1>Ligas</h1>
      <LigasTabs />
    </>
  );
}
