"use client";
import { useEffect, useState } from "react";
import { read, write } from "@/lib/storage";
import { LeaguesHome } from "./LeaguesHome";
import { Tablas } from "./Tablas";

/** Pestaña Ligas: tablas y resultados reales, o la liga con amigos. */
export function LigasTabs() {
  const [tab, setTab] = useState<"tablas" | "amigos">("tablas");
  useEffect(() => setTab(read<"tablas" | "amigos">("ligas:tab", "tablas")), []);
  const go = (t: "tablas" | "amigos") => { setTab(t); write("ligas:tab", t); };
  return (
    <>
      <div className="seg">
        <button className={tab === "tablas" ? "on" : ""} onClick={() => go("tablas")}>📊 Tablas y resultados</button>
        <button className={tab === "amigos" ? "on" : ""} onClick={() => go("amigos")}>👥 Con amigos</button>
      </div>
      {tab === "tablas" ? <Tablas /> : (
        <>
          <p className="lead">Cada reto diario suma puntos (10 si la clavás al primero, 0 si no sale). La tabla se reinicia cada lunes.</p>
          <LeaguesHome />
        </>
      )}
    </>
  );
}
