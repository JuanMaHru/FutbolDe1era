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
import { COUNTRIES, POSITIONS } from "@/lib/game/meta";
import { PLAYERS } from "@/lib/game/games";
import { THEMES, type HolItem } from "@/lib/game/masomenos";
import { rng, shuffled } from "@/lib/game/daily";
import { fameOf } from "@/lib/difficulty";
import { clubName } from "@/lib/clubs";
import { Crest } from "./art/Crest";
import { BrandLogo } from "./Brand";
import { MOMENTS } from "@/lib/game/anios";
import { buildIntruso } from "@/lib/game/intruso";
import { PEOPLE, sharedSpell } from "@/lib/game/conexion";
import { careerOf, photoOf } from "@/lib/game/bios";
import { efemerides } from "@/lib/efemerides";
import { FACTS, MORE } from "@/lib/clipfacts";
import holData from "@/data/hol.json";

export const CLIP_FORMATS = ["tray", "quien", "ordenar", "vale", "trivia", "curiosidades", "hoy", "ttray", "tfoto", "tsabes"] as const;
export type ClipFormat = (typeof CLIP_FORMATS)[number];
type Cue = "whoosh" | "tick" | "ding" | "crowd" | "pop";
type Scene = { id: string; dur: number };
type Script = { name: string; scenes: Scene[]; lines: [number, string][]; cues: [number, Cue][]; hook: [string, string]; cover?: number; noSub?: (scene: string) => boolean; render: (scene: string, local: number, t: number) => React.ReactNode };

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

/* ---------- Ayudas para los formatos con más texto ---------- */
/** Segundos que tarda la voz en decir un texto (edge-tts al +10 %, con margen). */
let VD: Record<string, number> = {};
const speak = (s: string) => (VD[s] != null ? VD[s] + 0.35 : 0.5 + s.length / 12);
const noEmoji = (s: string) => s.replace(/\p{Extended_Pictographic}|\p{Regional_Indicator}|️|‍/gu, "").replace(/\s+/g, " ").trim();
const sentences = (s: string) => (s.match(/[^.!?]+[.!?]+/g) ?? (s ? [s] : [])).map((x) => x.trim());
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const listY = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const LET = "ABCD";
/** Pone varias frases una detrás de otra desde `at`; devuelve las líneas y cuándo termina la última. */
function say(at: number, texts: string[]): { lines: [number, string][]; end: number } {
  const lines: [number, string][] = [];
  let t = at;
  for (const x of texts.map(noEmoji).filter(Boolean)) { lines.push([t, x]); t += speak(x); }
  return { lines, end: t };
}

/* ---------- Formato 5: 3 preguntas (como los minijuegos) ---------- */
type Opt = { label: string; club?: string; value?: string };
type Q = { ask: string; sub?: string; icon?: string; opts: Opt[]; ok: number; voice: string; tell: string };

