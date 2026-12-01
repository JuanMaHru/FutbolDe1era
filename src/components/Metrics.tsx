"use client";
/**
 * /metricas: tablero privado (solo administradores, ver supabase/schema.sql → admins).
 * Números de las métricas propias anónimas. Las visitas por país y de dónde llegan están además en Vercel → Analytics.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { cloudEnabled, currentUser, sb } from "@/lib/cloud";

type Data = {
  since: string;
  daily: { day: string; devices: number; new: number }[];
  totals: { devices: number; devices_period: number; active7: number };
  games: { game: string; opens: number; ends: number; wins: number; shares: number }[];
  events: Record<string, number>;
  sources: Record<string, number>;
  retention: { cohort: number; d1: number; d7: number };
};
const GAME_NAME: Record<string, string> = { jugador: "¿Quién es?", dt: "¿Quién es el DT?", tray: "Trayectoria", traydt: "Trayectoria DT", once: "Armá el 11", wordle: "Palabra Crack",
  bingo: "Bingo", intruso: "El intruso", club: "¿Qué club es?", anios: "¿En qué año?", conexion: "¿Quién jugó con quién?", masomenos: "Más o menos", piramide: "Pirámide" };
const EVENT_NAME: Record<string, string> = { visit: "Visitas (1 por día y dispositivo)", game_open: "Retos abiertos", game_end: "Retos terminados", share: "Compartidos",
  career_new: "Carreras creadas", dt_new: "Partidas de DT creadas", pack_open: "Sobres abiertos", shop_buy: "Compras en la tienda", ad_reward: "Anuncios vistos",
  login_start: "Intentos de iniciar sesión", login: "Inicios de sesión nuevos", notif_on: "Notificaciones activadas", notif_fail: "Notificaciones que fallaron", install: "App instalada" };
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const fmt = (n: number) => n.toLocaleString("es-AR");

export function Metrics() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<"login" | "denied" | "off" | "error" | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      if (!cloudEnabled) return setErr("off");
      const u = await currentUser();
      if (!u) return setErr("login");
      const c = await sb();
      const { data, error } = await c!.rpc("metrics", { p_days: days });
      if (error) return setErr(/autorizado/.test(error.message) ? "denied" : "error");
      // Completa los días sin datos con cero, para que el gráfico respete el calendario.
      const raw = data as Data, by = new Map(raw.daily.map((x) => [x.day, x]));
      const full: Data["daily"] = [];
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
      for (let t = new Date(`${raw.since}T12:00:00Z`); t.toISOString().slice(0, 10) <= today; t.setUTCDate(t.getUTCDate() + 1)) {
        const k = t.toISOString().slice(0, 10);
        full.push(by.get(k) ?? { day: k, devices: 0, new: 0 });
      }
      setErr(null); setD({ ...raw, daily: full });
    })();
  }, [days]);

  if (err) return (
    <main className="metrics">
      <h1 className="hero-title">Métricas</h1>
      <p className="card">
        {err === "off" ? "Las cuentas (Supabase) no están configuradas en este sitio."
          : err === "login" ? <>Para ver las métricas, entrá con Google en <Link href="/perfil">Perfil</Link>.</>
          : err === "denied" ? "Tu cuenta no está habilitada como administrador. Agregá tu correo en la tabla admins (ver supabase/schema.sql)."
          : "No se pudieron cargar las métricas. ¿Corriste el archivo supabase/schema.sql actualizado?"}
      </p>
    </main>
  );
  if (!d) return <main className="metrics"><h1 className="hero-title">Métricas</h1><p className="muted">Cargando…</p></main>;

  const max = Math.max(1, ...d.daily.map((x) => x.devices));
  const today = d.daily[d.daily.length - 1];
  const ev = d.events;
  const opens = d.games.reduce((a, g) => a + g.opens, 0), ends = d.games.reduce((a, g) => a + g.ends, 0);
  return (
    <main className="metrics">
      <h1 className="hero-title">Métricas</h1>
      <div className="m-range" role="group" aria-label="Período">
        {[7, 30, 90].map((n) => <button key={n} className={days === n ? "on" : ""} onClick={() => setDays(n)}>{n} días</button>)}
      </div>

      <section className="m-tiles">
        <div className="m-tile"><span>Usuarios hoy</span><b>{fmt(today?.devices ?? 0)}</b><small>{fmt(today?.new ?? 0)} nuevos</small></div>
        <div className="m-tile"><span>Últimos 7 días</span><b>{fmt(d.totals.active7)}</b><small>dispositivos distintos</small></div>
        <div className="m-tile"><span>En el período</span><b>{fmt(d.totals.devices_period)}</b><small>{fmt(d.totals.devices)} desde el inicio</small></div>
        <div className="m-tile"><span>Vuelven al día siguiente</span><b>{pct(d.retention.d1, d.retention.cohort)}</b><small>a la semana: {pct(d.retention.d7, d.retention.cohort)}</small></div>
      </section>

      <section className="card m-chart">
        <h2>Usuarios por día</h2>
        <div className="m-bars" onMouseLeave={() => setHover(null)}>
          {d.daily.map((x, i) => (
            <button key={x.day} className="m-bar" style={{ height: `${(x.devices / max) * 100}%` }} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} aria-label={`${x.day}: ${x.devices} usuarios, ${x.new} nuevos`} />
          ))}
        </div>
        <div className="m-axis"><span>{d.daily[0]?.day.slice(5).split("-").reverse().join("/")}</span><span>{today?.day.slice(5).split("-").reverse().join("/")}</span></div>
        <p className="m-tip">{hover !== null ? <><b>{d.daily[hover].day.split("-").reverse().join("/")}</b> · {fmt(d.daily[hover].devices)} usuarios · {fmt(d.daily[hover].new)} nuevos</> : <span className="muted">Tocá una barra para ver el detalle. Máximo del período: {fmt(max)}.</span>}</p>
      </section>

      <section className="card">
        <h2>Juegos</h2>
        <p className="muted small">Abiertos {fmt(opens)} · terminados {fmt(ends)} ({pct(ends, opens)})</p>
        <div className="m-table-wrap">
          <table className="m-table">
            <thead><tr><th>Juego</th><th>Abiertos</th><th>Terminados</th><th>Ganados</th><th>Compartidos</th></tr></thead>
            <tbody>{d.games.map((g) => (
              <tr key={g.game}><td>{GAME_NAME[g.game] ?? g.game}</td><td>{fmt(g.opens)}</td><td>{fmt(g.ends)} <small className="muted">{pct(g.ends, g.opens)}</small></td><td>{pct(g.wins, g.ends)}</td><td>{fmt(g.shares)} <small className="muted">{pct(g.shares, g.ends)}</small></td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>De dónde llegan los nuevos</h2>
        <div className="m-table-wrap"><table className="m-table"><tbody>
          {Object.entries(d.sources).sort((a, b) => b[1] - a[1]).map(([k, n]) => <tr key={k}><td>{k}</td><td>{fmt(n)}</td></tr>)}
        </tbody></table></div>
        <p className="muted small">Para medir una publicación, compartí el link con <code>?ref=tiktok</code> o <code>?ref=instagram</code> al final (por ejemplo futbol-de1era.vercel.app/?ref=tiktok).</p>
      </section>

      <section className="card">
        <h2>Todo lo que pasó</h2>
        <div className="m-table-wrap"><table className="m-table"><tbody>
          {Object.entries(ev).sort((a, b) => b[1] - a[1]).map(([k, n]) => <tr key={k}><td>{EVENT_NAME[k] ?? k}</td><td>{fmt(n)}</td></tr>)}
        </tbody></table></div>
      </section>
      <PushForm />
      <p className="muted small">Países, dispositivos y páginas más vistas: Vercel → tu proyecto → Analytics.</p>
    </main>
  );
}

/** Mandar una notificación a todos (solo administradores). */
function PushForm() {
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [path, setPath] = useState("/");
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => {
    if (!title.trim() || !confirm(`¿Mandar "${title}" a todos los que activaron las notificaciones?`)) return;
    setBusy(true); setMsg("");
    const c = await sb();
    const token = (await c?.auth.getSession())?.data.session?.access_token ?? "";
    const r = await fetch("/api/admin/push", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ titulo: title, texto: body, ruta: path }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok && !j.error ? `Enviada a ${j.ok} de ${j.total} dispositivos.` : `No se pudo: ${j.error ?? r.status}`);
  };
  return (
    <section className="card m-push">
      <h2>Mandar una notificación</h2>
      <p className="muted small">Llega a todos los que activaron las notificaciones. Usala para novedades (no más de una por semana).</p>
      <label className="field"><span>Título</span><input className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="¡Nuevo: Tateti 1 vs 1!" /></label>
      <label className="field"><span>Texto</span><input className="input" value={body} maxLength={140} onChange={(e) => setBody(e.target.value)} placeholder="Desafiá a un amigo por link" /></label>
      <label className="field"><span>Página que abre</span><input className="input" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/tateti" /></label>
      <button className="btn btn-primary" disabled={busy || !title.trim()} onClick={send}>{busy ? "Enviando…" : "Mandar a todos"}</button>
      {msg && <p className="small" style={{ margin: 0 }}>{msg}</p>}
    </section>
  );
}
