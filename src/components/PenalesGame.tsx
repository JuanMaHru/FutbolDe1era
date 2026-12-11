"use client";
/** Penales 1 contra 1: el que patea elige zona y potencia; el que ataja elige a dónde tirarse (oculto). En línea o contra la compu. */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GoalScene, GOAL_XY, type GoalZone } from "./career/Scenes";
import { DuelGate, useDuel, useTurnClock } from "./duel/useDuel";
import { BotPicker, type BotLevel } from "./duel/BotPicker";
import { Confetti } from "./Confetti";
import { Ico } from "./GameIcon";
import { play as sound } from "@/lib/sound";
import { track } from "@/lib/metrics";
import { REGULATION, SWEET, TURN_SECONDS, actorOf, autoPlay, botStep, kick, keeperPick, newPen, sideOf, tally, type Dive, type PenState, type Shot, type Zone } from "@/lib/game/penales";

const Scene = memo(GoalScene);
const TARGETS: GoalZone[] = ["TL", "TR", "BL", "BR", "C"];
const RULES = "En cada penal, el que patea elige a dónde y con qué potencia, y el que ataja elige a dónde tirarse sin saber a dónde va. Tandas de 5 penales cada uno; si empatan, muerte súbita.";
const ball = (z: Zone, out: boolean): GoalZone | [number, number] => {
  if (!out) return z;
  const s = sideOf(z);
  return [s === "L" ? 26 : s === "R" ? 174 : 100, z === "BL" || z === "BR" ? 62 : 10];
};
/** Cartel según quién sos en ese penal: no es lo mismo un gol tuyo que un gol en contra. */
function verdict(x: Shot, me: 0 | 1 | null): { text: string; good: boolean } {
  const kickerMe = me === null || x.kicker === me;
  if (x.why === "gol") return kickerMe ? { text: "¡GOOOL!", good: true } : { text: "¡GOL RIVAL!", good: false };
  if (x.why === "atajo") return kickerMe ? { text: "¡TE LA ATAJARON!", good: false } : { text: "¡ATAJASTE!", good: true };
  return kickerMe ? { text: "¡AFUERA!", good: false } : { text: "¡SE LA PERDIÓ!", good: true };
}
const KITS: [string, string][] = [["#22a95b", "#ffffff"], ["#f5c542", "#1d4ed8"]];
const ZONE_TXT: Record<Zone, string> = { TL: "al ángulo izquierdo", TR: "al ángulo derecho", BL: "abajo a la izquierda", BR: "abajo a la derecha", C: "al medio" };
const DIVE_TXT = (d: Dive, me: boolean) => (d === "C" ? (me ? "te quedaste en el medio" : "se quedó en el medio") : `${me ? "te tiraste" : "se tiró"} a la ${d === "L" ? "izquierda" : "derecha"}`);
const force = (p: number) => (p < 0.35 ? "muy suave" : p < 0.55 ? "un poco floja" : p <= 0.85 ? "con potencia justa" : p <= 0.9 ? "muy fuerte" : "con toda la furia");
/** Relato del penal, como en la tele. */
function commentary(x: Shot, kicker: string, keeper: string, meKicker: boolean, meKeeper: boolean): string {
  const base = `${meKicker ? "La mandaste" : `${kicker} la mandó`} ${ZONE_TXT[x.zone]}, ${force(x.power)}; ${meKeeper ? "" : `${keeper} `}${DIVE_TXT(x.dive, meKeeper)}.`;
  if (x.why === "afuera") return `${base} ¡Se le fue por demasiado!`;
  if (x.why === "atajo") return x.dive === (x.zone === "C" ? "C" : x.zone.endsWith("L") ? "L" : "R") ? `${base} ¡Adivinó y la sacó!` : `${base} ¡Se estiró y la tapó!`;
  return x.dive === "C" || x.dive !== (x.zone === "C" ? "C" : x.zone.endsWith("L") ? "L" : "R") ? `${base} ¡Para el otro lado!` : `${base} ¡Adivinó pero no llegó!`;
}

function Dots({ s, seat }: { s: PenState; seat: 0 | 1 }) {
  const mine = s.shots.filter((x) => x.kicker === seat);
  const n = Math.max(REGULATION, mine.length);
  return <span className="pn-dots">{Array.from({ length: n }).map((_, i) => <i key={i} className={`${mine[i] ? (mine[i].goal ? "g" : "x") : ""} ${mine[i] && s.shots[s.shots.length - 1] === mine[i] ? "pop" : ""}`} />)}</span>;
}