function qAnio(r: () => number): Q {
  const m = MOMENTS[Math.floor(r() * MOMENTS.length)];
  const ys = new Set([m.year]);
  for (const d of shuffled([-9, -7, -5, -4, -3, -2, 2, 3, 4, 5, 7, 9], Math.floor(r() * 1e9))) {
    const y = m.year + d;
    if (y >= 1900 && y <= 2026) ys.add(y);
    if (ys.size === 4) break;
  }
  const opts = [...ys].sort((a, b) => a - b);
  return { ask: "¿En qué año fue?", sub: m.text, icon: m.icon, opts: opts.map((y) => ({ label: String(y) })), ok: opts.indexOf(m.year), voice: `${m.text}. ¿En qué año fue?`, tell: `Fue en ${m.year}.` };
}
function qIntruso(r: () => number): Q | null {
  const rd = buildIntruso(Math.floor(r() * 1e6))[0];
  if (!rd) return null;
  const ok = rd.options.findIndex((p) => p.id === rd.intruder);
  return {
    ask: "¿Quién es el intruso?", sub: "Tres tienen algo en común. Uno no.",
    opts: rd.options.map((p) => ({ label: p.name, club: p.club })), ok,
    voice: "Tres tienen algo en común y uno no. ¿Quién es el intruso?",
    tell: `El intruso es ${rd.options[ok].name}. Los otros tres ${lowerFirst(noEmoji(rd.rule.label))}.`,
  };
}
const COMPARE = [
  { th: "goles", ask: "¿Quién hizo más goles con su selección?", more: true, min: 0.2 },
  { th: "partidos", ask: "¿Quién jugó más partidos con su selección?", more: true, min: 0.2 },
  { th: "altura", ask: "¿Quién es más alto?", more: true, min: 0.03 },
  { th: "fundacion", ask: "¿Qué club es más antiguo?", more: false, min: 0.004 },
  { th: "estadio", ask: "¿Qué club tiene el estadio más grande?", more: true, min: 0.15 },
];
function qCompare(r: () => number): Q | null {
  const c = COMPARE[Math.floor(r() * COMPARE.length)];
  const theme = THEMES.find((t) => t.id === c.th);
  if (!theme) return null;
  const top = new Set(famous().map((p) => p.id));
  const items = theme.items(new Date()).filter((x) => x.value > 0 && (theme.kind === "club" || top.has(x.id)));
  for (let k = 0; k < 200 && items.length > 2; k++) {
    const a = items[Math.floor(r() * items.length)], b = items[Math.floor(r() * items.length)];
    if (a.id === b.id || Math.abs(a.value - b.value) / Math.max(a.value, b.value) < c.min) continue;
    const win = (a.value > b.value) === c.more ? a : b;
    const pair = [a, b];
    return {
      ask: c.ask, opts: pair.map((x) => ({ label: theme.kind === "club" ? clubName(x.name) : x.name, club: theme.kind === "club" ? x.id : x.sub, value: theme.fmt(x.value) })),
      ok: pair.indexOf(win), voice: `${c.ask.replace(/[¿?]/g, "")}: ¿${theme.kind === "club" ? clubName(a.name) : a.name} o ${theme.kind === "club" ? clubName(b.name) : b.name}?`,
      tell: pair.map((x) => `${theme.kind === "club" ? clubName(x.name) : x.name}: ${theme.fmt(x.value)}.`).join(" "),
    };
  }
  return null;
}
function qConexion(r: () => number): Q | null {
  const top = new Set(famous().map((p) => p.id));
  const people = PEOPLE.filter((p) => top.has(p.id));
  for (let k = 0; k < 400 && people.length > 2; k++) {
    const a = people[Math.floor(r() * people.length)], b = people[Math.floor(r() * people.length)];
    const sp = a.id !== b.id ? sharedSpell(a, b) : null;
    // Mejor si ya no juegan juntos (si no, es demasiado fácil); al final aceptamos cualquiera.
    if (!sp || (sp.to >= 2026 && k < 300)) continue;
    const ca = new Set(a.career.map((s) => s.club)), cb = new Set(b.career.map((s) => s.club));
    // Distractores: clubes de uno solo de los dos (así seguro no coincidieron ahí).
    const only = shuffled([...ca, ...cb].filter((x) => !(ca.has(x) && cb.has(x))), Math.floor(r() * 1e9));
    const extra = shuffled([...new Set(people.flatMap((p) => p.career.map((s) => s.club)))].filter((x) => !ca.has(x) && !cb.has(x)), Math.floor(r() * 1e9));
    const wrong = [...new Set([...only, ...extra])].slice(0, 3);
    const clubs = shuffled([sp.club, ...wrong], Math.floor(r() * 1e9));
    return {
      ask: "¿En qué club jugaron juntos?", sub: `${a.name} y ${b.name}`,
      opts: clubs.map((x) => ({ label: clubName(x), club: x })), ok: clubs.indexOf(sp.club),
      voice: `¿En qué club jugaron juntos ${a.name} y ${b.name}?`,
      tell: `En ${clubName(sp.club)}, ${sp.to >= 2026 ? `desde ${sp.from}` : sp.from === sp.to ? `en ${sp.from}` : `entre ${sp.from} y ${sp.to}`}.`,
    };
  }
  return null;
}

