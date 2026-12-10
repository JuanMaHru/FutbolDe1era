"use client";
import { GameIcon } from "./GameIcon";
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
import { DonateButton } from "./Donate";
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

const DUEL = new Set<ModeId>(["mejor11", "mentiroso", "tateti"]);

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
        <small>{g ? (next.left === DAILY.length ? "Reto de hoy · gratis, sin registrarte" : `Seguí jugando · te quedan ${next.left} retos de hoy`) : "¡Completaste todos los retos de hoy!"}</small>
        <b>{g ? g.title : "Desafiá a un amigo 1 vs 1"}</b>
      </span>
      <span className="hero-cta-go" aria-hidden>▶</span>
    </Link>
  );
}

export function HomeCards({ after }: { after?: React.ReactNode }) {
  const [state, setState] = useState<Record<string, { daily: BaseState; streak: number }> | null>(null);
  const [key, setKey] = useState("");
  const profile = useProfile();

  useEffect(() => {
    const k = dateKey();
    setKey(k);
    setState(Object.fromEntries(DAILY.map((g) => [g.id, { daily: loadState<BaseState>(g.id, k, { done: false, won: false }), streak: loadStats(g.id, g.max).streak }])));
  }, []);

  const card = (m: (typeof MODES)[number], i: number) => {
          // Estado del día (mismo que la lista de arriba) para las tarjetas de juegos diarios.
          const g = DAILY.find((d) => d.path === m.href);
          const ds = g ? state?.[g.id] : undefined;
          const st = ds ? statusOf(ds.daily) : null;
          const done = st === "won" || st === "lost";
          const inner = (
            <>
              {st && st !== "new" ? <span className={`mode-badge mode-st chip-${st}`}>{ST_LABEL[st]}</span>
                : m.badge && <span className={`mode-badge b-${m.badge}`}>{t(`badge.${m.badge}` as TKey)}</span>}
              <div className="mode-art"><ModeArt mode={m.id} /></div>
              <div className="mode-foot">
                <span className="mode-cta">{!m.href ? "Más" : done ? "Ver resultado" : st === "playing" ? "Seguir" : "Jugar"}</span>
                <span className="mode-name">{m.id === "pronto" ? "Próximamente" : t(`mode.${m.id}` as TKey)}</span>
                <span className="mode-desc">{m.id === "carrera" && profile ? `Ya tenés ⭐ ${profile.reputation} de reputación` : m.desc}</span>
              </div>
            </>
          );
          return m.href ? (
            <Link key={m.id} href={m.href} className={`mode ${m.id === "carrera" || m.id === "mododt" ? "mode-featured" : ""} ${st && st !== "new" ? `mode-${st}` : ""}`} style={{ animationDelay: `${i * 50}ms` }} onClick={() => play("click")}>
              {inner}
            </Link>
          ) : (
            <div key={m.id} className="mode mode-soon" style={{ animationDelay: `${i * 50}ms` }} aria-disabled>
              {inner}
            </div>
          );
        };

  return (
    <>
      <HeroCta ready={!!state} />
      <section className="board" aria-label={t("home.today")}>
        <div className="board-head">
          <span className="board-title">{t("home.today")} {key && <span className="board-num">#{dayNumber(key)}</span>}</span>
          <span className="board-clock">{t("home.changesIn")} <Countdown /></span>
        </div>
        <div className="board-rows">
          {DAILY.map((g) => {
            const s = state?.[g.id];
            const st = s ? statusOf(s.daily) : null;
            return (
              <Link key={g.id} href={g.path} className="board-row" onClick={() => play("click")}>
                <span className="board-icon" aria-hidden><GameIcon id={g.id} /></span>
                <span className="board-name">{g.short}</span>
                <span className={`chip chip-${st ?? "new"}`}>
                  {st ? (st === "won" || st === "lost") && s?.daily.summary ? s.daily.summary : t(`status.${st}` as TKey) : "…"}
                  {st === "won" && !s?.daily.summary && ` · ${s!.daily.guesses?.length}/${g.max}`}
                </span>
                {s && s.streak > 0 && <span className="board-streak" title="Racha">🔥{s.streak}</span>}
                <span className="board-go" aria-hidden>▶</span>
              </Link>
            );
          })}
        </div>
        <DayShare state={state} dayKey={key} />
      </section>
      {after}


      <h2 className="section-title">1 vs 1 <span className="section-sub">Desafiá a un amigo por link o jugá contra la compu</span></h2>
      <div className="modes modes-duel">{MODES.filter((m) => DUEL.has(m.id)).map((m, i) => card(m, i))}{card({ id: "pronto", badge: "soon", desc: "Más duelos 1 vs 1 muy pronto" }, 3)}</div>

      <h2 className="section-title">{t("home.pick")}</h2>
      <div className="modes">{MODES.filter((m) => !DUEL.has(m.id)).map((m, i) => card(m, i))}</div>
      <Efemerides />
      <div style={{ marginTop: 22 }}><DonateButton variant="card" /></div>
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
