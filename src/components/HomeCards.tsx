"use client";
import { GameIcon } from "./GameIcon";
import { GameCardArt } from "./GameCardArt";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DAILY } from "@/lib/game/daily-games";
import { dateKey, dayNumber } from "@/lib/game/daily";
import { loadState, loadStats, type BaseState } from "@/lib/progress";
import { t, type TKey } from "@/lib/i18n";
import { play } from "@/lib/sound";
import { Countdown } from "./Countdown";
import { ModeArt, type ModeId } from "./art/ModeArt";
import { useProfile } from "./useProfile";
import { Efemerides } from "./Efemerides";
import { shareResult, useToast } from "./GameParts";
import { shareUrl } from "@/lib/site";
import { track } from "@/lib/metrics";
import { remainingToday } from "@/lib/nextdaily";
import type { DailyMeta } from "@/lib/game/daily-games";

interface Mode {
  id: ModeId;
  href?: string;
  badge?: "daily" | "new" | "soon";
  desc: string;
}

const MODES: Mode[] = [
  { id: "carrera", href: "/carrera", badge: "new", desc: "Creá tu jugador, ganá títulos, elegí tus pases y llegá a la Selección" },
  { id: "mododt", href: "/modo-dt", badge: "new", desc: "Dirigí un club con su plantel real: táctica, cambios, títulos y juveniles" },
  { id: "tateti", href: "/tateti", badge: "new", desc: "1 contra 1: desafiá a un amigo por link y ganale con tres en línea" },
  { id: "mejor11", href: "/mejor-11", badge: "new", desc: "Girá la ruleta, te toca un club y elegí tu jugador. ¿Quién arma el mejor 11?" },
  { id: "penales", href: "/penales", badge: "new", desc: "1 contra 1: elegí a dónde patear o a dónde tirarte" },
  { id: "mentiroso", href: "/mentiroso", badge: "new", desc: "1 contra 1: apostá cuántos jugadores sabés. Si no te creen, demostralo" },
  { id: "jugador", href: "/jugador", badge: "daily", desc: "Club, liga, país, posición, edad y dorsal" },
  { id: "dt", href: "/dt", badge: "daily", desc: "Equipo, liga, país, edad y cómo jugaba" },
  { id: "tray", href: "/trayectoria", badge: "new", desc: "Cada error revela un club de su carrera" },
  { id: "traydt", href: "/trayectoria/dt", badge: "new", desc: "Los equipos que dirigió, de a uno" },
  { id: "once", href: "/once", badge: "new", desc: "Completá el 11 con consignas" },
  { id: "wordle", href: "/palabra", badge: "new", desc: "Adiviná el apellido letra por letra" },
  { id: "bingo", href: "/bingo", badge: "new", desc: "Ubicá a cada jugador en su casilla" },
  { id: "intruso", href: "/intruso", badge: "new", desc: "Tres comparten algo. ¿Quién no encaja?" },
  { id: "club", href: "/club", badge: "new", desc: "Colores, estadio, fundación… ¿qué club es?" },
  { id: "anios", href: "/en-que-anio", badge: "new", desc: "Momentos históricos: ¿en qué año fue?" },
  { id: "conexion", href: "/conexion", badge: "new", desc: "Uní dos jugadores con compañeros de equipo" },
  { id: "masomenos", href: "/mas-o-menos", badge: "new", desc: "¿Vale más o menos? Valores, goles, estadios…" },
  { id: "piramide", href: "/piramide", badge: "new", desc: "Ordená 10 jugadores del #1 al #10" },
  { id: "ligas", href: "/ligas", desc: "Tabla semanal con tu grupo" },
  { id: "archivo", href: "/archivo", desc: "Jugá los días que te perdiste" },
  { id: "pronto", badge: "soon", desc: "Estamos armando nuevos juegos. ¡Muy pronto!" },
];

function ModeIcon({ id }: { id: string }) {
  const m: Record<string, string> = { tateti: "#", penales: "⚽", mejor11: "🎡", mentiroso: "🤥", carrera: "⭐", mododt: "📋" };
  return <span className="gc-emoji">{m[id] ?? "⚽"}</span>;
}

const DUEL = new Set<ModeId>(["mejor11", "mentiroso", "tateti", "penales"]);

type Status = "new" | "playing" | "won" | "lost";
const statusOf = (d: BaseState): Status =>
  d.done ? (d.won ? "won" : "lost") : (d.guesses?.length ?? 0) > 0 || d.summary ? "playing" : "new";

const ST_LABEL: Record<Exclude<Status, "new">, string> = { won: "Completado", lost: "Perdido", playing: "En juego" };

