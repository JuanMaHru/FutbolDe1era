"use client";
import { useMemo, useState } from "react";
import * as D from "@/lib/dt/engine";
import * as M from "@/lib/dt/market";
import type { DTState, Style } from "@/lib/dt/engine";
import type { Pos } from "@/lib/world/squads";
import { NATIONS } from "@/lib/career/world";
import { clubName } from "@/lib/clubs";
import { play } from "@/lib/sound";
import { Crest } from "../art/Crest";
import { GameIcon, Ico } from "../GameIcon";
import { TrophyIcon } from "../career/Trophy";

const R = Math.random;
const POS: Pos[] = ["ARQ", "DFC", "LAT", "MC", "MCO", "EXT", "DC"];

/** Una tarjeta de jugador del mercado. */
function TargetCard({ t, children }: { t: M.Target; children?: React.ReactNode }) {
  return (
    <div className="mk-card">
      <div className="mk-top">
        <span className="mk-ovr">{t.p.ovr}</span>
        <div className="mk-id"><b>{t.p.name}</b><span className="muted small">{t.p.pos} · {t.p.age} años{t.p.pot > t.p.ovr + 2 ? ` · pot. ${t.p.pot}` : ""}</span></div>
      </div>
      <div className="mk-club"><Crest club={t.club} size={18} /> {clubName(t.club)}</div>
      {children}
    </div>
  );
}

