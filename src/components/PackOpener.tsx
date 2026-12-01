"use client";
import { track } from "@/lib/metrics";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PACK_INFO, SHOP_PACK_SIZE, type PackTier, type Sticker as S } from "@/lib/album";
import { play } from "@/lib/sound";
import { BrandSymbol } from "./Brand";
import { Confetti } from "./Confetti";
import { Sticker } from "./Sticker";

/** El sobre, dibujado: papel metalizado del color del tipo, con logo y bordes dentados. */
export function PackArt({ tier, size = 1, edition = "2026", count }: { tier: PackTier; size?: number; edition?: string; count?: number }) {
  return (
    <div className={`pack3 t-${tier}`} style={{ "--ps": size } as React.CSSProperties}>
      <span className="pack3-crimp top" aria-hidden />
      <div className="pack3-body">
        <span className="pack3-shine" aria-hidden />
        <span className="pack3-brand"><BrandSymbol size={46 * size} /></span>
        <b className="pack3-title">FÚTBOL DE PRIMERA</b>
        <span className="pack3-sub">ÁLBUM {edition}</span>
        <span className="pack3-tier">{PACK_INFO[tier].name.replace("Sobre ", "")}</span>
        <span className="pack3-count">{count ?? SHOP_PACK_SIZE} figuritas</span>
      </div>
      <span className="pack3-crimp bottom" aria-hidden />
    </div>
  );
}

type Stage = "pack" | "tear" | "cards" | "done";

/**
 * Apertura de un sobre a pantalla completa: tocás el sobre, se rasga, salen las figuritas apiladas y las vas
 * pasando de a una. Cada rareza tiene su efecto: común (vuelta simple), estrella (brillo dorado), leyenda (aura mítica).
 */
export function PackOpener({ got, fresh, tier, edition, onPasteNew, onClose, more, onMore }: {
  got: S[]; fresh: boolean[]; tier: PackTier; edition: string;
  onPasteNew: () => void; onClose: () => void; more: number; onMore: () => void;
}) {
  const [stage, setStage] = useState<Stage>("pack");
  useEffect(() => { track("pack_open", { tier }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [suspense, setSuspense] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const cur = got[i];

  // Efecto de cada figurita al aparecer.
  useEffect(() => {
    if (stage !== "cards" || !cur) return;
    if (cur.rarity === "leyenda") {
      setSuspense(true); play("mythic");
      const t = setTimeout(() => { setSuspense(false); setConfetti((n) => n + 1); }, 1100);
      return () => clearTimeout(t);
    }
    play(cur.rarity === "especial" ? "shine" : "card");
    if (cur.rarity === "especial") setConfetti((n) => n + 1);
  }, [stage, i]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = () => { if (stage !== "pack") return; play("rip"); setStage("tear"); setTimeout(() => setStage("cards"), 900); };
  const next = () => {
    if (suspense) return;
    if (i + 1 < got.length) { setI(i + 1); } else { setStage("done"); play("win"); }
  };
  const newCount = fresh.filter(Boolean).length;

  // Se dibuja directo en <body>: así ningún contenedor de la página lo puede recortar ni correr.
  return createPortal(
    <div className={`opener t-${tier}`} role="dialog" aria-label="Abriendo un sobre">
      <Confetti fire={confetti} colors={cur?.rarity === "leyenda" ? ["#b388ff", "#ffd54f", "#80deea"] : ["#f5c542", "#fff4c2", "#c9971c"]} />
      <button className="opener-x" onClick={onClose} aria-label="Cerrar">✕</button>

      {(stage === "pack" || stage === "tear") && (
        <button className={`opener-pack ${stage === "tear" ? "tearing" : ""}`} onClick={open} aria-label="Abrir el sobre">
          <PackArt tier={tier} size={1.6} edition={edition} count={got.length} />
          {stage === "pack" && <span className="opener-hint">Tocá para abrir</span>}
        </button>
      )}

      {stage === "cards" && cur && (
        <div className="opener-stage" onClick={next}>
          <div className="opener-stack" aria-hidden>
            {got.slice(i + 1).map((_, k) => <span key={k} className="opener-back" style={{ transform: `translate(${(k + 1) * 4}px, ${(k + 1) * 4}px) rotate(${(k + 1) * 1.5}deg)`, zIndex: -k }} />)}
          </div>
          <div key={i} className={`opener-card r-${cur.rarity} ${suspense ? "suspense" : "shown"}`}>
            {cur.rarity !== "comun" && <span className="opener-rays" aria-hidden />}
            {suspense ? <span className="opener-back big" /> : <Sticker s={cur} />}
          </div>
          {!suspense && (
            <p className="opener-caption">
              {fresh[i] ? <span className="tag-new">¡NUEVA!</span> : <span className="tag-rep">Repetida</span>}
              {cur.rarity === "leyenda" ? " ¡Una LEYENDA!" : cur.rarity === "especial" ? " ¡Una ESTRELLA!" : ""}
            </p>
          )}
          <p className="opener-hint">{i + 1}/{got.length} · {i + 1 < got.length ? "Tocá para ver la siguiente" : "Tocá para terminar"}</p>
        </div>
      )}

      {stage === "done" && (
        <div className="opener-done">
          <h2>{newCount ? `¡${newCount} ${newCount === 1 ? "nueva" : "nuevas"}!` : "Todas repetidas"}</h2>
          <div className="opener-grid">
            {got.map((g, k) => <div key={k} className={`opener-mini ${fresh[k] ? "is-new" : ""}`}><Sticker s={g} /></div>)}
          </div>
          <div className="opener-actions">
            {newCount > 0 && <button className="btn btn-primary big-cta" onClick={() => { play("hit"); onPasteNew(); }}>Pegar las nuevas en el álbum</button>}
            {more > 0 && <button className="btn" onClick={onMore}>Abrir otro sobre ({more})</button>}
            <button className="btn btn-ghost" onClick={onClose}>Volver al álbum</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
