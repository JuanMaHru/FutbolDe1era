"use client";
import { Ico } from "./GameIcon";
import { useMemo, useRef, useState } from "react";
import { buildPyramid, correctCount, orderLabel, ROWS, SIZE, themeById } from "@/lib/game/piramide";
import type { HolItem } from "@/lib/game/masomenos";
import { dayNumber, keyToDate } from "@/lib/game/daily";
import { dailyMeta } from "@/lib/game/daily-games";
import { photoOf } from "@/lib/game/bios";
import { levelSeed } from "@/lib/difficulty";
import { play } from "@/lib/sound";
import { Crest } from "./art/Crest";
import { Confetti } from "./Confetti";
import { GameTop, HelpDialog, ResultCard, fmtKey } from "./GameParts";
import { useDailyGame } from "./useDailyGame";
import { RoundTimer, useLevel, useRoundClock } from "./Difficulty";

interface PState { done: boolean; won: boolean; placed: (string | null)[]; idx: number; helpUsed: boolean; helpSeen?: number; summary?: string; guesses: string[] }
const WIN_AT = 7;
/** Apellido para la casilla (respeta partículas: Mac Allister, De Paul, Di María, Van Dijk). */
const surname = (n: string) => {
  const w = n.split(" ");
  if (w.length < 2) return n;
  const prev = w[w.length - 2];
  return /^(mac|de|di|da|van|von|del|dos|la|le|ter|el)$/i.test(prev) ? `${prev} ${w[w.length - 1]}` : w[w.length - 1];
};

function Face({ item, size = 44 }: { item: HolItem; size?: number }) {
  const ph = item.kind === "jugador" ? photoOf(item.id) : undefined;
  const [bad, setBad] = useState(false);
  if (ph && !bad)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="pyr-photo" style={{ width: size, height: size }} src={ph.url} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} />;
  return <Crest club={item.kind === "club" ? item.name : item.sub} size={size} />;
}