function triviaScript(seed: number): Script {
  const r = rng(seed * 31 + 7);
  const make: Record<string, () => Q | null> = { anio: () => qAnio(r), intruso: () => qIntruso(r), compare: () => qCompare(r), conexion: () => qConexion(r) };
  const kinds = shuffled(Object.keys(make), Math.floor(r() * 1e9)).slice(0, 3);
  const qs = kinds.map((k) => make[k]() ?? qAnio(r));
  const h0 = "Tres preguntas. ¿Cuántas sacás?", th = Math.max(1.8, speak(h0) + 0.3);
  const scenes: Scene[] = [{ id: "hook", dur: th }];
  const lines: [number, string][] = [[0.1, h0]];
  const cues: [number, Cue][] = [];
  let t = th, cover = 0;
  qs.forEach((q, i) => {
    const dq = Math.max(3.2, speak(q.voice) + 0.4), dr = Math.max(2.4, speak(q.tell) + 0.5);
    scenes.push({ id: `q${i}`, dur: dq }, { id: `t${i}`, dur: 2.4 }, { id: `r${i}`, dur: dr });
    lines.push([t + 0.15, q.voice], [t + dq + 2.4 + 0.1, q.tell]);
    cues.push([t, "whoosh"], [t + dq, "tick"], [t + dq + 0.8, "tick"], [t + dq + 1.6, "tick"], [t + dq + 2.4, "ding"]);
    if (!i) cover = t + dq + 2.4;
    t += dq + 2.4 + dr;
  });
  cues.push([t - 1.5, "crowd"]);
  const c0 = "¿Cuántas sacaste? Contalo en los comentarios.";
  scenes.push({ id: "cta", dur: Math.max(3, speak(c0) + 0.4) });
  lines.push([t + 0.1, c0]);
  return {
    name: `3 preguntas ${seed}`, hook: ["3 preguntas", "¿Cuántas sacás?"], scenes, lines, cues, cover,
    noSub: (sc) => /^[qt]\d/.test(sc),
    render: (sc, local) => {
      const m = sc.match(/^([qtr])(\d)$/);
      if (!m) return CTA("¿Cuántas sacaste?");
      const i = Number(m[2]), q = qs[i], phase = m[1];
      return (
        <div className="clip-mid" key={i}>
          <div className="clip-quiz">
            <p className="clip-quiz-n">Pregunta {i + 1} de 3</p>
            <h2 className="clip-quiz-q">{q.ask}</h2>
            {q.sub && <p className="clip-quiz-sub">{q.icon ? `${q.icon} ` : ""}{q.sub}</p>}
            <div className={`clip-opts n${q.opts.length}`}>
              {q.opts.map((o, k) => (
                <div key={k} className={`clip-opt ${phase === "r" ? (k === q.ok ? "ok" : "no") : ""}`} style={{ animationDelay: `${0.25 + k * 0.12}s` }}>
                  <span className="clip-step">{LET[k]}</span>
                  {o.club && <Crest club={o.club} size={56} />}
                  <b>{o.label}</b>
                  {phase === "r" && o.value && <em>{o.value}</em>}
                </div>
              ))}
            </div>
          </div>
          {phase === "t" && <Countdown local={local} dur={2.4} label={q.ask} />}
          {phase === "r" && <span key={`f${i}`} className="clip-flash" aria-hidden />}
        </div>
      );
    },
  };
}

