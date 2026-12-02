"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LANGS, getLang, initLang, setLang, t, type Lang } from "@/lib/i18n";
import { applyLang } from "@/lib/translate-dom";
import { SOCIAL } from "@/lib/site";
import { isMuted, play } from "@/lib/sound";
import { IconInstagram, IconTikTok, IconX } from "./Icons";
import { SettingsDialog } from "./SettingsDialog";
import { applySettings } from "@/lib/settings";
import { ThemePicker } from "./ThemePicker";
import { DonateButton } from "./Donate";
import { Crest } from "./art/Crest";
import { BrandLogo, BrandSymbol } from "./Brand";
import { PackBadge } from "./Album";
import { DEFAULT_THEME, currentTheme, setTheme } from "@/lib/theme";
import { useProfile } from "./useProfile";
import { repBalance } from "@/lib/progress";
import { EXTRA_ICONS, TABS } from "./TabBar";

const ICONS = { instagram: IconInstagram, x: IconX, tiktok: IconTikTok };

function IconGear() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function Header() {
  const path = usePathname();
  const profile = useProfile();
  const [, setM] = useState(false);
  const [lang, setL] = useState<Lang>("es");
  const [langMsg, setLangMsg] = useState("");
  const [themeOpen, setThemeOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false);
  const [theme, setThemeName] = useState(DEFAULT_THEME);

  useEffect(() => {
    applySettings();
    initLang();
    setL(getLang());
    if (getLang() !== "es") applyLang(getLang());
    setM(isMuted());
    const th = currentTheme();
    setThemeName(th);
    setTheme(th); // re-aplica por si cambió la fórmula de colores
  }, []);

  const links = [
    { href: "/", label: t("nav.games"), active: path === "/" },
    { href: "/carrera", label: "Carrera", active: path.startsWith("/carrera") },
    { href: "/album", label: "Álbum", active: path.startsWith("/album") },
    { href: "/tienda", label: "Tienda", active: path.startsWith("/tienda") },
    { href: "/ligas", label: t("nav.leagues"), active: path.startsWith("/ligas") },
    { href: "/archivo", label: t("nav.archive"), active: path.startsWith("/archivo") },
    { href: "/perfil", label: "Perfil", active: path.startsWith("/perfil") },
  ];

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <div className="socials">
            <span className="topbar-label">{t("top.follow")}</span>
            {SOCIAL.map((s) => {
              const I = ICONS[s.id];
              return s.url ? (
                <a key={s.id} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label} className="icon-btn"><I /></a>
              ) : (
                <span key={s.id} className="icon-btn disabled" title={`${s.label} · ${t("top.soon")}`} aria-label={`${s.label} (${t("top.soon")})`}><I /></span>
              );
            })}
          </div>
          <div className="topbar-right">
            <DonateButton />
            <div className="langs" role="group" aria-label="Idioma" data-notranslate>
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  className={`lang ${lang === l.code ? "active" : ""} ${l.ready ? "" : "soon"}`}
                  aria-pressed={lang === l.code}
                  title={l.ready ? l.name : `${l.name} · ${t("top.soon")}`}
                  onClick={() => {
                    if (!l.ready) {
                      setLangMsg(`${l.name}: ${t("top.soon").toLowerCase()} 🚧`);
                      setTimeout(() => setLangMsg(""), 1800);
                      return;
                    }
                    setLang(l.code);
                    setL(l.code);
                    applyLang(l.code);
                  }}
                >
                  <span aria-hidden>{l.flag}</span> {l.label}
                </button>
              ))}
            </div>
            <button className="theme-btn" onClick={() => { play("click"); setThemeOpen(true); }} aria-label="Elegir colores de tu club" title="Tus colores">
              {theme === DEFAULT_THEME ? <span className="swatch" style={{ width: 20, height: 20, "--a": "var(--accent)", "--b": "var(--bg)" } as React.CSSProperties} /> : <Crest club={theme} size={22} />}
              <span>Colores</span>
            </button>
            <button className="icon-btn" aria-label="Ajustes" title="Ajustes" onClick={() => { play("click"); setSetOpen(true); }}>
              <IconGear />
            </button>
          </div>
        </div>
      </div>
      <header className="header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Fútbol de Primera, inicio">
          <span className="brand-full"><BrandLogo height={46} /></span>
          <span className="brand-small"><BrandSymbol size={38} /></span>
        </Link>
        <nav className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`nav-link ${l.active ? "active" : ""}`}>
              <span className="nav-ico">{TABS.find((x) => x.href === l.href)?.icon ?? EXTRA_ICONS[l.href]}</span>{l.label}{l.href === "/album" && <PackBadge />}
            </Link>
          ))}
          <Link href="/tienda" className="rep-pill" title="Tu reputación: gastala en la tienda">
            <span className="rep-star" aria-hidden>★</span> {profile ? repBalance(profile) : 0}
          </Link>
        </nav>
      </div>
      </header>
      <div className="club-ribbon" aria-hidden />
      {langMsg && <div className="toast" role="status">{langMsg}</div>}
      <SettingsDialog open={setOpen} onClose={() => { setSetOpen(false); setM(isMuted()); }} onColors={() => setThemeOpen(true)} onLang={setL} />
      <ThemePicker open={themeOpen} onClose={() => { setThemeOpen(false); setThemeName(currentTheme()); }} />
    </>
  );
}
