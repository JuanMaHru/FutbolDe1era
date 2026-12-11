/**
 * Efectos de sonido sintetizados con Web Audio (sin archivos, sin derechos de terceros).
 * Solo suenan después de una interacción del usuario, como exige el navegador.
 */
import { read, write } from "./storage";

export type Sfx = "kick" | "flip" | "near" | "hit" | "win" | "lose" | "click" | "whistle" | "rip" | "card" | "shine" | "mythic" | "goal" | "save" | "out" | "tick" | "heart" | "post";

let ctx: AudioContext | null = null;
let muted: boolean | null = null;

export function isMuted(): boolean {
  if (muted === null) muted = read<boolean>("muted", false);
  return muted;
}
export function setMuted(v: boolean) {
  muted = v;
  write("muted", v);
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.2, slideTo?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(c.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function noise(c: AudioContext, start: number, dur: number, gain: number, filterFreq: number, q = 0.8) {
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = filterFreq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(start);
}

/** Silbato de árbitro: dos tonos agudos con trino. */
function whistle(c: AudioContext, t: number, dur: number) {
  const o = c.createOscillator();
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.value = 2900;
  lfo.frequency.value = 28;
  lfoGain.gain.value = 120;
  lfo.connect(lfoGain).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
  g.gain.setValueAtTime(0.09, t + dur - 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); lfo.start(t);
  o.stop(t + dur); lfo.stop(t + dur);
}

export function play(s: Sfx) {
  if (isMuted()) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.01;
  switch (s) {
    case "click":
      tone(c, 660, t, 0.06, "triangle", 0.08);
      break;
    case "kick": // patada: golpe grave + chasquido
      tone(c, 150, t, 0.16, "sine", 0.5, 45);
      noise(c, t, 0.06, 0.25, 1800, 1.2);
      break;
    case "flip":
      tone(c, 420, t, 0.05, "triangle", 0.05);
      break;
    case "near":
      tone(c, 520, t, 0.08, "triangle", 0.07);
      break;
    case "hit":
      tone(c, 780, t, 0.1, "triangle", 0.08);
      break;
    case "win": // silbato + hinchada + acorde
      whistle(c, t, 0.35);
      noise(c, t + 0.2, 2.2, 0.35, 900, 0.4);
      [523, 659, 784, 1046].forEach((f, i) => tone(c, f, t + 0.25 + i * 0.09, 0.5, "triangle", 0.09));
      break;
    case "whistle": // pitazo inicial
      whistle(c, t, 0.5);
      break;
    case "rip": // sobre que se rasga: ruido que sube de agudo
      noise(c, t, 0.32, 0.4, 2400, 0.6);
      noise(c, t + 0.12, 0.25, 0.3, 4200, 0.9);
      break;
    case "card": // figurita común: "fsst" de papel + toque
      noise(c, t, 0.12, 0.18, 3000, 1.4);
      tone(c, 520, t + 0.05, 0.12, "triangle", 0.07);
      break;
    case "shine": // estrella: arpegio brillante
      [880, 1109, 1319, 1760].forEach((f, i) => tone(c, f, t + i * 0.07, 0.45, "sine", 0.08));
      noise(c, t + 0.05, 0.6, 0.06, 7000, 2);
      break;
    case "mythic": // leyenda: subida grave + coro de acordes + destello
      tone(c, 110, t, 0.9, "sawtooth", 0.06, 440);
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(c, f, t + 0.6 + i * 0.06, 1.2, "triangle", 0.07));
      noise(c, t + 0.6, 1.4, 0.12, 6000, 1.5);
      break;
    case "goal": // gol: red + rugido de la hinchada + cornetas + acorde
      noise(c, t, 0.18, 0.3, 4200, 1.2);
      noise(c, t + 0.05, 3.0, 0.5, 800, 0.35);
      noise(c, t + 0.3, 2.4, 0.22, 1700, 0.6);
      tone(c, 233, t + 0.1, 0.55, "sawtooth", 0.07);
      tone(c, 311, t + 0.1, 0.55, "sawtooth", 0.06);
      tone(c, 349, t + 0.7, 0.7, "sawtooth", 0.07);
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(c, f, t + 0.25 + i * 0.08, 0.6, "triangle", 0.08));
      break;
    case "save": // atajada: palmazo del guante + "uhhh" de la tribuna
      tone(c, 130, t, 0.14, "sine", 0.55, 55);
      noise(c, t, 0.07, 0.3, 2600, 1.4);
      noise(c, t + 0.12, 1.1, 0.22, 650, 0.5);
      tone(c, 392, t + 0.15, 0.5, "triangle", 0.05, 294);
      break;
    case "out": // afuera: la pelota se va y la hinchada se agarra la cabeza
      tone(c, 520, t, 0.5, "triangle", 0.07, 160);
      noise(c, t + 0.05, 1.3, 0.2, 500, 0.5);
      break;
    case "post": // palo: golpe seco metálico
      tone(c, 880, t, 0.25, "triangle", 0.2, 600);
      tone(c, 1320, t, 0.18, "sine", 0.08);
      noise(c, t, 0.05, 0.25, 5000, 1.5);
      break;
    case "tick": // cuenta regresiva
      tone(c, 1000, t, 0.05, "square", 0.05);
      break;
    case "heart": // latido de suspenso
      tone(c, 70, t, 0.12, "sine", 0.4, 45);
      tone(c, 62, t + 0.2, 0.14, "sine", 0.32, 40);
      break;
    case "lose": // tres pitazos finales
      whistle(c, t, 0.22);
      whistle(c, t + 0.3, 0.22);
      whistle(c, t + 0.6, 0.6);
      break;
  }
}
