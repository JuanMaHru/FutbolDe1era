"use client";
/**
 * Tateti futbolero 1 contra 1: en línea (link de invitación, en vivo) o de a dos en el mismo celular.
 */
import { BotPicker } from "./duel/BotPicker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { axisLabel, botMove, type BotLevel, fitsCell, loadTatetiPool, newTateti, play, TURN_SECONDS, type Axis, type TatetiState, type TPlayer } from "@/lib/game/tateti";
import { createDuel, duelsEnabled, joinDuel, mySeat, pushDuel, rematchDuel, skipDuel, watchDuel, type DuelRow } from "@/lib/duel";
import { read, write } from "@/lib/storage";
import { play as sound } from "@/lib/sound";
import { track } from "@/lib/metrics";
import { shareUrl } from "@/lib/site";
import { COUNTRIES } from "@/lib/game/meta";
import { GuessInput } from "./GuessInput";
import { Crest } from "./art/Crest";
import { Confetti } from "./Confetti";
import { Ico } from "./GameIcon";

const SEAT_CLASS = ["s0", "s1"];
const newSeed = () => Math.floor(Math.random() * 1e9);

function AxisHead({ a }: { a: Axis }) {
  return (
    <div className="tt-axis">
      {a.kind === "club" ? <Crest club={a.id} size={34} /> : <span className="tt-flag">{COUNTRIES[a.id]?.flag ?? "🏳️"}</span>}
      <span>{axisLabel(a)}</span>
    </div>
  );
}

function useClock(s: TatetiState | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  if (!s || s.status !== "playing" || !s.turnAt) return { left: TURN_SECONDS, overdue: 0 };
  const el = (now - Date.parse(s.turnAt)) / 1000;
  return { left: Math.max(0, Math.ceil(TURN_SECONDS - el)), overdue: el - TURN_SECONDS };
}

