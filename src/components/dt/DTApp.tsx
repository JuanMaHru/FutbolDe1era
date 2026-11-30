"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import * as D from "@/lib/dt/engine";
import type { DTState, Formation, Live, Style } from "@/lib/dt/engine";
import type { Fixture } from "@/lib/career/engine";
import { CAREER_COUNTRIES, CLUBS_W, LEAGUES, NATIONS, clubInfo, isDerby } from "@/lib/career/world";
import { loadSquadData, LINE, type Pos } from "@/lib/world/squads";
import { COUNTRIES } from "@/lib/game/meta";
import { read, write } from "@/lib/storage";
import { clubName } from "@/lib/clubs";
import { play } from "@/lib/sound";
import { Crest } from "../art/Crest";
import { Confetti } from "../Confetti";
import { TrophyIcon } from "../career/Trophy";
import { clubColors } from "../career/CareerApp";
import { TrophyLift } from "../career/Celebrate";
import { GameIcon, Ico } from "../GameIcon";
import { MarketPanel, NationalPanel } from "./Market";
import * as M from "@/lib/dt/market";

const KEY = "dt:career";
const R = Math.random;
const POS_LABEL: Record<Pos, string> = { ARQ: "ARQ", DFC: "DFC", LAT: "LAT", MC: "MC", MCO: "MCO", EXT: "EXT", DC: "DC" };
const LINE_ORDER: Record<string, number> = { ARQ: 0, DEF: 1, MED: 2, DEL: 3 };
/** Ligas para elegir club, en el orden en que se muestran. */
const LEAGUE_PICK = ["ARG1", "ARG2", "BRA", "URU", "ESP", "ENG", "ITA", "GER", "FRA", "POR", "NED", "MEX", "USA", "KSA"].filter((id) => LEAGUES[id]);

export function DTApp() {
  const [s, setS] = useState<DTState | null | undefined>(undefined);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadSquadData().then(() => { setReady(true); const saved = read<DTState | null>(KEY, null); setS(saved ? D.migrateDT(saved) : null); });
  }, []);
  const save = (n: DTState | null) => { setS(n); write(KEY, n); };
  if (!ready || s === undefined) return <div className="card muted" style={{ marginTop: 24 }}>Cargando los planteles…</div>;
  return !s ? <Create onCreate={save} /> : <Hub s={s} save={save} />;
}

/* ================= Creación ================= */