/** Botón principal: el reto que conviene jugar ahora (el que dejaste a medias o el más fácil de arrancar). */
function HeroCta({ ready }: { ready: boolean }) {
  const [next, setNext] = useState<{ g: DailyMeta | null; left: number } | null>(null);
  useEffect(() => { if (ready) { const l = remainingToday(); setNext({ g: l[0] ?? null, left: l.length }); } }, [ready]);
  if (!next) return <div className="hero-cta" style={{ visibility: "hidden" }} aria-hidden><span className="hero-cta-ic" /><span className="hero-cta-txt"><small>·</small><b>·</b></span></div>;
  const g = next.g;
  return (
    <Link href={g ? g.path : "/mejor-11"} className="hero-cta" onClick={() => { play("click"); track("hero_cta", { to: g?.id ?? "duelos" }); }}>
      <span className="hero-cta-ic" aria-hidden>{g ? <GameIcon id={g.id} /> : "🏆"}</span>
      <span className="hero-cta-txt">
        <small>{g ? (next.left === DAILY.length ? "Reto de hoy · gratis" : `Seguí jugando · te quedan ${next.left} retos de hoy`) : "¡Completaste todos los retos de hoy!"}</small>
        <b>{g ? g.title : "Desafiá a un amigo 1 vs 1"}</b>
      </span>
      <span className="hero-cta-go" aria-hidden>▶</span>
    </Link>
  );
}

/** Color y frase corta de cada reto en la portada (una tarjeta grande por juego). */
const GC: Record<string, { c: string; d: string }> = {
  jugador: { c: "g", d: "Pistas de a poco. Menos intentos, más puntos." },
  palabra: { c: "y", d: "Adiviná el apellido en 6 intentos." },
  anios: { c: "p", d: "Un momento histórico. Ubicalo en el tiempo." },
  intruso: { c: "r", d: "Tres comparten algo. Uno no." },
  piramide: { c: "t", d: "Ordená a los 10 jugadores. Con 7 bien, ganás." },
  masomenos: { c: "o", d: "¿Más alto, más goles, más viejo?" },
  dt: { c: "b", d: "Adiviná al técnico por sus pistas." },
  tray: { c: "g", d: "¿Quién es por los clubes que pasó?" },
  traydt: { c: "t", d: "Los equipos que dirigió, de a uno." },
  once: { c: "g", d: "Completá el 11 con consignas." },
  bingo: { c: "p", d: "Ubicá a cada jugador en su casilla." },
  conexion: { c: "b", d: "Uní dos jugadores por sus compañeros." },
  club: { c: "o", d: "Colores, estadio, fundación… ¿qué club es?" },
};
const FIRST = ["jugador", "palabra", "anios", "intruso", "piramide", "masomenos"];
const DUEL_C: Record<string, { c: string; d: string }> = {
  tateti: { c: "sky", d: "Ganale con tres en línea." },
  mejor11: { c: "m", d: "Girá la ruleta y armá tu 11." },
  penales: { c: "g", d: "Elegí a dónde patear. O a dónde tirarte." },
  mentiroso: { c: "r", d: "Apostá cuántos sabés. Si no te creen, demostralo." },
};
const STATUS_TXT = { new: "Sin jugar", playing: "En juego", won: "Completado", lost: "Perdido" } as const;

