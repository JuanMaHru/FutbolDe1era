"use client";
/**
 * Clip vertical (9:16) para TikTok / Reels / Shorts: "¿Lo adivinás por su carrera?".
 * Lo graba tools/make_clip.mjs (Playwright + ffmpeg) y le suma la voz. También se puede ver en /clip.
 * Parámetros: ?id=<jugador> (si no, uno al azar según ?seed) · ?t=0 para verlo sin animación (miniatura).
 */
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CAREERS, sortedCareer, yearsLabel } from "@/lib/game/careers";
import { photoOf } from "@/lib/game/bios";
import { COUNTRIES } from "@/lib/game/meta";
import { clubName } from "@/lib/clubs";
import { Crest } from "./art/Crest";
import { BrandLogo } from "./Brand";

/** Duración de cada parte (segundos). La usa también el script para la voz. */
export const CLIP_TIMES = { hook: 2.6, perClub: 1.5, think: 3.2, reveal: 3.4, cta: 3.6 };

/** Jugadores que sirven para un clip: carrera con varios clubes y foto. */
export const clipPool = () => CAREERS.filter((c) => c.kind === "jugador" && new Set(c.career.map((s) => s.club)).size >= 4 && photoOf(c.id));

export function Clip() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  const pool = useMemo(clipPool, []);
  const seed = Number(q.get("seed") ?? Date.now() % 100000);
  const who = pool.find((c) => c.id === q.get("id")) ?? pool[seed % pool.length];
  const steps = useMemo(() => {
    const seen = new Set<string>();
    return sortedCareer(who).filter((s) => !s.loan && !seen.has(s.club) && seen.add(s.club)).slice(0, 6);
  }, [who]);
  const T = CLIP_TIMES;
  const tClubs = T.hook, tThink = tClubs + steps.length * T.perClub, tReveal = tThink + T.think, tCta = tReveal + T.reveal, total = tCta + T.cta;
  const still = q.get("t") === "0";
  const [t, setT] = useState(still ? tReveal + 0.5 : 0);
  useEffect(() => {
    if (still) return;
    const start = performance.now();
    let raf = 0;
    const loop = () => { setT((performance.now() - start) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __clip?: object }).__clip = { total, id: who.id, name: who.name, clubs: steps.map((s) => s.club) };
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ph = photoOf(who.id);
  const shown = Math.max(0, Math.min(steps.length, Math.floor((t - tClubs) / T.perClub) + 1));
  const count = Math.max(1, 3 - Math.floor(((t - tThink) / T.think) * 3));
  const phase = t < tClubs ? "hook" : t < tThink ? "clubs" : t < tReveal ? "think" : t < tCta ? "reveal" : "cta";

  // Se dibuja directo en <body>: tapa el encabezado y la barra del sitio (la grabación es solo el clip).
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); document.documentElement.classList.add("clip-mode"); return () => document.documentElement.classList.remove("clip-mode"); }, []);
  if (!mounted) return null;
  return createPortal(
    <div className={`clip is-${phase}`}>
      <div className="clip-bg" aria-hidden />
      <header className="clip-top"><BrandLogo height={70} /></header>

      {phase === "hook" && (
        <div className="clip-hook">
          <p className="clip-kicker">RETO DEL DÍA</p>
          <h1>
            <span className="w" style={{ animationDelay: "0s" }}>¿Lo</span> <span className="w" style={{ animationDelay: ".25s" }}>adivinás</span><br />
            <span className="w" style={{ animationDelay: ".5s" }}>por</span> <span className="w" style={{ animationDelay: ".7s" }}>su</span> <span className="w hl" style={{ animationDelay: ".95s" }}>carrera?</span>
          </h1>
          <span className="clip-q" aria-hidden>?</span>
        </div>
      )}

      {(phase === "clubs" || phase === "think") && (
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
          {phase === "think" && (
            <div className="clip-count">
              <svg viewBox="0 0 100 100" className="clip-ring" aria-hidden>
                <circle cx="50" cy="50" r="44" className="bg" />
                <circle cx="50" cy="50" r="44" className="fg" style={{ strokeDashoffset: `${Math.min(276, ((t - tThink) / T.think) * 276)}` }} />
              </svg>
              <span key={count} className="clip-num">{count}</span>
              <p>¿Quién es?</p>
            </div>
          )}
        </div>
      )}

      {phase === "reveal" && (
        <div className="clip-reveal">
          <span className="clip-flash" aria-hidden />
          {ph && <img src={ph.url} alt="" referrerPolicy="no-referrer" />}
          <h2>{who.name}</h2>
          <p>{COUNTRIES[who.nationality]?.name ?? ""} · {steps.length} clubes</p>
          {ph && <small>Foto: {ph.author} · {ph.license}</small>}
        </div>
      )}

      {phase === "cta" && (
        <div className="clip-cta">
          <h2>¿Lo sacaste?</h2>
          <p>Retos de fútbol nuevos <b>todos los días</b>.<br />Gratis, sin registrarte.</p>
          <div className="clip-url">futbol-de1era.vercel.app</div>
          <span className="clip-arrow" aria-hidden>▲</span>
          <p className="clip-small">Comentá cuántos clubes necesitaste</p>
        </div>
      )}
      <div className="clip-bar"><span style={{ width: `${Math.min(100, (t / total) * 100)}%` }} /></div>
    </div>,
    document.body,
  );
}
