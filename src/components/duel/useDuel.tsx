"use client";
/**
 * Lo común de los juegos 1 contra 1 en línea: crear la partida, el link para invitar, sumarse, mandar jugadas,
 * escuchar al rival, pasarle el turno si se colgó y la revancha. Cada juego pone su estado y sus reglas.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createDuel, duelsEnabled, joinDuel, mySeat, pushDuel, rematchDuel, skipDuel, watchDuel, type DuelRow } from "@/lib/duel";
import { read, write } from "@/lib/storage";
import { play as sound } from "@/lib/sound";
import { track } from "@/lib/metrics";
import { shareUrl } from "@/lib/site";

type Base = { status: "waiting" | "playing" | "done"; players: string[]; turn: 0 | 1; turnAt?: string; rematch?: string };

export function useDuel<S extends Base>(game: string, path: string) {
  const [id, setId] = useState<string | null>(null);
  const [row, setRow] = useState<DuelRow<S> | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    setName(read<string>("duel:name", "") || read<{ name?: string }>("profile", {}).name || "");
    setId(new URLSearchParams(location.search).get("d"));
  }, []);
  useEffect(() => { if (!id) return; setRow(null); return watchDuel<S>(id, setRow); }, [id]);
  const go = useCallback((nid: string | null) => { history.replaceState(null, "", nid ? `${path}?d=${nid}` : path); setId(nid); }, [path]);
  // Revancha pedida por el rival: nos lleva a la partida nueva.
  useEffect(() => { const r = row?.state.rematch; if (r && id && mySeat(id) && r !== id) go(r); }, [row?.state.rematch]); // eslint-disable-line react-hooks/exhaustive-deps

  const me: 0 | 1 | null = id ? (mySeat(id)?.seat ?? null) : null;
  const saveName = (n: string) => { setName(n); write("duel:name", n.trim()); };
  const create = async (state: S) => {
    setBusy(true); setErr("");
    const nid = await createDuel(game, state);
    setBusy(false);
    if (!nid) { setErr("No se pudo crear la partida. Probá de nuevo."); return; }
    track("duel_create", { game }); sound("whistle"); go(nid);
  };
  const join = async () => {
    if (!id || !name.trim()) return;
    setBusy(true);
    const ok = await joinDuel(id, name.trim());
    setBusy(false);
    if (!ok) setErr("La partida ya tiene dos jugadores."); else { track("duel_join", { game }); sound("whistle"); }
  };
  /** Manda la jugada (se ve al instante; el servidor confirma que era tu turno). */
  const push = async (next: S) => {
    if (!id || !row) return;
    setBusy(true); setRow({ ...row, state: next });
    const ok = await pushDuel(id, row.version, next);
    setBusy(false);
    if (!ok) setErr("Hubo un problema con la jugada; se actualizó la partida.");
  };
  const rematch = async (fresh: S) => { if (!id) return; setBusy(true); const nid = await rematchDuel(id, fresh); setBusy(false); if (nid) go(nid); };
  const skip = () => (id ? skipDuel(id) : Promise.resolve(false));
  const link = id ? shareUrl(`${path}?d=${id}`) ?? "" : "";
  return { id, row, state: row?.state ?? null, me, name, saveName, busy, err, setErr, create, join, push, rematch, skip, link, online: duelsEnabled() };
}

/** Pantallas comunes: esperando rival, aceptar el desafío y partida llena. Devuelve null si ya se está jugando. */
export function DuelGate<S extends Base>({ d, title, rules }: { d: ReturnType<typeof useDuel<S>>; title: string; rules: string }) {
  const [copied, setCopied] = useState(false);
  if (!d.id) return null;
  if (!d.row) return <p className="muted">Buscando la partida…</p>;
  const st = d.row.state;
  const invite = `Te desafío al ${title} ⚽ ${d.link}`;
  const share = async () => {
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) { try { await navigator.share({ text: invite }); track("share", { game: title, how: "invitacion" }); return; } catch { /* */ } }
    try { await navigator.clipboard.writeText(d.link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* */ }
  };
  if (st.status === "waiting" && d.me === 0) return (
    <section className="card tt-wait">
      <h2>Esperando a tu rival…</h2>
      <p>Mandale este link. Cuando entre, arranca la partida.</p>
      <div className="tt-link">{d.link}</div>
      <div className="row">
        <button className="btn btn-primary" onClick={share}>{copied ? "¡Copiado!" : "Mandar invitación"}</button>
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(invite)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
      <span className="tt-pulse" aria-hidden />
    </section>
  );
  if (st.status === "waiting" && d.me === null) return (
    <section className="card tt-join">
      <h2><b>{st.players[0]}</b> te desafió al {title}</h2>
      <p className="muted">{rules}</p>
      <label className="field"><span>Tu nombre</span><input className="input" value={d.name} maxLength={24} onChange={(e) => d.saveName(e.target.value)} placeholder="Cómo te ven en la partida" /></label>
      <button className="btn btn-primary big-cta" disabled={d.busy || !d.name.trim()} onClick={d.join}>Aceptar el desafío</button>
      {d.err && <p className="tt-err">{d.err}</p>}
    </section>
  );
  if (d.me === null) return <section className="card"><p>Esta partida ya tiene dos jugadores.</p><Link className="btn btn-primary" href={location.pathname}>Crear mi propia partida</Link></section>;
  return null;
}

/** Segundos que le quedan al turno y cuánto se pasó. */
export function useTurnClock(turnAt: string | undefined, seconds: number, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  if (!active || !turnAt) return { left: seconds, overdue: 0 };
  const el = (now - Date.parse(turnAt)) / 1000;
  return { left: Math.max(0, Math.ceil(seconds - el)), overdue: el - seconds };
}
