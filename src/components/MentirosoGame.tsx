"use client";
/** Mentiroso futbolero 1 contra 1: en línea (link de invitación) o de a dos en el mismo celular. */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { loadTatetiPool, type TPlayer } from "@/lib/game/tateti";
import { BID_SECONDS, NAME_SECONDS, TARGET, bid, callLiar, catLabel, currentBid, fitsCat, name as nameIt, newMentiroso, nextRound, surrender, timeoutLoss, botStep, type Diff, type MentirosoState } from "@/lib/game/mentiroso";
import { play as sound } from "@/lib/sound";
import { track } from "@/lib/metrics";
import { GuessInput } from "./GuessInput";
import { Confetti } from "./Confetti";
import { Ico } from "./GameIcon";
import { DuelGate, useDuel, useTurnClock } from "./duel/useDuel";
import { BotPicker, type BotLevel } from "./duel/BotPicker";

const DIFFS: [Diff, string, string][] = [["facil", "Fácil", "Clubes grandes y muchos jugadores para nombrar"], ["media", "Media", "Hay que saber un poco más"], ["dificil", "Difícil", "Pocas respuestas: para los que saben de verdad"], ["mezcla", "Mezcla", "Una de cada, al azar"]];
const SEAT = ["s0", "s1"];
const seed = () => Math.floor(Math.random() * 1e9);
const RULES = "Sale una consigna y apuestan cuántos jugadores pueden nombrar. Si no le creés al otro, decí ¡Mentiroso! y tiene que nombrarlos. Gana el primero que llega a 3 rondas.";

