"use client";
/**
 * Clips verticales (9:16) para TikTok / Reels / Shorts. Los graba tools/make_clip.mjs (Playwright + ffmpeg + voz).
 * Formatos (?f=): tray (¿quién es por su carrera?), quien (4 pistas), ordenar (5 jugadores de mayor a menor), vale (¿quién vale más?).
 * Cada formato arma un guion: escenas con duración, la voz (que también sale como subtítulo) y los efectos de sonido.
 * Parámetros: ?f=<formato> · ?seed=<n> · ?id=<jugador> (tray/quien) · ?t=0 para verlo sin animación (miniatura).
 */
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CAREERS, sortedCareer, yearsLabel } from "@/lib/game/careers";
import { photoOf } from "@/lib/game/bios";
import { COUNTRIES, POSITIONS } from "@/lib/game/meta";
import { PLAYERS } from "@/lib/game/games";
import { THEMES, type HolItem } from "@/lib/game/masomenos";
import { rng, shuffled } from "@/lib/game/daily";
import { fameOf } from "@/lib/difficulty";
import { clubName } from "@/lib/clubs";
import { Crest } from "./art/Crest";
import { BrandLogo } from "./Brand";

export const CLIP_FORMATS = ["tray", "quien", "ordenar", "vale"] as const;
export type ClipFormat = (typeof CLIP_FORMATS)[number];
type Cue = "whoosh" | "tick" | "ding" | "crowd" | "pop";
type Scene = { id: string; dur: number };
type Script = { name: string; scenes: Scene[]; lines: [number, string][]; cues: [number, Cue][]; hook: [string, string]; render: (scene: string, local: number, t: number) => React.ReactNode };

/** Jugadores que sirven para un clip de trayectoria: varios clubes y foto. */
export const clipPool = () => CAREERS.filter((c) => c.kind === "jugador" && new Set(c.career.map((s) => s.club)).size >= 4 && photoOf(c.id));
/** Famosos con foto (para pistas, ordenar y comparar). */
const famous = () => PLAYERS.filter((p) => photoOf(p.id)).sort((a, b) => fameOf(b.id) - fameOf(a.id)).slice(0, 160);
const yearOf = (d?: string) => Number(d?.slice(0, 4)) || 0;
const fmtM = (v: number) => (v >= 1 ? `€${Math.round(v)}M` : `€${Math.round(v * 1000)}K`);

/** Escena de cierre, igual para todos. */
const CTA = (ask: string) => (
  <div className="clip-cta">
    <h2>{ask}</h2>
    <p>Retos de fútbol nuevos <b>todos los días</b>.<br />Gratis, sin registrarte.</p>
    <div className="clip-url">futbol-de1era.vercel.app</div>
  </div>
);
const Countdown = ({ local, dur, label }: { local: number; dur: number; label: string }) => (
  <div className="clip-count">
    <svg viewBox="0 0 100 100" className="clip-ring" aria-hidden>
      <circle cx="50" cy="50" r="44" className="bg" />
      <circle cx="50" cy="50" r="44" className="fg" style={{ strokeDashoffset: `${Math.min(276, (local / dur) * 276)}` }} />
    </svg>
    <span key={Math.max(1, 3 - Math.floor((local / dur) * 3))} className="clip-num">{Math.max(1, 3 - Math.floor((local / dur) * 3))}</span>
    {/* El texto de la pregunta lo muestra el subtítulo: acá solo el reloj. */}
    <span className="sr-only">{label}</span>
  </div>
);
const Photo = ({ id, size = 64 }: { id: string; size?: number }) => {
  const ph = photoOf(id);
  return ph ? <img className="clip-photo" style={{ width: `${size}vw`, height: `${size}vw` }} src={ph.url} alt="" referrerPolicy="no-referrer" /> : null;
};

