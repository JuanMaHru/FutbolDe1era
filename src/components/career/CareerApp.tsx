"use client";
import { track } from "@/lib/metrics";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import * as E from "@/lib/career/engine";
import type { CareerState, Fixture, MatchResult, Moment, MomentKind, Offer } from "@/lib/career/engine";
import { CAREER_COUNTRIES, LEAGUES, NATIONS, clubInfo, isDerby, startingOffers, strengthOf } from "@/lib/career/world";
import { eventById, mate, resolveChoice, type Effect } from "@/lib/career/events";
import { matchComments, situation } from "@/lib/career/comments";
import { POSITIONS, COUNTRIES } from "@/lib/game/meta";
import { dateKey } from "@/lib/game/daily";
import { repBalance, spendRep, loadProfile } from "@/lib/progress";
import { read, write } from "@/lib/storage";
import { clubStyle, clubName } from "@/lib/clubs";
import { play } from "@/lib/sound";
import { Crest } from "../art/Crest";
import { Kit } from "../art/Kit";
import { Confetti } from "../Confetti";
import { CareerJourney } from "./CareerJourney";
import { MOMENT_LOOK, MomentRunner, PenaltySave, PenaltyShoot } from "./Moments";
import { Farewell } from "./Farewell";
import { Burst } from "./Burst";
import { TrophyIcon, TrophyShelf } from "./Trophy";
import { Gala, TrophyLift } from "./Celebrate";
import { GameIcon, Ico } from "../GameIcon";

const KEY = "career";
const WIZ = ["Identidad", "Nacionalidad", "Posición", "Club y talento"];
/** Puestos sobre la cancha: [puesto, x %, y %, etiqueta]. Laterales y extremos van a los dos costados. */
const PITCH_SPOTS: [string, number, number, string][] = [
  ["DC", 50, 12, "DC"], ["EXT", 16, 18, "EI"], ["EXT", 84, 18, "ED"], ["MCO", 50, 33, "MCO"],
  ["MC", 50, 52, "MC"], ["LAT", 14, 66, "LI"], ["LAT", 86, 66, "LD"], ["DFC", 50, 72, "DFC"], ["ARQ", 50, 90, "ARQ"],
];
const R = Math.random;
const plural = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;
/** Colores de un club para festejos (el blanco se reemplaza por el segundo color). */
export const clubColors = (club: string): [string, string] => {
  const c = clubStyle(club).colors;
  const a = c[0].toUpperCase() === "#FFFFFF" ? c[1] : c[0];
  const b = c[1].toUpperCase() === a.toUpperCase() ? (c[2] ?? "#ffffff") : c[1];
  return [a, b];
};

/** Costo en reputación de cada informe extra del ojeador (el primero es gratis). */
const REPORT_COST: Record<number, number> = { 1: 25, 2: 50 };

export function CareerApp() {
  const [s, setS] = useState<CareerState | null | undefined>(undefined);
  const [migrated, setMigrated] = useState(false);
  useEffect(() => {
    const saved = read<CareerState | { v: number } | null>(KEY, null);
    if (saved && saved.v !== 3) { setMigrated(true); setS(null); } else setS(saved as CareerState | null);
  }, []);
  const save = (n: CareerState | null) => { setS(n); write(KEY, n); };
  if (s === undefined) return <div className="card muted" style={{ marginTop: 24 }}>Cargando tu carrera…</div>;
  return (
    <>
      {!s ? <Create onCreate={(n) => { track("career_new", { pos: n.position, nat: n.nationality }); save(n); }} migrated={migrated} /> : <Hub s={s} save={save} />}
    </>
  );
}

/* ================= Creación ================= */

function Stars({ n }: { n: number }) {
  return <span className="stars" aria-label={`${n} estrellas`}>{"★".repeat(n)}<span className="dim">{"★".repeat(5 - n)}</span></span>;
}