/* ---------- Formato 6: 3 curiosidades ---------- */
function curioScript(seed: number): Script {
  const facts = shuffled(FACTS, seed * 17 + 3).slice(0, 3);
  const h0 = "Tres curiosidades del fútbol que seguro no sabías.", th = Math.max(2.2, speak(h0) + 0.3);
  const scenes: Scene[] = [{ id: "hook", dur: th }];
  const lines: [number, string][] = [[0.1, h0]];
  const cues: [number, Cue][] = [];
  let t = th;
  facts.forEach((f, i) => {
    const s = say(t + 0.4, sentences(f.text));
    const dur = s.end - t + 0.7;
    scenes.push({ id: `f${i}`, dur });
    lines.push(...s.lines);
    cues.push([t, "whoosh"], [t + 0.3, "pop"]);
    t += dur;
  });
  const end = say(t + 0.1, ["¿Cuál no sabías?", "Contalo en los comentarios."]);
  scenes.push({ id: "cta", dur: Math.max(3, end.end - t + 0.4) });
  lines.push(...end.lines);
  cues.push([t, "ding"]);
  return {
    name: facts[0].title, hook: ["3 curiosidades", "que no sabías"], scenes, lines, cues, cover: th + 0.6,
    render: (sc) => {
      const m = sc.match(/^f(\d)$/);
      if (!m) return CTA("¿Cuál no sabías?");
      const i = Number(m[1]), f = facts[i];
      return (
        <div className="clip-mid" key={i}>
          <div className="clip-fact">
            <span className="clip-fact-n">Curiosidad {i + 1} de 3</span>
            <span className="clip-fact-ic" aria-hidden>{f.icon}</span>
            <div className="clip-fact-big">{f.big}</div>
            <h2>{f.title}</h2>
          </div>
        </div>
      );
    },
  };
}

/* ---------- Formato 7: un día como hoy en el fútbol ---------- */
type DayItem = { tag: string; big: string; title: string; icon?: string; photo?: string; club?: string; texts: string[] };
const HOL_CLUBS = (holData as unknown as { clubs: Record<string, { fundacion?: number; capacidad?: number; estadio?: string }> }).clubs;

function hoyScript(day?: string | null): Script {
  const now = day && /^\d\d-\d\d$/.test(day) ? new Date(`2026-${day}T15:00:00Z`) : new Date();
  const e = efemerides(now);
  const [mm, dd] = e.md.split("-").map(Number);
  const fecha = `${dd} de ${MESES[mm - 1]}`;
  const items: DayItem[] = [];
  for (const h of e.events.slice(0, 2)) items.push({
    tag: `Hace ${h.ago} años`, big: String(h.year), title: noEmoji(h.text), icon: h.icon,
    texts: [`En ${h.year}: ${h.text}.`, ...sentences(MORE[`${h.md}-${h.year}`] ?? "")],
  });
  // Cumpleaños: los famosos; si el día viene flojo, también los menos conocidos.
  const births = e.births.filter((x) => x.fame >= 15);
  for (const b of (births.length || items.length ? births : e.births).slice(0, items.length ? 1 : 2)) {
    const p = PLAYERS.find((x) => x.id === b.id);
    const seen = new Set<string>();
    const clubs = careerOf(b.id).filter((s) => !s.loan && !seen.has(s.club) && seen.add(s.club)).map((s) => clubName(s.club));
    const texts = [`Hoy cumple ${b.age} años ${b.name}.`];
    if (p) texts.push(`Juega de ${(POSITIONS[p.position]?.label ?? "jugador").toLowerCase()} y es de ${COUNTRIES[p.nationality]?.name ?? "su país"}.`);
    if (clubs.length > 1) texts.push(`En su carrera pasó por ${listY(clubs.slice(0, 5))}.`);
    items.push({ tag: "Cumpleaños", big: `${b.age} años`, title: b.name, photo: b.id, texts });
  }
  for (const c of e.clubs.slice(0, 1)) {
    if (items.length >= 3) break;
    const [y, m2, d2] = c.date.split("-").map(Number);
    const h = HOL_CLUBS[c.club];
    const texts = [`Hoy cumple ${c.years} años ${clubName(c.club)}.`, `Se fundó el ${d2} de ${MESES[m2 - 1]} de ${y}.`];
    if (h?.estadio && h.capacidad) texts.push(`Juega de local en ${h.estadio}, con lugar para ${h.capacidad.toLocaleString("es-AR")} personas.`);
    items.push({ tag: "Aniversario", big: `${c.years} años`, title: clubName(c.club), club: c.club, texts });
  }
  // Si hoy hubo poco, completamos con lo que se viene en los próximos días.
  for (const h of e.soon) {
    if (items.length >= 2) break;
    const [m3, d3] = h.md.split("-").map(Number);
    items.push({ tag: `El ${d3} de ${MESES[m3 - 1]}`, big: String(h.year), title: noEmoji(h.text), icon: h.icon,
      texts: [`Y se viene una fecha especial. El ${d3} de ${MESES[m3 - 1]} de ${h.year}: ${h.text}.`, ...sentences(MORE[`${h.md}-${h.year}`] ?? "")] });
  }
  // Y si sigue flojo, una curiosidad para cerrar.
  if (items.length < 2) {
    const f = FACTS[(mm * 31 + dd) % FACTS.length];
    items.push({ tag: "¿Sabías que…?", big: f.big, title: f.title, icon: f.icon, texts: ["Y un dato para cerrar.", ...sentences(f.text)] });
  }
  const list = items.slice(0, 3);
  const h0 = `Un día como hoy, ${fecha}, en el fútbol.`, th = Math.max(2.4, speak(h0) + 0.3);
  const scenes: Scene[] = [{ id: "hook", dur: th }];
  const lines: [number, string][] = [[0.1, h0]];
  const cues: [number, Cue][] = [];
  let t = th;
  list.forEach((it, i) => {
    const s = say(t + 0.4, it.texts);
    const dur = s.end - t + 0.7;
    scenes.push({ id: `e${i}`, dur });
    lines.push(...s.lines);
    cues.push([t, "whoosh"], [t + 0.3, "pop"]);
    t += dur;
  });
  const end = say(t + 0.1, ["¿Te acordabas?", "Todos los días hay retos nuevos. Link en el perfil."]);
  scenes.push({ id: "cta", dur: Math.max(3, end.end - t + 0.4) });
  lines.push(...end.lines);
  cues.push([t, "ding"]);
  return {
    name: `un dia como hoy ${e.md}`, hook: ["Un día como hoy", fecha], scenes, lines, cues, cover: th + 0.6,
    render: (sc) => {
      const m = sc.match(/^e(\d)$/);
      if (!m) return CTA("¿Te acordabas?");
      const i = Number(m[1]), it = list[i];
      const ph = it.photo ? photoOf(it.photo) : undefined;
      return (
        <div className="clip-mid" key={i}>
          <div className="clip-day">
            <span className="clip-day-tag">{it.tag}</span>
            {ph ? <Photo id={it.photo!} size={44} /> : it.club ? <Crest club={it.club} size={300} /> : <span className="clip-fact-ic" aria-hidden>{it.icon}</span>}
            <div className="clip-fact-big">{it.big}</div>
            <h2>{it.title}</h2>
            {ph && <small>Foto: {ph.author} · {ph.license}</small>}
          </div>
        </div>
      );
    },
  };
}


