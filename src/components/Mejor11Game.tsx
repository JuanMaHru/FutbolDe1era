"use client";
/** ¿Quién arma el mejor 11? 1 contra 1 en línea, de a dos en el celular, contra la compu, o el 11 del día solo. */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { loadTatetiPool, type TPlayer } from "@/lib/game/tateti";
import { REROLLS, SLOTS, SLOT_XY, TURN_SECONDS, WHEEL, autoPick, botPick, candidates, dailyClubs, fitFactor, lineName, newMejor11, place, spin, teamValue,
  type Cand, type Era, type Level, type Mejor11State, type Pick } from "@/lib/game/mejor11";
import { clubName } from "@/lib/clubs";
import { dateKey, dayNumber } from "@/lib/game/daily";
import { read, write } from "@/lib/storage";
import { play as sound } from "@/lib/sound";
import { track } from "@/lib/metrics";
import { shareUrl } from "@/lib/site";
import { GuessInput } from "./GuessInput";
import { Confetti } from "./Confetti";
import { Ico } from "./GameIcon";
import { Crest } from "./art/Crest";
import { shareResult, useToast } from "./GameParts";
import { DuelGate, useDuel, useTurnClock } from "./duel/useDuel";

type Squads = Record<string, [string, string, number, string, number, number, number, string, string][]>;
const SEAT = ["s0", "s1"];
const seed = () => Math.floor(Math.random() * 1e9);
const RULES = "Por turnos giran la ruleta, les toca un club y eligen un jugador que haya pasado por ahí para su 11. Al final se juega el partido: gana el mejor equipo.";
const surname = (n: string) => n.split(" ").slice(-1)[0];

function usePools() {
  const [data, setData] = useState<{ t: TPlayer[]; sq: Squads } | null>(null);
  useEffect(() => { void Promise.all([loadTatetiPool(), import("@/data/squads.json")]).then(([t, m]) => setData({ t, sq: ((m.default ?? m) as unknown as { squads: Squads }).squads })); }, []);
  return useMemo(() => {
    if (!data) return null;
    const cache = new Map<string, Cand[]>();
    return (era: Era) => (club: string) => { const k = `${era}:${club}`; if (!cache.has(k)) cache.set(k, candidates(era, club, data.t, data.sq)); return cache.get(k)!; };
  }, [data]);
}

/** Cancha con el 4-3-3: puestos libres (tocables si estás eligiendo) y jugadores puestos. */
function Pitch({ team, pending, onSlot, seat, small }: { team: (Pick | null)[]; pending?: Cand | null; onSlot?: (i: number) => void; seat: 0 | 1; small?: boolean }) {
  const v = teamValue(team);
  return (
    <div className={`m11-pitch ${SEAT[seat]} ${small ? "small" : ""}`}>
      <div className="m11-lines" aria-hidden><i /><i /><i /></div>
      {SLOTS.map((sl, i) => {
        const p = team[i];
        const f = pending && !p ? fitFactor(pending.l, sl.l) : null;
        const can = !!pending && !p && f !== null;
        const style = { left: `${SLOT_XY[i][0]}%`, top: `${SLOT_XY[i][1]}%` };
        if (p) {
          const pf = fitFactor(p.l, sl.l) ?? 1;
          return <div key={i} className={`m11-slot full ${pf < 1 ? "off" : ""}`} style={style} title={`${p.n} · ${clubName(p.c)}`}><Crest club={p.c} size={small ? 16 : 22} /><b>{surname(p.n)}</b><span>{p.r}{pf < 1 ? ` · ${Math.round(p.r * pf)}` : ""}</span></div>;
        }
        return (
          <button key={i} type="button" className={`m11-slot ${can ? (f === 1 ? "can" : "can warn") : ""}`} style={style} disabled={!can} onClick={() => onSlot?.(i)}>
            <b>{sl.k}</b>{can && f! < 1 && <span>−{Math.round((1 - f!) * 100)}%</span>}
          </button>
        );
      })}
      {!small && <div className="m11-meter"><span>Nivel <b>{v.strength || "–"}</b></span><span>Química <b>{v.chem}</b></span></div>}
    </div>
  );
}

