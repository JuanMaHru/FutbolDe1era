"use client";
import { useMemo, useState } from "react";
import type { CareerState } from "@/lib/career/engine";
import { NATIONS } from "@/lib/career/world";
import { PLAYERS } from "@/lib/game/games";
import { useExtraPlayers } from "@/lib/game/extra";
import { fameOf } from "@/lib/difficulty";
import { clubStyle } from "@/lib/clubs";
import { play } from "@/lib/sound";
import { Crest } from "../art/Crest";
import { Confetti } from "../Confetti";
import { MomentRunner } from "./Moments";

export interface FarewellResult { team: string; rival: string; score: [number, number]; goals: number; mates: string[]; gesture: string }

/** Equipos posibles: los clubes donde jugaste (ordenados por temporadas) y tu selección si la defendiste. */
function teamsOf(s: CareerState): string[] {
  const seasons = new Map<string, number>();
  s.history.forEach((h) => seasons.set(h.club, (seasons.get(h.club) ?? 0) + 1));
  const clubs = [...seasons].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const nat = NATIONS[s.nationality];
  return s.caps > 0 && nat ? [...clubs, nat.team] : clubs;
}

const GESTURES: [string, string][] = [
  ["👕 Me saco la camiseta y la tiro a la tribuna", "La camiseta voló a la tribuna. Un pibe la agarró y no la suelta más."],
  ["😘 Beso el escudo", "Te arrodillaste y besaste el escudo. El estadio entero se puso de pie."],
  ["👨‍👩‍👧 Voy a abrazar a mi familia", "Saliste corriendo hacia la platea a abrazar a tu familia. No quedó nadie sin llorar."],
];