export function PyramidGame({ day }: { day?: number }) {
  const meta = dailyMeta("piramide");
  const g = useDailyGame<PState>("piramide", day, () => ({ done: false, won: false, placed: Array(SIZE).fill(null), idx: 0, helpUsed: false, guesses: [] }));
  const [confetti, setConfetti] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);
  /** Lo que tiene "en la mano": un jugador de la bandeja o uno ya ubicado en la pirámide. */
  const [sel, setSel] = useState<string | null>(null);
  const date = g.key ? keyToDate(g.key) : new Date();
  const lv = useLevel("piramide", g.key, g.state, () => {});
  const pyr = useMemo(() => (g.key && lv.diff.chosen ? buildPyramid(levelSeed(dayNumber(g.key) * 131 + 17, lv.diff.content), date, lv.diff.content) : null), [g.key, lv.diff.content, lv.diff.chosen]); // eslint-disable-line react-hooks/exhaustive-deps
  const timeoutRef = useRef<() => void>(() => {});
  const s = g.state;
  const total = lv.diff.cfg.time;
  const left = useRoundClock(total || undefined, "all", !!s && !s.done && !!pyr, () => timeoutRef.current());

  if (lv.gate) return lv.gate;
  if (!s || !g.key || !pyr) return <div className="card muted" style={{ marginTop: 24 }}>Armando la pirámide…</div>;
  const th = themeById(pyr.theme);
  const byId = new Map(pyr.items.map((x) => [x.id, x]));
  const correct = correctCount(pyr, s.placed);
  const pts = Math.round(correct * lv.diff.mult);
  const tray = pyr.items.filter((x) => !s.placed.includes(x.id));
  const full = tray.length === 0;

  const move = (placed: (string | null)[]) => g.save({ ...s, placed, guesses: placed.filter(Boolean) as string[] });
  /** Toca un lugar de la pirámide: ubica lo seleccionado (intercambia si está ocupado) o levanta el jugador de ahí. */
  const tapSlot = (slot: number) => {
    if (s.done) return;
    const here = s.placed[slot];
    if (!sel) { if (here) { setSel(here); play("click"); } return; }
    if (sel === here) { setSel(null); return; }
    const placed = [...s.placed];
    const from = placed.indexOf(sel);
    if (from >= 0) placed[from] = here; // intercambio con lo que había en este lugar (o queda libre el de origen)
    placed[slot] = sel;
    play("click"); setFlash(slot); setTimeout(() => setFlash(null), 400);
    setSel(null); move(placed);
  };
  const tapTray = (id: string) => { if (s.done) return; play("click"); setSel(sel === id ? null : id); };
  /** Devuelve un jugador ubicado a la bandeja. */
  const unplace = () => { if (!sel) return; const i = s.placed.indexOf(sel); if (i < 0) { setSel(null); return; } const placed = [...s.placed]; placed[i] = null; setSel(null); move(placed); };
  const confirm = (fill = false) => {
    if (s.done) return;
    let placed = [...s.placed];
    if (fill) { const rest = tray.map((x) => x.id); placed = placed.map((x) => x ?? rest.shift() ?? null); } // se acabó el tiempo: lo que falta va en orden
    if (placed.some((x) => !x)) return;
    const ok = correctCount(pyr, placed);
    setSel(null);
    g.save({ ...s, placed, idx: SIZE, done: true, won: ok >= WIN_AT, guesses: placed as string[], summary: `${ok}/${SIZE}` });
    if (ok >= 8) { play("win"); setConfetti((n) => n + 1); } else play(ok >= WIN_AT ? "win" : "lose");
    g.finish(ok >= WIN_AT, Math.max(1, Math.min(meta.max, SIZE - ok + 1)), Math.round(ok * lv.diff.mult));
  };
  timeoutRef.current = () => confirm(true);

  const shareBody = ROWS.map((row) => row.map((i) => (s.placed[i] && pyr.answer[i] === s.placed[i] ? "🟩" : "⬛")).join("")).join("\n") + `\n🔺 ${correct}/${SIZE}`;

  return (
    <>
      <Confetti fire={confetti} />
      <GameTop title="Pirámide" mode={g.mode} day={g.day} dateLabel={fmtKey(g.key)} onHelp={() => g.setShowHelp(true)} extra={<><span className="tag">{s.done ? `${correct}/${SIZE}` : `${SIZE - tray.length}/${SIZE}`}</span>{lv.badge}</>} />
      <p className="pyr-theme"><Ico id={th.kind === "club" ? "club" : "jugador"} size={18} /> <b>{orderLabel(th)}</b>{th.approx && <span className="muted small"> · valores aproximados</span>}</p>
      <p className="muted small pyr-hint">Arriba, el #1. Abajo, el #10. Con {WIN_AT} bien ganás.</p>

      <div className="pyramid">
        {ROWS.map((row, r) => (
          <div key={r} className="pyr-row">
            {row.map((i) => {
              const id = s.placed[i];
              const it = id ? byId.get(id)! : null;
              const right = s.done && id ? pyr.answer[i] === id : null;
              const near = s.done && id && !right ? Math.abs(pyr.answer.indexOf(id) - i) === 1 : false;
              return (
                <button key={i} className={`pyr-slot ${it ? "full" : ""} ${it && sel === it.id ? "sel" : ""} ${right === true ? "ok" : right === false ? (near ? "near" : "bad") : ""} ${flash === i ? "pop" : ""}`}
                  disabled={s.done} onClick={() => tapSlot(i)} aria-label={`Puesto ${i + 1}`}>
                  <span className="pyr-n">#{i + 1}</span>
                  {it ? (
                    <>
                      <Face item={it} size={34} />
                      <span className="pyr-name">{it.kind === "club" ? it.name : surname(it.name)}</span>
                      {s.done && <span className="pyr-val">{th.fmt(it.value)}</span>}
                    </>
                  ) : <span className="pyr-empty">{sel ? "+" : ""}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {!s.done && (
        <div className="card pyr-tray">
          {total ? <RoundTimer left={left} total={total} /> : null}
          <p className="muted small" style={{ margin: 0 }}>{full ? "Ya están todos ubicados. Tocá uno para moverlo o intercambiarlo, y confirmá." : sel ? "Ahora tocá el lugar de la pirámide donde va." : "Tocá un jugador y después el lugar donde va. Podés cambiarlos las veces que quieras."}</p>
          <div className="pyr-tray-grid">
            {tray.map((it) => (
              <button key={it.id} className={`pyr-chip ${sel === it.id ? "sel" : ""}`} onClick={() => tapTray(it.id)}>
                <Face item={it} size={44} />
                <b>{it.name}</b>
                <span className="muted small">{it.kind === "jugador" ? it.sub : "Club"}</span>
              </button>
            ))}
            {sel && s.placed.includes(sel) && <button className="pyr-chip back" onClick={unplace}>↩ Sacar de la pirámide</button>}
          </div>
          <button className="btn" disabled={!full} onClick={() => confirm()}>Confirmar orden</button>
        </div>
      )}

      {s.done && (
        <>
          <ResultCard
            won={s.won}
            title={correct === SIZE ? "¡Pirámide perfecta!" : correct >= 8 ? "¡Enciclopedia!" : correct >= WIN_AT ? "¡Bien armada!" : "Se te desarmó"}
            subtitle={<><b style={{ color: "var(--chalk)" }}>{correct}</b> de {SIZE} en su lugar exacto</>}
            mode={g.mode}
            pts={pts}
            repGain={g.repGain}
            streak={g.stats?.streak}
            shareTitle={`${meta.title}: ${correct}/${SIZE}`}
            shareBody={shareBody}
            path={meta.path}
            day={g.day}
          />
          <section className="card pyr-answer">
            <h3 style={{ margin: "0 0 6px" }}>El orden correcto</h3>
            <ol>
              {pyr.answer.map((id, i) => { const it = byId.get(id)!; return <li key={id} className={s.placed[i] === id ? "ok" : ""}><span>{it.name}</span><b>{th.fmt(it.value)}</b></li>; })}
            </ol>
          </section>
        </>
      )}

      <HelpDialog
        open={g.showHelp}
        onClose={() => g.setShowHelp(false)}
        steps={[
          <>Arriba está la <b>consigna del día</b> (por ejemplo, “Mayor valor de mercado”).</>,
          <>Ves los <b>10 jugadores desde el principio</b>. Tocá uno y después el lugar de la pirámide donde creés que va: arriba el #1, abajo el #10.</>,
          <>Podés <b>moverlos e intercambiarlos</b> las veces que quieras. Cuando estén los 10, tocá <b>Confirmar orden</b>.</>,
          <>Con <b>{WIN_AT} o más</b> en su lugar exacto ganás el día. No hay pistas.</>,
        ]}
      />
    </>
  );
}