export function HomeCards({ top, after }: { top?: React.ReactNode; after?: React.ReactNode }) {
  const [state, setState] = useState<Record<string, { daily: BaseState; streak: number }> | null>(null);
  const [key, setKey] = useState("");
  const [all, setAll] = useState(false);
  const profile = useProfile();

  useEffect(() => {
    const k = dateKey();
    setKey(k);
    setState(Object.fromEntries(DAILY.map((g) => [g.id, { daily: loadState<BaseState>(g.id, k, { done: false, won: false }), streak: loadStats(g.id, g.max).streak }])));
  }, []);

  const doneCount = state ? DAILY.filter((g) => { const x = statusOf(state[g.id].daily); return x === "won" || x === "lost"; }).length : 0;
  const first = FIRST.map((id) => DAILY.find((g) => g.id === id)!);
  const rest = DAILY.filter((g) => !FIRST.includes(g.id));

  const big = (g: DailyMeta) => {
    const s = state?.[g.id];
    const st = s ? statusOf(s.daily) : "new";
    const x = GC[g.id];
    const tag = st === "won" && s?.daily.summary ? s.daily.summary : STATUS_TXT[st];
    return (
      <Link key={g.id} href={g.path} className={`gc gc-${x.c} ${st === "won" || st === "lost" ? "gc-done" : ""}`} onClick={() => play("click")}>
        <span className="gc-tag">{st === "won" ? "✓ " : ""}{tag}{s && s.streak > 1 ? ` · 🔥${s.streak}` : ""}</span>
        <span className="gc-txt"><b>{g.title}</b><small>{x.d}</small></span>
        <span className="gc-art gc-art-x" aria-hidden><GameCardArt id={g.id} /></span>
      </Link>
    );
  };
  const small = (id: ModeId, href: string, c: string, desc: string, badge?: string) => (
    <Link key={id} href={href} className={`gc gc-sm gc-${c}`} onClick={() => play("click")}>
      {badge && <span className="gc-tag">{badge}</span>}
      <span className="gc-art" aria-hidden><ModeIcon id={id} /></span>
      <span className="gc-txt"><b>{t(`mode.${id}` as TKey)}</b><small>{desc}</small></span>
    </Link>
  );

  return (
    <>
      <HeroCta ready={!!state} />
      {top}
      <div className="gc-head">
        <h2>Retos de hoy {key && <span>#{dayNumber(key)}</span>}</h2>
        <span className="gc-clock">cambian en <Countdown /></span>
      </div>
      <div className="gc-list">{first.map(big)}</div>
      {rest.length > 0 && (
        <>
          <button className="gc-more" onClick={() => setAll((v) => !v)} aria-expanded={all}>
            {all ? "Ver menos" : `Ver los otros ${rest.length} retos`}
          </button>
          {all && <div className="gc-list gc-list2">{rest.map(big)}</div>}
        </>
      )}
      <DayShare state={state} dayKey={key} />
      {after}

      <div className="gc-head"><h2>1 vs 1</h2><span className="gc-clock">con un amigo o la compu</span></div>
      <div className="gc-duel">
        {MODES.filter((m) => DUEL.has(m.id)).map((m) => (
          <Link key={m.id} href={m.href!} className={`gc gc-v gc-${DUEL_C[m.id].c}`} onClick={() => play("click")}>
            <span className="gc-art gc-art-x" aria-hidden><GameCardArt id={m.id} /></span>
            <span className="gc-txt"><b>{t(`mode.${m.id}` as TKey)}</b><small>{DUEL_C[m.id].d}</small></span>
          </Link>
        ))}
      </div>

      <div className="gc-head"><h2>Más para jugar</h2></div>
      <div className="gc-list">
        {MODES.filter((m) => m.id === "carrera" || m.id === "mododt").map((m) => (
          <Link key={m.id} href={m.href!} className={`gc ${m.id === "carrera" ? "gc-t" : "gc-b"}`} onClick={() => play("click")}>
            <span className="gc-txt"><b>{t(`mode.${m.id}` as TKey)}</b><small>{m.id === "carrera" ? (profile ? `Ya tenés ⭐ ${profile.reputation} de reputación` : "Creá tu jugador y llegá a la Selección") : "Dirigí un club con su plantel real"}</small></span>
            <span className="gc-art gc-modeart" aria-hidden><ModeArt mode={m.id} /></span>
          </Link>
        ))}
      </div>
      <Efemerides />
    </>
  );
}

/** Resumen del día para mandar al grupo: un renglón por reto terminado. Aparece con 2 o más retos jugados. */
function DayShare({ state, dayKey }: { state: Record<string, { daily: BaseState; streak: number }> | null; dayKey: string }) {
  const toast = useToast();
  if (!state || !dayKey) return null;
  const done = DAILY.filter((g) => { const st = statusOf(state[g.id].daily); return st === "won" || st === "lost"; });
  if (done.length < 2) return null;
  const won = done.filter((g) => state[g.id].daily.won).length;
  const best = Math.max(0, ...DAILY.map((g) => state[g.id].streak));
  const lines = done.map((g) => {
    const d = state[g.id].daily;
    const res = d.summary ? d.summary : d.won ? `${d.guesses?.length ?? "?"}/${g.max}` : "X";
    return `${d.won ? "🟩" : "🟥"} ${g.short}: ${res}`;
  });
  const text = [`⚽ Fútbol de Primera #${dayNumber(dayKey)} · Mi día`, ...lines, `🏆 ${won}/${done.length} retos${best > 1 ? ` · 🔥 racha ${best}` : ""}`, `¿Me superás? 👉 ${shareUrl("/") ?? ""}`].join("\n");
  return (
    <div className="board-share">
      <button className="btn btn-primary" onClick={() => { track("share", { game: "dia", how: "resumen" }); void shareResult(text, toast.show); }}>Compartir mi día ({won}/{done.length})</button>
      {toast.node}
    </div>
  );
}