function Create({ onCreate, migrated }: { onCreate: (s: CareerState) => void; migrated: boolean }) {
  const [rep, setRep] = useState(0);
  const [name, setName] = useState("");
  const [nick, setNick] = useState("");
  const [nat, setNat] = useState("ARG");
  const [pos, setPos] = useState("DC");
  const [arche, setArche] = useState(E.ARCHETYPES.DEL[0].id);
  const [foot, setFoot] = useState<CareerState["foot"]>("derecho");
  const [num, setNum] = useState(9);
  const [age, setAge] = useState(18);
  const [club, setClub] = useState<string | null>(null);
  const [talent, setTalent] = useState<E.TalentId | null>(null);
  const [rolling, setRolling] = useState(false);
  const [face, setFace] = useState(0);
  const offers = useMemo(() => startingOffers(rep, nat, R), [rep, nat]);
  useEffect(() => setRep(loadProfile().reputation), []);
  useEffect(() => setClub(null), [nat]);
  const role = E.ROLE_OF[pos];
  useEffect(() => setArche(E.ARCHETYPES[role][0].id), [role]);
  const bonus = E.repToBonus(rep);
  const ready = name.trim().length >= 2 && club && talent;
  const t = talent ? E.TALENTS.find((x) => x.id === talent)! : null;
  const [demo, setDemo] = useState<CareerState | null>(null);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [q, setQ] = useState("");
  const canNext = step !== 0 || name.trim().length >= 2;

  // Dos tiradas extra: si no te gusta el informe, pedís otra opinión.
  // El primer informe es gratis; el 2º y el 3º se pagan con reputación. Después no hay más.
  const [reports, setReports] = useState(1);
  // El informe queda guardado hasta crear el jugador: recargar la página no regala tiradas.
  useEffect(() => {
    const sc = read<{ talent: E.TalentId; reports: number } | null>("career:scout", null);
    if (sc) { setTalent(sc.talent); setReports(sc.reports); }
  }, []);
  useEffect(() => { if (talent) write("career:scout", { talent, reports }); }, [talent, reports]);
  const [balance, setBalance] = useState(0);
  useEffect(() => setBalance(repBalance()), [talent]);
  const nextCost = REPORT_COST[reports] ?? null;
  const roll = (again = false) => {
    if (rolling || (talent && !again)) return;
    if (again) {
      if (nextCost === null || !spendRep(nextCost)) return;
      setReports((n) => n + 1); setBalance(repBalance()); setTalent(null);
    }
    setRolling(true);
    play("click");
    let i = 0;
    const id = setInterval(() => { setFace((f) => (f + 1) % 4); play("flip"); if (++i > 14) { clearInterval(id); const r = E.rollTalent(R); setTalent(r); setRolling(false); play(r === "crack" || r === "fenomeno" ? "win" : "hit"); } }, 110);
  };

  return (
    <div className="career-create">
      <h1 className="hero-title" style={{ fontSize: "clamp(28px,7vw,44px)" }}><span className="hl">Modo Carrera</span></h1>
      <p className="lead">Creá tu jugador y viví toda su carrera: liga completa, copas, torneos internacionales y la selección. Los partidos importantes los jugás vos; el resto se simula pero cuenta.</p>
      <Link className="btn btn-ghost demo-btn" href="/vitrina">Ver todos los títulos, premios y logros</Link>
      <Link className="btn btn-ghost demo-btn" href="/modo-dt">¿Preferís dirigir? Probá el Modo DT</Link>
      <button className="btn btn-ghost demo-btn" onClick={() => { play("click"); setDemo(demo ? null : demoCareer()); }}>{demo ? "Cerrar ejemplo" : "Ver un final de carrera de ejemplo"}</button>
      {demo && (
        <div className="demo-box">
          <CareerJourney s={demo} demo />
          <button className="btn big-cta" onClick={() => { setDemo(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Cerrar el ejemplo y crear mi jugador</button>
        </div>
      )}
      {migrated && <p className="notice">Actualizamos el Modo Carrera (formatos reales, ida y vuelta, premios y logros). Tu carrera anterior no es compatible: empezá una nueva.</p>}
      <div className="rep-note">
        <span className="rep-big">{rep}</span>
        <span>Tu reputación de los retos diarios te da <b>+{bonus} de nivel inicial</b>{rep >= 80 ? " y pruebas en clubes de Primera" : ". Jugá los retos para abrir mejores pruebas"}.</span>
      </div>

      <div className="wiz-steps" aria-label="Pasos">
        {WIZ.map((w, k) => <button key={w} className={`wiz-dot ${k === step ? "on" : k < step ? "done" : ""}`} onClick={() => k <= maxStep && setStep(k)} disabled={k > maxStep}><span>{k + 1}</span>{w}</button>)}
      </div>

      {step === 0 && (
        <section className="card wiz-card">
          <div className="wiz-id">
            <div className="wiz-kit">
              <Kit club={NATIONS[nat]?.team ?? ""} label={num} size={170} />
              <span className="wiz-kit-name">{(nick || name.split(" ").slice(-1)[0] || "TU NOMBRE").toUpperCase()}</span>
            </div>
            <div className="wiz-fields">
              <label className="wiz-field"><span>Nombre</span><input id="career-name" className="input" maxLength={24} placeholder="Ej.: Tomás Benítez" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="wiz-field"><span>Apodo (opcional)</span><input id="career-nick" className="input" maxLength={16} placeholder="Ej.: El Tanque" value={nick} onChange={(e) => setNick(e.target.value)} /></label>
              <div className="wiz-row">
                <div className="wiz-field"><span>Número</span>
                  <div className="num-pick"><button className="btn" onClick={() => setNum((n) => Math.max(1, n - 1))} aria-label="Bajar dorsal">−</button><b>{num}</b><button className="btn" onClick={() => setNum((n) => Math.min(99, n + 1))} aria-label="Subir dorsal">+</button></div>
                </div>
                <div className="wiz-field"><span>Edad</span>
                  <div className="seg">{[17, 18, 19].map((a) => <button key={a} className={age === a ? "on" : ""} onClick={() => { play("click"); setAge(a); }}>{a}</button>)}</div>
                </div>
              </div>
              <div className="wiz-field"><span>Pierna hábil</span>
                <div className="seg">{(["zurdo", "derecho", "ambidiestro"] as const).map((f) => <button key={f} className={foot === f ? "on" : ""} onClick={() => { play("click"); setFoot(f); }}>{f === "zurdo" ? "Izquierda" : f === "derecho" ? "Derecha" : "Las dos"}</button>)}</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="card wiz-card">
          <input className="input wiz-search" placeholder="Buscar país" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="nat-grid">
            {CAREER_COUNTRIES.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase())).map((c) => (
              <button key={c.code} className={`nat-item ${nat === c.code ? "on" : ""}`} onClick={() => { play("click"); setNat(c.code); }}>
                <span className="nat-flag">{c.flag}</span><b>{c.name}</b>{nat === c.code && <span className="nat-check">✓</span>}
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card wiz-card">
          <div className="wiz-pos">
            <div className="pitch-pick" role="radiogroup" aria-label="Posición">
              <span className="pp-line mid" /><span className="pp-circle" /><span className="pp-box top" /><span className="pp-box bottom" />
              {PITCH_SPOTS.map(([p, x, y, label]) => (
                <button key={label} role="radio" aria-checked={pos === p} className={`pp-spot ${pos === p ? "on" : ""}`} style={{ left: `${x}%`, top: `${y}%` }} onClick={() => { play("click"); setPos(p); }}>{label}</button>
              ))}
            </div>
            <div>
              <p className="wiz-label">{POSITIONS[pos].label} · Estilo de juego</p>
              <div className="arche-grid">{E.ARCHETYPES[role].map((a) => <button key={a.id} className={`arche ${arche === a.id ? "on" : ""}`} onClick={() => { play("click"); setArche(a.id); }}><b>{a.name}</b><span className="muted small">{a.desc}</span></button>)}</div>
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card wiz-card">
          <p className="wiz-label">¿Dónde debutás?</p>
          <div className="offers">
            {offers.map((c) => (
              <button key={c} className={`offer ${club === c ? "on" : ""}`} onClick={() => { play("click"); setClub(c); }}>
                <Crest club={c} size={52} /><span className="offer-name">{clubName(c)}</span><span className="muted small">{LEAGUES[clubInfo(c).league].name}</span>
              </button>
            ))}
          </div>
          <p className="wiz-label">Informe del ojeador</p>
          <div className={`talent-card ${t ? `t-${t.id}` : ""}`}>
            {!t ? (
              <>
                <div className={`dice ${rolling ? "rolling" : ""}`} aria-hidden>{["⚽", "★", "?", "!"][face]}</div>
                <p className="muted small" style={{ margin: 0 }}>El talento no se elige: lo decide la suerte. Puede salir un jugador de oficio… o un fenómeno.</p>
                <button className="btn btn-primary" onClick={() => roll()} disabled={rolling}>{rolling ? "Mirando videos…" : "Ver mi potencial"}</button>
              </>
            ) : (
              <>
                <Stars n={t.stars} />
                <b className="talent-name">{t.name}</b>
                <span className="muted small">{t.desc}</span>
                {t.id !== "fenomeno" && nextCost !== null && (
                  balance >= nextCost
                    ? <button className="btn btn-ghost" onClick={() => roll(true)}>Pedir otro informe · ★ {nextCost}</button>
                    : <span className="muted small">Otro informe cuesta ★ {nextCost}: te faltan {nextCost - balance}. Ganalos en los retos del día.</span>
                )}
                {nextCost !== null && <span className="muted small">Tu saldo: ★ {balance}</span>}
                <span className="muted small">Si rendís muy bien de joven, el potencial puede explotar y subir de categoría.</span>
              </>
            )}
          </div>
        </section>
      )}

      <div className="wiz-nav">
        {step > 0 ? <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>Volver</button> : <span />}
        {step < 3 ? (
          <button className="btn btn-primary" disabled={!canNext} onClick={() => { play("click"); setStep(step + 1); setMaxStep((m) => Math.max(m, step + 1)); }}>{canNext ? "Siguiente" : "Escribí tu nombre"}</button>
        ) : (
          <button className="btn btn-primary" disabled={!ready} onClick={() => { play("win"); write("career:scout", null); onCreate(E.newCareer({ name, nick, nationality: nat, position: pos, archetype: arche, foot, number: num, age, club: club!, repBonus: bonus, talent: talent! }, R)); }}>
            {ready ? "Firmar mi primer contrato" : !club ? "Elegí tu club" : "Pedí el informe del ojeador"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ================= Centro de la carrera ================= */

/** Ficha del jugador: nivel grande, club, país, número y puesto, edad y valor; números de la carrera y vitrina. */
function PlayerCard({ s }: { s: CareerState }) {
  const team = E.myTeam(s);
  const [c1, c2] = clubColors(s.club);
  const r = E.role(s);
  const t = E.talentOf(s);
  const nat = NATIONS[s.nationality];
  const stats: [string, number, string][] = r === "ARQ" ? [["PJ", s.totals.pj, "pj"], ["VALLAS", s.totals.cleanSheets, "valla"], ["PEN. ATAJ.", s.totals.penSaves, "atajada"]]
    : r === "DEF" ? [["PJ", s.totals.pj, "pj"], ["VALLAS", s.totals.cleanSheets, "valla"], ["GLS", s.totals.goals, "gol"]]
    : [["PJ", s.totals.pj, "pj"], ["GLS", s.totals.goals, "gol"], ["AST", s.totals.assists, "asist"]];
  return (
    <section className="pcard" style={{ "--c1": c1, "--c2": c2 } as React.CSSProperties}>
      <div className="pcard-top">
        <div className="pcard-kit">
          <Kit club={team} label={s.number} size={96} />
          <div className={`pcard-ovr ${s.ovr >= 85 ? "gold" : s.ovr >= 75 ? "silver" : ""}`}><span>NIVEL</span><b>{s.ovr}</b></div>
        </div>
        <div className="pcard-id">
          <div className="pcard-chips">
            <span className="pchip">{nat?.flag} {s.nationality}</span>
            <span className="pchip accent">#{s.number} {s.position}</span>
            <span className="pchip" title={t.desc}>{"★".repeat(t.stars)}</span>
          </div>
          <div className="pcard-name">{s.nick ? `“${s.nick}”` : s.name}</div>
          <div className="pcard-club"><Crest club={team} size={26} /> <b>{clubName(team)}</b></div>
        </div>
        <div className="pcard-side">
          <div><span>EDAD</span><b>{s.age}</b></div>
          <div><span>VALOR</span><b>{E.fmtValue(E.marketValue(s))}</b></div>
        </div>
      </div>
      <div className="pcard-stats">
        {stats.map(([k, v, ic]) => <div key={k}><span><Ico id={ic} size={13} />{k}</span><b>{v}</b></div>)}
        {s.caps > 0 && <div><span>{nat?.flag} SELECCIÓN</span><b>{s.caps}<small> PJ</small></b></div>}
      </div>
      <div className="pcard-meters">
        {([["FORMA", s.form], ["CONFIANZA DT", s.confidence], ["FAMA", s.fame]] as [string, number][]).map(([k, v]) => (
          <div key={k} className="pmeter"><span>{k}</span><i><em style={{ width: `${v}%` }} className={v < 35 ? "low" : v > 70 ? "high" : ""} /></i></div>
        ))}
      </div>
      <TrophyShelf list={[...s.trophies, ...s.awards]} />
    </section>
  );
}

/** Línea de tiempo por edad: una fila por temporada con club, nivel y números; la actual queda "en curso". */
function Timeline({ s }: { s: CareerState }) {
  const r = E.role(s);
  if (!s.history.length && s.phase === "retired") return null;
  const g = (h: { goals: number; cleanSheets: number }) => (r === "ARQ" || r === "DEF" ? h.cleanSheets : h.goals);
  const a = (h: { goals: number; assists: number }) => (r === "ARQ" ? h.goals : h.assists);
  const ovrClass = (o?: number) => (o === undefined ? "" : o >= 85 ? "o-gold" : o >= 75 ? "o-silver" : o >= 65 ? "o-bronze" : "o-low");
  return (
    <section className="tline">
      <div className="tline-head"><span>EDAD</span><span>CLUB</span><span>NIVEL</span><span title="Partidos jugados"><Ico id="pj" size={14} /></span><span title={r === "ARQ" || r === "DEF" ? "Vallas invictas" : "Goles"}><Ico id={r === "ARQ" || r === "DEF" ? "valla" : "gol"} size={14} /></span><span title={r === "ARQ" ? "Goles" : "Asistencias"}><Ico id={r === "ARQ" ? "gol" : "asist"} size={14} /></span></div>
      {s.history.map((h, k) => {
        const moved = k > 0 && s.history[k - 1].club !== h.club;
        const [c1] = clubColors(h.club);
        return (
          <div key={h.season} className="tline-row">
            <span className="tline-age" style={{ background: c1 }}>{h.age ?? "–"}</span>
            <span className="tline-club">{moved && <span className="tline-arrow">↳</span>}<Crest club={h.club} size={22} />
              <span className="tline-cn"><b>{clubName(h.club)}</b>{[...E.seasonTitlesOf(s, h), ...h.awards].length > 0 && <span className="tline-tr">{[...E.seasonTitlesOf(s, h), ...h.awards].slice(0, 6).map((x) => <TrophyIcon key={x} name={x} size={18} />)}</span>}</span></span>
            <span className={`tline-ovr ${ovrClass(h.ovr)}`}>{h.ovr ?? "–"}</span>
            <span>{h.pj}</span><span>{g(h)}</span><span>{a(h)}</span>
          </div>
        );
      })}
      {s.phase !== "retired" && (
        <div className="tline-row now">
          <span className="tline-age">{s.age}</span>
          <span className="tline-club"><Crest club={s.club} size={22} /><span className="tline-cn"><b>{clubName(s.club)}</b><span className="muted small">Temporada en curso</span></span></span>
          <span className={`tline-ovr ${ovrClass(s.ovr)}`}>{s.ovr}</span>
          <span>{s.stats.pj}</span><span>{g(s.stats)}</span><span>{a(s.stats)}</span>
        </div>
      )}
    </section>
  );
}

function Bar({ label, v, icon }: { label: string; v: number; icon: string }) {
  return (
    <div className="stat-bar">
      <span className="sb-label">{icon} {label}</span>
      <span className="sb-track"><span style={{ width: `${v}%` }} className={v < 35 ? "low" : v > 70 ? "high" : ""} /></span>
      <span className="sb-v">{Math.round(v)}</span>
    </div>
  );
}

function Hub({ s, save }: { s: CareerState; save: (s: CareerState | null) => void }) {
  const [confirm, setConfirm] = useState<"" | "reset" | "sim">("");
  const [wonToday, setWonToday] = useState(false);
  useEffect(() => { const r = loadProfile().results[dateKey()] ?? {}; setWonToday(Object.values(r).some((p) => (p ?? 0) > 0)); }, []);
  const today = dateKey();
  const canBonus = wonToday && s.bonusDay !== today && s.phase !== "retired";
  const team = E.myTeam(s);
  const [c1] = clubColors(s.club);
  const r = E.role(s);
  const lg = E.leagueOfState(s);
  const t = E.talentOf(s);
  const inSeason = s.phase === "event" || s.phase === "match" || s.phase === "national";
  const next = inSeason && s.pendingEvent !== "national-call" ? E.nextFixture(s.national && s.phase !== "national" ? { ...s, phase: "national" } : s) : null;
  const myTable = s.tables.find((x) => x.rows[s.club] && x.played > 0 && x.played < x.rounds.length) ?? s.tables.filter((x) => x.rows[s.club] && x.played > 0).slice(-1)[0];

  return (
    <div className="career">
      <PlayerCard s={s} />
      {s.phase !== "retired" && <PaceSwitch s={s} save={save} />}
      {s.phase !== "match" && s.phase !== "national" && s.phase !== "retired" && <DorsalChange s={s} save={save} />}

      {canBonus && (
        <button className="bonus" onClick={() => { play("hit"); save({ ...E.applyEffect(s, { ovr: 1, form: 5, text: "Entrenamiento especial desbloqueado por tus retos de hoy: +1 de nivel." }), bonusDay: today }); }}>
          ⚡ <b>Entrenamiento especial</b> · desbloqueado por ganar un reto diario hoy (+1 nivel)
        </button>
      )}

      {next && (
        <div className="next-fx">
          <span className="comp-ico"><GameIcon id={`comp-${next.fx.kind}`} size={16} /></span> Próximo: <b>{next.fx.comp}</b> · {next.fx.stage}
          {next.fx.rival && <> · vs <Crest club={next.fx.rival} size={16} /> <b>{clubName(next.fx.rival)}</b></>}
          {next.fx.rival && isDerby(team, next.fx.rival) && <span className="derby-tag">CLÁSICO</span>}
        </div>
      )}

      <div key={s.post ? "post" : `${s.phase}-${s.season}-${s.idx}-${s.national?.idx ?? ""}`} className="screen-in">
      {s.post ? <PostMatchView s={s} save={save} /> : <>
      {s.phase === "event" && <EventStep s={s} save={save} />}
      {(s.phase === "match" || s.phase === "national") && <MatchStep key={`${s.season}-${s.idx}-${s.national?.idx ?? ""}`} s={s} save={save} />}
      {s.phase === "season-end" && <SeasonEnd s={s} save={save} />}
      {s.phase === "retired" && <Retired s={s} save={save} />}
      </>}
      </div>

      {inSeason && (
        <div className="row" style={{ marginTop: 10 }}>
          {confirm === "sim" ? (
            <>
              <span className="small">¿Simular {s.national ? "el resto del torneo" : "el resto de la temporada"} sin jugar?</span>
              <button className="btn btn-primary" onClick={() => { play("whistle"); setConfirm(""); save(E.simulateRest(s, R)); }}>Sí, simular</button>
              <button className="btn btn-ghost" onClick={() => setConfirm("")}>Cancelar</button>
            </>
          ) : (
            <button className="btn btn-ghost" onClick={() => setConfirm("sim")}>⏩ Simular {s.national ? "torneo" : "temporada"}</button>
          )}
        </div>
      )}

      {myTable && s.phase !== "retired" && (
        <details className="history">
          <summary>Tabla · {myTable.name}</summary>
          <TableView table={myTable} me={s.club} />
        </details>
      )}
      {s.fixtures.some((f) => f.result) && s.phase !== "season-end" && (
        <details className="history">
          <summary>Partidos de la temporada ({s.fixtures.filter((f) => f.result).length})</summary>
          <ul className="fx-list">{s.fixtures.filter((f) => f.result).slice().reverse().map((f) => <FxRow key={f.id} f={f} />)}</ul>
        </details>
      )}
      <Timeline s={s} />
      <Link className="link-btn" href="/vitrina" style={{ display: "inline-block", marginTop: 10 }}>Ver todos los logros posibles</Link>
      {(s.trophies.length > 0 || s.awards.length > 0) && (
        <details className="history">
          <summary>Vitrina ({s.trophies.length} títulos · {s.awards.length} premios)</summary>
          <Showcase s={s} />
        </details>
      )}

      {s.phase !== "retired" && (
        <div className="row" style={{ marginTop: 14 }}>
          {confirm === "reset" ? (
            <>
              <span className="small">¿Borrar esta carrera y empezar otra?</span>
              <button className="btn" style={{ borderColor: "var(--danger)", color: "var(--danger)" }} onClick={() => save(null)}>Sí, borrar</button>
              <button className="btn btn-ghost" onClick={() => setConfirm("")}>Cancelar</button>
            </>
          ) : (
            <button className="btn btn-ghost small" style={{ color: "var(--muted)" }} onClick={() => setConfirm("reset")}>Empezar otra carrera</button>
          )}
        </div>
      )}
    </div>
  );
}

function TableView({ table, me }: { table: E.Table; me: string }) {
  const rows = E.standings(table);
  const pos = rows.findIndex(([c]) => c === me);
  const shown = rows.filter((_, i) => i < 6 || Math.abs(i - pos) <= 1);
  return (
    <div className="table-scroll">
      <table className="table mini">
        <thead><tr><th>#</th><th className="name">Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead>
        <tbody>
          {shown.map(([c, r]) => {
            const i = rows.findIndex(([x]) => x === c);
            return <tr key={c} className={c === me ? "me" : ""}><td>{i + 1}</td><td className="name"><Crest club={c} size={16} /> {clubName(c)}</td><td>{r.pj}</td><td>{r.gf - r.ga}</td><td className="total">{r.pts}</td></tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

function Showcase({ s }: { s: CareerState }) {
  const groups = new Map<string, number>();
  [...s.trophies, ...s.awards].forEach((t) => {
    const k = t.replace(/ \d{4}( \(.*\))?$/, "").replace(/ con .*$/, "").replace(/^(Ascenso a .*?) \d{4}.*$/, "$1");
    groups.set(k, (groups.get(k) ?? 0) + 1);
  });
  const all = [...s.trophies, ...s.awards];
  return (
    <div className="showcase">
      {[...groups.entries()].map(([k, n]) => {
        const sample = all.find((t) => t.startsWith(k))!;
        return (
          <div key={k} className="show-item" title={all.filter((t) => t.startsWith(k)).join("\n")}>
            <TrophyIcon name={sample} size={42} />
            <span className="show-n">{n > 1 ? `×${n}` : ""}</span>
            <span className="show-name">{k}</span>
          </div>
        );
      })}
    </div>
  );
}

function FxRow({ f }: { f: Fixture }) {
  const r = f.result!;
  const won = r.gf > r.ga || (!!r.pens && r.pens[0] > r.pens[1]);
  const draw = r.gf === r.ga && !r.pens;
  return (
    <li className={`fx ${won ? "w" : draw ? "d" : "l"} ${r.key ? "" : "sim"}`}>
      <span className="fx-comp"><GameIcon id={`comp-${f.kind}`} size={14} /> {f.stage}</span>
      <span className="fx-rival"><Crest club={f.rival} size={16} /> {clubName(f.rival)}</span>
      <span className="fx-score">{r.gf}-{r.ga}{r.pens ? ` (${r.pens[0]}-${r.pens[1]})` : ""}</span>
      <span className="fx-rating">{r.played ? (r.goals ? "⚽".repeat(Math.min(r.goals, 3)) : r.rating) : "—"}</span>
    </li>
  );
}

/* ================= Evento ================= */

function EffectChips({ e }: { e: Effect }) {
  const up = (v?: number) => (v ? (v > 0 ? "up" : "down") : "");
  return (
    <div className="effect-chips">
      {e.ovr ? <span className={`ef ${up(e.ovr)}`}>Nivel {e.ovr > 0 ? "+" : ""}{e.ovr}</span> : null}
      {e.form ? <span className={`ef ${up(e.form)}`}>Forma {e.form > 0 ? "▲" : "▼"}</span> : null}
      {e.confidence ? <span className={`ef ${up(e.confidence)}`}>Confianza {e.confidence > 0 ? "▲" : "▼"}</span> : null}
      {e.fame ? <span className={`ef ${up(e.fame)}`}>Fama {e.fame > 0 ? "▲" : "▼"}</span> : null}
      {e.money ? <span className={`ef ${up(e.money)}`}><Ico id="dinero" />{e.money > 0 ? "+" : ""}{e.money} mil</span> : null}
      {e.salary ? <span className={`ef ${e.salary >= 1 ? "up" : "down"}`}>Sueldo {e.salary >= 1 ? "▲" : "▼"}</span> : null}
      {e.number ? <span className="ef up"><Ico id="dorsal" />Nuevo dorsal</span> : null}
      {e.boost ? <span className="ef up"><Ico id="rayo" />Jugada extra en el próximo partido</span> : null}
      {e.injury ? <span className="ef down"><Ico id="lesion" />{plural(e.injury, "fecha", "fechas")} afuera</span> : null}
      {e.suspension ? <span className="ef down"><Ico id="roja" />{plural(e.suspension, "fecha", "fechas")} de suspensión</span> : null}
    </div>
  );
}

function AutoLog({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  const goals = lines.reduce((a, l) => a + (l.split("|")[4]?.length ?? 0) / 2, 0);
  const w = lines.filter((l) => l.startsWith("G")).length, d = lines.filter((l) => l.startsWith("E")).length, p = lines.filter((l) => l.startsWith("P")).length;
  return (
    <details className="autolog" open={lines.length <= 4}>
      <summary>Mientras tanto: {lines.length} partidos simulados · {w}G {d}E {p}P{goals ? ` · ${Math.round(goals)} gol${Math.round(goals) === 1 ? "" : "es"} tuyos` : ""}</summary>
      <ul>
        {lines.map((l, i) => {
          const [res, comp, rival, score, mine] = l.split("|");
          return <li key={i} className={`al-${res}`}><span>{comp}</span><span><Crest club={rival} size={14} /> {clubName(rival)}</span><b>{score}</b><span>{mine}</span></li>;
        })}
      </ul>
    </details>
  );
}

function EventStep({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const [effect, setEffect] = useState<Effect | null>(null);
  const [next, setNext] = useState<CareerState | null>(null);
  const go = (n: CareerState) => { play("kick"); save(E.afterEvent(n, s.pendingEvent)); };
  const log = <AutoLog lines={s.autoLog} />;
  if (s.pendingEvent === "debut") {
    return (<>{log}<section className="event card"><div className="event-icon">🏟️</div><h2>¡Te citaron!</h2><p>El DT de {s.club} te incluye en la lista para la primera fecha. Tu familia ya sacó entradas.</p><button className="btn btn-primary big-cta" onClick={() => go(s)}>Ir al partido →</button></section></>);
  }
  if (s.pendingEvent === "national-call" && s.national) {
    return (<>{log}<section className="event card national"><div className="event-icon">{NATIONS[s.nationality]?.flag}</div><h2>¡Convocado para la {s.national.name}!</h2><p>El DT de {NATIONS[s.nationality]?.name} te incluyó en la lista. Vas a defender la camiseta de tu país.</p><button className="btn btn-primary big-cta" onClick={() => go(s)}>Viajar con la selección ✈️</button></section></>);
  }
  if (s.pendingEvent === "clubwc-call" && s.national) {
    return (<>{log}<section className="event card national"><div className="event-icon">🌐</div><h2>¡{s.club} juega el {s.national.name}!</h2><p>Los mejores clubes del planeta, un solo trofeo. Fase de grupos y eliminación directa hasta la final.</p><button className="btn btn-primary big-cta" onClick={() => go(s)}>Viajar al Mundial de Clubes ✈️</button></section></>);
  }
  const ev = eventById(s.pendingEvent ?? "") ?? eventById("asado")!;
  if (effect && next) {
    return (<>{log}<section className="event card"><div className="event-icon">{ev.icon}</div><h2>{ev.title}</h2><p className="effect-text">{effect.text}</p><EffectChips e={effect} /><button className="btn btn-primary big-cta" onClick={() => go(next)}>Ir al partido →</button></section></>);
  }
  return (
    <>
      {log}
      <section className="event card">
        <div className="event-icon">{ev.icon}</div>
        <h2>{ev.title}</h2>
        <p>{ev.body(s)}</p>
        <div className="choices">{ev.choices.map((c, i) => <button key={i} className="btn choice" onClick={() => { play("click"); const e = resolveChoice(c, s, R); setEffect(e); setNext(E.addChoice(E.applyEffect(s, e), c.tag, ev.choices.map((x) => x.tag))); }}>{c.label}</button>)}</div>
      </section>
    </>
  );
}

/* ================= Partido en vivo ================= */

function MatchStep({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const nx = useMemo(() => E.nextFixture(s), [s]);
  const fx = nx?.fx;
  const team = E.myTeam(s);
  const rival = fx?.rival ?? "";
  // El partido queda guardado en la partida apenas se arma: si salís y volvés, es el mismo (titular, jugadas, avance).
  const mkey = `${s.season}-${s.idx}-${s.national?.idx ?? ""}-${s.phase}`;
  const saved0 = s.prematch?.key === mkey ? s.prematch : null;
  const [started] = useState(() => saved0?.started ?? R() < E.startChance(s));
  const [plan, setPlan] = useState(() => saved0?.plan ?? E.prepareMatch(s, rival, E.planMoments(s, started, R), R, started));
  // Jugada extra comprada con reputación (una por partido).
  const [extraBought, setExtraBought] = useState(!!saved0?.extra);
  const [balance, setBalance] = useState(0);
  useEffect(() => setBalance(repBalance()), []);
  const buyExtra = () => {
    if (extraBought || !spendRep(EXTRA_PLAY_COST)) return;
    const k = E.planMoments({ ...s, boost: 0 }, true, R)[0] ?? plan.kinds[0] ?? "finish";
    const np = E.prepareMatch(s, rival, [...plan.kinds, k], R, started);
    setPlan(np);
    setExtraBought(true); setBalance(repBalance()); play("hit");
    save({ ...s, prematch: { key: mkey, started, plan: np, feed, extra: true, moments: [], effects: [] } });
  };
  // Pelotas paradas que patean otros: se cuentan en el relato. Si simulás, el partido es otro y no se muestran.
  const [feed] = useState(() => saved0?.feed ?? E.setPieceFeed(s, plan, rival, R));
  const [showFeed, setShowFeed] = useState(true);
  const [phase, setPhase] = useState<"pre" | "play" | "burst" | "pens" | "post">(saved0?.pendingRes ? "pens" : saved0?.moments.length ? "play" : "pre");
  const [moments, setMoments] = useState<Moment[]>(saved0?.moments ?? []);
  const [effects, setEffects] = useState<E.Effect3[]>(saved0?.effects ?? []);
  const [res, setRes] = useState<MatchResult | null>(saved0?.pendingRes ?? null);
  // Guardar el partido armado la primera vez (así no se vuelve a sortear titular ni jugadas).
  useEffect(() => { if (!saved0 && fx) save({ ...s, prematch: { key: mkey, started, plan, feed, moments: [], effects: [] } }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [confetti, setConfetti] = useState(0);
  const shots = useRef<E.ShotRecord[]>([]);
  if (!nx || !fx) return null;
  const colors = clubColors(team);
  const agg = E.aggregateBefore(s, fx);
  const derby = isDerby(team, rival);
  const absent = s.injury > 0 || s.suspension > 0;
  const d = E.difficulty(s, rival);

  const finishMatch = (r: MatchResult) => {
    if (E.needsPens(s, fx, r) && !r.pens) {
      setRes(r); setPhase("pens");
      save({ ...s, prematch: { key: mkey, started, plan, feed, extra: extraBought, moments, effects, pendingRes: r } });
      return;
    }
    const base = { ...s, prematch: undefined, lastKinds: plan.kinds };
    const n = E.recordShots(E.applyResult(base, nx.idx, r, R), shots.current);
    const tot: [number, number] | null = agg ? [agg[0] + r.gf, agg[1] + r.ga] : null;
    const won = r.gf > r.ga || (!!r.pens && r.pens[0] > r.pens[1]) || (!!tot && tot[0] > tot[1] && fx.leg === 2);
    if (won) play("win"); else if (r.gf < r.ga) play("lose"); else play("flip");
    // El resultado se guarda YA; la pantalla del resultado sale de lo guardado (aunque salgas y vuelvas).
    const fresh = n.log.slice(0, Math.max(0, n.log.indexOf(s.log[0])));
    save({ ...n, post: {
      fx, team, rival, res: r, agg,
      comments: matchComments(s, fx, r, tot),
      log: showFeed && moments.length ? liveLog(s, plan, feed, moments, effects, team, rival, 95) : [],
      feed: showFeed && !moments.length ? feed : [],
      trophy: n.trophies.slice(s.trophies.length)[0],
      injury: fresh.find((l) => l.startsWith("🩹")), role: E.role(s), age: s.age,
    } });
  };
  const onMoment = (ok: boolean, shot?: E.ShotRecord) => {
    if (shot) shots.current.push(shot);
    const k = plan.kinds[moments.length] as MomentKind;
    const e = E.momentEffect(s, k, ok, R);
    const ms = [...moments, { kind: k, ok }];
    const es = [...effects, e];
    setMoments(ms); setEffects(es);
    if (ms.length < plan.kinds.length) save({ ...s, prematch: { key: mkey, started, plan, feed, extra: extraBought, moments: ms, effects: es } });
    setPhase("burst");
    if (e.us) { play("win"); setConfetti((x) => x + 1); } else if (e.them) play("lose");
    setTimeout(() => {
      if (ms.length >= plan.kinds.length) finishMatch(E.resolveMatch(s, plan, es, ms, started));
      else setPhase("play");
    }, 1700);
  };

  const i = Math.min(moments.length, Math.max(0, plan.kinds.length - 1));
  const [us, them] = phase === "post" && res ? [res.gf, res.ga] : E.scoreAt(plan, effects, phase === "burst" ? moments.length : i);
  const minuteNow = phase === "pre" ? 0 : phase === "post" ? 90 : plan.minutes[phase === "burst" ? moments.length - 1 : i];

  const header = (
    <>
      <p className="comp-badge"><span className="comp-ico"><GameIcon id={`comp-${fx.kind}`} size={16} /></span> {fx.comp} · {fx.stage}</p>
      {derby && <p className="derby-banner">CLÁSICO</p>}
      <div className="scoreboard live" style={{ "--b1": colors[0], "--b2": colors[1] } as React.CSSProperties}>
        <div className="sb-team"><Crest club={team} size={50} /><span>{clubName(team)}</span></div>
        <div className="sb-center">
          {phase === "pre" ? <div className="sb-vs">VS</div> : <div className="sb-score">{us} <span>-</span> {them}</div>}
          {phase !== "pre" && phase !== "post" && <div className="sb-min"><Ico id="reloj" />{minuteNow > 90 ? `90+${minuteNow - 90}` : minuteNow}&apos;</div>}
          {agg && <div className="sb-agg">Ida: {agg[0]}-{agg[1]}</div>}
        </div>
        <div className="sb-team"><Crest club={rival} size={50} /><span>{clubName(rival)}</span></div>
      </div>
    </>
  );

  if (phase === "pens" && res) {
    const isGk = E.role(s) === "ARQ";
    const p = { d, bonus: E.signatureBonus(s, isGk ? "penalty-save" : "penalty"), foot: s.foot, shots: s.shots, fame: s.fame, team, rival };
    const done = (ok: boolean, shot?: E.ShotRecord) => { if (shot) shots.current.push(shot); finishMatch({ ...res, pens: E.shootout(s, ok, R) }); };
    return (
      <section key="pens" className="match card screen-in">
        {header}
        <p className="match-note">{agg ? "¡Global empatado!" : "¡Empate!"} Se define por penales.</p>
        {!res.played ? <button className="btn btn-primary big-cta" onClick={() => done(R() < 0.5)}>Ver la tanda desde afuera</button>
          : isGk ? <PenaltySave {...p} onDone={done} title="Tanda de penales: atajá el primero" />
          : <PenaltyShoot {...p} onDone={done} title="Tanda de penales: pateás el primero" />}
      </section>
    );
  }

  if (absent) {
    return (
      <section key="absent" className="match card screen-in">
        {header}
        <h2>{s.injury > 0 ? "🩹 Estás lesionado" : "🟥 Estás suspendido"}</h2>
        <p>{s.injury > 0 ? `Te quedan ${plural(s.injury, "fecha", "fechas")} de recuperación.` : `Te quedan ${plural(s.suspension, "fecha", "fechas")} de suspensión.`}</p>
        <button className="btn btn-primary big-cta" onClick={() => { setShowFeed(false); finishMatch(E.simQuick(s, rival, R, "absent")); }}>Ver el partido desde la tribuna →</button>
      </section>
    );
  }

  if (phase === "pre") {
    return (
      <section key="pre" className="match card screen-in">
        {header}
        <p className="muted small" style={{ margin: 0 }}>Fuerza {Math.round(strengthOf(team))} vs {Math.round(strengthOf(rival))}{fx.knockout ? (fx.leg === 1 ? " · Partido de ida" : " · Eliminación: si empatan, penales") : ""}</p>
        <p className={`starter ${started ? "yes" : "no"}`}><Ico id={started ? "titular" : "banco"} size={18} />{started ? `Titular · ${plan.kinds.length} jugadas` : plan.kinds.length ? `Suplente · entrás en el 2º tiempo · ${plan.kinds.length === 1 ? "1 jugada" : `${plan.kinds.length} jugadas`}` : "Suplente · capaz no entrás"}</p>
        {!extraBought ? (
          <button className="btn extra-play" disabled={balance < EXTRA_PLAY_COST} onClick={buyExtra}>
            <Ico id="rayo" size={18} /><span><b>Jugada extra en este partido</b><small>{balance < EXTRA_PLAY_COST ? `Te faltan ${EXTRA_PLAY_COST - balance} de reputación` : "Una jugada más para vos, seas titular o suplente"}</small></span><span className="extra-cost">★ {EXTRA_PLAY_COST}</span>
          </button>
        ) : <p className="notice">Jugada extra lista: vas a tener {plan.kinds.length} {plan.kinds.length === 1 ? "jugada" : "jugadas"}.</p>}
        {plan.kinds.length > 0 ? (
          <>
            <button className="btn btn-primary big-cta" onClick={() => { play("whistle"); setTimeout(() => setPhase("play"), 50); }}>¡Que ruede la pelota!</button>
            <button className="btn btn-ghost" style={{ width: "100%", marginTop: 6 }} onClick={() => { setShowFeed(false); finishMatch(E.simQuick(s, rival, R, "simulate")); }}>Simular partido</button>
          </>
        ) : (
          <button className="btn btn-primary big-cta" onClick={() => finishMatch(E.resolveMatch(s, plan, [], [], false))}>Ver el partido desde el banco →</button>
        )}
      </section>
    );
  }

  const kind = plan.kinds[i] as MomentKind;
  const defensive = ["tackle", "intercept", "save", "penalty-save", "freekick-save"].includes(kind) || ((kind === "trivia" || kind === "ttt") && (E.role(s) === "ARQ" || E.role(s) === "DEF"));
  const [sa, sb] = E.scoreAt(plan, effects, i);
  const sit = situation(fx, plan.minutes[i], sa, sb, agg, defensive, derby);
  return (
    <section key={`m${i}-${phase}`} className="match card live-card screen-in">
      {header}
      {phase === "burst" && effects.length ? (
        <Burst kind={moments[moments.length - 1].kind} ok={moments[moments.length - 1].ok} effect={effects[effects.length - 1]} colors={colors} />
      ) : (
        <>
          <div className={`situation ${plan.minutes[i] >= 85 ? "late" : ""}`}>
            <div className="sit-top"><span className="sit-min">{sit.minute}</span>{sit.tags.map((t) => <span key={t} className="sit-tag">{t}</span>)}</div>
            <p className="sit-head">{sit.headline}</p>
          </div>
          <div className="moment-progress">
            {plan.kinds.map((_, k) => <span key={k} className={k < moments.length ? (moments[k].ok ? "ok" : "bad") : k === moments.length ? "cur" : ""} />)}
            <span className="muted small">Jugada {i + 1}/{plan.kinds.length}</span>
          </div>
          <MomentRunner key={i} kind={kind} d={d} bonus={E.signatureBonus(s, kind)} foot={s.foot} shots={s.shots} fame={s.fame} team={team} rival={rival} onDone={onMoment} />
        </>
      )}
      <MinuteLog items={liveLog(s, plan, feed, moments, effects, team, rival, minuteNow - 1)} />
      <Confetti fire={confetti} colors={colors} />
    </section>
  );
}

/** Resultado del partido (ya aplicado y guardado). Queda en pantalla hasta tocar "Seguir", aunque salgas y vuelvas. */
function PostMatchView({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const p = s.post!;
  const { fx, team, rival, res, agg } = p;
  const colors = clubColors(team);
  const won = res.gf > res.ga || (!!res.pens && res.pens[0] > res.pens[1]);
  if (p.trophy && !p.lifted) return <TrophyLift club={team} trophy={p.trophy} onDone={() => save({ ...s, post: { ...p, lifted: true } })} />;
  return (
    <section className="match card">
      <Confetti fire={won ? 1 : 0} colors={colors} />
      <p className="comp-badge"><span className="comp-ico"><GameIcon id={`comp-${fx.kind}`} size={16} /></span> {fx.comp} · {fx.stage}</p>
      <div className="scoreboard live" style={{ "--b1": colors[0], "--b2": colors[1] } as React.CSSProperties}>
        <div className="sb-team"><Crest club={team} size={50} /><span>{clubName(team)}</span></div>
        <div className="sb-center">
          <div className="sb-score">{res.gf} <span>-</span> {res.ga}</div>
          {agg && <div className="sb-agg">Ida: {agg[0]}-{agg[1]}</div>}
        </div>
        <div className="sb-team"><Crest club={rival} size={50} /><span>{clubName(rival)}</span></div>
      </div>
      {res.pens && <p className="match-note">Penales: {res.pens[0]} - {res.pens[1]}</p>}
      {p.injury && <p className="match-note injury-note">{p.injury}{p.age >= 30 ? " Con los años, el cuerpo pide más cuidado." : ""}</p>}
      <p className="match-note">{won ? "¡Victoria!" : res.gf === res.ga && !res.pens ? "Empate" : "Derrota"} · {res.note}</p>
      <ul className="comments">{p.comments.map((c, k) => <li key={k} style={{ animationDelay: `${k * 120}ms` }}>{c}</li>)}</ul>
      {p.log.length > 0 && <MinuteLog items={p.log} title="Minuto a minuto" />}
      {p.feed.length > 0 && <Feed items={p.feed} title="Pelota parada" />}
      {res.timeline.length > 0 && (
        <div className="goals-line">{res.timeline.map((g, k) => <span key={k} className={g.us ? "us" : "them"}>{g.mine ? "⚽" : g.us ? "•" : "○"} {g.min}&apos;</span>)}</div>
      )}
      {res.played && (
        <div className="reward">
          <div><b>{res.rating}</b><small>tu nota</small></div>
          {p.role === "ARQ" ? <div><b>{res.saves}</b><small>penales atajados</small></div> : <div><b>{res.goals}</b><small>{res.goals === 1 ? "gol" : "goles"}</small></div>}
          <div><b>{res.assists}</b><small>{res.assists === 1 ? "asistencia" : "asistencias"}</small></div>
        </div>
      )}
      <button className="btn btn-primary big-cta" onClick={() => { play("click"); save({ ...s, post: undefined }); }}>
        {s.phase === "season-end" || s.phase === "retired" ? "Ver cierre de temporada →" : "Seguir →"}
      </button>
    </section>
  );
}

/** Relato minuto a minuto del partido (modo jugador): goles, tus jugadas y las pelotas paradas, hasta `upTo`. */
function liveLog(s: CareerState, plan: E.LivePlan, feed: E.FeedItem[], moments: Moment[], effects: E.Effect3[], team: string, rival: string, upTo: number): E.FeedItem[] {
  const out: E.FeedItem[] = [];
  const feedGoal = (min: number, us: boolean) => feed.some((f) => f.goal && f.min === min && f.us === us);
  plan.baseFor.forEach((m, k) => { if (m <= upTo && !feedGoal(m, true)) out.push({ min: m, us: true, kind: "corner", goal: true, text: `¡Gol de ${clubName(team)}! ${mate(s, k + 1)} la empuja adentro.` }); });
  plan.baseAgainst.forEach((m) => { if (m <= upTo && !feedGoal(m, false)) out.push({ min: m, us: false, kind: "corner", goal: true, text: `Gol de ${clubName(rival)}.` }); });
  feed.forEach((f) => { if (f.min <= upTo) out.push(f); });
  moments.forEach((mo, k) => {
    const e = effects[k], m = plan.minutes[k], L = MOMENT_LOOK[mo.kind]?.label ?? "Jugada";
    const text = e?.goal ? "¡GOL TUYO!" : e?.assist ? "¡Asistencia tuya para el gol!" : e?.save ? "¡Atajada tuya!" : e?.them ? `${L}: no salió y terminó en gol rival.` : mo.ok ? `${L}: bien resuelta.` : `${L}: no salió.`;
    out.push({ min: m, us: mo.ok, kind: "corner", goal: !!(e?.goal || e?.assist), text });
  });
  return out.sort((a, b) => b.min - a.min);
}

/** Lista "minuto a minuto" (la más nueva arriba), igual que en el Modo DT. */
function MinuteLog({ items, title }: { items: E.FeedItem[]; title?: string }) {
  if (!items.length) return null;
  return (
    <div className="minlog">
      {title && <p className="feed-title">{title}</p>}
      <ul className="dt-feed">
        {items.map((f, k) => <li key={`${f.min}-${k}`} className={`dt-ev ${f.goal ? "ev-goal" : ""} ${f.us ? "us" : "them"}`}><span className="dt-ev-min">{f.min}&apos;</span>{f.text}</li>)}
      </ul>
    </div>
  );
}

/** Relato de las pelotas paradas que patearon otros. */
function Feed({ items, title = "Lo que pasó", mini }: { items: E.FeedItem[]; title?: string; mini?: boolean }) {
  if (!items.length) return null;
  return (
    <div className={`feed ${mini ? "mini" : ""}`}>
      {!mini && <p className="feed-title">{title}</p>}
      <ul>
        {items.map((f, k) => (
          <li key={k} className={`${f.us ? "us" : "them"} ${f.goal ? "goal" : ""}`}><b>{f.min}&apos;</b> {f.text}</li>
        ))}
      </ul>
    </div>
  );
}

/** Express (solo partidos clave) o Completo (todos los partidos). Se cambia cuando quieras. */
function PaceSwitch({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const full = !!s.playAll;
  const set = (v: boolean) => { if (v === full) return; play("click"); save({ ...s, playAll: v || undefined }); };
  return (
    <div className="pace">
      <div className="seg pace-seg">
        <button className={!full ? "on" : ""} onClick={() => set(false)}>Express</button>
        <button className={full ? "on" : ""} onClick={() => set(true)}>Completo</button>
      </div>
      <span className="muted small">{full ? "Jugás todos los partidos." : "Jugás los partidos importantes; el resto se simula."} Podés cambiarlo cuando quieras.</span>
    </div>
  );
}

const DORSAL_COST = 10;
/** Jugada extra comprada antes de un partido (más adelante, también mirando un anuncio). */
const EXTRA_PLAY_COST = 10;
/** Cambiar el dorsal pagando reputación (cuando quieras, fuera de los partidos). */
function DorsalChange({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const [open, setOpen] = useState(false);
  const [num, setNum] = useState(s.number);
  const [balance, setBalance] = useState(0);
  useEffect(() => setBalance(repBalance()), [open]);
  if (!open) return <button className="btn btn-ghost small dorsal-btn" onClick={() => { play("click"); setNum(s.number); setOpen(true); }}>Cambiar dorsal · ★ {DORSAL_COST}</button>;
  const step = (d: number) => setNum((n) => ((n - 1 + d + 99) % 99) + 1);
  return (
    <div className="card dorsal-pick">
      <b>Elegí tu nuevo número</b>
      <div className="dorsal-row">
        <button className="btn" aria-label="Bajar dorsal" onClick={() => step(-1)}>−</button>
        <Kit club={s.club} label={num} size={64} />
        <button className="btn" aria-label="Subir dorsal" onClick={() => step(1)}>+</button>
      </div>
      {balance < DORSAL_COST && <span className="muted small">Te faltan {DORSAL_COST - balance} de reputación.</span>}
      <div className="row">
        <button className="btn btn-primary" disabled={num === s.number || balance < DORSAL_COST}
          onClick={() => { if (!spendRep(DORSAL_COST)) return; play("win"); setOpen(false); save({ ...s, number: num, log: [`🔢 Cambiaste a la ${num}.`, ...s.log].slice(0, 50) }); }}>
          Usar la {num} · ★ {DORSAL_COST}
        </button>
        <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </div>
  );
}

/** Representante: por reputación, consigue una oferta de un club mejor que las demás (una por temporada). */
function AgentButton({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const [balance, setBalance] = useState(0);
  const [cand] = useState(() => E.agentOffer(s, R));
  useEffect(() => setBalance(repBalance()), []);
  // Si firmaste con un representante en un evento, te hace precio.
  const cost = s.agent ? AGENT_COST_SIGNED : AGENT_COST;
  if ((s.offers ?? []).some((o) => o.tag === "agente")) return null;
  if (!cand) return <p className="muted small agent-note">Tu representante no encontró clubes mejores interesados esta temporada.</p>;
  if (balance < cost) return <p className="muted small agent-note">Tu representante puede conseguirte un club mejor por ★ {cost}. Te faltan {cost - balance}.</p>;
  return (
    <button className="btn agent-btn" onClick={() => { if (!spendRep(cost)) return; play("win"); save({ ...s, offers: [cand, ...(s.offers ?? [])] }); }}>
      {s.agent && <span className="agent-sale">−{AGENT_COST - cost}</span>}
      <span>Llamar a tu representante · {s.agent && <s className="old-price">{AGENT_COST}</s>} ★ {cost}</span>
      <small>{s.agent ? "Ya firmaste con él: te hace precio. " : ""}Te consigue una oferta de un club mejor que estos</small>
    </button>
  );
}

/* ================= Fin de temporada ================= */

const AGENT_COST = 60;
const AGENT_COST_SIGNED = 50;
const TAG: Record<string, string> = { agente: "Tu representante", arabia: "Oferta millonaria", vuelta: "Volver a casa", salto: "Salto de calidad", gigante: "Un gigante te quiere" };

function SeasonEnd({ s, save }: { s: CareerState; save: (s: CareerState) => void }) {
  const h = s.history[s.history.length - 1];
  const titles = h ? E.seasonTitlesOf(s, h) : [];
  const [confetti] = useState(titles.length || h?.awards.length ? 1 : 0);
  useEffect(() => { if (h?.titles.length || h?.awards.length) play("win"); }, [h?.titles.length, h?.awards.length]);
  const natNews = s.log.find((l) => l.startsWith("🎽") || l.startsWith("📺") || l.includes("CAMPEÓN de la") || l.includes("quedó afuera de la"));
  const bo = s.log.find((l) => l.startsWith("🗳️"));
  const { place, size } = E.annualPlace(s);
  // Primero los festejos del año: la liga (si la ganaste) y las galas de premios. Se ven una sola vez.
  const [step, setStep] = useState(0);
  const gala = s.gala && h && s.gala.year === h.year && !s.gala.seen ? s.gala : null;
  const leagueTitle = titles.find((t) => (t.startsWith(h?.league ?? "-") || E.leagueOfState(s).format.tournaments.some((n) => !n && t.startsWith(h?.league ?? "-"))) && !t.startsWith("Ascenso"));
  const steps: React.ReactNode[] = [];
  if (gala) {
    if (leagueTitle) steps.push(<TrophyLift key="l" club={h!.club} trophy={leagueTitle} onDone={() => setStep((x) => x + 1)} />);
    if (gala.golden) steps.push(<Gala key="g" year={gala.year} kind="golden" rank={gala.golden.rank} name={s.name} club={s.club} onDone={() => setStep((x) => x + 1)} />);
    if (gala.ballon) steps.push(<Gala key="b" year={gala.year} kind="ballon" rank={gala.ballon.rank} name={s.name} club={s.club} onDone={() => setStep((x) => x + 1)} />);
  }
  useEffect(() => { if (gala && step >= steps.length) save({ ...s, gala: { ...gala, seen: true } }); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  if (gala && step < steps.length) return <>{steps[step]}</>;
  return (
    <>
      <AutoLog lines={s.autoLog} />
      <section className="event card">
        <Confetti fire={confetti} colors={clubColors(s.club)} />
        <div className="event-icon">{titles.length ? "🏆" : "📊"}</div>
        <h2>Fin de la temporada {h?.year}</h2>
        {[...titles, ...(h?.awards ?? [])].length > 0 && (
          <div className="season-trophies">{[...titles, ...(h?.awards ?? [])].map((t) => <div key={t} className="st-item"><TrophyIcon name={t} size={48} /><span>{t}</span></div>)}</div>
        )}
        <div className="season-sum">
          <div><span><Ico id="comp-league" />{h?.league} (tabla anual)</span><b>{place}º de {size}</b></div>
          <div><span><Ico id="comp-cup" />Copa</span><b>{h?.cup}</b></div>
          {h?.intl && <div><span><Ico id="comp-intl" />Internacional</span><b>{h.intl.split(": ")[1]}</b></div>}
        </div>
        <div className="reward">
          <div><b>{h?.pj}</b><small>partidos</small></div>
          <div><b>{E.role(s) === "ARQ" || E.role(s) === "DEF" ? h?.cleanSheets : h?.goals}</b><small>{E.role(s) === "ARQ" || E.role(s) === "DEF" ? "vallas invictas" : "goles"}</small></div>
          <div><b>{h?.avg}</b><small>nota media</small></div>
        </div>
        {natNews && <p className="notice">{natNews}</p>}
        {bo && <p className="notice">{bo}</p>}
        {s.nextIntl && <p className="notice">¡Clasificaron a la {s.nextIntl}!</p>}
        <p>Cumpliste {s.age} años. Tu nivel ahora es <b>{s.ovr}</b>.</p>
        <h3 className="offers-title">Ofertas para la próxima temporada</h3>
        <div className="offers">
          <button className="offer on" onClick={() => { play("click"); save(E.startNextSeason(s, null, R)); }}>
            <span className="offer-kicker">Quedarse en</span><span className="offer-name">{clubName(s.club)}</span><Crest club={s.club} size={64} />
            <span className="offer-meta">{LEAGUES[E.leagueOfState(s).id]?.name} · {s.nextIntl ? `Jugás ${s.nextIntl}` : "Más confianza del DT"}</span>
          </button>
          {(s.offers ?? []).map((o: Offer) => (
            <button key={o.club} className={`offer ${o.tag ? `tag-${o.tag}` : ""}`} onClick={() => { play("win"); save(E.startNextSeason(s, o, R)); }}>
              {o.tag && <span className="offer-tag">{TAG[o.tag]}</span>}
              <span className="offer-kicker">Fichar por</span>
              <span className="offer-name">{clubName(o.club)}</span>
              <Crest club={o.club} size={64} />
              <span className="offer-meta">{LEAGUES[clubInfo(o.club).league].name} · {NATIONS[LEAGUES[clubInfo(o.club).league].country]?.flag ?? ""} {LEAGUES[clubInfo(o.club).league].country}</span>
              <span className="offer-salary">{o.salary >= 1000 ? `${(o.salary / 1000).toFixed(1)} M` : `${o.salary} mil`} USD por partido</span>
            </button>
          ))}
        </div>
        <AgentButton s={s} save={save} />
        {s.age >= 30 && <button className="btn btn-ghost" style={{ marginTop: 10 }} onClick={() => { play("lose"); save({ ...s, phase: "retired" }); }}>Colgar los botines 👟</button>}
      </section>
    </>
  );
}

function Retired({ s, save }: { s: CareerState; save: (s: CareerState | null) => void }) {
  // Antes del recorrido final: el partido despedida (se puede saltear).
  if (s.farewell === undefined) {
    return (
      <Farewell s={s}
        onSkip={() => save({ ...s, farewell: null })}
        onDone={(r) => {
          const h = s.history[s.history.length - 1];
          const line = `Partido despedida: ${clubName(r.team)} ${r.score[0]}-${r.score[1]} ${r.rival === "Estrellas del mundo" ? r.rival : clubName(r.rival)}${r.goals ? ` (${r.goals === 1 ? "1 gol tuyo" : `${r.goals} goles tuyos`})` : ""}`;
          save({ ...s, farewell: r, history: h ? [...s.history.slice(0, -1), { ...h, highlights: [...(h.highlights ?? []), line] }] : s.history });
        }} />
    );
  }
  return (
    <section className="retired">
      <div className="event-icon" style={{ textAlign: "center" }}>👟</div>
      <h2 className="j-big-title">Fin de una carrera</h2>
      <CareerJourney s={s} />
      <button className="btn btn-primary big-cta" onClick={() => save(null)}>Empezar una nueva carrera</button>
    </section>
  );
}

/** Carrera simulada completa para mostrar cómo se ve el final. */
export function demoCareer(): CareerState {
  const nats = ["ARG", "URU", "BRA", "ESP", "COL"];
  const pos = ["DC", "EXT", "MCO", "MC", "DFC", "ARQ"][Math.floor(R() * 6)];
  const nat = nats[Math.floor(R() * nats.length)];
  const talents: E.TalentId[] = ["talento", "crack", "crack", "fenomeno"];
  let s = E.newCareer({ name: "Juan Ejemplo", nick: "El Ejemplo", nationality: nat, position: pos, archetype: E.ARCHETYPES[E.ROLE_OF[pos]][0].id, foot: "zurdo", number: 10, age: 18, club: startingOffers(150, nat, R)[0], repBonus: 3, talent: talents[Math.floor(R() * talents.length)] }, R);
  for (let i = 0; i < 25 && s.phase !== "retired"; i++) {
    s = E.simulateRest(s, R);
    if (s.phase === "season-end") {
      const best = [...(s.offers ?? [])].sort((a, b) => clubInfo(b.club).strength - clubInfo(a.club).strength)[0];
      const pickOffer = best && clubInfo(best.club).strength > clubInfo(s.club).strength + 2 && R() < 0.75 ? best : null;
      s = s.age >= 35 && R() < 0.5 ? { ...s, phase: "retired" } : E.startNextSeason(s, pickOffer, R);
    }
  }
  return { ...s, phase: "retired" };
}