/* ---------- Formato 1: ¿Quién es por su carrera? ---------- */
function trayScript(seed: number, id: string | null): Script {
  const pool = clipPool();
  const who = pool.find((c) => c.id === id) ?? pool[seed % pool.length];
  const seen = new Set<string>();
  const steps = sortedCareer(who).filter((s) => !s.loan && !seen.has(s.club) && seen.add(s.club)).slice(0, 5);
  const per = 0.9;
  const scenes = [{ id: "hook", dur: 1.5 }, { id: "clubs", dur: steps.length * per }, { id: "think", dur: 2.4 }, { id: "reveal", dur: 2.4 }, { id: "cta", dur: 2 }];
  const tC = 1.5, tT = tC + steps.length * per, tR = tT + 2.4, tE = tR + 2.4;
  const ph = photoOf(who.id);
  return {
    name: who.name, scenes, hook: ["Solo los que saben", "lo adivinan"],
    lines: [[0.1, "Solo los que saben lo adivinan."], [tC + 0.1, `Arrancó en ${clubName(steps[0].club)}…`], [tT + 0.05, "¿Quién es?"], [tR + 0.1, `¡Es ${who.name}!`], [tE + 0.1, "Retos nuevos todos los días. Link en el perfil."]],
    cues: [...steps.map((_, i) => [tC + i * per, "whoosh"] as [number, Cue]), [tT, "tick"], [tT + 0.8, "tick"], [tT + 1.6, "tick"], [tR, "ding"], [tR + 0.05, "crowd"]],
    render: (sc, local, t) => {
      if (sc === "clubs" || sc === "think") {
        const shown = sc === "think" ? steps.length : Math.floor(local / per) + 1;
        return (
          <div className="clip-mid">
            <div className="clip-clubs">
              {steps.map((s, i) => (
                <div key={s.club + i} className={`clip-club ${i % 2 ? "from-r" : "from-l"} ${i < shown ? "in" : ""}`}>
                  <span className="clip-step">{i + 1}</span>
                  <Crest club={s.club} size={110} />
                  <div><b>{clubName(s.club)}</b><span>{yearsLabel(s)}</span></div>
                </div>
              ))}
            </div>
            {sc === "think" && <Countdown local={local} dur={2.4} label="¿Quién es?" />}
          </div>
        );
      }
      if (sc === "reveal") return (
        <div className="clip-reveal">
          <span className="clip-flash" aria-hidden />
          <Photo id={who.id} />
          <h2>{who.name}</h2>
          <p>{COUNTRIES[who.nationality]?.name ?? ""} · {steps.length} clubes</p>
          {ph && <small>Foto: {ph.author} · {ph.license}</small>}
        </div>
      );
      void t;
      return CTA("¿Lo sacaste?");
    },
  };
}

/* ---------- Formato 2: 4 pistas ---------- */
function quienScript(seed: number, id: string | null): Script {
  const pool = famous();
  const p = pool.find((x) => x.id === id) ?? pool[seed % pool.length];
  const past = [...new Set(p.clubs)].filter((c) => c !== p.club);
  const pastClub = past.length ? past[seed % past.length] : null;
  const hints: { k: string; v: React.ReactNode; say: string }[] = [
    { k: "País", v: <>{COUNTRIES[p.nationality]?.flag} {COUNTRIES[p.nationality]?.name}</>, say: `Es de ${COUNTRIES[p.nationality]?.name}.` },
    { k: "Posición", v: POSITIONS[p.position]?.label ?? p.position, say: `Juega de ${(POSITIONS[p.position]?.label ?? p.position).toLowerCase()}.` },
    { k: "Nació en", v: yearOf(p.birthDate) || "—", say: `Nació en ${yearOf(p.birthDate)}.` },
    pastClub
      ? { k: "Jugó en", v: <><Crest club={pastClub} size={60} /> {clubName(pastClub)}</>, say: `Jugó en ${clubName(pastClub)}.` }
      : { k: "Club actual", v: <><Crest club={p.club} size={60} /> {clubName(p.club)}</>, say: `Juega en ${clubName(p.club)}.` },
  ];
  const per = 1.4, tH = 1.5, tT = tH + hints.length * per, tR = tT + 2.2, tE = tR + 2.4;
  const ph = photoOf(p.id);
  return {
    name: p.name, hook: ["4 pistas.", "Un jugador."],
    scenes: [{ id: "hook", dur: 1.5 }, { id: "hints", dur: hints.length * per }, { id: "think", dur: 2.2 }, { id: "reveal", dur: 2.4 }, { id: "cta", dur: 2 }],
    lines: [[0.1, "Cuatro pistas. Un jugador."], ...hints.map((h, i) => [tH + i * per + 0.1, h.say] as [number, string]), [tT + 0.05, "¿Ya sabés quién es?"], [tR + 0.1, `¡Es ${p.name}!`], [tE + 0.1, "Retos nuevos todos los días. Link en el perfil."]],
    cues: [...hints.map((_, i) => [tH + i * per, "pop"] as [number, Cue]), [tT, "tick"], [tT + 0.73, "tick"], [tT + 1.46, "tick"], [tR, "ding"], [tR + 0.05, "crowd"]],
    render: (sc, local) => {
      if (sc === "hints" || sc === "think") {
        const shown = sc === "think" ? hints.length : Math.floor(local / per) + 1;
        return (
          <div className="clip-mid">
            <div className="clip-hints">
              {hints.map((h, i) => <div key={h.k} className={`clip-hint ${i < shown ? "in" : ""}`}><span>{i + 1}. {h.k}</span><b>{i < shown ? h.v : "?"}</b></div>)}
            </div>
            {sc === "think" && <Countdown local={local} dur={2.2} label="¿Quién es?" />}
          </div>
        );
      }
      if (sc === "reveal") return (
        <div className="clip-reveal"><span className="clip-flash" aria-hidden /><Photo id={p.id} /><h2>{p.name}</h2><p>{clubName(p.club)}</p>{ph && <small>Foto: {ph.author} · {ph.license}</small>}</div>
      );
      return CTA("¿Con cuántas pistas?");
    },
  };
}