/** Tablero + turno + elegir jugador. `me`: qué lugar juega en este dispositivo (null = los dos, en el mismo celular). */
function Board({ s, me, pool, onMove, busy }: { s: TatetiState; me: 0 | 1 | null; pool: TPlayer[]; onMove: (cell: number, p: TPlayer | null, timeout?: boolean) => void; busy: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  const pickRef = useRef<HTMLDivElement>(null);
  // Al elegir casillero: el buscador a la vista y el teclado abierto.
  useEffect(() => {
    if (sel === null) return;
    pickRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    pickRef.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [sel]);
  const myTurn = s.status === "playing" && (me === null || s.turn === me);
  const { left } = useClock(s);
  const fired = useRef("");
  // Se acabó el tiempo en tu turno: se pasa solo.
  useEffect(() => {
    const key = `${s.turnAt}-${s.turn}`;
    if (myTurn && left === 0 && fired.current !== key) { fired.current = key; setSel(null); onMove(-1, null, true); }
  }, [left, myTurn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setSel(null), [s.turn, s.turnAt]);
  const used = useMemo(() => new Set(s.used), [s.used]);
  const items = useMemo(() => pool.filter((p) => !used.has(p.id)), [pool, used]);
  const name = (i: 0 | 1) => s.players[i] ?? "…";

  return (
    <div className="tt">
      <div className="tt-players">
        {[0, 1].map((i) => (
          <div key={i} className={`tt-player ${SEAT_CLASS[i]} ${s.status === "playing" && s.turn === i ? "on" : ""}`}>
            <b>{name(i as 0 | 1)}{me === i && s.players[i] !== "Vos" ? " (vos)" : ""}</b>
            <span>{s.cells.filter((c) => c?.o === i).length} casilleros{s.score ? ` · ${s.score[i]} ganadas` : ""}</span>
          </div>
        ))}
      </div>
      {s.status === "playing" && (
        <div className={`tt-turn ${SEAT_CLASS[s.turn]}`}>
          <span>{myTurn ? (me === null ? `Turno de ${name(s.turn)}` : "Tu turno: elegí un casillero") : `Juega ${name(s.turn)}…`}</span>
          <b className={left <= 10 ? "low" : ""}><Ico id="reloj" size={16} /> {left}s</b>
        </div>
      )}
      {s.last && s.status === "playing" && (
        <p className={`tt-last ${s.last.ok ? "ok" : "no"}`}>
          {s.last.timeout ? `A ${name(s.last.seat)} se le acabó el tiempo.` : s.last.ok ? `${name(s.last.seat)} puso a ${s.last.n} ✓` : `${name(s.last.seat)} dijo ${s.last.n ?? "…"}: no cumple ✗`}
        </p>
      )}
      <div className="tt-grid">
        <div className="tt-corner"><Ico id="tateti" size={26} /></div>
        {s.cols.map((a, i) => <AxisHead key={`c${i}`} a={a} />)}
        {[0, 1, 2].map((r) => (
          <div key={r} className="tt-row">
            <AxisHead a={s.rows[r]} />
            {[0, 1, 2].map((c) => {
              const k = r * 3 + c, cell = s.cells[k];
              const win = s.line?.includes(k);
              return (
                <button key={k} className={`tt-cell ${cell ? `own ${SEAT_CLASS[cell.o]}` : ""} ${sel === k ? "sel" : ""} ${win ? "win" : ""}`}
                  disabled={!!cell || !myTurn || busy} onClick={() => { sound("click"); setSel(k); }} aria-label={`${axisLabel(s.rows[r])} y ${axisLabel(s.cols[c])}`}>
                  {cell ? <span>{cell.n}</span> : sel === k ? <span className="tt-q">?</span> : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {sel !== null && myTurn && (
        <div className="tt-pick card" ref={pickRef}>
          <p><b>{axisLabel(s.rows[Math.floor(sel / 3)])}</b> + <b>{axisLabel(s.cols[sel % 3])}</b>: ¿qué jugador?</p>
          <GuessInput items={items} used={used} placeholder="Escribí un jugador…" onPick={(p) => { const ok = fitsCell(p, s, sel); sound(ok ? "hit" : "lose"); onMove(sel, p); setSel(null); void ok; }} />
          <button className="btn btn-ghost" onClick={() => setSel(null)}>Elegir otro casillero</button>
        </div>
      )}
    </div>
  );
}

function Result({ s, me, onRematch, busy }: { s: TatetiState; me: 0 | 1 | null; onRematch: () => void; busy: boolean }) {
  const won = s.winner !== "draw" && s.winner !== undefined;
  const title = s.winner === "draw" ? "Empate" : me === null ? `¡Ganó ${s.players[s.winner as number]}!` : s.winner === me ? "¡Ganaste!" : `Ganó ${s.players[s.winner as number]}`;
  useEffect(() => { sound(won && (me === null || s.winner === me) ? "win" : "lose"); track("duel_end", { game: "tateti", result: s.winner === "draw" ? "draw" : me === null ? "local" : s.winner === me ? "win" : "loss" }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="card tt-result">
      <Confetti fire={won && (me === null || s.winner === me) ? 1 : 0} colors={["#22D169", "#f5c542", "#ffffff"]} />
      <h2>{title}</h2>
      {s.score && <p className="tt-score"><b>{s.players[0]}</b> {s.score[0]} – {s.score[1]} <b>{s.players[1]}</b></p>}
      <div className="row">
        <button className="btn btn-primary big-cta" disabled={busy} onClick={onRematch}>Revancha</button>
        <Link className="btn" href="/tateti">Otro rival</Link>
      </div>
    </section>
  );
}

export function TatetiGame() {
  const [pool, setPool] = useState<TPlayer[] | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [row, setRow] = useState<DuelRow<TatetiState> | null>(null);
  const [local, setLocal] = useState<TatetiState | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void loadTatetiPool().then(setPool);
    setName(read<string>("duel:name", "") || read<{ name?: string }>("profile", {}).name || "");
    setId(new URLSearchParams(location.search).get("d"));
  }, []);
  useEffect(() => { if (!id) return; setRow(null); return watchDuel<TatetiState>(id, setRow); }, [id]);
  // Si el rival pidió revancha, nos lleva a la partida nueva.
  useEffect(() => { const r = row?.state.rematch; if (r && id && mySeat(id) && r !== id) go(r); }, [row?.state.rematch]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (nid: string | null) => { history.replaceState(null, "", nid ? `/tateti?d=${nid}` : "/tateti"); setId(nid); };
  const saveName = (n: string) => { setName(n); write("duel:name", n.trim()); };
  const seat = id ? mySeat(id) : null;
  const s = id ? row?.state ?? null : local;
  const me: 0 | 1 | null = id ? (seat?.seat ?? null) : local?.bot ? 0 : null;
  const [level, setLevel] = useState<BotLevel>("normal");
  const link = id ? shareUrl(`/tateti?d=${id}`) ?? "" : "";
  const clock = useClock(id ? s : null);

  // En línea: si el rival se colgó más de 60 s, le pasamos el turno.
  useEffect(() => { if (id && s && me !== null && s.status === "playing" && s.turn !== me && clock.overdue > 15) void skipDuel(id); }, [clock.overdue > 15]); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async () => {
    if (!pool || !name.trim()) return;
    setBusy(true); setErr("");
    const st = newTateti(pool, newSeed(), [name.trim()], "waiting");
    const nid = await createDuel("tateti", st);
    setBusy(false);
    if (!nid) return setErr("No se pudo crear la partida. Probá de nuevo.");
    track("duel_create", { game: "tateti" }); sound("whistle"); go(nid);
  };
  const join = async () => {
    if (!id || !name.trim()) return;
    setBusy(true);
    const ok = await joinDuel(id, name.trim());
    setBusy(false);
    if (!ok) return setErr("La partida ya tiene dos jugadores.");
    track("duel_join", { game: "tateti" }); sound("whistle");
  };
  const startLocal = () => { if (!pool) return; sound("whistle"); track("duel_local", { game: "tateti" }); setLocal({ ...newTateti(pool, newSeed(), ["Jugador 1", "Jugador 2"], "playing"), turnAt: new Date().toISOString() }); };

  const move = useCallback(async (cell: number, p: TPlayer | null, timeout?: boolean) => {
    if (!s) return;
    const seatNow = s.turn;
    const next = play(s, seatNow, timeout ? { ok: false, timeout: true } : { cell, player: p ?? undefined, ok: !!p && fitsCell(p, s, cell) });
    if (!id) { setLocal(next); return; }
    if (!row) return;
    setBusy(true);
    setRow({ ...row, state: next }); // se ve al instante; el servidor confirma
    const ok = await pushDuel(id, row.version, next);
    setBusy(false);
    if (!ok) setErr("Hubo un problema con la jugada; se actualizó la partida.");
  }, [s, id, row]);

  // Contra la compu: juega sola en su turno.
  useEffect(() => {
    if (id || !local?.bot || local.status !== "playing" || local.turn !== 1 || !pool) return;
    const t = setTimeout(() => { const m = botMove(local, pool, local.bot!, newSeed()); sound(m.ok ? "hit" : "lose"); setLocal(play(local, 1, m)); }, 1600);
    return () => clearTimeout(t);
  }, [local, id, pool]);
  const startBot = () => { if (!pool) return; sound("whistle"); track("duel_bot", { game: "tateti", level }); setLocal({ ...newTateti(pool, newSeed(), [name.trim() || "Vos", "La compu"], "playing"), bot: level, turnAt: new Date().toISOString() }); };

  const rematch = async () => {
    if (!pool || !s) return;
    const players = [...s.players];
    const fresh = { ...newTateti(pool, newSeed(), players, "playing", s.score ?? [0, 0]), turn: (s.winner === 0 ? 1 : 0) as 0 | 1, ...(s.bot ? { bot: s.bot } : {}) };
    if (!id) { setLocal({ ...fresh, turnAt: new Date().toISOString() }); return; }
    setBusy(true);
    const nid = await rematchDuel(id, fresh);
    setBusy(false);
    if (nid) go(nid);
  };

  const shareLink = async () => {
    const text = `Te desafío al Tateti futbolero ⚽ ${link}`;
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) { try { await navigator.share({ text }); track("share", { game: "tateti", how: "invitacion" }); return; } catch { /* cancelado */ } }
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* */ }
  };

  if (!pool) return <p className="muted">Cargando jugadores…</p>;

  // ----- En línea -----
  if (id) {
    if (!row) return <p className="muted">Buscando la partida…</p>;
    const st = row.state;
    if (st.status === "waiting" && me === 0) return (
      <section className="card tt-wait">
        <h2>Esperando a tu rival…</h2>
        <p>Mandale este link. Cuando entre, arranca la partida.</p>
        <div className="tt-link">{link}</div>
        <div className="row">
          <button className="btn btn-primary" onClick={shareLink}>{copied ? "¡Copiado!" : "Mandar invitación"}</button>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(`Te desafío al Tateti futbolero ⚽ ${link}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
        <span className="tt-pulse" aria-hidden />
      </section>
    );
    if (st.status === "waiting" && me === null) return (
      <section className="card tt-join">
        <h2><b>{st.players[0]}</b> te desafió al Tateti futbolero</h2>
        <p className="muted">Por turnos, nombren jugadores que cumplan las dos condiciones de cada casillero. Gana el que hace tres en línea.</p>
        <label className="field"><span>Tu nombre</span><input className="input" value={name} maxLength={24} onChange={(e) => saveName(e.target.value)} placeholder="Cómo te ven en la partida" /></label>
        <button className="btn btn-primary big-cta" disabled={busy || !name.trim()} onClick={join}>Aceptar el desafío</button>
        {err && <p className="tt-err">{err}</p>}
      </section>
    );
    if (me === null) return <section className="card"><p>Esta partida ya tiene dos jugadores.</p><Link className="btn btn-primary" href="/tateti">Crear mi propia partida</Link></section>;
    return (
      <>
        {err && <p className="tt-err">{err}</p>}
        <Board s={st} me={me} pool={pool} onMove={move} busy={busy} />
        {st.status === "done" && <Result s={st} me={me} onRematch={rematch} busy={busy} />}
      </>
    );
  }

  // ----- Mismo celular -----
  if (local) return (
    <>
      <Board s={local} me={me} pool={pool} onMove={move} busy={false} />
      {local.status === "done" && <Result s={local} me={me} onRematch={rematch} busy={false} />}
    </>
  );

  // ----- Inicio -----
  return (
    <section className="card tt-lobby">
      <h2>Tateti futbolero</h2>
      <ol className="tt-rules">
        <li>Cada casillero cruza dos condiciones: un club y otro club, o un club y un país.</li>
        <li>En tu turno elegís un casillero y nombrás un jugador que cumpla las dos.</li>
        <li>Si acertás, es tuyo; si no, perdés el turno. Tenés {TURN_SECONDS} segundos.</li>
        <li>Gana el primero que hace tres en línea. Un jugador no se puede repetir.</li>
      </ol>
      {duelsEnabled() ? (
        <>
          <label className="field"><span>Tu nombre</span><input className="input" value={name} maxLength={24} onChange={(e) => saveName(e.target.value)} placeholder="Cómo te ve tu rival" /></label>
          <button className="btn btn-primary big-cta" disabled={busy || !name.trim()} onClick={create}>Desafiar a un amigo</button>
        </>
      ) : <p className="muted small">Para jugar a distancia hacen falta las cuentas del sitio; mientras, pueden jugar en el mismo celular.</p>}
      <button className="btn" onClick={startLocal}>Jugar de a dos en este celular</button>
      <BotPicker level={level} setLevel={setLevel} onStart={startBot} />
      {err && <p className="tt-err">{err}</p>}
    </section>
  );
}
