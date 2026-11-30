"use client";
/**
 * Figurita estilo álbum clásico (inspirada en las de los Mundiales): foto sobre fondo con los colores del club,
 * escudo y número arriba, franja de abajo con el nombre integrado y los datos. Estrellas con borde dorado y brillo;
 * leyendas con borde holográfico.
 */
import { useState } from "react";
import playersData from "@/data/players.json";
import type { Sticker as S } from "@/lib/album";
import { photoOf } from "@/lib/game/bios";
import { COUNTRIES, POSITIONS } from "@/lib/game/meta";
import { clubName, clubStyle } from "@/lib/clubs";
import { Crest } from "./art/Crest";

const INFO = new Map((playersData as { id: string; position: string; birthDate: string }[]).map((p) => [p.id, p]));

export function Sticker({ s, className = "", style, onClick }: { s: S; className?: string; style?: React.CSSProperties; onClick?: () => void }) {
  const ph = photoOf(s.id);
  const [bad, setBad] = useState(false);
  const c = clubStyle(s.club).colors;
  const c1 = c[0], c2 = c[1] === c[0] ? (c[2] ?? "#ffffff") : c[1];
  const parts = s.name.split(" ");
  const last = parts.length > 1 ? parts.slice(1).join(" ") : s.name;
  const first = parts.length > 1 ? parts[0] : "";
  const info = INFO.get(s.id);
  const pos = info ? POSITIONS[info.position]?.label ?? info.position : "";
  const year = info?.birthDate?.slice(0, 4);
  const flag = COUNTRIES[s.nationality];
  return (
    <figure className={`stk2 r-${s.rarity} ${className}`} style={{ ...style, "--k1": c1, "--k2": c2 } as React.CSSProperties} onClick={onClick}
      title={ph ? `Foto: ${ph.author} · ${ph.license}` : s.name}>
      <div className="stk2-art">
        <span className="stk2-stripes" aria-hidden />
        {ph && !bad ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ph.url} alt={s.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />
        ) : <span className="stk2-nophoto"><Crest club={s.club} size={64} /></span>}
        <span className="stk2-crest"><Crest club={s.club} size={26} /></span>
        <span className="stk2-n">{s.n}</span>
        {s.rarity !== "comun" && <span className="stk2-ribbon">{s.rarity === "leyenda" ? "Leyenda" : "Estrella"}</span>}
        {flag && <span className="stk2-flag" title={flag.name}>{flag.flag}</span>}
      </div>
      <figcaption className="stk2-band">
        {first && <span className="stk2-first">{first}</span>}
        <b className="stk2-last" style={last.length > 10 ? { fontSize: `${Math.max(8.5, 150 / last.length)}cqw` } : undefined}>{last}</b>
        <span className="stk2-data">{s.note ?? clubName(s.club)}{pos ? ` · ${pos}` : ""}{year ? ` · ${year}` : ""}</span>
        {ph && <a className="stk2-credit" href={ph.page} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>Foto: {ph.author} · {ph.license}</a>}
      </figcaption>
      {s.rarity !== "comun" && <span className="stk2-foil" aria-hidden />}
    </figure>
  );
}