/* ---------- Formatos TikTok: sin voz ni subtítulos, texto grande, contador y final corto (el sonido se suma desde la app) ---------- */
const TTCta = ({ ask, sub }: { ask: string; sub: string }) => (
  <div className="clip-cta tt-cta"><h2>{ask}</h2><p>{sub}</p></div>
);
function ttrayScript(seed: number, id: string | null): Script {
  const pool = clipPool();
  const who = pool.find((c) => c.id === id) ?? pool[seed % pool.length];
  const seen = new Set<string>();
  const steps = sortedCareer(who).filter((s) => !s.loan && !seen.has(s.club) && seen.add(s.club)).slice(0, 5);
  const per = 0.9;
  const ph = photoOf(who.id);
  const h0 = "¿Quién es este crack?", t0 = `Arrancó en ${clubName(steps[0].club)}…`, q0 = "¿Quién es?", r0 = `¡Es ${who.name}!`, c0 = "¿Lo sacaste? Contalo en los comentarios.";
  const HD = Math.max(1.4, speak(h0) + 0.25), CD = Math.max(steps.length * per, speak(t0) + 0.4), TD = 3, RD = Math.max(2.2, speak(r0) + 0.5);
  const tC = HD, tT = tC + CD, tR = tT + TD, tE = tR + RD;
  return {
    name: who.name, hook: ["¿Quién es", "este crack?"], noSub: () => true,
    lines: [[0.1, h0], [tC + 0.1, t0], [tT + 0.05, q0], [tR + 0.1, r0], [tE + 0.1, c0]],
    cues: [...steps.map((_, i) => [tC + i * per, "whoosh"] as [number, Cue]), [tT, "tick"], [tT + 1, "tick"], [tT + 2, "tick"], [tR, "ding"], [tR + 0.05, "crowd"]],
    scenes: [{ id: "hook", dur: HD }, { id: "clubs", dur: CD }, { id: "think", dur: TD }, { id: "reveal", dur: RD }, { id: "cta", dur: Math.max(2, speak(c0) + 0.4) }],
    render: (sc, local) => {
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
            {sc === "think" ? <Countdown local={local} dur={3} label="¿Quién es?" /> : <div className="tt-ask">¿Quién es?</div>}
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
      return <TTCta ask="¿Lo sacaste?" sub="Contá con qué club lo supiste 👇" />;
    },
  };
}
function tfotoScript(seed: number, id: string | null): Script {
  const pool = famous();
  const p = pool.find((x) => x.id === id) ?? pool[seed % pool.length];
  const ph = photoOf(p.id);
  const T = 5;
  return {
    name: p.name, hook: ["¿Quién es", "por la foto?"], noSub: () => true, lines: [], cues: [],
    scenes: [{ id: "hook", dur: 1.2 }, { id: "photo", dur: T }, { id: "reveal", dur: 2.2 }, { id: "cta", dur: 1.6 }],
    render: (sc, local) => {
      if (sc === "photo") {
        const k = Math.min(1, local / T);
        const left = Math.max(1, Math.ceil(T - local));
        return (
          <div className="tt-photo-wrap">
            {ph && <img className="tt-photo" style={{ filter: `blur(${Math.round(64 - 40 * k)}px) grayscale(${(1 - k).toFixed(2)}) brightness(${(0.8 + 0.2 * k).toFixed(2)})`, transform: `scale(${(2.6 - 1.5 * k).toFixed(2)})`, transformOrigin: "50% 28%" }} src={ph.url} alt="" referrerPolicy="no-referrer" />}
            <div className="tt-chips">
              {local > 2.4 && <span className="tt-chip">{COUNTRIES[p.nationality]?.flag} {COUNTRIES[p.nationality]?.name}</span>}
              {local > 3.9 && <span className="tt-chip">{POSITIONS[p.position]?.label ?? p.position}</span>}
            </div>
            <div className="tt-count" key={left}>{left}</div>
          </div>
        );
      }
      if (sc === "reveal") return (
        <div className="clip-reveal">
          <span className="clip-flash" aria-hidden />
          <Photo id={p.id} />
          <h2>{p.name}</h2>
          <p>{COUNTRIES[p.nationality]?.name ?? ""}</p>
          {ph && <small>Foto: {ph.author} · {ph.license}</small>}
        </div>
      );
      return <TTCta ask="¿Lo sacaste?" sub="¿A los cuántos segundos? 👇" />;
    },
  };
}

