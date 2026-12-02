/**
 * Ajustes de accesibilidad y comodidad. Se guardan en el navegador y se aplican como clases en <html>
 * (antes de pintar, con SETTINGS_BOOT), así no hay parpadeo.
 */
import { read, write } from "./storage";

export interface Settings {
  /** Modo daltónico: acierto en azul, "cerca" en naranja y un símbolo en cada casillero. */
  colorblind: boolean;
  /** Alto contraste: textos y bordes más marcados. */
  contrast: boolean;
  /** Letra más grande. */
  bigText: boolean;
  /** Sin animaciones ni movimientos. */
  calm: boolean;
}
export const DEFAULT_SETTINGS: Settings = { colorblind: false, contrast: false, bigText: false, calm: false };
const KEY = "settings";
const CLASS: Record<keyof Settings, string> = { colorblind: "a11y-cb", contrast: "a11y-hc", bigText: "a11y-big", calm: "a11y-calm" };

export const getSettings = (): Settings => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEY, {}) });
export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  const s = { ...getSettings(), [k]: v };
  write(KEY, s);
  applySettings(s);
  return s;
}
export function applySettings(s: Settings = getSettings()) {
  if (typeof document === "undefined") return;
  (Object.keys(CLASS) as (keyof Settings)[]).forEach((k) => document.documentElement.classList.toggle(CLASS[k], !!s[k]));
}
/** En modo daltónico, los cuadraditos de los resultados compartidos pasan a naranja (acierto) y azul (cerca), como en Wordle. */
export function shareEmoji(text: string): string {
  if (typeof window === "undefined" || !getSettings().colorblind) return text;
  return text.replace(/🟩/g, "🟧").replace(/🟨/g, "🟦");
}
export const SETTINGS_BOOT = `try{var s=JSON.parse(localStorage.getItem("primera:v1:settings")||"{}"),c=document.documentElement.classList;if(s.colorblind)c.add("a11y-cb");if(s.contrast)c.add("a11y-hc");if(s.bigText)c.add("a11y-big");if(s.calm)c.add("a11y-calm");}catch(e){}`;
