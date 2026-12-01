"use client";
import { track } from "@/lib/metrics";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addShopPacks, PACK_INFO, SHOP_PACK_SIZE, type PackTier } from "@/lib/album";
import { PackArt } from "./PackOpener";
import { loadProfile, repBalance, spendRep } from "@/lib/progress";
import { play } from "@/lib/sound";
import { adsEnabled, countReward, rewardsLeft, showRewarded } from "@/lib/ads";
import { PROFILE_EVENT } from "@/lib/storage";
import { GameIcon } from "./GameIcon";

/** Ofertas de sobres: cuanto más grande el pack, mejor el precio. */
const PACKS: { n: number; cost: number; tier: PackTier; tag?: string }[] = [
  { n: 1, cost: 10, tier: "clasico" },
  { n: 3, cost: 25, tier: "clasico", tag: "Ahorrás 5" },
  { n: 7, cost: 50, tier: "clasico", tag: "Mejor precio" },
  { n: 1, cost: 30, tier: "dorado", tag: "1 Estrella segura" },
  { n: 1, cost: 80, tier: "leyenda", tag: "1 Leyenda segura" },
];

/** Sobres gratis por día mirando un anuncio. */
const AD_PACKS_PER_DAY = 3;

/** Lo que se consigue con reputación en el Modo Carrera (se canjea ahí mismo). */
const CAREER_ITEMS: [string, string, string, string][] = [
  ["ojeador", "Segundo y tercer informe del ojeador", "25 y 50", "Volvé a tirar el talento de tu jugador al crearlo."],
  ["representante", "Oferta del representante", "60 (50 con descuento)", "Una oferta de un club mejor que todas las que tenés."],
  ["rayo", "Jugada extra antes de un partido", "10", "Una jugada más para vos en el próximo partido, seas titular o suplente."],
  ["dorsal", "Cambio de dorsal", "10", "Elegí otro número entre temporadas."],
];

export function Shop() {
  const [balance, setBalance] = useState<number | null>(null);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setBalance(repBalance(loadProfile()));
    sync();
    window.addEventListener(PROFILE_EVENT, sync);
    return () => window.removeEventListener(PROFILE_EVENT, sync);
  }, []);
  const [adLeft, setAdLeft] = useState(0);
  const [watching, setWatching] = useState(false);
  useEffect(() => setAdLeft(rewardsLeft("pack", AD_PACKS_PER_DAY)), []);
  const watchAd = async () => {
    setWatching(true);
    const ok = await showRewarded("sobre-gratis");
    setWatching(false);
    if (!ok) return;
    countReward("pack"); track("ad_reward", { item: "sobre" }); addShopPacks(1); play("win");
    setAdLeft(rewardsLeft("pack", AD_PACKS_PER_DAY));
    setDone("¡Gracias! Te ganaste 1 sobre. Abrilo en el álbum.");
  };
  const buy = (n: number, cost: number, tier: PackTier) => {
    if (!spendRep(cost)) { play("lose"); return; }
    addShopPacks(n, tier);
    track("shop_buy", { item: `sobre-${tier}`, n, cost });
    play("win");
    setBalance(repBalance(loadProfile()));
    setDone(`¡Listo! ${n === 1 ? "Te llevaste 1 sobre" : `Te llevaste ${n} sobres`}. Abrilos en el álbum.`);
  };
  return (
    <div className="shop">
      <section className="card shop-head">
        <div>
          <h1 className="hero-title" style={{ fontSize: "clamp(26px,6vw,38px)", margin: 0 }}><span className="hl">Tienda</span></h1>
          <p className="muted small" style={{ margin: "4px 0 0" }}>Todo se canjea con la reputación que ganás jugando. Nada se compra con plata.</p>
        </div>
        <div className="shop-balance"><b>{balance ?? "…"}</b><span>reputación</span></div>
      </section>

      {done && <p className="notice shop-done">{done} <Link href="/album">Ir al álbum →</Link></p>}

      <h2 className="section-title"><GameIcon id="sobre" /> Sobres de figuritas</h2>
      <p className="muted small">Cada sobre trae {SHOP_PACK_SIZE} figuritas del álbum vigente, con chances de estrellas y leyendas.</p>
      <div className="shop-grid">
        {PACKS.map((p) => (
          <div key={`${p.tier}${p.n}`} className={`shop-item t-${p.tier} ${p.tag ? "promo" : ""}`}>
            {p.tag && <span className="shop-tag">{p.tag}</span>}
            <div className="shop-packs" aria-hidden>{Array.from({ length: Math.min(p.n, 3) }, (_, i) => <span key={i} className="shop-pack3" style={{ transform: `rotate(${(i - (Math.min(p.n, 3) - 1) / 2) * 10}deg)` }}><PackArt tier={p.tier} size={0.5} /></span>)}</div>
            <b className="shop-name">{p.n === 1 ? PACK_INFO[p.tier].name : `${p.n} sobres ${p.tier === "clasico" ? "clásicos" : ""}`}</b>
            <span className="muted small">{p.tier === "clasico" ? `${p.n * SHOP_PACK_SIZE} figuritas` : PACK_INFO[p.tier].promise}</span>
            <button className="btn btn-primary" disabled={balance === null || balance < p.cost} onClick={() => buy(p.n, p.cost, p.tier)}>{p.cost} de reputación</button>
          </div>
        ))}
        <div className={`shop-item ${adsEnabled ? "" : "soon"}`}>
          <div className="shop-packs" aria-hidden><span className="shop-pack"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></svg></span></div>
          <b className="shop-name">1 sobre gratis</b>
          <span className="muted small">mirando un anuncio corto</span>
          {adsEnabled ? (
            <button className="btn btn-primary" disabled={!adLeft || watching} onClick={watchAd}>{watching ? "Cargando…" : adLeft ? `Ver anuncio (${adLeft} hoy)` : "Volvé mañana"}</button>
          ) : <button className="btn" disabled>Próximamente</button>}
        </div>
      </div>

      <h2 className="section-title"><GameIcon id="jugador" /> En el Modo Carrera</h2>
      <div className="shop-list">
        {CAREER_ITEMS.map(([icon, name, cost, desc]) => (
          <Link key={name} href="/carrera" className="shop-row"><span className="shop-row-ico"><GameIcon id={icon} size={26} /></span><b>{name}</b><span className="muted small">{desc}</span><span className="shop-cost">{cost}</span></Link>
        ))}
      </div>
      <p className="muted small">La reputación se gana con los retos del día: cada victoria suma. Gastarla no baja tu nivel en las ligas ni en el perfil.</p>
    </div>
  );
}