/* ---------- TikTok: "¿Cuánto sabés?" · 5 preguntas abiertas (sin opciones), contador y respuesta ---------- */
type OQ = { v?: string; tell?: string; n: string; ask: string; sub?: string; icon?: string; club?: string; photo?: string; ans: string; ansSub?: string; ansClub?: string };
function tsabesScript(seed: number): Script {
  const r = rng(seed * 17 + 3);
  const fam = famous();
  const famClubs = [...new Set(fam.map((p) => p.club))].filter((c) => HOL_CLUBS[c]);
  const usedC = new Set<string>();
  const pickClub = () => { for (let k = 0; k < 50; k++) { const c = famClubs[Math.floor(r() * famClubs.length)]; if (!usedC.has(c)) { usedC.add(c); return c; } } return famClubs[0]; };
  const make: Record<string, () => OQ | null> = {
    anio: () => { const m = MOMENTS[Math.floor(r() * MOMENTS.length)]; return { n: "anio", ask: "¿En qué año fue?", sub: m.text, icon: m.icon, ans: String(m.year), v: `${noEmoji(m.text)}. ¿En qué año fue?`, tell: `Fue en ${m.year}.` }; },
    escudo: () => { const c = pickClub(); return c ? { n: "escudo", ask: "¿De qué club es este escudo?", club: c, ans: clubName(c), v: "¿De qué club es este escudo?", tell: `Es ${clubName(c)}.` } : null; },
    estadio: () => { const c = pickClub(); const e = HOL_CLUBS[c]?.estadio; return c && e ? { n: "estadio", ask: "¿De qué club es este estadio?", sub: e, icon: "🏟️", ans: clubName(c), ansClub: c, v: `¿De qué club es el estadio ${e}?`, tell: `Es el estadio de ${clubName(c)}.` } : null; },
    fundacion: () => { const c = pickClub(); const f = HOL_CLUBS[c]?.fundacion; return c && f ? { n: "fundacion", ask: "¿En qué año se fundó?", club: c, sub: clubName(c), ans: String(f), v: `¿En qué año se fundó ${clubName(c)}?`, tell: `Se fundó en ${f}.` } : null; },
    nacio: () => { const p = fam.slice(0, 80)[Math.floor(r() * 80)]; const y = yearOf(p?.birthDate); return p && y ? { n: "nacio", ask: "¿En qué año nació?", photo: p.id, sub: p.name, ans: String(y), v: `¿En qué año nació ${p.name}?`, tell: `Nació en ${y}.` } : null; },
    juntos: () => {
      const top = new Set(fam.map((p) => p.id)), people = PEOPLE.filter((p) => top.has(p.id));
      for (let k = 0; k < 400 && people.length > 2; k++) {
        const a = people[Math.floor(r() * people.length)], b = people[Math.floor(r() * people.length)];
        const sp = a.id !== b.id ? sharedSpell(a, b) : null;
        if (!sp || (sp.to >= 2026 && k < 300)) continue;
        return { n: "juntos", ask: "¿En qué club jugaron juntos?", sub: `${a.name} y ${b.name}`, icon: "🤝", ans: clubName(sp.club), ansClub: sp.club, v: `¿En qué club jugaron juntos ${a.name} y ${b.name}?`, tell: `Jugaron juntos en ${clubName(sp.club)}.` };
      }
      return null;
    },
  };
  const qs: OQ[] = [];
  for (const k of shuffled(Object.keys(make), Math.floor(r() * 1e9))) { const q = make[k](); if (q) qs.push(q); if (qs.length === 5) break; }
  // Cada pregunta: se lee en voz alta, después corre el contador (3 s) y por último se dice la respuesta.
  const THINK = 3.2;
  const h0 = "¿Cuánto sabés de fútbol? Cinco preguntas.", HD = Math.max(1.6, speak(h0) + 0.25);
  const lines: [number, string][] = [[0.1, h0]];
  const cues: [number, Cue][] = [];
  const scenes: Scene[] = [{ id: "hook", dur: HD }];
  const vq: number[] = [], qdur: number[] = [];
  let t = HD, cover = 0;
  qs.forEach((q, i) => {
    const say = noEmoji(q.v ?? q.ask), tell = noEmoji(q.tell ?? q.ans);
    const v = speak(say) + 0.15, dq = v + THINK, da = Math.max(2, speak(tell) + 0.45);
    vq.push(v); qdur.push(dq);
    scenes.push({ id: `q${i}`, dur: dq }, { id: `a${i}`, dur: da });
    lines.push([t + 0.1, say], [t + dq + 0.1, tell]);
    cues.push([t, "whoosh"], [t + v + 0.25, "tick"], [t + v + 1.25, "tick"], [t + v + 2.25, "tick"], [t + dq, "ding"]);
    if (!i) cover = t + dq + 0.5;
    t += dq + da;
  });
  cues.push([t - 0.6, "crowd"]);
  const c0 = "¿Cuántas sacaste? Contalo en los comentarios.";
  scenes.push({ id: "cta", dur: Math.max(2.2, speak(c0) + 0.4) });
  lines.push([t + 0.1, c0]);
  return {
    name: `cuanto-sabes-${seed}`, hook: ["¿Cuánto sabés", "de fútbol?"], noSub: () => true, lines, cues, scenes, cover,
    render: (sc, local) => {
      const m = sc.match(/^([qa])(\d)$/);
      if (!m) return <TTCta ask="¿Cuántas sacaste?" sub="Contalo en los comentarios 👇" />;
      const i = Number(m[2]), q = qs[i], ans = m[1] === "a";
      const QD = qdur[i], left = Math.max(1, Math.ceil(THINK - 0.2 - Math.max(0, local - vq[i]))), thinking = local >= vq[i], tl = Math.max(0, local - vq[i]);
      return (
        <div className="tt-qa" key={i}>
          <div className="tt-qn">{qs.map((_, k) => <i key={k} className={k < i ? "done" : k === i ? "cur" : ""} />)}</div>
          <h2 className="tt-qask">{q.ask}</h2>
          <div className="tt-qvis">
            {q.photo && <Photo id={q.photo} size={52} />}
            {q.club && !q.sub?.includes(clubName(q.club)) && <Crest club={q.club} size={300} />}
            {q.club && q.sub?.includes(clubName(q.club)) && <><Crest club={q.club} size={260} /><b className="tt-qsub">{q.sub}</b></>}
            {!q.club && q.sub && <b className="tt-qsub">{q.icon ? `${q.icon} ` : ""}{q.sub}</b>}
          </div>
          {!ans ? <div className="tt-qtime"><span className="tt-qbar"><i style={{ width: `${thinking ? Math.max(0, (1 - tl / THINK) * 100) : 100}%` }} /></span>{thinking ? <b key={left}>{left}</b> : <b className="tt-wait">…</b>}</div>
            : <div className="tt-qans"><span className="clip-flash" aria-hidden />{q.ansClub && <Crest club={q.ansClub} size={150} />}<b>{q.ans}</b></div>}
        </div>
      );
    },
  };
}