function Create({ onCreate }: { onCreate: (s: DTState) => void }) {
  const [name, setName] = useState("");
  const [nat, setNat] = useState("ARG");
  const [lg, setLg] = useState("ARG1");
  const [club, setClub] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const clubs = useMemo(() => CLUBS_W.filter((c) => c.league === lg).sort((a, b) => b.strength - a.strength), [lg]);
  const goal = (c: string) => D.expectation({ club: c, leagueOverride: {} } as never);
  const ready = name.trim().length >= 2 && club;
  return (
    <div className="career-create dt-create">
      <h1 className="hero-title" style={{ fontSize: "clamp(28px,7vw,44px)" }}><span className="hl">Modo DT</span></h1>
      <p className="lead">Agarrá un club con su plantel real, elegí cómo juega y llevalo a lo más alto. Liga, copas y torneos internacionales; los jugadores envejecen, se retiran y suben pibes de inferiores.</p>
      <section className="card form-card">
        <label className="field"><span>Tu nombre</span><input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Ej: Marcelo Gallardo" /></label>
        <label className="field"><span>Nacionalidad</span>
          <select value={nat} onChange={(e) => setNat(e.target.value)}>
            {CAREER_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
          </select>
        </label>
        <div className="field"><span>¿Cómo querés dirigir?</span>
          <div className="seg pace-seg">
            <button className={!full ? "on" : ""} onClick={() => setFull(false)}>Express</button>
            <button className={full ? "on" : ""} onClick={() => setFull(true)}>Completo</button>
          </div>
          <span className="muted small">{full ? "Dirigís todos los partidos: once, formación, cambios y estilo." : "Dirigís los partidos importantes con 2 o 3 decisiones; el resto se simula."} Lo podés cambiar cuando quieras.</span>
        </div>
      </section>
      <section className="card form-card">
        <div className="field"><span>Liga</span>
          <select value={lg} onChange={(e) => { setLg(e.target.value); setClub(null); }}>
            {LEAGUE_PICK.map((id) => <option key={id} value={id}>{LEAGUES[id].name}</option>)}
          </select>
        </div>
        <div className="dt-clubs">
          {clubs.map((c) => {
            const g = goal(c.name);
            const hard = g.place <= 2 ? "Grande" : g.place <= g.size * 0.35 ? "Candidato" : g.place <= g.size * 0.7 ? "Mitad de tabla" : "Chico";
            return (
              <button key={c.name} className={`dt-club ${club === c.name ? "on" : ""}`} onClick={() => { play("click"); setClub(c.name); }}>
                <Crest club={c.name} size={34} />
                <span className="dt-club-name">{clubName(c.name)}</span>
                <span className="muted small">{hard} · {g.label}</span>
              </button>
            );
          })}
        </div>
      </section>
      <button className="btn btn-primary big-cta" disabled={!ready} onClick={() => { play("win"); onCreate(D.newDT({ name, nat, club: club!, playAll: full })); }}>
        {ready ? `Firmar con ${clubName(club!)} ✍️` : "Elegí tu nombre y un club"}
      </button>
      <p className="muted small" style={{ textAlign: "center" }}>¿Preferís jugar? <Link href="/carrera">Modo Carrera de jugador →</Link></p>
    </div>
  );
}

/* ================= Hub ================= */

function Bar({ label, v, icon }: { label: string; v: number; icon: string }) {
  return (
    <div className="stat-bar">
      <span className="sb-label">{icon} {label}</span>
      <span className="sb-track"><span style={{ width: `${v}%` }} className={v < 35 ? "low" : v > 70 ? "high" : ""} /></span>
      <span className="sb-v">{Math.round(v)}</span>
    </div>
  );
}

type Tab = "match" | "squad" | "market" | "table" | "fixture" | "news" | "history";
const TABS: [Tab, string, string][] = [["match", "partido", "Partido"], ["squad", "plantel", "Plantel"], ["market", "dinero", "Mercado"], ["table", "tabla", "Tabla"], ["fixture", "fixture", "Fixture"], ["news", "noticias", "Noticias"], ["history", "historial", "Historial"]];

function Hub({ s, save }: { s: DTState; save: (s: DTState | null) => void }) {
  // El partido en vivo trabaja sobre una foto del estado al empezar: el resultado se guarda apenas termina,
  // y si salís de la página a mitad de partido, al volver sigue donde estaba.
  const [liveS, setLiveS] = useState<DTState | null>(() => s.liveMatch?.base ?? null);
  const live = !!liveS;
  const setLive = (on: boolean) => setLiveS(on ? s : null);
  const [tab, setTab] = useState<Tab>("match");
  const [confirm, setConfirm] = useState(false);
  const club = s.cal.club;
  const [c1] = clubColors(club);
  const lg = LEAGUES[s.cal.leagueOverride[club] ?? clubInfo(club).league];
  const next = s.phase === "hub" ? (s.cal.phase === "national" && s.cal.national ? s.cal.national.fixtures[s.cal.national.idx] : s.cal.fixtures[s.cal.idx]) : null;
  const table = D.myTable(s);
  const myPow = Math.round(D.xiPower(s.squad, D.currentLineup(s), s.formation));
  const go = (t: Tab) => { if (t !== tab) { play("click"); setTab(t); } };

  return (
    <div className="career dt">
      <section className="pcard" style={{ "--c1": c1, "--c2": clubColors(club)[1] } as React.CSSProperties}>
        <div className="pcard-top">
          <div className="pcard-kit dt-kit">
            <Crest club={club} size={84} />
            <div className={`pcard-ovr ${myPow >= 85 ? "gold" : myPow >= 75 ? "silver" : ""}`}><span>EQUIPO</span><b>{myPow}</b></div>
          </div>
          <div className="pcard-id">
            <div className="pcard-chips">
              <span className="pchip">{NATIONS[s.nat]?.flag ?? COUNTRIES[s.nat]?.flag} DT</span>
              <span className="pchip accent">{lg?.name}</span>
            </div>
            <div className="pcard-name">{s.name}</div>
            <div className="pcard-club"><b>{clubName(club)}</b></div>
            {s.goal && <div className="dt-goal">Objetivo: <b>{s.goal.label}</b></div>}
          </div>
          <div className="pcard-side">
            <div><span>AÑO</span><b>{D.dtYear(s)}</b></div>
            <div><span>TABLA</span><b>{table ? `${table.place}º` : "–"}</b></div>
          </div>
        </div>
        <div className="pcard-stats">
          <div><span>GANADOS</span><b>{s.record[0]}</b></div><div><span>EMPATES</span><b>{s.record[1]}</b></div><div><span>PERDIDOS</span><b>{s.record[2]}</b></div><div><span><Ico id="comp-cup" size={13} />TÍTULOS</span><b>{s.trophies.length}</b></div>
        </div>
        <div className="pcard-meters">
          {([["DIRECTIVA", s.board], ["HINCHADA", s.fans], ["PRESTIGIO", s.prestige]] as [string, number][]).map(([k, v]) => (
            <div key={k} className="pmeter"><span>{k}</span><i><em style={{ width: `${v}%` }} className={v < 35 ? "low" : v > 70 ? "high" : ""} /></i></div>
          ))}
        </div>
        {s.trophies.length > 0 && <div className="pcard-trophies">{[...new Set(s.trophies.map((x) => x.replace(/ \d{4}.*$/, "")))].slice(-10).map((x) => <span key={x} title={x}><TrophyIcon name={x} size={36} /></span>)}</div>}
      </section>

      <nav className="dt-tabs" aria-label="Secciones">
        {TABS.map(([id, icon, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => go(id)} aria-current={tab === id}>
            <span className="dt-tab-icon"><GameIcon id={icon} /></span><span className="dt-tab-label">{label}</span>
            {id === "match" && live && tab !== "match" && <span className="dt-tab-dot" title="Partido en pausa" />}
          </button>
        ))}
      </nav>
      {live && tab !== "match" && <p className="dt-paused">Partido en pausa. <button className="link-btn" onClick={() => go("match")}>Volver al partido</button></p>}

      {/* El partido queda montado al cambiar de pestaña: se pausa y sigue al volver. */}
      <div hidden={tab !== "match"}>
        {liveS ? (
          <MatchView s={liveS} resume={s.liveMatch?.m} active={tab === "match"} onExit={() => { setLive(false); if (s.liveMatch) save({ ...s, liveMatch: undefined }); }} persist={save} save={(n) => { setLive(false); save(n); }} />
        ) : s.pendingLift ? (
          <TrophyLift club={club} trophy={s.pendingLift} sub={`${clubName(club)} · DT ${s.name}`} onDone={() => save({ ...s, pendingLift: undefined })} />
        ) : (
          <>
            {s.phase === "hub" && <PaceSwitch s={s} save={save} />}
            {s.phase === "hub" && s.last && <LastResult s={s} />}
            <AutoLog lines={s.autoLog} />
            {s.phase === "hub" && next && (
              <section className="card dt-next">
                <p className="comp-badge"><span className="comp-ico"><GameIcon id={`comp-${next.kind}`} size={16} /></span> {next.comp} · {next.stage}</p>
                {isDerby(club, next.rival) && <p className="derby-banner">CLÁSICO</p>}
                <div className="dt-vs">
                  <div><Crest club={club} size={44} /><b>{clubName(club)}</b><span className="muted small">Nivel {myPow}</span></div>
                  <span className="sb-vs">{next.home ? "LOCAL" : "VISITA"}</span>
                  <div><Crest club={next.rival} size={44} /><b>{clubName(next.rival)}</b><span className="muted small">Nivel {Math.round(D.rivalPower(s, next.rival))}</span></div>
                </div>
                <button className="btn btn-primary big-cta" onClick={() => { play("whistle"); setLive(true); }}>Preparar el partido</button>
              </section>
            )}
            {s.phase === "fired" && (
              <section className="card event">
                <div className="event-icon">📰</div>
                <h2>Te echaron</h2>
                <p>La directiva de {clubName(s.firedFrom ?? club)} perdió la paciencia. El resto de la temporada lo mirás desde tu casa; a fin de año llegan nuevas propuestas.</p>
                <button className="btn btn-primary big-cta" onClick={() => { play("click"); save(D.afterFired(s, R)); }}>Esperar ofertas →</button>
              </section>
            )}
            {s.phase === "season-end" && <SeasonEnd s={s} save={save} />}
          </>
        )}
      </div>

      {(tab === "squad" || tab === "market") && live && <p className="card muted small">Con el partido en juego no se pueden hacer cambios acá: terminalo y volvé.</p>}
      {tab === "squad" && !live && <SquadPanel s={s} save={save} />}
      {tab === "market" && !live && <MarketPanel s={s} save={save} />}
      {tab === "table" && (
        <section className="card dt-panel">
          <h3 className="dt-h">{table?.name ?? "Tabla"}</h3>
          {table ? (
            <div className="table-scroll">
              <table className="table mini">
                <thead><tr><th>#</th><th className="name">Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead>
                <tbody>{table.rows.map(([c, r], i) => <tr key={c} className={c === club ? "me" : ""}><td>{i + 1}</td><td className="name"><Crest club={c} size={16} /> {clubName(c)}</td><td>{r.pj}</td><td>{r.gf - r.ga}</td><td className="total">{r.pts}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="muted">Todavía no hay tabla.</p>}
        </section>
      )}
      {tab === "fixture" && <Fixtures s={s} />}
      {tab === "news" && (
        <section className="card dt-panel">
          <h3 className="dt-h">Noticias</h3>
          {s.news.length ? <ul className="dt-news">{s.news.slice(0, 25).map((n, i) => <li key={i}>{n}</li>)}</ul> : <p className="muted">Sin novedades por ahora.</p>}
        </section>
      )}
      {tab === "history" && (
        <section className="card dt-panel">
          <h3 className="dt-h">Tu historial</h3>
          {s.history.length ? (
            <div className="tline">
              <div className="tline-head dt-tl"><span>AÑO</span><span>CLUB</span><span>POS.</span><span>G</span><span>E</span><span>P</span></div>
              {s.history.map((h, k) => (
                <div key={h.year} className="tline-row dt-tl">
                  <span className="tline-age" style={{ background: clubColors(h.club)[0] }}>{String(h.year).slice(2)}</span>
                  <span className="tline-club">{k > 0 && s.history[k - 1].club !== h.club && <span className="tline-arrow">↳</span>}<Crest club={h.club} size={22} />
                    <span className="tline-cn"><b>{clubName(h.club)}</b>{h.titles.length > 0 && <span className="tline-tr">{h.titles.map((t) => <TrophyIcon key={t} name={t} size={18} />)}</span>}</span></span>
                  <span className={`tline-ovr ${h.place === 1 ? "o-gold" : h.place <= 3 ? "o-silver" : h.place <= 8 ? "o-bronze" : "o-low"}`}>{h.place}º</span>
                  <span>{h.record[0]}</span><span>{h.record[1]}</span><span>{h.record[2]}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">Tu primera temporada todavía está en juego.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            {confirm ? (
              <>
                <span className="small">¿Empezar de cero? Se borra esta carrera de DT.</span>
                <button className="btn btn-primary" onClick={() => save(null)}>Sí, borrar</button>
                <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancelar</button>
              </>
            ) : <button className="btn btn-ghost" onClick={() => setConfirm(true)}>Nueva carrera de DT</button>}
          </div>
        </section>
      )}
    </div>
  );
}

function PaceSwitch({ s, save }: { s: DTState; save: (s: DTState) => void }) {
  const full = !!s.playAll;
  const set = (v: boolean) => { if (v === full) return; play("click"); save({ ...s, playAll: v || undefined }); };
  return (
    <div className="pace">
      <div className="seg pace-seg">
        <button className={!full ? "on" : ""} onClick={() => set(false)}>Express</button>
        <button className={full ? "on" : ""} onClick={() => set(true)}>Completo</button>
      </div>
      <span className="muted small">{full ? "Dirigís todos los partidos, con once, formación y cambios." : "Dirigís los partidos importantes; el resto se simula."} Podés cambiarlo cuando quieras.</span>
    </div>
  );
}

function LastResult({ s }: { s: DTState }) {
  const l = s.last!;
  const res = l.gf > l.ga || (l.pens && l.pens[0] > l.pens[1]) ? "G" : l.gf === l.ga && !l.pens ? "E" : "P";
  return (
    <div className={`dt-last al-${res}`}>
      <span>{l.comp} · {l.stage}</span>
      <b><Crest club={s.cal.club} size={16} /> {l.gf}-{l.ga} <Crest club={l.rival} size={16} /> {clubName(l.rival)}{l.pens ? ` (${l.pens[0]}-${l.pens[1]} pen.)` : ""}</b>
      <span>{l.text}</span>
    </div>
  );
}

function AutoLog({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  const w = lines.filter((l) => l.startsWith("G")).length, d = lines.filter((l) => l.startsWith("E")).length, p = lines.filter((l) => l.startsWith("P")).length;
  return (
    <details className="autolog" open={lines.length <= 4}>
      <summary>Partidos simulados: {lines.length} · {w}G {d}E {p}P</summary>
      <ul>
        {lines.map((l, i) => {
          const [res, comp, rival, score] = l.split("|");
          return <li key={i} className={`al-${res}`}><span>{comp}</span><span><Crest club={rival} size={14} /> {clubName(rival)}</span><b>{score}</b><span /></li>;
        })}
      </ul>
    </details>
  );
}

function Fixtures({ s }: { s: DTState }) {
  const list: Fixture[] = s.cal.fixtures;
  const past = list.filter((f) => f.result).slice(-6);
  const coming = list.filter((f) => !f.result).slice(0, 5);
  if (!past.length && !coming.length) return <section className="card dt-panel"><p className="muted">Sin partidos por ahora.</p></section>;
  const row = (f: Fixture) => {
    const r = f.result;
    const res = r ? (r.gf > r.ga || (r.pens && r.pens[0] > r.pens[1]) ? "G" : r.gf === r.ga && !r.pens ? "E" : "P") : "";
    return <li key={f.id} className={r ? `al-${res}` : ""}><span><GameIcon id={`comp-${f.kind}`} size={14} /> {f.stage}</span><span><Crest club={f.rival} size={14} /> {clubName(f.rival)}</span><b>{r ? `${r.gf}-${r.ga}` : f.home ? "L" : "V"}</b><span /></li>;
  };
  return (
    <section className="card dt-panel">
      <h3 className="dt-h">Fixture</h3>
      <ul className="autolog-list">{past.map(row)}{coming.map(row)}</ul>
    </section>
  );
}

/* ================= Plantel ================= */

function SquadPanel({ s, save }: { s: DTState; save: (s: DTState) => void }) {
  const xi = D.currentLineup(s);
  const slots = D.FORMATIONS[s.formation];
  const sorted = [...s.squad].sort((a, b) => LINE_ORDER[LINE[a.pos]] - LINE_ORDER[LINE[b.pos]] || b.ovr - a.ovr);
  const setSlot = (i: number, id: string) => {
    const cur = [...xi];
    const j = cur.indexOf(id);
    if (j >= 0) cur[j] = cur[i];
    cur[i] = id;
    save({ ...s, lineup: cur });
  };
  return (
    <section className="card dt-panel">
      <h3 className="dt-h">Plantel y táctica</h3>
      <div className="dt-tactic">
        <label className="field"><span>Formación</span>
          <select value={s.formation} onChange={(e) => save({ ...s, formation: e.target.value as Formation, lineup: undefined })}>
            {(Object.keys(D.FORMATIONS) as Formation[]).map((f) => <option key={f} value={f}>{f}{f === D.bestFormation(s.squad) ? " (la que mejor le queda)" : ""}</option>)}
          </select>
        </label>
        <div className="field"><span>Estilo</span>
          <div className="seg">{(Object.keys(D.STYLE_LABEL) as Style[]).map((st) => <button key={st} className={s.style === st ? "on" : ""} onClick={() => save({ ...s, style: st })}>{D.STYLE_LABEL[st]}</button>)}</div>
        </div>
      </div>
      {s.playAll ? (
        <>
          <p className="muted small">Tu once titular (en Express lo arma el cuerpo técnico, rotando a los cansados).</p>
          <div className="dt-xi">
            {slots.map((slot, i) => (
              <label key={i} className="dt-slot"><b>{slot}</b>
                <select value={xi[i]} onChange={(e) => setSlot(i, e.target.value)}>
                  {[...s.squad].filter(D.available).sort((a, b) => D.posFit(b.pos, slot) * b.ovr - D.posFit(a.pos, slot) * a.ovr).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} · {p.pos} {p.ovr}{(p.fit ?? 100) < 75 ? ` · físico ${p.fit}` : ""}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {s.lineup && <button className="btn btn-ghost" onClick={() => save({ ...s, lineup: undefined })}>↺ Volver al once automático</button>}
        </>
      ) : null}
      <div className="table-scroll">
        <table className="table mini dt-squad">
          <thead><tr><th>Pos</th><th className="name">Jugador</th><th>Edad</th><th>Nivel</th><th>Pot.</th><th title="Estado físico"><Ico id="bateria" size={14} /></th><th title="Goles"><Ico id="gol" size={14} /></th><th title="Años de contrato">Contr.</th></tr></thead>
          <tbody>
            {sorted.map((p) => {
              const st = s.pstats[p.id];
              return (
                <tr key={p.id} className={xi.includes(p.id) ? "me" : ""}>
                  <td>{POS_LABEL[p.pos]}</td>
                  <td className="name">{p.num ? <span className="dt-num">{p.num}</span> : null} {p.name}{p.inj ? <span className="dt-inj"><Ico id="lesion" size={13} />{p.inj}</span> : ""}{!p.real ? <span className="muted small"> *</span> : null}</td>
                  <td>{p.age}</td><td className="total">{p.ovr}</td><td>{p.pot > p.ovr ? p.pot : "–"}</td>
                  <td className={(p.fit ?? 100) < 70 ? "low" : ""}>{p.fit ?? 100}</td>
                  <td>{st?.[1] ?? 0}</td>
                  <td className={(p.contract ?? 2) <= 1 ? "low" : ""}>{p.contract ?? "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">* Juveniles y jugadores generados para completar el plantel.</p>
    </section>
  );
}

/* ================= Partido ================= */

function MatchView({ s, save, persist, resume, onExit, active = true }: { s: DTState; save: (s: DTState) => void; persist: (s: DTState) => void; resume?: Live; onExit: () => void; active?: boolean }) {
  const [style, setStyle] = useState<Style>(resume?.style ?? s.style);
  const [formation, setFormation] = useState<Formation>(resume?.formation ?? s.formation);
  const [m, setM] = useState<Live | null>(resume ?? null);
  const [running, setRunning] = useState(!!resume && !resume.done);
  const [speed, setSpeed] = useState(1);
  const [subOut, setSubOut] = useState<string | null>(null);
  const [after, setAfter] = useState<DTState | null>(null);
  const [lifted, setLifted] = useState(false);
  const [flash, setFlash] = useState<D.MatchEvent | null>(null);
  const flashRef = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Al irte a otra pestaña el partido se pausa; al volver, sigue donde estaba.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (!active) { wasRunning.current = running; setRunning(false); }
    else if (wasRunning.current) { wasRunning.current = false; setRunning(true); }
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  const sx = { ...s, style, formation };
  const club = s.cal.club;
  const colors = clubColors(club);
  const byId = useMemo(() => new Map(s.squad.map((p) => [p.id, p])), [s.squad]);

  // Reloj del partido.
  useEffect(() => {
    if (!running || !m || m.done || m.ask) { if (timer.current) clearInterval(timer.current); return; }
    timer.current = setInterval(() => {
      setM((cur) => {
        if (!cur || cur.done || cur.ask) return cur;
        if (flashRef.current) return cur; // el gol se está mostrando: el reloj espera
        const n = D.tick(sx, cur, R);
        const g = n.events.slice(cur.events.length).find((e) => e.kind === "goal");
        if (g) {
          play(g.us ? "win" : "lose");
          flashRef.current = true; setFlash(g);
          setTimeout(() => { flashRef.current = false; setFlash(null); }, g.us ? 2200 : 1500);
        }
        return n;
      });
    }, s.playAll ? 260 / speed : 90);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [running, m?.done, m?.ask, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Guardar el partido en curso de a ratos (cada gol, decisión o 5 minutos).
  useEffect(() => {
    if (!m || m.done) return;
    if (m.min % 5 === 0 || m.ask || m.events.length) persist({ ...s, liveMatch: { m, base: s } });
  }, [m?.min, m?.events.length, m?.ask, m?.xi.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Final: aplicar el resultado y guardarlo enseguida (si salís de la página, no se pierde).
  const advanced = useRef<DTState | null>(null);
  useEffect(() => {
    if (m?.done && !after) {
      setRunning(false);
      const n = D.finishMatch(sx, m, R);
      setAfter(n);
      const trophy = n.trophies.slice(s.trophies.length)[0];
      advanced.current = { ...D.advance(n, R), liveMatch: undefined };
      persist(trophy ? { ...advanced.current, pendingLift: trophy } : advanced.current);
    }
  }, [m?.done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!m) {
    const next = s.cal.phase === "national" && s.cal.national ? s.cal.national.fixtures[s.cal.national.idx] : s.cal.fixtures[s.cal.idx];
    const pow = Math.round(D.xiPower(s.squad, D.currentLineup(sx), formation));
    const rp = Math.round(D.rivalPower(s, next.rival));
    return (
      <section className="card match dt-pre">
        <p className="comp-badge"><span className="comp-ico"><GameIcon id={`comp-${next.kind}`} size={16} /></span> {next.comp} · {next.stage}</p>
        <div className="dt-vs">
          <div><Crest club={club} size={50} /><b>{clubName(club)}</b><span className="muted small">Nivel {pow}</span></div>
          <span className="sb-vs">VS</span>
          <div><Crest club={next.rival} size={50} /><b>{clubName(next.rival)}</b><span className="muted small">Nivel {rp}</span></div>
        </div>
        <p className="dt-scout">{rp > pow + 3 ? "El rival es mejor: cerrarse y salir de contra puede ser negocio." : rp < pow - 3 ? "Sos favorito: el rival se va a meter atrás." : "Partido parejo: los detalles van a definir."}</p>
        <h3 className="dt-h">¿Cómo salimos a jugar?</h3>
        <div className="dt-styles">
          {(Object.keys(D.STYLE_LABEL) as Style[]).map((st) => (
            <button key={st} className={`dt-style ${style === st ? "on" : ""}`} onClick={() => { play("click"); setStyle(st); }}>
              <b>{D.STYLE_LABEL[st]}</b>
              <span className="muted small">{st === "ataque" ? "Más goles a favor… y en contra" : st === "defensa" ? "Pocos goles, partido trabado" : "Ni muy muy, ni tan tan"}</span>
            </button>
          ))}
        </div>
        {s.playAll && (
          <label className="field"><span>Formación</span>
            <select value={formation} onChange={(e) => setFormation(e.target.value as Formation)}>
              {(Object.keys(D.FORMATIONS) as Formation[]).map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
        )}
        <XIList s={sx} ids={D.currentLineup({ ...sx, lineup: formation === s.formation ? s.lineup : undefined })} formation={formation} />
        <button className="btn btn-primary big-cta" onClick={() => { play("whistle"); const lv = D.startLive({ ...sx, lineup: formation === s.formation ? s.lineup : undefined }, R)!; setM(lv); setRunning(true); }}>¡Que empiece el partido!</button>
        <button className="btn btn-ghost" onClick={onExit}>Volver</button>
      </section>
    );
  }

  const newTrophy = after?.trophies.slice(s.trophies.length)[0];
  if (newTrophy && !lifted) return <TrophyLift club={club} trophy={newTrophy} sub={`${clubName(club)} · DT ${s.name}`} onDone={() => { setLifted(true); if (advanced.current) persist(advanced.current); }} />;
  const ev = [...m.events].reverse();
  const won = m.gf > m.ga || (!!m.pens && m.pens[0] > m.pens[1]);
  const lastGoal = m.events.filter((e) => e.kind === "goal").slice(-1)[0];
  return (
    <section className="card match dt-live">
      <Confetti fire={after && won ? 1 : 0} colors={colors} />
      <p className="comp-badge"><span className="comp-ico"><GameIcon id={`comp-${m.fx.kind}`} size={16} /></span> {m.fx.comp} · {m.fx.stage}</p>
      <div className="scoreboard live" style={{ "--b1": colors[0], "--b2": colors[1] } as React.CSSProperties}>
        <div className="sb-team"><Crest club={club} size={46} /><span>{clubName(club)}</span></div>
        <div className="sb-center">
          <div className={`sb-score ${lastGoal && lastGoal.min === m.min ? "pop" : ""}`}>{m.gf} <span>-</span> {m.ga}</div>
          <div className="sb-min"><Ico id="reloj" />{m.done ? "Final" : `${m.min}'`}</div>
          {m.pens && <div className="sb-agg">Penales {m.pens[0]}-{m.pens[1]}</div>}
        </div>
        <div className="sb-team"><Crest club={m.rival} size={46} /><span>{clubName(m.rival)}</span></div>
      </div>
      <div className="dt-progress"><span style={{ width: `${(m.min / 90) * 100}%` }} /></div>
      {flash && (
        <div className={`goal-flash ${flash.us ? "us" : "them"}`} style={{ "--c1": colors[0], "--c2": colors[1] } as React.CSSProperties} onClick={() => { flashRef.current = false; setFlash(null); }}>
          <Crest club={flash.us ? club : m.rival} size={64} />
          <b className="gf-big">{flash.us ? "¡GOOOL!" : "Gol rival"}</b>
          <span className="gf-who">{flash.text.replace(/\|a:.+$/, "").replace(/^\S+\s/, "").replace(/^¡Gol! /, "")}</span>
          <span className="gf-score">{clubName(club)} {m.gf} - {m.ga} {clubName(m.rival)} · {flash.min}&apos;</span>
          {flash.us && <Confetti fire={flash.min} colors={colors} />}
        </div>
      )}

      {m.ask && (
        <div className="dt-ask">
          <h3>{D.ASK[m.ask].title}</h3>
          <div className="dt-ask-opts">
            {D.ASK[m.ask].options.map(([id, label]) => <button key={id} className="btn choice" onClick={() => { play("click"); setM(D.answer(sx, m, id, R)); }}>{label}</button>)}
          </div>
        </div>
      )}

      {!m.done && s.playAll && !m.ask && (
        <div className="dt-controls">
          <button className="btn" onClick={() => setRunning((r) => !r)}>{running ? "Pausa" : "Seguir"}</button>
          <div className="seg">{[1, 2, 4].map((x) => <button key={x} className={speed === x ? "on" : ""} onClick={() => setSpeed(x)}>x{x}</button>)}</div>
          <div className="seg dt-style-seg">{(Object.keys(D.STYLE_LABEL) as Style[]).map((st) => <button key={st} className={m.style === st ? "on" : ""} onClick={() => setM({ ...m, style: st })}>{D.STYLE_LABEL[st].split(" ")[0]} {st === "ataque" ? "Ataque" : st === "defensa" ? "Cerrado" : "Parejo"}</button>)}</div>
        </div>
      )}
      {!m.done && s.playAll && !running && !m.ask && (
        <div className="dt-subs">
          <b><Ico id="banco" />Cambios ({m.subsLeft} disponibles)</b>
          {m.subsLeft > 0 && (
            <>
              <p className="muted small">{subOut ? "¿Quién entra?" : "Tocá al que sale:"}</p>
              <div className="dt-chips">
                {subOut
                  ? D.bench(sx, m).sort((a, b) => b.ovr - a.ovr).map((p) => <button key={p.id} className="chip-btn" onClick={() => { setM(D.substitute(sx, m, subOut, p.id)); setSubOut(null); play("click"); }}>{p.pos} {p.name.split(" ").slice(-1)[0]} {p.ovr}</button>)
                  : m.xi.filter(Boolean).map((id) => { const p = byId.get(id)!; return <button key={id} className="chip-btn" onClick={() => setSubOut(id)}>{p.pos} {p.name.split(" ").slice(-1)[0]}{(p.fit ?? 100) < 70 && !m.fresh.includes(id) ? " (cansado)" : ""}</button>; })}
                {subOut && <button className="chip-btn" onClick={() => setSubOut(null)}>✕</button>}
              </div>
            </>
          )}
        </div>
      )}
      {!m.done && !s.playAll && !m.ask && (
        <button className="btn btn-ghost" onClick={() => setM(D.simToEnd(sx, m, R))}>⏩ Ir al final</button>
      )}

      <ul className="dt-feed">
        {ev.filter((e) => e.kind !== "chance" || s.playAll).slice(0, s.playAll ? 12 : 8).map((e, i) => (
          <li key={`${e.min}-${i}`} className={`dt-ev ev-${e.kind} ${e.us ? "us" : "them"}`}><span className="dt-ev-min">{e.min}&apos;</span>{e.text.replace(/\|a:.+$/, "")}</li>
        ))}
        {!ev.length && <li className="muted small">Rueda la pelota…</li>}
      </ul>

      {after && (
        <div className="dt-post">
          <p className="match-note">{won ? "¡Victoria!" : m.gf === m.ga && !m.pens ? "Empate" : "Derrota"}</p>
          <p>{after.last?.text}</p>
          {after.last && <p className={`dt-board ${after.last.board >= 0 ? "up" : "down"}`}>Directiva {after.last.board >= 0 ? "+" : ""}{after.last.board}</p>}
          <button className="btn btn-primary big-cta" onClick={() => { play("click"); save(advanced.current ?? D.advance(after, R)); }}>Seguir →</button>
        </div>
      )}
    </section>
  );
}

function XIList({ s, ids, formation }: { s: DTState; ids: string[]; formation: Formation }) {
  const byId = new Map(s.squad.map((p) => [p.id, p]));
  const slots = D.FORMATIONS[formation];
  const lines: [string, number[]][] = [["DEL", []], ["MED", []], ["DEF", []], ["ARQ", []]];
  slots.forEach((p, i) => lines.find(([l]) => l === LINE[p])![1].push(i));
  return (
    <div className="dt-pitch">
      {lines.map(([l, idx]) => (
        <div key={l} className="dt-line">
          {idx.map((i) => { const p = byId.get(ids[i]); return <span key={i} className="dt-dot"><b>{p?.num || "?"}</b><small>{p ? p.name.split(" ").slice(-1)[0] : "—"}</small></span>; })}
        </div>
      ))}
    </div>
  );
}

/* ================= Fin de temporada ================= */

function SeasonEnd({ s, save }: { s: DTState; save: (s: DTState) => void }) {
  const h = s.history[s.history.length - 1];
  // Campeón de liga (se define al cerrar la temporada): festejo una sola vez.
  const league = h?.titles.find((t) => t.startsWith(h.league));
  useEffect(() => { if (h?.titles.length) play("win"); }, [h?.titles.length]);
  if (h && league && s.liftSeen !== h.year) return <TrophyLift club={h.club} trophy={league} sub={`${clubName(h.club)} · DT ${s.name}`} onDone={() => save({ ...s, liftSeen: h.year })} />;
  const fired = s.firedFrom !== undefined;
  const verdict = !h ? "" : fired ? "Te fuiste antes de tiempo. Hay que levantarse." : s.goal && h.place <= s.goal.place ? "Cumpliste el objetivo. La directiva está feliz." : s.goal && h.place <= s.goal.place + 3 ? "Estuviste cerca del objetivo." : "No se cumplió el objetivo. Te bancan, pero la paciencia tiene límite.";
  return (
    <section className="event card">
      <Confetti fire={h?.titles.length ? 1 : 0} colors={clubColors(s.cal.club)} />
      <div className="event-icon">{h?.titles.length ? "🏆" : "📊"}</div>
      <h2>Fin de la temporada {h?.year}</h2>
      {h && h.titles.length > 0 && <div className="season-trophies">{h.titles.map((t) => <div key={t} className="st-item"><TrophyIcon name={t} size={48} /><span>{t}</span></div>)}</div>}
      {h && (
        <div className="season-sum">
          <div><span><Ico id="comp-league" />{h.league}</span><b>{h.place}º de {h.size}</b></div>
          {h.cup && <div><span><Ico id="comp-cup" />Copa</span><b>{h.cup === "Final" ? "Finalista" : h.cup}</b></div>}
          {h.intl && <div><span><Ico id="comp-intl" />Internacional</span><b>{h.intl.split(": ")[1] === "Final" ? "Finalista" : h.intl.split(": ")[1]}</b></div>}
          <div><span><Ico id="fixture" />Récord</span><b>{h.record[0]}G {h.record[1]}E {h.record[2]}P</b></div>
          {h.top && <div><span><Ico id="gol" />Goleador</span><b>{h.top[0]} ({h.top[1]})</b></div>}
        </div>
      )}
      <p>{verdict}</p>
      <NationalPanel s={s} save={save} />
      {s.natCup && !s.natCup.done ? <p className="muted small">Terminá el torneo de selecciones para elegir dónde seguís.</p> : <>
      <h3 className="offers-title">¿Dónde dirigís la próxima temporada?</h3>
      <div className="offers">
        {!fired && (
          <button className="offer on" onClick={() => { play("click"); save(D.nextSeason(s, null, R)); }}>
            <Crest club={s.cal.club} size={46} /><span className="offer-name">Seguir en {clubName(s.cal.club)}</span><span className="muted small">El plantel envejece y suben juveniles</span>
          </button>
        )}
        {(s.offers ?? []).map((c) => (
          <button key={c} className="offer" onClick={() => { play("win"); save(D.nextSeason(s, c, R)); }}>
            <Crest club={c} size={46} />
            <span className="offer-name">{clubName(c)}</span>
            <span className="muted small">{LEAGUES[clubInfo(c).league].name}</span>
            <span className="muted small">{D.expectation({ club: c, leagueOverride: {} } as never).label}</span>
          </button>
        ))}
      </div>
      </>}
      {M.marketOpen(s) && <p className="muted small">El mercado de pases está abierto: mirá la pestaña Mercado antes de arrancar.</p>}
    </section>
  );
}

