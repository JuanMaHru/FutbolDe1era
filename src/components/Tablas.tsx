"use client";
import { Crest } from "./art/Crest";
import { Ico } from "./GameIcon";
import { useEffect, useMemo, useState } from "react";
import { read, write } from "@/lib/storage";
import { play } from "@/lib/sound";

/** Tablas y resultados reales (football-data.org vía /api/futbol). */
const COMPS: { code: string; name: string; flag: string }[] = [
  { code: "ARG", name: "Liga Profesional", flag: "🇦🇷" },
  { code: "PL", name: "Premier League", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { code: "PD", name: "LaLiga", flag: "🇪🇸" },
  { code: "SA", name: "Serie A", flag: "🇮🇹" },
  { code: "BL1", name: "Bundesliga", flag: "🇩🇪" },
  { code: "FL1", name: "Ligue 1", flag: "🇫🇷" },
  { code: "CL", name: "Champions League", flag: "🇪🇺" },
  { code: "CLI", name: "Copa Libertadores", flag: "🌎" },
  { code: "BSA", name: "Brasileirão", flag: "🇧🇷" },
  { code: "PPL", name: "Primeira Liga", flag: "🇵🇹" },
  { code: "DED", name: "Eredivisie", flag: "🇳🇱" },
  { code: "ELC", name: "Championship", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
];
type TeamT = { id: number; name: string; crest: string };
type Data = { comp: string; season: string; tables: { group: string; rows: { pos: number; team: TeamT; pj: number; g: number; e: number; p: number; gf: number; gc: number; pts: number }[] }[]; matches: { date: string; status: string; matchday: number | null; stage: string; home: TeamT; away: TeamT; hs: number | null; as: number | null }[] };
type Fav = { comp: string; id: number; name: string };

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "numeric" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const LIVE = new Set(["IN_PLAY", "PAUSED", "LIVE"]);

function Logo({ t, size = 20 }: { t: TeamT; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (!t.crest) return <Crest club={t.name} size={size} />;
  return t.crest ? <img src={t.crest} alt="" width={size} height={size} className="tb-crest" loading="lazy" referrerPolicy="no-referrer" /> : <span style={{ width: size }} />;
}

export function Tablas() {
  const [comp, setComp] = useState("ARG");
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fav, setFav] = useState<Fav | null>(null);
  useEffect(() => { const f = read<Fav | null>("tablas:fav", null); setFav(f); setComp(read<string>("tablas:comp", f?.comp ?? "ARG")); }, []);
  useEffect(() => {
    let alive = true;
    setData(null); setErr(null);
    fetch(comp === "ARG" ? "/api/argentina" : `/api/futbol?comp=${comp}`).then(async (r) => {
      const j = await r.json().catch(() => ({ error: "red" }));
      if (!alive) return;
      if (!r.ok || j.error) setErr(j.error ?? "red"); else setData(j);
    }).catch(() => alive && setErr("red"));
    return () => { alive = false; };
  }, [comp]);
  const pickComp = (c: string) => { play("click"); setComp(c); write("tablas:comp", c); };
  const toggleFav = (t: TeamT) => { const f = fav?.id === t.id ? null : { comp, id: t.id, name: t.name }; setFav(f); write("tablas:fav", f); play(f ? "hit" : "click"); };

  const { results, upcoming, live } = useMemo(() => {
    const m = data?.matches ?? [];
    return {
      live: m.filter((x) => LIVE.has(x.status)),
      results: m.filter((x) => x.status === "FINISHED").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12),
      upcoming: m.filter((x) => x.status === "TIMED" || x.status === "SCHEDULED").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12),
    };
  }, [data]);
  const isFav = (t: TeamT) => fav?.id === t.id;
  const favMatches = data && fav && fav.comp === comp ? data.matches.filter((x) => x.home.id === fav.id || x.away.id === fav.id) : [];

  const MatchRow = ({ m }: { m: Data["matches"][number] }) => (
    <li className={`tb-match ${isFav(m.home) || isFav(m.away) ? "fav" : ""} ${LIVE.has(m.status) ? "live" : ""}`}>
      <span className="tb-when">{LIVE.has(m.status) ? "En vivo" : m.status === "FINISHED" ? fmtDay(m.date) : `${fmtDay(m.date)} ${fmtTime(m.date)}`}</span>
      <span className="tb-side home"><span className="tb-tname">{m.home.name}</span><Logo t={m.home} /></span>
      <span className="tb-score">{m.hs !== null ? `${m.hs} - ${m.as}` : "vs"}</span>
      <span className="tb-side"><Logo t={m.away} /><span className="tb-tname">{m.away.name}</span></span>
    </li>
  );

  return (
    <div className="tablas">
      <div className="tb-comps">
        {COMPS.map((c) => <button key={c.code} className={`chip-btn ${comp === c.code ? "on" : ""}`} onClick={() => pickComp(c.code)}>{c.flag} {c.name}</button>)}
      </div>
      {err && (
        <div className="card muted">
          {err === "sin-clave" ? "Las tablas en vivo se activan cuando el sitio tiene configurada su clave de datos." : err === "limite" ? "Muchas consultas en este momento: probá en un minuto." : "No pudimos traer los datos ahora. Probá de nuevo en un rato."}
        </div>
      )}
      {!data && !err && <div className="card muted">Cargando tablas…</div>}
      {data && (
        <>
          {favMatches.length > 0 && (
            <section className="card tb-block">
              <h3>{fav!.name}</h3>
              <ul className="tb-list">{favMatches.map((m, i) => <MatchRow key={i} m={m} />)}</ul>
            </section>
          )}
          {live.length > 0 && <section className="card tb-block"><h3><Ico id="envivo" />En vivo</h3><ul className="tb-list">{live.map((m, i) => <MatchRow key={i} m={m} />)}</ul></section>}
          {results.length > 0 && <section className="card tb-block"><h3>Resultados</h3><ul className="tb-list">{results.map((m, i) => <MatchRow key={i} m={m} />)}</ul></section>}
          {upcoming.length > 0 && <section className="card tb-block"><h3>Próximos partidos</h3><ul className="tb-list">{upcoming.map((m, i) => <MatchRow key={i} m={m} />)}</ul></section>}
          {data.tables.map((t) => (
            <section key={t.group} className="card tb-block">
              <h3>{t.group.startsWith("GROUP_") ? t.group.replace("GROUP_", "Grupo ") : t.group ? `${t.group}${data.season ? ` · ${data.season}` : ""}` : `Tabla${data.season ? ` · ${data.season}` : ""}`}</h3>
              <table className="tb-table">
                <thead><tr><th>#</th><th className="l">Equipo</th><th>PJ</th><th>DG</th><th>Pts</th><th aria-label="Favorito" /></tr></thead>
                <tbody>
                  {t.rows.map((r) => (
                    <tr key={r.team.id} className={isFav(r.team) ? "fav" : ""}>
                      <td>{r.pos}</td>
                      <td className="l"><span className="tb-team"><Logo t={r.team} size={18} /> {r.team.name}</span></td>
                      <td>{r.pj}</td><td>{r.gf - r.gc > 0 ? `+${r.gf - r.gc}` : r.gf - r.gc}</td><td><b>{r.pts}</b></td>
                      <td><button className="tb-star" aria-label="Seguir a este equipo" onClick={() => toggleFav(r.team)}>{isFav(r.team) ? "⭐" : "☆"}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
          {!data.tables.length && !data.matches.length && <div className="card muted">No hay partidos ni tabla para mostrar en estas fechas.</div>}
          <p className="muted small">Datos: football-data.org. Tocá ☆ para seguir a tu equipo. La liga argentina todavía no está disponible.</p>
        </>
      )}
    </div>
  );
}
