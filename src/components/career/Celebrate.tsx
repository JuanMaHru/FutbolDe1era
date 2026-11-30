"use client";
import { useEffect, useMemo, useState } from "react";
import { PLAYERS } from "@/lib/game/games";
import { useExtraPlayers } from "@/lib/game/extra";
import { fameOf } from "@/lib/difficulty";
import { clubName, clubStyle } from "@/lib/clubs";
import { play } from "@/lib/sound";
import { Crest } from "../art/Crest";
import { Confetti } from "../Confetti";
import { TrophyIcon } from "./Trophy";

/* ================= Festejo: el trofeo levantado ================= */

/** Pantalla de campeón: el escudo, los colores del club y el trofeo que sube entre las manos. */
export function TrophyLift({ club, trophy, sub, onDone }: { club: string; trophy: string; sub?: string; onDone: () => void }) {
  const c = clubStyle(club).colors;
  const [a, b] = [c[0], c[1] === c[0] ? (c[2] ?? "#ffffff") : c[1]];
  useEffect(() => { play("win"); const t = setTimeout(() => play("win"), 900); return () => clearTimeout(t); }, []);
  return (
    <div className="lift" role="dialog" aria-label={`Campeón: ${trophy}`} style={{ "--c1": a, "--c2": b } as React.CSSProperties}>
      <Confetti fire={1} colors={[a, b, "#f5c542"]} />
      <div className="lift-rays" aria-hidden />
      <div className="lift-flags" aria-hidden>{Array.from({ length: 7 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
      <div className="lift-stage">
        <div className="lift-crest"><Crest club={club} size={92} /></div>
        <div className="lift-raise">
          <div className="lift-trophy"><TrophyIcon name={trophy} size={150} /></div>
          <Arms />
        </div>
        <h2 className="lift-title">¡CAMPEONES!</h2>
        <p className="lift-name">{trophy.replace(/ \(.*\)$/, "")}</p>
        <p className="lift-sub">{sub ?? clubName(club)}</p>
        <button className="btn btn-primary big-cta" onClick={onDone}>Seguir festejando →</button>
      </div>
    </div>
  );
}

/** Dos brazos con la camiseta del club que levantan la copa (dibujados, sin emojis). */
function Arms() {
  const arm = (flip: boolean) => (
    <g transform={flip ? "translate(200 0) scale(-1 1)" : undefined}>
      {/* Manga y antebrazo */}
      <path d="M18 212 C30 190 44 170 58 150" stroke="rgba(0,0,0,.45)" strokeWidth="34" strokeLinecap="round" fill="none" />
      <path d="M18 212 C30 190 44 170 58 150" stroke="var(--c1)" strokeWidth="30" strokeLinecap="round" fill="none" />
      <path d="M22 205 C33 188 44 172 54 158" stroke="var(--c2)" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".85" />
      <path d="M52 160 L66 141" stroke="#c98b62" strokeWidth="20" strokeLinecap="round" />
      {/* Mano que agarra la base */}
      <path d="M58 146 C60 132 70 124 80 126 C86 127 87 134 82 137 L74 141 C80 141 84 146 80 150 C76 154 66 155 60 152 Z" fill="#e3a77c" stroke="#8a5536" strokeWidth="2" strokeLinejoin="round" />
      <path d="M70 131 C74 130 78 131 80 133M68 137 C72 136 76 137 78 139" stroke="#8a5536" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </g>
  );
  return <svg className="lift-arms" viewBox="0 0 200 220" aria-hidden>{arm(false)}{arm(true)}</svg>;
}

/* ================= Gala del Balón de Oro y del Golden Boy ================= */

type Nominee = { name: string; club: string; me?: boolean };
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Otros nominados: cracks reales que ese año tienen la edad justa (y si ya no quedan, nombres de la base). */
function useNominees(year: number, kind: "ballon" | "golden", exclude: string): Nominee[] {
  const extra = useExtraPlayers();
  return useMemo(() => {
    const r = rng(year * 31 + (kind === "golden" ? 7 : 3));
    const all = [...PLAYERS.map((p) => ({ name: p.name, club: p.club, birth: p.birthDate, fame: fameOf(p.id) })), ...extra.map((p) => ({ name: p.name, club: p.club, birth: p.birthDate, fame: p.fame ?? 0 }))];
    const ok = all.filter((p) => {
      const age = year - Number(p.birth?.slice(0, 4));
      return p.name !== exclude && (kind === "golden" ? age >= 17 && age <= 21 : age >= 21 && age <= 33);
    }).sort((x, y) => y.fame - x.fame).slice(0, kind === "golden" ? 10 : 8);
    const out: Nominee[] = [];
    while (out.length < 2 && ok.length) out.push(ok.splice(Math.floor(r() * Math.min(4, ok.length)), 1)[0]);
    while (out.length < 2) { // Años lejanos: una futura estrella inventada con nombres reales.
      const f = all[Math.floor(r() * all.length)].name.split(" ")[0], l = all[Math.floor(r() * all.length)].name.split(" ").slice(-1)[0];
      out.push({ name: `${f} ${l}`, club: all[Math.floor(r() * 40)].club });
    }
    return out;
  }, [year, kind, exclude, extra]);
}

export function Gala({ year, kind, rank, name, club, onDone }: { year: number; kind: "ballon" | "golden"; rank: number; name: string; club: string; onDone: () => void }) {
  const others = useNominees(year, kind, name);
  const podium: Nominee[] = [...others];
  podium.splice(rank - 1, 0, { name, club, me: true });
  // Revelación: 3º, 2º y por último el ganador.
  const [shown, setShown] = useState(0);
  const award = kind === "ballon" ? `Balón de Oro ${year}` : `Golden Boy ${year}`;
  const reveal = () => { const n = shown + 1; setShown(n); play(n === 3 ? (rank === 1 ? "win" : "lose") : "flip"); };
  const won = rank === 1;
  return (
    <section className={`gala gala-${kind}`}>
      <Confetti fire={shown === 3 && won ? 1 : 0} colors={["#f5c542", "#fff2b0", "#c9971c"]} />
      <div className="gala-spots" aria-hidden><span /><span /></div>
      <p className="gala-kicker">{kind === "ballon" ? "Gala en París" : "Gala del mejor sub 21"}</p>
      <h2 className="gala-title">{kind === "ballon" ? "Balón de Oro" : "Golden Boy"} {year}</h2>
      <div className="gala-trophy"><TrophyIcon name={award} size={96} /></div>
      <div className="gala-podium">
        {[1, 0, 2].map((i) => {
          const p = podium[i];
          const visible = shown >= 3 - i;
          return (
            <div key={i} className={`gala-step step-${i + 1} ${visible ? "in" : ""} ${p.me ? "me" : ""}`}>
              <div className="gala-card">
                {visible ? <><Crest club={p.club} size={34} /><b>{p.name}</b><span className="muted small">{clubName(p.club)}</span></> : <span className="gala-q">?</span>}
              </div>
              <div className="gala-base"><span>{i + 1}º</span></div>
            </div>
          );
        })}
      </div>
      {shown < 3 ? (
        <button className="btn btn-primary big-cta" onClick={reveal}>{shown === 0 ? "Anunciar el 3º puesto" : shown === 1 ? "Anunciar el 2º puesto" : "Abrir el sobre del ganador"}</button>
      ) : (
        <>
          <p className="gala-verdict">{won ? (kind === "ballon" ? "¡Sos el mejor jugador del mundo! Subís al escenario y no te salen las palabras." : "¡El mejor joven del planeta! Todos los grandes de Europa anotan tu nombre.") : rank === 2 ? "Segundo en el mundo. Aplaudís de pie, pero por dentro ya pensás en el año que viene." : "Tercero en la gala: estás entre los mejores del planeta."}</p>
          <button className="btn btn-primary big-cta" onClick={onDone}>Seguir →</button>
        </>
      )}
    </section>
  );
}