function Round({ s, me, pool, act, busy }: { s: MentirosoState; me: 0 | 1 | null; pool: TPlayer[]; act: (next: MentirosoState) => void; busy: boolean }) {
  const r = s.round!;
  const mine = me === null || r.actor === me;
  const playing = s.status === "playing" && r.phase !== "end";
  const secs = r.phase === "prove" ? NAME_SECONDS : BID_SECONDS;
  const { left } = useTurnClock(s.turnAt, secs, playing);
  const [n, setN] = useState(1);
  const cur = currentBid(r);
  const max = Math.max(1, r.total);
  useEffect(() => setN(Math.min(max, cur + 1)), [cur, max, r.actor]);
  // Se acabó el tiempo de quien tenía que jugar (en este dispositivo): pierde la ronda.
  const fired = useRef("");
  useEffect(() => {
    const k = `${s.turnAt}-${r.actor}-${r.phase}`;
    if (playing && mine && left === 0 && fired.current !== k) { fired.current = k; sound("lose"); act(timeoutLoss(s)); }
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const used = useMemo(() => new Set(r.named.map((x) => x.id)), [r.named]);
  const pname = (i: 0 | 1) => (me === i ? "Vos" : s.players[i] ?? "…");
  const ok = r.named.filter((x) => x.ok);
  const bad = r.named.filter((x) => !x.ok);
  const answers = useMemo(() => (r.phase === "end" ? pool.filter((p) => fitsCat(p, r.cat)).sort((a, b) => b.fame - a.fame) : []), [r.phase, r.cat, pool]);

  return (
    <section className="card mt-round">
      <p className="mt-kicker">Ronda {s.history.length + (r.phase === "end" ? 0 : 1)} · {DIFFS.find((d) => d[0] === s.diff)?.[1]}</p>
      <h2 className="mt-cat">{catLabel(r.cat)}</h2>

      {r.bids.length > 0 && (
        <div className="mt-bids">
          {r.bids.map((b, i) => <span key={i} className={`mt-bid ${SEAT[b.seat]} ${i === r.bids.length - 1 ? "last" : ""}`}>{pname(b.seat)}: {b.n}</span>)}
        </div>
      )}

      {r.phase === "bid" && (
        <>
          <div className={`tt-turn ${SEAT[r.actor]}`}>
            <span>{mine ? (me === null ? `Le toca a ${s.players[r.actor]}` : cur ? `¿Subís la apuesta o no le creés?` : "Arrancás apostando") : `${s.players[r.actor]} está pensando…`}</span>
            <b className={left <= 8 ? "low" : ""}><Ico id="reloj" size={16} /> {left}s</b>
          </div>
          {mine && (
            <div className="mt-actions">
              <div className="mt-stepper">
                <button className="btn" disabled={n <= cur + 1} onClick={() => setN((x) => Math.max(cur + 1, x - 1))} aria-label="Menos">−</button>
                <b>{n}</b>
                <button className="btn" disabled={n >= max} onClick={() => setN((x) => Math.min(max, x + 1))} aria-label="Más">+</button>
              </div>
              <button className="btn btn-primary big-cta" disabled={busy || cur >= max} onClick={() => { sound("click"); act(bid(s, n)); }}>Puedo nombrar {n}</button>
              {cur > 0 && <button className="btn mt-liar" disabled={busy} onClick={() => { sound("whistle"); act(callLiar(s)); }}>¡Mentiroso!</button>}
            </div>
          )}
        </>
      )}

      {r.phase === "prove" && (
        <>
          <p className="mt-callout"><b>{s.players[1 - r.prover!]}</b> no le cree a <b>{s.players[r.prover!]}</b>: {me === r.prover ? "tenés" : "tiene"} que nombrar <b>{r.need}</b>.</p>
          <div className={`tt-turn ${SEAT[r.prover!]}`}>
            <span>{ok.length} de {r.need}</span>
            <b className={left <= 8 ? "low" : ""}><Ico id="reloj" size={16} /> {left}s</b>
          </div>
          <ol className="mt-list">
            {Array.from({ length: r.need! }, (_, i) => <li key={i} className={ok[i] ? "ok" : ""}>{ok[i]?.n ?? ""}</li>)}
          </ol>
          {bad.length > 0 && <p className="mt-bad">No cumplen: {bad.map((x) => x.n).join(", ")}</p>}
          {mine && (
            <div className="mt-prove">
              <GuessInput items={pool} used={used} placeholder="Escribí un jugador…" onPick={(p) => { const good = fitsCat(p, r.cat); sound(good ? "hit" : "lose"); act(nameIt(s, p)); }} />
              <button className="btn btn-ghost" disabled={busy} onClick={() => { sound("lose"); act(surrender(s)); }}>Me rindo</button>
            </div>
          )}
        </>
      )}

      {r.phase === "end" && (
        <div className="mt-end">
          <p className={`mt-verdict ${SEAT[r.winner!]}`}>
            {r.reason === "cumplio" ? `¡${s.players[r.prover!]} nombró ${r.need}! Ronda para ${s.players[r.winner!]}.`
              : r.reason === "rindio" ? `${s.players[r.prover!]} se rindió. Ronda para ${s.players[r.winner!]}.`
              : `Se le acabó el tiempo a ${s.players[1 - r.winner!]}. Ronda para ${s.players[r.winner!]}.`}
          </p>
          <details className="mt-answers" open={answers.length <= 12}>
            <summary>Había {answers.length} respuestas en la base. Algunas:</summary>
            <p>{answers.slice(0, 15).map((p) => p.name).join(" · ")}</p>
          </details>
          {s.status === "playing" && (me === null || s.turn === me
            ? <button className="btn btn-primary big-cta" disabled={busy} onClick={() => { sound("whistle"); act(nextRound(pool, s, seed())); }}>Siguiente ronda</button>
            : <p className="muted">Esperando que {s.players[s.turn]} arranque la ronda…</p>)}
        </div>
      )}
    </section>
  );
}

function Score({ s, me }: { s: MentirosoState; me: 0 | 1 | null }) {
  return (
    <div className="tt-players">
      {[0, 1].map((i) => (
        <div key={i} className={`tt-player ${SEAT[i]} ${s.status === "playing" && s.round?.phase !== "end" && s.round?.actor === i ? "on" : ""}`}>
          <b>{s.players[i] ?? "…"}{me === i && s.players[i] !== "Vos" ? " (vos)" : ""}</b>
          <span className="mt-dots">{Array.from({ length: TARGET }, (_, k) => <i key={k} className={k < s.wins[i] ? "on" : ""} />)}{s.score ? ` · ${s.score[i]} ganados` : ""}</span>
        </div>
      ))}
    </div>
  );
}

export function MentirosoGame() {
  const [pool, setPool] = useState<TPlayer[] | null>(null);
  const [diff, setDiff] = useState<Diff>("media");
  const [local, setLocal] = useState<MentirosoState | null>(null);
  const d = useDuel<MentirosoState>("mentiroso", "/mentiroso");
  useEffect(() => { void loadTatetiPool().then(setPool); }, []);
  const s = d.id ? d.state : local;
  const me = d.id ? d.me : local?.bot ? 0 : null;
  const [level, setLevel] = useState<BotLevel>("normal");
  const clock = useTurnClock(s?.turnAt, s?.round?.phase === "prove" ? NAME_SECONDS : BID_SECONDS, !!s && s.status === "playing" && s.round?.phase !== "end");

  // En línea: si el rival se colgó, le pasamos el turno; y al recibirlo, se resuelve como tiempo agotado.
  useEffect(() => {
    if (!d.id || !s || me === null || s.status !== "playing" || !s.round || s.round.phase === "end") return;
    if (s.round.actor !== me && s.turn !== me && clock.overdue > 15) void d.skip();
    if (s.turn === me && s.round.actor !== me && s.last?.timeout) void d.push(timeoutLoss(s));
  }, [clock.overdue > 15, s?.turn, s?.last?.timeout]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.status === "done") track("duel_end", { game: "mentiroso", result: me === null ? "local" : s.winner === me ? "win" : "loss" }); }, [s?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Contra la compu: piensa un poco y juega.
  useEffect(() => {
    if (d.id || !local?.bot || !pool) return;
    const r = local.round;
    const wait = r?.phase === "prove" ? 1700 : r?.phase === "end" ? 2600 : 1500;
    const t = setTimeout(() => { const n = botStep(pool, local, seed()); if (n) { sound(n.round?.phase === "prove" && r?.phase === "bid" ? "whistle" : "click"); setLocal(n); } }, wait);
    return () => clearTimeout(t);
  }, [local, d.id, pool]);

  const act = (next: MentirosoState) => (d.id ? void d.push(next) : setLocal(next));
  const fresh = (players: string[], status: MentirosoState["status"], score?: [number, number], bot?: BotLevel) => ({ ...newMentiroso(pool!, players, s?.diff ?? diff, status, seed(), score), turnAt: new Date().toISOString(), ...((bot ?? s?.bot) ? { bot: bot ?? s?.bot } : {}) });

  if (!pool) return <p className="muted">Cargando jugadores…</p>;
  const gate = <DuelGate d={d} title="Mentiroso futbolero" rules={RULES} />;
  if (d.id && (!d.row || d.row.state.status === "waiting" || d.me === null)) return gate;

  if (s) {
    const won = s.status === "done" && (me === null || s.winner === me);
    return (
      <>
        {d.err && <p className="tt-err">{d.err}</p>}
        <Score s={s} me={me} />
        {s.round && <Round s={s} me={me} pool={pool} act={act} busy={d.busy} />}
        {s.status === "done" && (
          <section className="card tt-result">
            <Confetti fire={won ? 1 : 0} colors={["#22D169", "#f5c542", "#ffffff"]} />
            <h2>{me === null ? `¡Ganó ${s.players[s.winner!]}!` : s.winner === me ? "¡Ganaste!" : `Ganó ${s.players[s.winner!]}`}</h2>
            <p className="tt-score"><b>{s.players[0]}</b> {s.wins[0]} – {s.wins[1]} <b>{s.players[1]}</b></p>
            <div className="row">
              <button className="btn btn-primary big-cta" disabled={d.busy} onClick={() => { const f = fresh([...s.players], "playing", s.score ?? [0, 0]); if (d.id) void d.rematch(f); else setLocal(f); }}>Revancha</button>
              <Link className="btn" href="/mentiroso" onClick={() => setLocal(null)}>Otro rival</Link>
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <section className="card tt-lobby">
      <h2>Mentiroso futbolero</h2>
      <ol className="tt-rules">
        <li>Sale una consigna, por ejemplo: <i>Argentinos que jugaron en el Real Madrid</i>.</li>
        <li>Por turnos apuestan cuántos jugadores pueden nombrar: 3, 5, 7…</li>
        <li>Si no le creés al otro, decí <b>¡Mentiroso!</b>: tiene que nombrarlos uno por uno, con {NAME_SECONDS} segundos para cada uno, o rendirse.</li>
        <li>Si llega, gana la ronda; si no, la ganás vos. Gana el primero que llega a {TARGET}.</li>
      </ol>
      <div className="mt-diffs" role="radiogroup" aria-label="Dificultad">
        {DIFFS.map(([k, t, desc]) => (
          <button key={k} role="radio" aria-checked={diff === k} className={`mt-diff ${diff === k ? "on" : ""}`} onClick={() => setDiff(k)}><b>{t}</b><span>{desc}</span></button>
        ))}
      </div>
      {d.online ? (
        <>
          <label className="field"><span>Tu nombre</span><input className="input" value={d.name} maxLength={24} onChange={(e) => d.saveName(e.target.value)} placeholder="Cómo te ve tu rival" /></label>
          <button className="btn btn-primary big-cta" disabled={d.busy || !d.name.trim()} onClick={() => void d.create(fresh([d.name.trim()], "waiting"))}>Desafiar a un amigo</button>
        </>
      ) : <p className="muted small">Para jugar a distancia hacen falta las cuentas del sitio; mientras, pueden jugar en el mismo celular.</p>}
      <button className="btn" onClick={() => { sound("whistle"); track("duel_local", { game: "mentiroso" }); setLocal(fresh(["Jugador 1", "Jugador 2"], "playing")); }}>Jugar de a dos en este celular</button>
      <BotPicker level={level} setLevel={setLevel} onStart={() => { sound("whistle"); track("duel_bot", { game: "mentiroso", level }); setLocal(fresh([d.name.trim() || "Vos", "La compu"], "playing", undefined, level)); }} />
      {d.err && <p className="tt-err">{d.err}</p>}
    </section>
  );
}