export function Farewell({ s, onDone, onSkip }: { s: CareerState; onDone: (r: FarewellResult) => void; onSkip: () => void }) {
  const teams = useMemo(() => teamsOf(s), [s]);
  const [team, setTeam] = useState(teams[0]);
  const [rival, setRival] = useState(teams[1] ?? teams[0]);
  const extra = useExtraPlayers();
  // Los mejores compañeros reales: jugaron en tus clubes (o son de tu país, si va la selección).
  const candidates = useMemo(() => {
    const mine = new Set(teams);
    const natTeam = NATIONS[s.nationality]?.team;
    const all = [...PLAYERS.map((p) => ({ name: p.name, clubs: p.clubs ?? [p.club], nat: p.nationality, fame: fameOf(p.id), pos: p.position })),
      ...extra.map((p) => ({ name: p.name, clubs: p.clubs ?? [p.club], nat: p.nationality, fame: p.fame ?? 0, pos: p.position }))];
    const seen = new Set<string>();
    return all.filter((p) => (p.clubs.some((c) => mine.has(c)) || (natTeam && mine.has(natTeam) && p.nat === s.nationality)) && p.name !== s.name && !seen.has(p.name) && seen.add(p.name))
      .sort((a, b) => b.fame - a.fame).slice(0, 16);
  }, [teams, extra, s.nationality, s.name]);
  const keepers = new Set(candidates.filter((p) => p.pos === "ARQ").map((p) => p.name));
  const [picked, setPicked] = useState<string[] | null>(null);
  const top8 = candidates.slice(0, 8).map((p) => p.name);
  const mates = picked ?? top8;
  const toggle = (n: string) => setPicked((cur) => { const c = cur ?? top8; return c.includes(n) ? c.filter((x) => x !== n) : c.length >= 10 ? c : [...c, n]; });

  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState(0);
  const [gesture, setGesture] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(0);
  const nick = s.nick || s.name.split(" ").slice(-1)[0];
  const best = useMemo(() => s.history.flatMap((h) => h.highlights ?? []).filter((x) => /🏆|⚽|🎩|💯|🌟|🏅/.test(x)).slice(-3), [s.history]);
  const keeperFriend = mates.find((m) => keepers.has(m)) ?? "tu ex compañero";
  const score = useMemo<[number, number]>(() => [goals + 2 + (s.trophies.length > 5 ? 1 : 0), 2 + (goals > 1 ? 1 : 0)], [goals, s.trophies.length]);

  const next = (scored?: boolean) => { if (scored) { setGoals((g) => g + 1); play("win"); setConfetti((n) => n + 1); } else play("click"); setStep((x) => x + 1); };

  if (step === 0) {
    return (
      <section className="card farewell">
        <div className="event-icon">🏟️</div>
        <h2>Tu partido despedida</h2>
        <p className="muted small" style={{ margin: 0 }}>Elegí los equipos y a quiénes invitás. El estadio ya está lleno.</p>
        <div className="fw-teams">
          <div><b>Tu equipo</b>{teams.map((t) => <button key={t} className={`fw-team ${team === t ? "on" : ""}`} onClick={() => { setTeam(t); if (rival === t) setRival(teams.find((x) => x !== t) ?? t); }}><Crest club={t} size={22} /> {clubStyle(t).short}</button>)}</div>
          <div><b>Rival</b>{teams.filter((t) => t !== team).map((t) => <button key={t} className={`fw-team ${rival === t ? "on" : ""}`} onClick={() => setRival(t)}><Crest club={t} size={22} /> {clubStyle(t).short}</button>)}
            {teams.length < 2 && <span className="muted small">Jugaste en un solo club: enfrentás a un combinado de estrellas.</span>}</div>
        </div>
        {candidates.length > 0 && (
          <>
            <b>Tus invitados ({mates.length}/10)</b>
            <div className="fw-mates">{candidates.map(({ name: n }) => <button key={n} className={`chip-btn ${mates.includes(n) ? "on" : ""}`} onClick={() => toggle(n)}>{n}</button>)}</div>
          </>
        )}
        <button className="btn btn-primary big-cta" onClick={() => { play("whistle"); setStep(1); }}>¡A la cancha! 👟</button>
        <button className="btn btn-ghost" onClick={onSkip}>Saltear la despedida</button>
      </section>
    );
  }

  const scene = (icon: string, title: string, text: React.ReactNode, cta = "Seguir →") => (
    <section className="card farewell fw-scene">
      <Confetti fire={confetti} />
      <div className="event-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="btn btn-primary big-cta" onClick={() => next()}>{cta}</button>
    </section>
  );
  const rivalName = teams.length < 2 ? "Estrellas del mundo" : rival;

  switch (step) {
    case 1: return scene("🚶", "La salida", <>Salís a la cancha de la mano de tu familia. El estadio canta <b>“{nick}, {nick}”</b> y no podés contener las lágrimas.</>);
    case 2: return scene("📺", "El homenaje", <>En la pantalla pasan tus mejores momentos{best.length ? <>: {best.join(" · ")}</> : ""}. {mates[0] ? <>{mates[0]} te abraza en la mitad de la cancha.</> : null}</>);
    case 3: return (
      <section className="card farewell"><p className="fw-min">⏱️ 23&apos; · {mates.find((m) => !keepers.has(m) && m !== mates[0]) ?? "Un compañero"} te mete un pase entre líneas…</p>
        <MomentRunner kind="placement" d={0.25} bonus={0.1} foot={s.foot} team={team} rival={rivalName} onDone={(ok) => next(ok)} />
      </section>
    );
    case 4: return (
      <section className="card farewell"><p className="fw-min">⏱️ 61&apos; · ¡Penal para vos! En el arco está {keeperFriend}, que se ríe y te guiña un ojo.</p>
        <MomentRunner kind="penalty" d={0.15} bonus={0.15} foot={s.foot} team={team} rival={rivalName} onDone={(ok) => next(ok)} />
      </section>
    );
    case 5: return (
      <section className="card farewell fw-scene">
        <Confetti fire={confetti} />
        <div className="event-icon">🔁</div>
        <h2>Minuto 85: el cambio</h2>
        <p>El cuarto árbitro levanta el cartel con tu número, el {s.number}. Los dos equipos forman un pasillo. ¿Qué hacés?</p>
        <div className="fw-gestures">{GESTURES.map(([l], i) => <button key={i} className="btn choice" onClick={() => { setGesture(i); play("win"); setConfetti((n) => n + 1); setStep(6); }}>{l}</button>)}</div>
      </section>
    );
    default: {
      const won = score[0] > score[1];
      return (
        <section className="card farewell fw-scene">
          <Confetti fire={confetti + 1} />
          <div className="event-icon">🏆</div>
          <h2>{clubStyle(team).short} {score[0]} - {score[1]} {teams.length < 2 ? rivalName : clubStyle(rival).short}</h2>
          <p>{GESTURES[gesture ?? 0][1]}</p>
          <p>{goals ? `Te despediste con ${goals === 1 ? "un gol" : `${goals} goles`}.` : "No hubo gol, pero nadie se va a olvidar de esta tarde."} {won ? "Y ganaste tu último partido." : ""} Después del pitazo final, das la vuelta olímpica con tus compañeros mientras suena tu canción.</p>
          {s.history.filter((h) => h.club === team).length >= 7 && <p className="notice">🔢 El club anunció que la {s.number} no la va a volver a usar nadie.</p>}
          <button className="btn btn-primary big-cta" onClick={() => onDone({ team, rival: rivalName, score, goals, mates, gesture: GESTURES[gesture ?? 0][0] })}>Ver mi carrera completa →</button>
        </section>
      );
    }
  }
}