/** Mercado de pases: presupuesto, fichajes (sugeridos o buscando) y tu plantel para vender o renovar. */
export function MarketPanel({ s, save }: { s: DTState; save: (s: DTState) => void }) {
  const open = M.marketOpen(s);
  const budget = s.budget ?? 0;
  const [pos, setPos] = useState<Pos | "">("");
  const [q, setQ] = useState("");
  const [all, setAll] = useState(!!s.playAll);
  const [deal, setDeal] = useState<{ t: M.Target; offer: number; answer?: M.OfferAnswer } | null>(null);
  const [selling, setSelling] = useState<{ id: string; club: string; price: number } | null>(null);
  const sug = useMemo(() => (open ? M.suggestions(s) : []), [s, open]);
  const list = useMemo(() => (all && open ? M.marketList(s, { pos, q, maxPrice: q ? undefined : budget * 1.25 }).slice(0, 40) : []), [s, all, open, pos, q, budget]);

  const buy = (t: M.Target, price: number) => {
    const a = M.evaluateOffer(s, t, price);
    if (a.kind !== "accepted") { play("lose"); setDeal({ t, offer: price, answer: a }); return; }
    play("win"); setDeal(null); save(M.sign(s, t, price));
  };

  return (
    <section className="card dt-panel mk">
      <div className="mk-head">
        <div><span className="mk-label">PRESUPUESTO</span><b className="mk-budget">{M.fmtM(budget)}</b></div>
        <span className={`mk-state ${open ? "on" : ""}`}>{open ? "Mercado abierto" : "Mercado cerrado"}</span>
      </div>
      {!open && <p className="muted small">El mercado abre al terminar la temporada y en las primeras fechas de la siguiente. Mientras tanto podés renovar contratos.</p>}

      {open && sug.length > 0 && (
        <>
          <h3 className="dt-h">Fichajes sugeridos</h3>
          <p className="muted small">Lo mejor que podés pagar para los puestos más flojos de tu once.</p>
          <div className="mk-grid">
            {sug.map((t) => (
              <TargetCard key={t.p.id} t={t}>
                <button className="btn btn-primary" disabled={budget < t.asking} onClick={() => buy(t, t.asking)}>Fichar · {M.fmtM(t.asking)}</button>
              </TargetCard>
            ))}
          </div>
        </>
      )}

      {open && (
        <>
          <button className="btn btn-ghost" onClick={() => setAll(!all)}>{all ? "Ocultar el mercado completo" : "Buscar en todo el mercado"}</button>
          {all && (
            <>
              <div className="mk-filters">
                <input className="input" placeholder="Buscar jugador" value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="seg mk-pos">
                  <button className={pos === "" ? "on" : ""} onClick={() => setPos("")}>Todos</button>
                  {POS.map((p) => <button key={p} className={pos === p ? "on" : ""} onClick={() => setPos(p)}>{p}</button>)}
                </div>
              </div>
              <div className="mk-grid">
                {list.map((t) => (
                  <TargetCard key={t.p.id} t={t}>
                    <span className="mk-price">{M.fmtM(t.asking)}{!t.willing && <span className="muted small"> · no quiere venir</span>}</span>
                    <button className="btn" onClick={() => setDeal({ t, offer: Math.round(t.asking * 0.9 * 100) / 100 })}>{s.playAll ? "Negociar" : "Ver"}</button>
                  </TargetCard>
                ))}
                {!list.length && <p className="muted small">No hay jugadores con esos filtros que puedas pagar.</p>}
              </div>
            </>
          )}
        </>
      )}

      {deal && (
        <div className="mk-deal" role="dialog" aria-label="Negociación">
          <TargetCard t={deal.t}>
            <span className="muted small">Valor {M.fmtM(deal.t.value)} · piden {M.fmtM(deal.t.asking)}</span>
          </TargetCard>
          {s.playAll ? (
            <>
              <label className="wiz-field"><span>Tu oferta: {M.fmtM(deal.offer)}</span>
                <input type="range" min={Math.round(deal.t.asking * 50)} max={Math.round(deal.t.asking * 130)} value={Math.round(deal.offer * 100)} onChange={(e) => setDeal({ ...deal, offer: Number(e.target.value) / 100, answer: undefined })} />
              </label>
              <div className="row">
                <button className="btn btn-primary" onClick={() => buy(deal.t, deal.offer)}>Ofertar {M.fmtM(deal.offer)}</button>
                <button className="btn btn-ghost" onClick={() => setDeal(null)}>Cancelar</button>
              </div>
            </>
          ) : (
            <div className="row">
              <button className="btn btn-primary" onClick={() => buy(deal.t, deal.t.asking)}>Fichar · {M.fmtM(deal.t.asking)}</button>
              <button className="btn btn-ghost" onClick={() => setDeal(null)}>Cancelar</button>
            </div>
          )}
          {deal.answer?.kind === "counter" && (
            <p className="notice">{clubName(deal.t.club)} contraoferta: {M.fmtM(deal.answer.price)}. <button className="link-btn" onClick={() => buy(deal.t, (deal.answer as { price: number }).price)}>Aceptar</button></p>
          )}
          {deal.answer?.kind === "rejected" && <p className="notice">{deal.answer.why}</p>}
        </div>
      )}

      <h3 className="dt-h">Tu plantel: contratos y ventas</h3>
      <div className="mk-mine">
        {[...s.squad].sort((a, b) => (a.contract ?? 2) - (b.contract ?? 2) || b.ovr - a.ovr).map((p) => {
          const c = p.contract ?? 2;
          const cost1 = M.renewCost(p, 1), cost2 = M.renewCost(p, 2);
          return (
            <div key={p.id} className={`mk-row ${c <= 1 ? "ending" : ""}`}>
              <span className="mk-ovr sm">{p.ovr}</span>
              <div className="mk-id"><b>{p.name}</b><span className="muted small">{p.pos} · {p.age} años · {M.fmtM(M.playerValue(p))} · {c === 1 ? "último año" : `${c} años`}</span></div>
              <div className="mk-actions">
                {c <= 2 && <button className="btn btn-ghost small" disabled={budget < cost2} onClick={() => { play("click"); save(M.renew(s, p.id, 2)); }}>Renovar 2 años · {M.fmtM(cost2)}</button>}
                {c <= 1 && <button className="btn btn-ghost small" disabled={budget < cost1} onClick={() => { play("click"); save(M.renew(s, p.id, 1)); }}>1 año · {M.fmtM(cost1)}</button>}
                {open && s.squad.length > M.MIN_SQUAD && (selling?.id === p.id ? (
                  <>
                    <span className="small">{clubName(selling.club)} ofrece {M.fmtM(selling.price)}</span>
                    <button className="btn btn-primary small" onClick={() => { play("win"); save(M.sell(s, p, selling.club, selling.price)); setSelling(null); }}>Aceptar</button>
                    <button className="btn btn-ghost small" onClick={() => setSelling(null)}>No</button>
                  </>
                ) : (
                  <button className="btn btn-ghost small" onClick={() => { const o = M.sellOffer(s, p); if (o) setSelling({ id: p.id, ...o }); else { play("lose"); setSelling(null); } }}>Vender</button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {!s.playAll && <p className="muted small">En Express, al terminar la temporada la directiva renueva sola a los jóvenes y a los que rinden.</p>}
    </section>
  );
}

/** Oferta de la selección y su torneo (se juega al cerrar la temporada). */
export function NationalPanel({ s, save }: { s: DTState; save: (s: DTState) => void }) {
  const [style, setStyle] = useState<Style>("equilibrio");
  const cup = s.natCup;
  if (s.natOffer && !s.national) {
    const n = NATIONS[s.natOffer];
    return (
      <div className="nat-offer">
        <span className="nat-big">{n?.flag}</span>
        <div><b>¡{n?.name} te quiere como DT!</b><p className="muted small">La dirigís además de tu club: convocás a los mejores de tu país y jugás el Mundial y la {["CONMEBOL"].includes(String(n?.confed)) ? "Copa América" : "copa de tu continente"}.</p></div>
        <div className="row">
          <button className="btn btn-primary" onClick={() => { play("win"); save({ ...s, national: s.natOffer, natOffer: undefined, news: [`🎽 Asumiste como DT de ${n?.name}.`, ...s.news] }); }}>Aceptar</button>
          <button className="btn btn-ghost" onClick={() => save({ ...s, natOffer: undefined })}>Ahora no</button>
        </div>
      </div>
    );
  }
  if (!cup) return null;
  const n = NATIONS[cup.code];
  const squad = D.callUp(s, cup.code).slice(0, 11);
  const next = cup.stages[cup.games.length];
  return (
    <div className="nat-cup">
      <h3 className="dt-h">{n?.flag} {cup.name}</h3>
      {!cup.done && <p className="muted small">Convocados: {squad.map((p) => p.name.split(" ").slice(-1)[0]).join(", ")}…</p>}
      <ul className="dt-feed">
        {cup.games.map((g, k) => (
          <li key={k} className={`dt-ev ${g.gf > g.ga || (g.pens && g.pens[0] > g.pens[1]) ? "ev-goal us" : g.gf < g.ga || (g.pens && g.pens[0] < g.pens[1]) ? "them ev-goal" : ""}`}>
            <span className="dt-ev-min">{g.stage.replace("Fase de grupos · ", "")}</span>
            {n?.flag} {g.gf}-{g.ga} {g.rival.replace("Selección de ", "")}{g.pens ? ` (${g.pens[0]}-${g.pens[1]} pen.)` : ""}{g.scorers.length ? ` · ${g.scorers.join(", ")}` : ""}
          </li>
        ))}
      </ul>
      {!cup.done ? (
        <>
          <div className="seg">{(["ataque", "equilibrio", "defensa"] as Style[]).map((st) => <button key={st} className={style === st ? "on" : ""} onClick={() => setStyle(st)}>{st === "ataque" ? "Ataque" : st === "defensa" ? "Cerrado" : "Parejo"}</button>)}</div>
          <button className="btn btn-primary big-cta" onClick={() => { play("whistle"); save(D.playNational(s, style, R)); }}>Jugar · {next}</button>
        </>
      ) : cup.won ? (
        <div className="nat-won"><TrophyIcon name={cup.name} size={64} /><b>¡Campeones de la {cup.name}!</b></div>
      ) : <p className="notice">Se terminó la {cup.name} para {n?.name}.</p>}
    </div>
  );
}

export const MarketIcon = () => <GameIcon id="dinero" />;
export { Ico };