/* ---------- Formato 3: ordená de mayor a menor ---------- */
function ordenarScript(seed: number): Script {
  const r = rng(seed * 7 + 3);
  const theme = THEMES.find((t) => t.id === "valor")!;
  const top = new Set(famous().map((p) => p.id));
  const items = theme.items(new Date()).filter((x) => top.has(x.id) && x.value > 0);
  // 5 valores bien distintos entre sí (que se pueda razonar).
  const pick: HolItem[] = [];
  for (const it of shuffled(items, Math.floor(r() * 1e9))) {
    if (pick.every((q) => Math.abs(q.value - it.value) / Math.max(q.value, it.value) > 0.18)) pick.push(it);
    if (pick.length === 5) break;
  }
  const sorted = [...pick].sort((a, b) => b.value - a.value);
  const tS = 1.5, tT = tS + 2.6, tR = tT + 2.4, tE = tR + 3.4;
  return {
    name: sorted[0].name, hook: ["Ordenalos", "si podés"],
    scenes: [{ id: "hook", dur: 1.5 }, { id: "show", dur: 2.6 }, { id: "think", dur: 2.4 }, { id: "reveal", dur: 3.4 }, { id: "cta", dur: 2 }],
    lines: [[0.1, "Ordenalos si podés."], [tS + 0.1, "Del que más vale al que menos."], [tT + 0.05, "¿Ya tenés tu orden?"], [tR + 0.1, `El que más vale es ${sorted[0].name}.`], [tE + 0.1, "Jugá la pirámide todos los días. Link en el perfil."]],
    cues: [...pick.map((_, i) => [tS + i * 0.25, "pop"] as [number, Cue]), [tT, "tick"], [tT + 0.8, "tick"], [tT + 1.6, "tick"], ...sorted.map((_, i) => [tR + 0.3 + i * 0.55, "whoosh"] as [number, Cue]), [tR + 0.3 + 5 * 0.55, "ding"]],
    render: (sc, local) => {
      if (sc === "show" || sc === "think") return (
        <div className="clip-mid">
          <div className="clip-order">
            <p className="clip-order-q">Valor de mercado · de mayor a menor</p>
            {pick.map((it, i) => <div key={it.id} className={`clip-orow ${local >= i * 0.25 || sc === "think" ? "in" : ""}`}><span className="clip-step">?</span><Crest club={it.sub} size={60} /><b>{it.name}</b></div>)}
          </div>
          {sc === "think" && <Countdown local={local} dur={2.4} label="¿Tu orden?" />}
        </div>
      );
      if (sc === "reveal") {
        const n = Math.min(5, Math.floor(Math.max(0, local - 0.3) / 0.55) + 1);
        return (
          <div className="clip-mid">
            <div className="clip-order">
              <p className="clip-order-q">El orden correcto</p>
              {sorted.map((it, i) => <div key={it.id} className={`clip-orow ${i < n ? "in ok" : ""}`}><span className="clip-step">{i + 1}</span><Crest club={it.sub} size={60} /><b>{it.name}</b><em>{i < n ? fmtM(it.value) : ""}</em></div>)}
            </div>
          </div>
        );
      }
      return CTA("¿Cuántos acertaste?");
    },
  };
}