export function buildClip(fmt: ClipFormat, seed: number, id: string | null, day?: string | null): Script {
  if (fmt === "trivia") return triviaScript(seed);
  if (fmt === "curiosidades") return curioScript(seed);
  if (fmt === "hoy") return hoyScript(day);
  if (fmt === "ttray") return ttrayScript(seed, id);
  if (fmt === "tfoto") return tfotoScript(seed, id);
  if (fmt === "tsabes") return tsabesScript(seed);
  return fmt === "quien" ? quienScript(seed, id) : fmt === "ordenar" ? ordenarScript(seed) : fmt === "vale" ? valeScript(seed) : trayScript(seed, id);
}

export function Clip() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  const seed = Number(q.get("seed") ?? Date.now() % 100000);
  const fq = q.get("f") ?? "tray";
  const fmt: ClipFormat = (CLIP_FORMATS as readonly string[]).includes(fq) ? (fq as ClipFormat) : CLIP_FORMATS[seed % CLIP_FORMATS.length];
  const sc = useMemo(() => { try { VD = JSON.parse(q.get("vd") ?? "{}"); } catch { VD = {}; } return buildClip(fmt, seed, q.get("id"), q.get("d")); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const starts = sc.scenes.reduce<number[]>((acc, s, i) => [...acc, i ? acc[i - 1] + sc.scenes[i - 1].dur : 0], []);
  const total = starts[starts.length - 1] + sc.scenes[sc.scenes.length - 1].dur;
  const still = q.get("t") === "0";
  const reveal = sc.cover ?? starts[sc.scenes.findIndex((s) => s.id === "reveal")];
  const [t, setT] = useState(still ? reveal + 0.8 : 0);
  useEffect(() => {
    if (still) return;
    const start = performance.now();
    let raf = 0;
    const loop = () => { setT((performance.now() - start) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __clip?: object }).__clip = { total, name: sc.name, format: fmt, lines: sc.lines, cues: sc.cues, reveal };
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const k = Math.max(0, starts.findLastIndex((s) => t >= s));
  const scene = sc.scenes[k].id, local = t - starts[k];
  // Subtítulo: la línea de voz vigente (hasta que empiece la siguiente, o lo que tarda en decirse).
  const line = sc.noSub?.(scene) ? undefined : [...sc.lines].reverse().find(([at, txt]) => t >= at && t < at + Math.max(2.6, speak(txt) + 0.3));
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
