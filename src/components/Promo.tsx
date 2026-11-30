"use client";
/**
 * Piezas para redes (posteos 4:5 y historias 9:16). Las exporta a PNG tools/make_promos.mjs; también se ven en /promo.
 * Parámetros: ?t=<plantilla> (juegos, trofeos, carrera, album, dt, reto) · ?f=post|story.
 * Sin fotos de jugadores ni escudos: solo arte propio (íconos, trofeos dibujados, camisetas genéricas).
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BrandLogo } from "./Brand";
import { ModeArt, type ModeId } from "./art/ModeArt";
import { TrophyArt } from "./career/TrophyArt";
import { Kit } from "./art/Kit";
import { PackArt } from "./PackOpener";
import { GameIcon } from "./GameIcon";
import { SITE_URL } from "@/lib/site";

export const PROMO_TEMPLATES = ["juegos", "trofeos", "carrera", "album", "dt", "reto"] as const;
type T = (typeof PROMO_TEMPLATES)[number];
const SITE = SITE_URL.replace(/^https?:\/\//, "");

function Frame({ kicker, title, sub, children, cta = "Jugá gratis, sin descargar nada" }: { kicker: string; title: React.ReactNode; sub?: string; children: React.ReactNode; cta?: string }) {
  return (
    <>
      <header className="pr-top"><BrandLogo height={58} /></header>
      <div className="pr-head">
        <p className="pr-kicker">{kicker}</p>
        <h1 className="pr-title">{title}</h1>
        {sub && <p className="pr-sub">{sub}</p>}
      </div>
      <div className="pr-body">{children}</div>
      <footer className="pr-foot"><span className="pr-cta">{cta}</span><b className="pr-url">{SITE}</b></footer>
    </>
  );
}

const MODES: [ModeId, string][] = [["carrera", "Modo Carrera"], ["mododt", "Modo DT"], ["jugador", "¿Quién es?"], ["anios", "¿En qué año?"], ["once", "Armá el 11"], ["wordle", "Palabra Crack"], ["bingo", "Bingo"], ["intruso", "El intruso"], ["piramide", "Pirámide"]];
const TROPHIES: [string, string][] = [["champions", "Champions"], ["libertadores", "Libertadores"], ["mundial", "Mundial"], ["america", "Copa América"], ["ballon", "Balón de Oro"], ["lpf", "Liga Profesional"], ["premier", "Premier"], ["euro", "Eurocopa"], ["boot", "Bota de Oro"], ["seriea", "Serie A"], ["bundesliga", "Bundesliga"], ["brasileirao", "Brasileirão"]];

function Body({ t }: { t: T }) {
  switch (t) {
    case "juegos":
      return (
        <Frame kicker="Todos los días" title={<>Fútbol para <span className="hl">los que saben</span></>} sub="Más de 15 juegos: adiviná, armá, coleccioná y hacé tu carrera.">
          <div className="pr-modes">{MODES.map(([id, n]) => <div key={id} className="pr-mode"><div className="pr-mode-art"><ModeArt mode={id} /></div><span>{n}</span></div>)}</div>
        </Frame>
      );
    case "trofeos":
      return (
        <Frame kicker="Modo Carrera" title={<>¿Cuántas <span className="hl">levantás?</span></>} sub="Más de 60 títulos y premios: ligas, copas, Champions, Libertadores, Mundial…">
          <div className="pr-trophies">{TROPHIES.map(([id, n]) => <div key={id} className="pr-trophy"><TrophyArt id={id} name={n} size={84} /><span>{n}</span></div>)}</div>
        </Frame>
      );
    case "carrera":
      return (
        <Frame kicker="Modo Carrera" title={<>Creá tu crack. <span className="hl">Hacé historia.</span></>} sub="Del debut al Balón de Oro: cada partido, cada pase y cada decisión son tuyos.">
          <div className="pr-card">
            <div className="pr-kit"><Kit club="" label={10} size={150} crest={false} colors={["#6cace4", "#ffffff"]} pattern="stripes" /><div className="pr-ovr"><span>NIVEL</span><b>94</b></div></div>
            <div className="pr-stats">{[["PJ", "512", "pj"], ["GOLES", "438", "gol"], ["ASIST.", "201", "asist"]].map(([k, v, ic]) => <div key={k}><span><GameIcon id={ic} size={20} /> {k}</span><b>{v}</b></div>)}</div>
            <div className="pr-shelf">{[["ballon", 3], ["champions", 2], ["mundial", 1], ["america", 2], ["libertadores", 1], ["boot", 2]].map(([id, n]) => <div key={id as string} className="pr-shelf-item"><TrophyArt id={id as string} name={id as string} size={58} />{(n as number) > 1 && <b>×{n}</b>}</div>)}</div>
          </div>
        </Frame>
      );
    case "album":
      return (
        <Frame kicker="Álbum 2026" title={<>Abrí. Pegá. <span className="hl">Completá.</span></>} sub="Más de 1000 figuritas de los planteles reales, con Estrellas y Leyendas.">
          <div className="pr-packs">
            <div className="pr-pack p1"><PackArt tier="clasico" size={1.05} /></div>
            <div className="pr-pack p2"><PackArt tier="leyenda" size={1.25} /></div>
            <div className="pr-pack p3"><PackArt tier="dorado" size={1.05} /></div>
          </div>
          <p className="pr-note">Un sobre gratis todos los días</p>
        </Frame>
      );
    case "dt":
      return (
        <Frame kicker="Modo DT" title={<>Vos ponés <span className="hl">el equipo.</span></>} sub="Planteles reales, táctica, cambios en vivo, mercado de pases y la Selección.">
          <div className="pr-dt">
            <div className="pr-dt-art"><ModeArt mode="mododt" /></div>
            <ul className="pr-list">
              {[["plantel", "Plantel real de tu club"], ["dinero", "Fichajes y contratos"], ["partido", "Partidos minuto a minuto"], ["tabla", "Ligas y copas reales"]].map(([ic, x]) => <li key={x}><GameIcon id={ic} size={24} />{x}</li>)}
            </ul>
          </div>
        </Frame>
      );
    case "reto":
      return (
        <Frame kicker="Reto del día" title={<>¿Quién <span className="hl">es?</span></>} sub="Un jugador nuevo todos los días. Seis intentos y pistas que te acercan." cta="Jugá el de hoy">
          <div className="pr-reto">
            <div className="pr-mystery"><Kit club="" label="?" size={190} crest={false} colors={["#1d2c48", "#22d169"]} /></div>
            <div className="pr-rows">
              {[["País", "✓"], ["Liga", "✗"], ["Posición", "✓"], ["Edad", "↑"], ["Dorsal", "↓"]].map(([k, v]) => <div key={k} className={`pr-row ${v === "✓" ? "ok" : v === "✗" ? "no" : "near"}`}><span>{k}</span><b>{v}</b></div>)}
            </div>
          </div>
        </Frame>
      );
  }
}

export function Promo() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  const t = (PROMO_TEMPLATES as readonly string[]).includes(q.get("t") ?? "") ? (q.get("t") as T) : "juegos";
  const f = q.get("f") === "story" ? "story" : "post";
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); document.documentElement.classList.add("clip-mode"); return () => document.documentElement.classList.remove("clip-mode"); }, []);
  if (!mounted) return null;
  return createPortal(
    <div className={`promo pr-${f} pr-t-${t}`}>
      <div className="pr-bg" aria-hidden />
      <Body t={t} />
    </div>,
    document.body,
  );
}