/* ---------- Formato 4: ¿quién vale más? ---------- */
function valeScript(seed: number): Script {
  const r = rng(seed * 13 + 5);
  const top = new Set(famous().map((p) => p.id));
  const items = THEMES.find((t) => t.id === "valor")!.items(new Date()).filter((x) => top.has(x.id) && x.value > 0);
  const sh = shuffled(items, Math.floor(r() * 1e9));
  const a = sh[0];
  const b = sh.find((x) => x.id !== a.id && Math.max(x.value, a.value) / Math.min(x.value, a.value) > 1.25 && Math.max(x.value, a.value) / Math.min(x.value, a.value) < 3) ?? sh[1];
  const win = a.value > b.value ? a : b;
  const tS = 1.5, tT = tS + 2.2, tR = tT + 2.4, tE = tR + 2.6;
  const Side = ({ it, reveal }: { it: HolItem; reveal: boolean }) => (
    <div className={`clip-vs-side ${reveal ? (it === win ? "win" : "lose") : ""}`}>
      <Photo id={it.id} size={40} />
      <b>{it.name}</b>
      <span><Crest club={it.sub} size={40} /> {clubName(it.sub)}</span>
      {reveal && <em>{fmtM(it.value)}</em>}
    </div>
  );
  return {
    name: `${a.name} vs ${b.name}`, hook: ["¿Quién", "vale más?"],
    scenes: [{ id: "hook", dur: 1.5 }, { id: "show", dur: 2.2 }, { id: "think", dur: 2.4 }, { id: "reveal", dur: 2.6 }, { id: "cta", dur: 2 }],
    lines: [[0.1, "¿Quién vale más?"], [tS + 0.1, `${a.name} o ${b.name}.`], [tT + 0.05, "Elegí uno."], [tR + 0.1, `Vale más ${win.name}.`], [tE + 0.1, "Jugá Más o Menos todos los días. Link en el perfil."]],
    cues: [[tS, "whoosh"], [tS + 0.4, "whoosh"], [tT, "tick"], [tT + 0.8, "tick"], [tT + 1.6, "tick"], [tR, "ding"], [tR + 0.05, "crowd"]],
    render: (sc, local) => {
      if (sc === "show" || sc === "think" || sc === "reveal") return (
        <div className="clip-mid">
          <div className="clip-vs">
            <Side it={a} reveal={sc === "reveal"} />
            <span className="clip-vs-x">VS</span>
            <Side it={b} reveal={sc === "reveal"} />
          </div>
          {sc === "think" && <Countdown local={local} dur={2.4} label="¿Cuál?" />}
          {sc === "reveal" && <span className="clip-flash" aria-hidden />}
        </div>
      );
      return CTA("¿Le pegaste?");
    },
  };
}

export function buildClip(fmt: ClipFormat, seed: number, id: string | null): Script {
  return fmt === "quien" ? quienScript(seed, id) : fmt === "ordenar" ? ordenarScript(seed) : fmt === "vale" ? valeScript(seed) : trayScript(seed, id);
}

export function Clip() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  const seed = Number(q.get("seed") ?? Date.now() % 100000);
  const fq = q.get("f") ?? "tray";
  const fmt: ClipFormat = (CLIP_FORMATS as readonly string[]).includes(fq) ? (fq as ClipFormat) : CLIP_FORMATS[seed % CLIP_FORMATS.length];
  const sc = useMemo(() => buildClip(fmt, seed, q.get("id")), []); // eslint-disable-line react-hooks/exhaustive-deps
  const starts = sc.scenes.reduce<number[]>((acc, s, i) => [...acc, i ? acc[i - 1] + sc.scenes[i - 1].dur : 0], []);
  const total = starts[starts.length - 1] + sc.scenes[sc.scenes.length - 1].dur;
  const still = q.get("t") === "0";
  const [t, setT] = useState(still ? starts[sc.scenes.findIndex((s) => s.id === "reveal")] + 0.8 : 0);
  useEffect(() => {
    if (still) return;
    const start = performance.now();
    let raf = 0;
    const loop = () => { setT((performance.now() - start) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __clip?: object }).__clip = { total, name: sc.name, format: fmt, lines: sc.lines, cues: sc.cues, reveal: starts[sc.scenes.findIndex((s) => s.id === "reveal")] };
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const k = Math.max(0, starts.findLastIndex((s) => t >= s));
  const scene = sc.scenes[k].id, local = t - starts[k];
  // Subtítulo: la línea de voz vigente (hasta que empiece la siguiente, máximo 2,6 s).
  const line = [...sc.lines].reverse().find(([at]) => t >= at && t < at + 2.6);
  const next = line ? sc.lines.find(([at]) => at > line[0]) : undefined;
  const sub = line && (!next || t < next[0]) ? line[1] : null;

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); document.documentElement.classList.add("clip-mode"); return () => document.documentElement.classList.remove("clip-mode"); }, []);
  if (!mounted) return null;
  return createPortal(
    <div className={`clip is-${scene} f-${fmt}`}>
      <div className="clip-bg" aria-hidden />
      <header className="clip-top"><BrandLogo height={70} /></header>
      {scene === "hook" ? (
        <div className="clip-hook">
          <h1>
            <span className="w" style={{ animationDelay: "0s" }}>{sc.hook[0]}</span><br />
            <span className="w hl" style={{ animationDelay: ".22s" }}>{sc.hook[1]}</span>
          </h1>
          <span className="clip-q" aria-hidden>?</span>
        </div>
      ) : sc.render(scene, local, t)}
      {sub && <p key={sub} className="clip-sub">{sub}</p>}
      <div className="clip-bar"><span style={{ width: `${Math.min(100, (t / total) * 100)}%` }} /></div>
    </div>,
    document.body,
  );
}
