/**
 * Imagen del resultado para compartir (formato historia 1080×1920): logo, reto del día, resultado, la grilla
 * de intentos (los mismos emojis del texto), puntos, racha y el link. En el celu se comparte como archivo
 * (WhatsApp, Instagram…); en la compu se descarga.
 */
import { SITE_URL } from "./site";

export type ShareCard = { game: string; day: number; won: boolean; headline: string; lines: string[]; pts?: number; streak?: number; path: string };

const W = 1080, H = 1920;
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

export async function renderShareCard(d: ShareCard): Promise<Blob | null> {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  // Las tipografías de la marca tienen que estar cargadas antes de dibujar (si no, sale una genérica).
  await Promise.all(["900 100px 'Barlow Condensed'", "800 40px Montserrat", "700 34px Montserrat"].map((f) => document.fonts?.load(f).catch(() => null)));
  await document.fonts?.ready;
  const DISPLAY = "'Barlow Condensed', Impact, sans-serif", TEXT = "Montserrat, system-ui, sans-serif";
  // Fondo: azul noche con luz de estadio verde arriba y franjas de césped.
  const g = c.createRadialGradient(W / 2, 0, 50, W / 2, 200, 1300); g.addColorStop(0, d.won ? "#1d6b42" : "#3a3f55"); g.addColorStop(1, "#07122a");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,0.03)"; for (let x = 0; x < W; x += 180) c.fillRect(x, 0, 90, H);
  // Logo.
  const logo = await loadImg("/brand/imagotipo.png");
  if (logo) { const lw = 560, lh = lw * logo.height / logo.width; c.drawImage(logo, (W - lw) / 2, 120, lw, lh); }
  else { c.fillStyle = "#fff"; c.font = `900 80px ${DISPLAY}`; c.textAlign = "center"; c.fillText("FÚTBOL DE PRIMERA", W / 2, 220); }
  c.textAlign = "center";
  // Juego y número del día.
  c.fillStyle = "#22D169"; roundRect(c, W / 2 - 300, 360, 600, 76, 38); c.fill();
  c.fillStyle = "#062312"; c.font = `800 40px ${TEXT}`; c.fillText(`${d.game} · #${d.day}`.toUpperCase(), W / 2, 412);
  // Resultado.
  c.fillStyle = "#fff"; c.font = `900 ${d.headline.length > 14 ? 110 : 150}px ${DISPLAY}`; c.fillText(d.headline.toUpperCase(), W / 2, 600);
  // Grilla de intentos (emojis) dentro de una tarjeta.
  const lines = d.lines.filter(Boolean).slice(0, 9);
  const size = lines.length > 6 ? 70 : 90, gap = size * 1.18;
  const boxH = Math.max(220, lines.length * gap + 80);
  c.fillStyle = "rgba(255,255,255,0.07)"; roundRect(c, 90, 680, W - 180, boxH, 40); c.fill();
  c.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", ${TEXT}`; c.fillStyle = "#fff";
  lines.forEach((l, i) => c.fillText(l, W / 2, 680 + 40 + size + i * gap - size * 0.1, W - 240));
  // Puntos y racha.
  const y0 = 680 + boxH + 70;
  const stats = [d.pts !== undefined ? [String(d.pts), "PUNTOS"] : null, d.streak ? [`${d.streak}`, "DÍAS DE RACHA"] : null].filter(Boolean) as string[][];
  stats.forEach(([v, k], i) => {
    const x = stats.length === 1 ? W / 2 : W / 2 + (i ? 230 : -230);
    c.fillStyle = "#ffd84a"; c.font = `900 120px ${DISPLAY}`; c.fillText(v, x, y0 + 110);
    c.fillStyle = "rgba(255,255,255,0.75)"; c.font = `700 34px ${TEXT}`; c.fillText(k, x, y0 + 160);
  });
  // Llamado y link.
  c.fillStyle = "#fff"; c.font = `900 84px ${DISPLAY}`; c.fillText("¿LO SACÁS VOS?", W / 2, H - 300);
  c.fillStyle = "#22D169"; roundRect(c, 120, H - 250, W - 240, 110, 55); c.fill();
  c.fillStyle = "#062312"; c.font = `800 46px ${TEXT}`; c.fillText(SITE_URL.replace(/^https?:\/\//, ""), W / 2, H - 178);
  c.fillStyle = "rgba(255,255,255,0.6)"; c.font = `600 32px ${TEXT}`; c.fillText("Retos de fútbol nuevos todos los días · Gratis", W / 2, H - 80);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}

/** Comparte la imagen (o la descarga si el dispositivo no puede compartir archivos). Devuelve cómo salió. */
export async function shareCardImage(d: ShareCard, text: string): Promise<"shared" | "downloaded" | "cancel" | "fail"> {
  const blob = await renderShareCard(d);
  if (!blob) return "fail";
  const file = new File([blob], `futbol-de-primera-${d.day}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return "shared"; }
    catch (e) { return (e as Error).name === "AbortError" ? "cancel" : "fail"; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}

export type YearCard = { year: number; name: string; played: number; won: number; days: number; best: number; points: number; favorite?: string; stickers: number; stickersTotal: number };

/** Tarjeta de fin de año "Tu 2026 futbolero" (1080×1920) con lo que jugó la persona. */
export async function renderYearCard(d: YearCard): Promise<Blob | null> {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  await Promise.all(["900 100px 'Barlow Condensed'", "800 40px Montserrat", "700 34px Montserrat"].map((f) => document.fonts?.load(f).catch(() => null)));
  await document.fonts?.ready;
  const DISPLAY = "'Barlow Condensed', Impact, sans-serif", TEXT = "Montserrat, system-ui, sans-serif";
  const g = c.createRadialGradient(W / 2, 0, 50, W / 2, 200, 1400); g.addColorStop(0, "#1d6b42"); g.addColorStop(1, "#07122a");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,0.03)"; for (let x = 0; x < W; x += 180) c.fillRect(x, 0, 90, H);
  const logo = await loadImg("/brand/imagotipo.png");
  if (logo) { const lw = 480, lh = lw * logo.height / logo.width; c.drawImage(logo, (W - lw) / 2, 100, lw, lh); }
  c.textAlign = "center";
  c.fillStyle = "#ffd84a"; c.font = `900 150px ${DISPLAY}`; c.fillText(`TU ${d.year}`, W / 2, 470);
  c.fillStyle = "#fff"; c.font = `900 190px ${DISPLAY}`; c.fillText("FUTBOLERO", W / 2, 630);
  if (d.name) { c.fillStyle = "rgba(255,255,255,0.8)"; c.font = `700 44px ${TEXT}`; c.fillText(d.name.slice(0, 26), W / 2, 700); }
  const cells: [string, string][] = [
    [String(d.played), "RETOS JUGADOS"], [String(d.won), "GANADOS"],
    [`${d.best}`, "MEJOR RACHA 🔥"], [String(d.days), "DÍAS JUGANDO"],
    [`${d.stickers}/${d.stickersTotal}`, "FIGURITAS"], [String(d.points), "PUNTOS"],
  ];
  cells.forEach(([v, k], i) => {
    const x = 90 + (i % 2) * 450, y = 770 + Math.floor(i / 2) * 250;
    c.fillStyle = "rgba(255,255,255,0.07)"; roundRect(c, x, y, 410, 210, 36); c.fill();
    c.fillStyle = "#fff"; c.font = `900 120px ${DISPLAY}`; c.fillText(v, x + 205, y + 125);
    c.fillStyle = "rgba(255,255,255,0.7)"; c.font = `700 30px ${TEXT}`; c.fillText(k, x + 205, y + 180);
  });
  if (d.favorite) { c.fillStyle = "#22D169"; c.font = `800 44px ${TEXT}`; c.fillText(`Tu juego favorito: ${d.favorite}`, W / 2, 1600); }
  c.fillStyle = "#fff"; c.font = `900 84px ${DISPLAY}`; c.fillText("¿CUÁL ES EL TUYO?", W / 2, H - 300);
  c.fillStyle = "#22D169"; roundRect(c, 120, H - 250, W - 240, 110, 55); c.fill();
  c.fillStyle = "#062312"; c.font = `800 46px ${TEXT}`; c.fillText(SITE_URL.replace(/^https?:\/\//, ""), W / 2, H - 178);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}

export async function shareYearCard(d: YearCard, text: string): Promise<"shared" | "downloaded" | "cancel" | "fail"> {
  const blob = await renderYearCard(d);
  if (!blob) return "fail";
  const file = new File([blob], `mi-${d.year}-futbolero.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (x: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return "shared"; }
    catch (e) { return (e as Error).name === "AbortError" ? "cancel" : "fail"; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}
