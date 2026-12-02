"use client";
/** Ajustes (engranaje): idioma, sonido, colores del club y accesibilidad. */
import { useEffect, useRef, useState } from "react";
import { LANGS, getLang, setLang, type Lang } from "@/lib/i18n";
import { applyLang } from "@/lib/translate-dom";
import { isMuted, play, setMuted } from "@/lib/sound";
import { getSettings, setSetting, type Settings } from "@/lib/settings";
import { track } from "@/lib/metrics";

const A11Y: { k: keyof Settings; title: string; desc: string }[] = [
  { k: "colorblind", title: "Modo daltónico", desc: "Aciertos en naranja y \"cerca\" en azul, con un símbolo en cada casillero (✓ ~ ✗). También cambia los cuadraditos que compartís." },
  { k: "contrast", title: "Alto contraste", desc: "Textos y bordes más marcados." },
  { k: "bigText", title: "Letra más grande", desc: "Agranda los textos de toda la página." },
  { k: "calm", title: "Reducir animaciones", desc: "Sin movimientos, giros ni confeti." },
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)}><i /></button>;
}

export function SettingsDialog({ open, onClose, onColors, onLang }: { open: boolean; onClose: () => void; onColors: () => void; onLang?: (l: Lang) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [s, setS] = useState<Settings>(getSettings);
  const [lang, setL] = useState<Lang>("es");
  const [muted, setM] = useState(false);
  useEffect(() => { if (open) { setS(getSettings()); setL(getLang()); setM(isMuted()); } }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => { setS(setSetting(k, v)); play("click"); track("setting", { k, v: String(v) }); };

  return (
    <dialog ref={ref} className="theme-dialog settings-dialog" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="theme-body">
        <button className="icon-btn howto-close" onClick={onClose} aria-label="Cerrar">✕</button>
        <h2>Ajustes</h2>

        <section className="set-group">
          <h3>Idioma</h3>
          <div className="seg seg-3" role="radiogroup" aria-label="Idioma" data-notranslate>
            {LANGS.filter((l) => l.ready).map((l) => (
              <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} className={lang === l.code ? "on" : ""}
                onClick={() => { setLang(l.code); setL(l.code); applyLang(l.code); onLang?.(l.code); play("click"); }}>
                <span aria-hidden>{l.flag}</span> {l.name}
              </button>
            ))}
          </div>
        </section>

        <section className="set-group">
          <div className="set-row">
            <div><b>Sonido</b><span>Efectos al jugar.</span></div>
            <Toggle on={!muted} label="Sonido" onChange={(v) => { setMuted(!v); setM(!v); if (v) play("click"); }} />
          </div>
          <div className="set-row">
            <div><b>Colores de tu club</b><span>La página se viste con los colores de tu equipo.</span></div>
            <button className="btn" onClick={() => { onClose(); onColors(); }}>Elegir</button>
          </div>
        </section>

        <section className="set-group">
          <h3>Accesibilidad</h3>
          {A11Y.map((o) => (
            <div key={o.k} className="set-row">
              <div><b>{o.title}</b><span>{o.desc}</span></div>
              <Toggle on={s[o.k]} label={o.title} onChange={(v) => set(o.k, v)} />
            </div>
          ))}
          {s.colorblind && (
            <div className="set-demo" aria-hidden>
              <span className="cell hit">✓</span><span className="cell near">~</span><span className="cell">✗</span>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
