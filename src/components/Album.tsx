"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { currentEdition, EDITIONS, editionById, loadAlbum, openPackFull, paste, PACK_INFO, sectionsOf, stickersOf, stickerOf, type AlbumState, type PackTier, type Sticker } from "@/lib/album";
import { Sticker as StickerCard } from "./Sticker";
import { PackArt, PackOpener } from "./PackOpener";
import { photoOf } from "@/lib/game/bios";
import { COUNTRIES } from "@/lib/game/meta";
import { play } from "@/lib/sound";
import { Crest } from "./art/Crest";
import { Confetti } from "./Confetti";

/** La figurita (diseño estilo álbum clásico, ver Sticker.tsx). */
function Face(props: { s: Sticker; className?: string; style?: React.CSSProperties; onClick?: () => void }) {
  return <StickerCard {...props} />;
}

export function Album() {
  const [a, setA] = useState<AlbumState | null>(null);
  const [opening, setOpening] = useState<{ got: Sticker[]; fresh: boolean[]; tier: PackTier; k: number } | null>(null);
  const [filter, setFilter] = useState<"all" | "missing">("all");
  const [confetti, setConfetti] = useState(0);
  const [fly, setFly] = useState<{ s: Sticker; from: DOMRect; to?: DOMRect } | null>(null);
  const [just, setJust] = useState<string | null>(null);
  const slots = useRef(new Map<string, HTMLElement>());
  // Edición que se está mirando (la vigente o una de temporadas anteriores, que quedan como colección).
  const [edId, setEdId] = useState(currentEdition().id);
  const ed = editionById(edId);
  const STICKERS = stickersOf(ed);
  const SECTION_ORDER = sectionsOf(ed);
  const isCurrent = ed.id === currentEdition().id;
  useEffect(() => { setA(loadAlbum(edId)); setOpening(null); }, [edId]);
  if (!a) return null;

  const pasted = new Set(a.pasted);
  const toPaste = [...new Set(a.tray.filter((id) => !pasted.has(id)))].map((id) => stickerOf(id, ed)!).filter(Boolean);
  const repCount = a.tray.length - toPaste.length;
  const count = (r: Sticker["rarity"]) => [STICKERS.filter((s) => s.rarity === r && pasted.has(s.id)).length, STICKERS.filter((s) => s.rarity === r).length];

  const openOne = (index = 0) => {
    const r = openPackFull(ed.id, index);
    if (!r.got.length) return;
    play("click");
    setOpening({ ...r, k: Date.now() }); setA(loadAlbum(ed.id));
  };
  const pasteNew = () => {
    if (!opening) return;
    opening.got.forEach((g, i) => { if (opening.fresh[i]) paste(g.id, ed.id); });
    setA(loadAlbum(ed.id)); setOpening(null); setConfetti((n) => n + 1);
  };

  /** Pegado con animación: la figurita vuela desde la pila hasta su lugar. */
  const stick = (s: Sticker, fromEl?: HTMLElement | null) => {
    const slot = slots.current.get(s.id);
    if (!slot || fly) return;
    if (filter === "missing") setFilter("all");
    const from = (fromEl ?? slot).getBoundingClientRect();
    slot.scrollIntoView({ behavior: "smooth", block: "center" });
    setFly({ s, from });
    setTimeout(() => setFly({ s, from, to: slot.getBoundingClientRect() }), 520);
    setTimeout(() => {
      if (paste(s.id, ed.id)) { play("hit"); setJust(s.id); setTimeout(() => setJust(null), 900); }
      setFly(null); setA(loadAlbum(ed.id));
      if (STICKERS.every((x) => loadAlbum(ed.id).pasted.includes(x.id))) setConfetti((n) => n + 1);
    }, 1250);
  };

  const [comun, comunT] = count("comun"), [esp, espT] = count("especial"), [ley, leyT] = count("leyenda");
  return (
    <>
      <Confetti fire={confetti} />
      {EDITIONS.length > 1 && (
        <div className="seg album-eds">
          {[...EDITIONS].reverse().map((e) => <button key={e.id} className={e.id === edId ? "on" : ""} onClick={() => setEdId(e.id)}>{e.title}{e.id === currentEdition().id ? " · actual" : ""}</button>)}
        </div>
      )}
      <section className="card album-top">
        <h2 className="album-ed-title">{ed.title}{!isCurrent && <span className="muted small"> · temporada terminada: queda en tu colección</span>}</h2>
        <div className="album-progress">
          <b>{pasted.size}</b>/{STICKERS.length} pegadas
          <div className="album-bar"><span style={{ width: `${(pasted.size / STICKERS.length) * 100}%` }} /></div>
          <div className="album-rar"><span>Comunes {comun}/{comunT}</span><span className="r-esp">Estrellas {esp}/{espT}</span><span className="r-ley">Leyendas {ley}/{leyT}</span></div>
        </div>
        {a.packs.length > 0 ? (
          <>
            <div className="pack-row" aria-label="Tus sobres para abrir">
              {a.packs.slice(0, 10).map((p, k) => (
                <button key={k} className="pack-row-item" onClick={() => openOne(k)} title={`Abrir ${PACK_INFO[p.tier ?? "clasico"].name}`}>
                  <PackArt tier={p.tier ?? "clasico"} size={0.55} edition={ed.id} count={p.size} />
                </button>
              ))}
              {a.packs.length > 10 && <span className="pack-row-more">+{a.packs.length - 10}</span>}
            </div>
            <button className="btn btn-primary big-cta pack-btn" onClick={() => openOne(0)}>Abrir sobre ({a.packs.length} {a.packs.length === 1 ? "pendiente" : "pendientes"})</button>
          </>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>{isCurrent ? "Terminá los retos del día para ganar sobres: 3 figuritas si ganás, 1 si no." : "Los sobres nuevos son para el álbum actual."}</p>
        )}
        {isCurrent && <Link href="/tienda" className="btn btn-ghost shop-link">Tienda: sobres de 5 figuritas con tu reputación →</Link>}
      </section>

      {toPaste.length > 0 && (
        <section className="card tray">
          <h2 style={{ margin: 0 }}>Para pegar ({toPaste.length})</h2>
          <p className="muted small" style={{ margin: "2px 0 8px" }}>Tocá una figurita y se pega sola en su lugar, o buscá su hueco en el álbum.</p>
          <div className="tray-row">
            {toPaste.map((s) => (
              <button key={s.id} className="tray-item" onClick={(e) => stick(s, e.currentTarget)} disabled={!!fly} aria-label={`Pegar a ${s.name}`}>
                <Face s={s} className={fly?.s.id === s.id ? "lifting" : ""} />
              </button>
            ))}
          </div>
        </section>
      )}
      {repCount > 0 && <p className="muted small">🔁 Tenés {repCount} {repCount === 1 ? "repetida" : "repetidas"}: más adelante se van a poder cambiar.</p>}

      <div className="album-filters">
        <button className={`chip-btn ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>Todo el álbum</button>
        <button className={`chip-btn ${filter === "missing" ? "on" : ""}`} onClick={() => setFilter("missing")}>Me faltan</button>
        {SECTION_ORDER.map((sec) => <a key={sec} className="chip-btn" href={`#sec-${sec.replace(/\s/g, "-")}`}>{sec}</a>)}
      </div>

      {SECTION_ORDER.map((sec) => {
        const list = STICKERS.filter((s) => s.section === sec && (filter === "all" || !pasted.has(s.id)));
        if (!list.length) return null;
        const done = STICKERS.filter((s) => s.section === sec && pasted.has(s.id)).length, total = STICKERS.filter((s) => s.section === sec).length;
        return (
          <section key={sec} className="album-page" id={`sec-${sec.replace(/\s/g, "-")}`}>
            <h3 className="album-page-title">{sec} <span className="muted small">{done}/{total}</span></h3>
            <div className="album-grid">
              {list.map((s) => {
                const isPasted = pasted.has(s.id);
                const canPaste = !isPasted && a.tray.includes(s.id);
                return (
                  <div key={s.id} ref={(el) => { if (el) slots.current.set(s.id, el); }} className={`slot-wrap ${just === s.id ? "just" : ""}`}>
                    {isPasted ? <Face s={s} /> : (
                      <button className={`stk missing slot-${s.rarity} ${canPaste ? "can" : ""}`} onClick={() => canPaste && stick(s)} disabled={!canPaste}>
                        <span className="stk-n">{s.n}</span>
                        <span className="stk-q">{s.n}</span>
                        <span className="slot-name">{s.name}</span>
                        {canPaste && <span className="slot-hint">¡La tenés! Tocá para pegar</span>}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="muted small">Fotos libres de Wikimedia Commons; el autor y la licencia figuran en cada figurita.</p>

      {opening && (
        <PackOpener key={opening.k} got={opening.got} fresh={opening.fresh} tier={opening.tier} edition={ed.id}
          more={a.packs.length} onMore={() => { setOpening(null); setTimeout(() => openOne(0), 50); }}
          onPasteNew={pasteNew} onClose={() => { setOpening(null); setA(loadAlbum(ed.id)); }} />
      )}
      {fly && (
        <div className="fly" style={{
          left: fly.from.left, top: fly.from.top, width: fly.from.width,
          transform: fly.to ? `translate(${fly.to.left - fly.from.left}px, ${fly.to.top - fly.from.top}px) scale(${fly.to.width / fly.from.width}) rotate(0deg)` : "translateY(-24px) scale(1.12) rotate(-6deg)",
          transition: fly.to ? "transform .7s cubic-bezier(.3,.1,.2,1)" : "transform .35s ease-out",
        }}>
          <Face s={fly.s} />
        </div>
      )}
    </>
  );
}

/** Aviso de sobres pendientes o figuritas para pegar, para el encabezado. */
export function PackBadge() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const sync = () => { const a = loadAlbum(); const p = new Set(a.pasted); setN(a.packs.length + new Set(a.tray.filter((id) => !p.has(id))).size); };
    sync();
    window.addEventListener("primera:album", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("primera:album", sync); window.removeEventListener("storage", sync); };
  }, []);
  return n ? <span className="pack-badge" aria-label={`${n} sobres o figuritas para pegar`}>{n}</span> : null;
}