/** Barra de potencia: se mueve sola (sin volver a dibujar el juego), la frenás con el botón. La zona verde es la potencia ideal. */
function PowerBar({ onKick, disabled }: { onKick: (p: number) => void; disabled?: boolean }) {
  const cur = useRef<HTMLDivElement>(null);
  const val = useRef(0), raf = useRef(0), done = useRef(false);
  useEffect(() => {
    let t0 = 0;
    const step = (t: number) => {
      if (!t0) t0 = t;
      val.current = Math.abs((((t - t0) / 1000) * 1.25 % 2) - 1);
      if (cur.current) cur.current.style.transform = `translateX(${(val.current - 1) * 100}%)`;
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, []);
  const go = () => { if (done.current || disabled) return; done.current = true; cancelAnimationFrame(raf.current); onKick(val.current); };
  return (
    <>
      <p className="muted small scene-hint">Frená la barra en la zona verde: floja la ataja cualquiera, muy fuerte se puede ir afuera.</p>
      <div className="timing pn-power" onPointerDown={go} role="button" aria-label="Patear">
        <div className="timing-zone" style={{ left: `${SWEET[0] * 100}%`, width: `${(SWEET[1] - SWEET[0]) * 100}%` }} />
        <div className="pn-cursor-track"><div ref={cur} className="pn-cursor" /></div>
      </div>
      <button className="btn btn-primary big-cta" onPointerDown={go} disabled={disabled}>¡Patear!</button>
    </>
  );
}

export function PenalesGame() {
  const d = useDuel<PenState>("penales", "/penales");
  const [local, setLocal] = useState<PenState | null>(null);
  const [level, setLevel] = useState<BotLevel>("normal");
  const [zone, setZone] = useState<Zone | null>(null);
  const [shown, setShown] = useState<Shot | null>(null);
  const [reveal, setReveal] = useState(false);
  const prevLen = useRef<number | null>(null);
  const s = d.id ? d.state : local;
  const me: 0 | 1 | null = d.id ? d.me : local ? 0 : null;
  const playing = !!s && s.status === "playing";
  const actor = s ? actorOf(s) : 0;
  const clock = useTurnClock(s?.turnAt, TURN_SECONDS, playing);
  const act = (next: PenState) => (d.id ? void d.push(next) : setLocal(next));

  // Animación del último penal (en los dos dispositivos); al abrir una partida empezada no se repite.
  useEffect(() => {
    if (!s) return;
    const n = s.shots.length;
    if (prevLen.current === null) { prevLen.current = n; return; }
    if (n > prevLen.current) {
      const last = s.shots[n - 1];
      setShown(last); setZone(null); setReveal(false);
      sound("kick");
      const good = me === null ? last.goal : last.goal ? last.kicker === me : last.kicker !== me;
      const t1 = setTimeout(() => {
        setReveal(true);
        sound(good ? "goal" : last.why === "afuera" ? "out" : "save");
        try { navigator.vibrate?.(good ? [60, 40, 120] : 80); } catch { /* */ }
      }, 550);
      const t2 = setTimeout(() => { setShown(null); setReveal(false); }, s.status === "done" ? 3800 : 2300);
      prevLen.current = n;
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    prevLen.current = n;
  }, [s?.shots.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { prevLen.current = null; setShown(null); setReveal(false); setZone(null); }, [d.id]);
  useEffect(() => { if (s?.status === "done") track("duel_end", { game: "penales", result: me === null ? "local" : s.winner === me ? "win" : "loss" }); }, [s?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Suspenso: latido mientras se espera el remate y tic-tac en los últimos 5 segundos de tu turno.
  useEffect(() => {
    if (!s || !playing || shown) return;
    const i = setInterval(() => { if (s.cur) sound("heart"); }, 1100);
    return () => clearInterval(i);
  }, [s?.cur, playing, !!shown]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (playing && !shown && me !== null && actor === me && clock.left > 0 && clock.left <= 5) sound("tick"); }, [clock.left]); // eslint-disable-line react-hooks/exhaustive-deps
  // Final de la tanda: pitazo y festejo (o lamento) después de ver el último penal.
  useEffect(() => { if (s?.status === "done" && !shown) sound(me === null || s.winner === me ? "win" : "lose"); }, [s?.status, !!shown]); // eslint-disable-line react-hooks/exhaustive-deps

  // Compu: piensa un poco y juega.
  useEffect(() => {
    if (d.id || !local || local.status !== "playing" || !local.bot || actorOf(local) !== 1 || shown) return;
    const t = setTimeout(() => setLocal(botStep(local)), local.cur ? 1100 : 900);
    return () => clearTimeout(t);
  }, [local, shown, d.id]);

  // Se acabó el tiempo de quien tiene que jugar (acá): juega al azar.
  const fired = useRef("");
  useEffect(() => {
    if (!s || !playing || shown || me === null || actor !== me || clock.left > 0) return;
    const k = `${s.turnAt}-${s.shots.length}-${!!s.cur}`;
    if (fired.current !== k) { fired.current = k; sound("lose"); act(autoPlay(s)); }
  }, [clock.left]); // eslint-disable-line react-hooks/exhaustive-deps
  // En línea: si el rival se colgó le pasamos el turno; y si nos lo pasaron, jugamos por él al azar.
  useEffect(() => {
    if (!d.id || !s || me === null || !playing) return;
    if (actor !== me && s.turn !== me && clock.overdue > 15) void d.skip();
    if (actor !== me && s.turn === me && s.last?.timeout) void d.push(autoPlay(s));
  }, [clock.overdue > 15, s?.turn, s?.last?.timeout]); // eslint-disable-line react-hooks/exhaustive-deps

  const fresh = (players: string[], status: PenState["status"], bot?: PenState["bot"]): PenState => ({ ...newPen(players, status, bot), turn: Math.random() < 0.5 ? 0 : 1, turnAt: new Date().toISOString() });
  const tgtRef = useRef<(z: Zone) => void>(() => {});
  const onTarget = useCallback((z: GoalZone) => tgtRef.current(z as Zone), []);
  const ballTo = useMemo(() => (shown ? ball(shown.zone, shown.why === "afuera") : undefined), [shown]);
  const gate = <DuelGate d={d} title="Penales 1 vs 1" rules={RULES} />;
  if (d.id && (!d.row || d.row.state.status === "waiting" || d.me === null)) return gate;

  if (s) {
    const { g } = tally(s.shots);
    const last = shown ?? null;
    const iKick = me !== null && s.cur && s.cur.kicker === me;
    const iKeep = me !== null && !s.cur && actor === me;
    const kicker = s.cur ? s.cur.kicker : ((s.next ?? (1 - s.turn)) as 0 | 1);
    const name = (i: number) => (me === i ? "Vos" : s.players[i] ?? "…");
    const done = s.status === "done" && !shown;
    const won = s.status === "done" && me !== null && s.winner === me;
    const sceneKeeper: Dive | "idle" = last ? last.dive : "idle";
    const v = last ? verdict(last, me) : null;
    tgtRef.current = (z) => { if (iKick && !last) { sound("click"); setZone(z); } };
    return (
      <>
        {d.err && <p className="tt-err">{d.err}</p>}
        <section className="card pn-score">
          <div className="pn-row"><b>{name(0)}</b><Dots s={s} seat={0} /><span className="pn-g">{g[0]}</span></div>
          <div className="pn-row"><b>{name(1)}</b><Dots s={s} seat={1} /><span className="pn-g">{g[1]}</span></div>
        </section>
        <div className={done ? "" : "pn-turnslot"}>
        {s.status === "playing" && !last && (
          <div className={`tt-turn s${actor}`}>
            <span>{me === actor ? (s.cur ? "Te toca patear" : "Te toca atajar: elegí a dónde tirarte") : actor === kicker ? `${name(actor)} va a patear…` : `${name(actor)} está eligiendo cómo atajar…`}</span>
            <b className={clock.left <= 8 ? "low" : ""}><Ico id="reloj" size={16} /> {clock.left}s</b>
          </div>
        )}
        </div>
        <div className={`pn-scene ${reveal && last ? (v?.good ? "is-goal" : "is-miss") : ""}`}>
          <Scene
            crowdKit={KITS[kicker]}
            keeper={sceneKeeper}
            ball={ballTo}
            result={last ? last.goal : null}
            cheer={last ? (me === null ? last.goal : last.kicker === me ? last.goal : !last.goal) : null}
            aim={iKick && zone && !last ? zone : undefined}
            targets={iKick && !last ? TARGETS : undefined}
            onTarget={onTarget}
          />
          {last && v && reveal && (
            <div className={`pn-flash ${v.good ? "ok" : "no"}`} key={s.shots.length} onClick={() => { setShown(null); setReveal(false); }}>
              <b>{v.text}</b>
              <small>{commentary(last, name(last.kicker), name((1 - last.kicker) as 0 | 1), me === last.kicker, me === 1 - last.kicker)}</small>
              <i>Tocá para seguir</i>
            </div>
          )}
        </div>
        <Confetti fire={reveal && v?.good ? s.shots.length : 0} colors={KITS[me === null ? (last?.kicker ?? 0) : me]} />
        <div className={done ? "" : "pn-ctl"}>
        {s.status === "playing" && !last && iKeep && (
          <div className="zone-grid three">
            <button className="btn zone-btn" disabled={d.busy} onClick={() => { sound("click"); act(keeperPick(s, "L")); }}>⬅ Izquierda</button>
            <button className="btn zone-btn" disabled={d.busy} onClick={() => { sound("click"); act(keeperPick(s, "C")); }}>Me quedo</button>
            <button className="btn zone-btn" disabled={d.busy} onClick={() => { sound("click"); act(keeperPick(s, "R")); }}>Derecha ➡</button>
          </div>
        )}
        {s.status === "playing" && !last && iKick && !zone && <p className="muted small scene-hint">Tocá el arco para elegir a dónde patear.</p>}
        {s.status === "playing" && !last && iKick && zone && <PowerBar key={`${s.shots.length}-${zone}`} disabled={d.busy} onKick={(p) => act(kick(s, zone, p))} />}
        {s.status === "playing" && !last && me !== null && actor !== me && <p className="muted small scene-hint">{s.cur ? "Tu rival está por patear. ¡Ya elegiste!" : "Esperando al arquero…"}</p>}
        </div>

        {done && (
          <section className="card tt-result">
            <Confetti fire={won ? 1 : 0} colors={["#22D169", "#f5c542", "#ffffff"]} />
            <h2>{me === null ? `¡Ganó ${s.players[s.winner!]}!` : won ? "¡Ganaste la tanda!" : `Ganó ${s.players[s.winner!]}`}</h2>
            <p className="tt-score"><b>{s.players[0]}</b> {g[0]} – {g[1]} <b>{s.players[1]}</b></p>
            <div className="row">
              <button className="btn btn-primary big-cta" disabled={d.busy} onClick={() => { const f = fresh([...s.players], "playing", s.bot); if (d.id) void d.rematch(f); else setLocal(f); }}>Revancha</button>
              <Link className="btn" href="/penales" onClick={() => setLocal(null)}>Otro rival</Link>
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <section className="card tt-lobby">
      <h2>Penales 1 vs 1</h2>
      <ol className="tt-rules">
        <li>Se turnan: uno patea y el otro ataja, y después cambian.</li>
        <li><b>Si pateás:</b> tocás una zona del arco y frenás la barra de potencia en el verde.</li>
        <li><b>Si atajás:</b> elegís a dónde tirarte… sin saber a dónde va. Si adivinás, atajás.</li>
        <li>Tandas de {REGULATION} penales cada uno; si empatan, muerte súbita.</li>
      </ol>
      {d.online ? (
        <>
          <label className="field"><span>Tu nombre</span><input className="input" value={d.name} maxLength={24} onChange={(e) => d.saveName(e.target.value)} placeholder="Cómo te ve tu rival" /></label>
          <button className="btn btn-primary big-cta" disabled={d.busy || !d.name.trim()} onClick={() => void d.create(fresh([d.name.trim()], "waiting"))}>Desafiar a un amigo</button>
        </>
      ) : <p className="muted small">Para jugar a distancia hacen falta las cuentas del sitio; mientras, podés jugar contra la compu.</p>}
      <BotPicker level={level} setLevel={setLevel} onStart={() => { sound("whistle"); track("duel_bot", { game: "penales", level }); setLocal(fresh([d.name.trim() || "Vos", "El rival"], "playing", level)); }} />
      {d.err && <p className="tt-err">{d.err}</p>}
    </section>
  );
}