/** La ruleta: gira por los escudos y frena en el club que tocó. */
function Wheel({ club, spinning }: { club: string | null; spinning: boolean }) {
  const [shown, setShown] = useState<string>(club ?? WHEEL[0]);
  useEffect(() => {
    if (!spinning) { if (club) setShown(club); return; }
    let i = 0, delay = 50, t: ReturnType<typeof setTimeout>;
    const step = () => { i++; setShown(WHEEL[Math.floor(Math.random() * WHEEL.length)]); sound("click"); delay *= 1.12; if (delay < 260) t = setTimeout(step, delay); else if (club) setShown(club); };
    t = setTimeout(step, delay);
    return () => clearTimeout(t);
  }, [spinning, club]);
  return (
    <div className={`m11-wheel ${spinning ? "spin" : ""}`}>
      <Crest club={shown} size={64} />
      <b>{clubName(shown)}</b>
    </div>
  );
}

function Turn({ s, me, poolFor, act, busy }: { s: Mejor11State; me: 0 | 1 | null; poolFor: (club: string) => Cand[]; act: (n: Mejor11State) => void; busy: boolean }) {
  const seat = s.turn;
  const isBot = s.bot && seat === 1;
  const mine = !isBot && (me === null || seat === me);
  const playing = s.status === "playing";
  const { left } = useTurnClock(s.turnAt, TURN_SECONDS, playing && !isBot);
  const [pending, setPending] = useState<Cand | null>(null);
  const [anim, setAnim] = useState(false);
  const lastClub = useRef<string | null>(null);
  useEffect(() => { setPending(null); }, [s.turn, s.club]);
  // Animación cuando aparece un club nuevo.
  useEffect(() => { if (s.club && s.club !== lastClub.current) { setAnim(true); const t = setTimeout(() => { setAnim(false); sound("whistle"); }, 1300); lastClub.current = s.club; return () => clearTimeout(t); } lastClub.current = s.club; }, [s.club, s.spins]);
  // Se acabó el tiempo (en este dispositivo): elige la máquina el peor disponible.
  const fired = useRef("");
  useEffect(() => { const k = `${s.turnAt}-${seat}`; if (playing && mine && left === 0 && fired.current !== k) { fired.current = k; sound("lose"); act(autoPick(s, poolFor, seed())); } }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  // La compu juega sola.
  useEffect(() => {
    if (!isBot || !playing) return;
    const t = setTimeout(() => {
      if (!s.club) { act(spin(s, poolFor, seed())); return; }
      const b = botPick(s, poolFor(s.club), s.bot!, seed());
      act(b ? place(s, b.c, b.slot, seed()) : autoPick(s, poolFor, seed()));
    }, s.club ? 2200 : 700);
    return () => clearTimeout(t);
  }, [isBot, s.club, s.turn, s.spins, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const used = useMemo(() => new Set(s.teams.flat().filter(Boolean).map((p) => p!.id)), [s.teams]);
  const items = useMemo(() => (s.club ? poolFor(s.club) : []), [s.club, poolFor]);
  const who = me === null ? s.players[seat] : mine ? "Vos" : s.players[seat];
  const pick = (c: Cand) => {
    const opts = SLOTS.map((sl, i) => (!s.teams[seat][i] && fitFactor(c.l, sl.l) !== null ? i : -1)).filter((i) => i >= 0);
    if (!opts.length) { sound("lose"); setPending(null); return; }
    sound("hit"); setPending(c);
  };
  const doPlace = (i: number) => { if (!pending) return; sound("hit"); act(place(s, pending, i, seed())); setPending(null); };

  return (
    <section className="card m11-turn">
      <div className={`tt-turn ${SEAT[seat]}`}>
        <span>{isBot ? "La compu está eligiendo…" : mine ? (me === null ? `Le toca a ${s.players[seat]}` : "Te toca") : `${s.players[seat]} está eligiendo…`}</span>
        {!isBot && <b className={left <= 8 ? "low" : ""}><Ico id="reloj" size={16} /> {left}s</b>}
      </div>
      {s.club ? <Wheel club={s.club} spinning={anim} /> : <div className="m11-wheel idle"><b>?</b></div>}
      {mine && !s.club && (
        <button className="btn btn-primary big-cta" disabled={busy} onClick={() => { sound("click"); act(spin(s, poolFor, seed())); }}>Girar la ruleta</button>
      )}
      {mine && s.club && !anim && (
        <>
          <p className="m11-ask">{pending ? <>Elegí el puesto de <b>{pending.name}</b> <small>({lineName(pending.l)})</small></> : <>{who === "Vos" ? "Elegí" : `${who}, elegí`} un jugador que haya jugado en <b>{clubName(s.club)}</b>{s.era === "actuales" ? " (plantel actual)" : ""}</>}</p>
          {!pending && <GuessInput items={items} used={used} placeholder={`Jugador de ${clubName(s.club)}…`} onPick={pick} />}
          {pending && <button className="btn btn-ghost" onClick={() => setPending(null)}>Cambiar jugador</button>}
          {!pending && s.rerolls[seat] > 0 && <button className="btn btn-ghost" disabled={busy} onClick={() => { sound("click"); act(spin(s, poolFor, seed(), true)); }}>Volver a girar ({s.rerolls[seat]} de {REROLLS})</button>}
        </>
      )}
      {(mine || me === null) && <Pitch team={s.teams[seat]} seat={seat} pending={pending} onSlot={doPlace} />}
    </section>
  );
}

function Players({ s, me }: { s: Mejor11State; me: 0 | 1 | null }) {
  return (
    <div className="tt-players">
      {[0, 1].map((i) => {
        const n = s.teams[i].filter(Boolean).length;
        return (
          <div key={i} className={`tt-player ${SEAT[i]} ${s.status === "playing" && s.turn === i ? "on" : ""}`}>
            <b>{s.players[i] ?? "…"}{me === i && s.players[i] !== "Vos" ? " (vos)" : ""}</b>
            <span>{n}/11{s.score ? ` · ${s.score[i]} ganados` : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

/** El partido: los goles van apareciendo minuto a minuto. */
function MatchView({ s, me, onAgain, again }: { s: Mejor11State; me: 0 | 1 | null; onAgain: () => void; again: string }) {
  const m = s.match!;
  const [min, setMin] = useState(0);
  useEffect(() => { setMin(0); const t = setInterval(() => setMin((x) => { if (x >= 90) { clearInterval(t); return 90; } return x + 2; }), 70); return () => clearInterval(t); }, [s.match]);
  const evs = m.events.filter((e) => e.min <= min);
  const g = [evs.filter((e) => e.side === 0).length, evs.filter((e) => e.side === 1).length];
  const end = min >= 90;
  const won = end && (me === null || s.winner === me);
  useEffect(() => { if (evs.length) sound("kick"); }, [evs.length]);
  return (
    <section className="card m11-match">
      <Confetti fire={won ? 1 : 0} colors={["#22D169", "#f5c542", "#ffffff"]} />
      <p className="mt-kicker">{end ? "Final" : `${min}'`}</p>
      <div className="m11-score"><b className="s0">{s.players[0]}</b><strong>{g[0]} – {g[1]}</strong><b className="s1">{s.players[1]}</b></div>
      {end && m.pens && <p className="m11-pens">Penales: {m.pens[0]} – {m.pens[1]}</p>}
      <ul className="m11-events">{evs.map((e, i) => <li key={i} className={SEAT[e.side]}>{e.min}' ⚽ {e.n}</li>)}</ul>
      {end && (
        <>
          <h2>{me === null ? `¡Ganó ${s.players[s.winner!]}!` : s.winner === me ? "¡Ganaste!" : `Ganó ${s.players[s.winner!]}`}</h2>
          <div className="m11-compare">
            {[0, 1].map((i) => <div key={i}><b className={SEAT[i]}>{s.players[i]}</b><span>Nivel {m.strength[i]} · Química {m.chem[i]}</span><Pitch team={s.teams[i]} seat={i as 0 | 1} small /></div>)}
          </div>
          <div className="row"><button className="btn btn-primary big-cta" onClick={onAgain}>{again}</button><Link className="btn" href="/mejor-11">Otro rival</Link></div>
        </>
      )}
    </section>
  );
}

// ── 11 del día (solo) ─────────────────────────────────────────────────────────────────────────────
interface Daily { key: string; team: (Pick | null)[]; done?: boolean }
function DailyMode({ poolFor, onExit }: { poolFor: (era: Era) => (club: string) => Cand[]; onExit: () => void }) {
  const key = dateKey();
  const clubs = useMemo(() => dailyClubs(dayNumber(key)), [key]);
  const [d, setD] = useState<Daily>(() => { const x = read<Daily | null>("mejor11:daily", null); return x && x.key === key ? x : { key, team: Array(11).fill(null) }; });
  const [pending, setPending] = useState<Cand | null>(null);
  const toast = useToast();
  useEffect(() => { write("mejor11:daily", d); }, [d]);
  const n = d.team.filter(Boolean).length;
  const club = n < 11 ? clubs[n] : null;
  const pf = poolFor("leyendas");
  const items = useMemo(() => (club ? pf(club) : []), [club, pf]);
  const used = useMemo(() => new Set(d.team.filter(Boolean).map((p) => p!.id)), [d.team]);
  const v = teamValue(d.team);
  const doPlace = (i: number) => {
    if (!pending || !club) return;
    const team = [...d.team]; team[i] = { id: pending.id, n: pending.name, l: pending.l, r: pending.r, c: club, slot: i };
    const done = team.every(Boolean);
    sound(done ? "win" : "hit"); setPending(null); setD({ ...d, team, done });
    if (done) track("game_end", { game: "mejor11-dia" });
  };
  const share = () => {
    const rows = [[8, 9, 10], [5, 6, 7], [1, 2, 3, 4], [0]].map((r) => r.map((i) => { const p = d.team[i]; const f = p ? fitFactor(p.l, SLOTS[i].l) ?? 1 : 0; return !p ? "⬛" : f < 1 ? "🟨" : p.r >= 85 ? "🟩" : "🟦"; }).join(""));
    void shareResult([`⚽ Fútbol de Primera #${dayNumber(key)} · Mi mejor 11`, ...rows, `⭐ Nivel ${v.strength} · 🧪 Química ${v.chem}`, `¿Me superás? 👉 ${shareUrl("/mejor-11") ?? ""}`].join("\n"), toast.show);
  };
  return (
    <section className="card m11-turn">
      <p className="mt-kicker">11 del día #{dayNumber(key)} · {n}/11</p>
      {club ? (
        <>
          <div className="m11-wheel"><Crest club={club} size={64} /><b>{clubName(club)}</b></div>
          <p className="m11-ask">{pending ? <>Elegí el puesto de <b>{pending.name}</b></> : <>Elegí un jugador que haya pasado por <b>{clubName(club)}</b></>}</p>
          {!pending ? <GuessInput items={items} used={used} placeholder={`Jugador de ${clubName(club)}…`} onPick={(c) => { if (SLOTS.some((sl, i) => !d.team[i] && fitFactor(c.l, sl.l) !== null)) { sound("hit"); setPending(c); } else sound("lose"); }} />
            : <button className="btn btn-ghost" onClick={() => setPending(null)}>Cambiar jugador</button>}
        </>
      ) : (
        <div className="m11-final"><h2>Tu 11 del día</h2><p>Nivel <b>{v.strength}</b> · Química <b>{v.chem}</b></p><button className="btn btn-primary" onClick={share}>Compartir</button></div>
      )}
      <Pitch team={d.team} seat={0} pending={pending} onSlot={doPlace} />
      <button className="btn btn-ghost" onClick={onExit}>Volver</button>
      {toast.node}
    </section>
  );
}

export function Mejor11Game() {
  const pools = usePools();
  const [era, setEra] = useState<Era>("leyendas");
  const [level, setLevel] = useState<Level>("normal");
  const [local, setLocal] = useState<Mejor11State | null>(null);
  const [daily, setDaily] = useState(false);
  const d = useDuel<Mejor11State>("mejor11", "/mejor-11");
  const s = d.id ? d.state : local;
  const me = d.id ? d.me : local?.bot ? 0 : null;
  const poolFor = useMemo(() => (pools && s ? pools(s.era) : null), [pools, s?.era]); // eslint-disable-line react-hooks/exhaustive-deps
  const clock = useTurnClock(s?.turnAt, TURN_SECONDS, !!s && s.status === "playing");

  // En línea: si el rival se colgó, le pasamos el turno; al recibirlo, se le asigna un jugador automático.
  useEffect(() => {
    if (!d.id || !s || me === null || s.status !== "playing" || !poolFor) return;
    if (s.turn !== me && clock.overdue > 15) void d.skip();
    if (s.turn === me && s.last?.timeout && s.last.seat !== me && !s.last.id) void d.push({ ...autoPick({ ...s, turn: s.last.seat, club: null }, poolFor, seed()), turn: me });
  }, [clock.overdue > 15, s?.turn, s?.last?.timeout]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.status === "done") track("duel_end", { game: "mejor11", result: me === null ? "local" : s.winner === me ? "win" : "loss" }); }, [s?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = (next: Mejor11State) => (d.id ? void d.push(next) : setLocal(next));
  const fresh = (players: string[], status: Mejor11State["status"], score?: [number, number], bot?: Level) => ({ ...newMejor11(players, s?.era ?? era, status, score, bot ?? s?.bot), turnAt: new Date().toISOString() });

  if (!pools) return <p className="muted">Cargando jugadores…</p>;
  if (daily) return <DailyMode poolFor={pools} onExit={() => setDaily(false)} />;
  if (d.id && (!d.row || d.row.state.status === "waiting" || d.me === null)) return <DuelGate d={d} title="¿Quién arma el mejor 11?" rules={RULES} />;

  if (s && poolFor) {
    return (
      <>
        {d.err && <p className="tt-err">{d.err}</p>}
        <Players s={s} me={me} />
        {s.status === "playing" && <Turn s={s} me={me} poolFor={poolFor} act={act} busy={d.busy} />}
        {s.status === "playing" && me !== null && s.turn !== me && <section className="card"><p className="mt-kicker">Tu equipo</p><Pitch team={s.teams[me]} seat={me} /></section>}
        {s.status === "done" && s.match && (
          <MatchView s={s} me={me} again="Revancha" onAgain={() => { const f = fresh([...s.players], "playing", s.score ?? [0, 0]); if (d.id) void d.rematch(f); else setLocal(f); }} />
        )}
      </>
    );
  }

  return (
    <section className="card tt-lobby">
      <h2>¿Quién arma el mejor 11?</h2>
      <ol className="tt-rules">
        <li>Por turnos, cada uno gira la ruleta y le toca un club.</li>
        <li>Elegís un jugador que haya jugado ahí y lo ponés en tu 4-3-3.</li>
        <li>El arquero va al arco. Un jugador fuera de su línea rinde menos y baja la química.</li>
        <li>Con los dos equipos completos se juega el partido. ¡Gana el mejor 11!</li>
      </ol>
      <div className="mt-diffs" role="radiogroup" aria-label="Jugadores">
        {([["leyendas", "Con leyendas", "Todos los que pasaron por el club, de cualquier época"], ["actuales", "Solo actuales", "Únicamente el plantel de hoy"]] as [Era, string, string][]).map(([k, t, desc]) => (
          <button key={k} role="radio" aria-checked={era === k} className={`mt-diff ${era === k ? "on" : ""}`} onClick={() => setEra(k)}><b>{t}</b><span>{desc}</span></button>
        ))}
      </div>
      {d.online ? (
        <>
          <label className="field"><span>Tu nombre</span><input className="input" value={d.name} maxLength={24} onChange={(e) => d.saveName(e.target.value)} placeholder="Cómo te ve tu rival" /></label>
          <button className="btn btn-primary big-cta" disabled={d.busy || !d.name.trim()} onClick={() => void d.create(fresh([d.name.trim()], "waiting"))}>Desafiar a un amigo</button>
        </>
      ) : <p className="muted small">Para jugar a distancia hacen falta las cuentas del sitio; mientras, pueden jugar en el mismo celular.</p>}
      <button className="btn" onClick={() => { sound("whistle"); track("duel_local", { game: "mejor11" }); setLocal(fresh(["Jugador 1", "Jugador 2"], "playing")); }}>Jugar de a dos en este celular</button>
      <div className="m11-bot">
        <div className="seg" role="radiogroup" aria-label="Nivel de la compu">
          {([["facil", "Fácil"], ["normal", "Normal"], ["dificil", "Difícil"]] as [Level, string][]).map(([k, t]) => <button key={k} role="radio" aria-checked={level === k} className={level === k ? "on" : ""} onClick={() => setLevel(k)}>{t}</button>)}
        </div>
        <button className="btn" onClick={() => { sound("whistle"); track("duel_bot", { game: "mejor11", level }); setLocal(fresh([d.name.trim() || "Vos", "La compu"], "playing", undefined, level)); }}>Jugar contra la compu</button>
      </div>
      <button className="btn btn-ghost" onClick={() => { sound("click"); setDaily(true); }}>El 11 del día (solo)</button>
      {d.err && <p className="tt-err">{d.err}</p>}
    </section>
  );
}

