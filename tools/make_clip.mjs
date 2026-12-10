/**
 * Genera clips verticales (1080×1920, MP4) para TikTok / Reels / Shorts a partir de /clip.
 *   node tools/make_clip.mjs --base https://futbol-de1era.vercel.app --n 3 --formato mezcla
 * Opciones: --base (sitio), --n (cuántos), --formato (tray | quien | ordenar | vale | trivia | curiosidades | hoy | mezcla), --fecha (MM-DD, para "hoy"), --seed (para repetir uno),
 *           --id (jugador puntual, en tray/quien), --out (carpeta, por defecto clips/),
 *           --voice (voz de edge-tts; por defecto es-AR-TomasNeural; "none" = sin voz),
 *           --velocidad (ej. -4%, +0%, +10%), --efectos (suaves | ninguno: solo voz, para sumar música desde TikTok/Instagram).
 * El guion (escenas, voz = subtítulos, efectos) lo arma la página (src/components/Clip.tsx) y lo deja en window.__clip.
 * Por cada clip deja: <nombre>.mp4, <nombre>.jpg (portada) y <nombre>.txt (descripción con hashtags y el texto de la voz).
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3000");
const N = Number(arg("n", "1"));
const OUT = arg("out", "clips");
const VOICE = arg("voice", "es-AR-TomasNeural");
const SFX = arg("efectos", "suaves");
const RATE = arg("velocidad", "-4%"); // más lento que el normal suena menos apurado y menos robótico
const FORMATS = ["tray", "quien", "ordenar", "vale", "trivia", "curiosidades", "hoy", "ttray", "tfoto", "tsabes"];
const FECHA = arg("fecha", "");
const FORMATO = arg("formato", "mezcla");
mkdirSync(OUT, { recursive: true });
const tmp = join(OUT, ".tmp"); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function tts(text, file) {
  if (VOICE === "none") return false;
  const r = spawnSync("edge-tts", ["--voice", VOICE, `--rate=${RATE.startsWith("-") || RATE.startsWith("+") ? RATE : "+" + RATE}`, "--text", text, "--write-media", file], { stdio: "ignore", timeout: 60000 });
  return r.status === 0 && existsSync(file);
}
// Efectos sintetizados (sin derechos de terceros), bajitos.
const sfx = (file, expr) => { const f = join(tmp, file); execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", expr, "-ar", "44100", "-ac", "2", f], { stdio: "ignore" }); return f; };
const FX = {
  whoosh: [sfx("whoosh.wav", "anoisesrc=d=0.45:c=pink:a=0.5,highpass=f=700,lowpass=f=6000,afade=t=in:d=0.18,afade=t=out:st=0.18:d=0.27"), 0.45],
  tick: [sfx("tick.wav", "sine=f=1250:d=0.09,afade=t=out:st=0.02:d=0.07"), 0.35],
  pop: [sfx("pop.wav", "aevalsrc='0.5*sin(2*PI*(380+500*exp(-30*t))*t)*exp(-18*t)':d=0.25:s=44100"), 0.5],
  ding: [sfx("ding.wav", "aevalsrc='0.22*(sin(2*PI*784*t)+sin(2*PI*988*t)+sin(2*PI*1175*t)+sin(2*PI*1568*t))*exp(-2.6*t)':d=1.8:s=44100"), 0.6],
  crowd: [sfx("crowd.wav", "anoisesrc=d=3.2:c=brown:a=0.45,bandpass=f=900:w=800,afade=t=in:d=0.3,afade=t=out:st=2:d=1.2"), 0.45],
};

const CAPTION = {
  tray: ["¿Lo adivinaste antes de la respuesta? ⚽ Contá con cuántos clubes lo sacaste.", "#futbol #quienes #trayectoria #futbolargentino #retofutbolero #futbolde1era"],
  quien: ["¿Con cuántas pistas lo sacaste? ⚽ Comentalo.", "#futbol #quienes #adivinaeljugador #futbolargentino #retofutbolero #futbolde1era"],
  ordenar: ["¿Cuántos pusiste en el lugar correcto? ⚽ Contalo en los comentarios.", "#futbol #valordemercado #ranking #futbolargentino #retofutbolero #futbolde1era"],
  vale: ["¿Le pegaste? ⚽ Comentá a quién elegiste.", "#futbol #valordemercado #masomenos #futbolargentino #retofutbolero #futbolde1era"],
  trivia: ["3 preguntas de fútbol. ¿Cuántas sacaste? ⚽ Comentá tu resultado.", "#futbol #trivia #preguntasdefutbol #futbolargentino #retofutbolero #futbolde1era"],
  curiosidades: ["¿Cuál de estas no sabías? ⚽ Contalo en los comentarios.", "#futbol #curiosidades #datosdefutbol #historiadelfutbol #sabiasque #futbolde1era"],
  ttray: ["¿Quién es? Comentá antes de que te lo diga ⚽", "#futbol #quienes #adivinaeljugador #futbolargentino #quizfutbol #futbolde1era"],
  tsabes: ["¿Cuánto sabés de fútbol? 5 preguntas, sin opciones ⚽ Comentá cuántas sacaste.", "#futbol #quizfutbol #trivia #cuantosabesdefutbol #futbolargentino #futbolde1era"],
  tfoto: ["¿A los cuántos segundos lo reconociste? ⚽ Comentá.", "#futbol #adivinaeljugador #quizfutbol #futbolargentino #futbolde1era"],
  hoy: ["Un día como hoy en el fútbol. ¿Te acordabas? ⚽", "#futbol #undiacomohoy #efemerides #historiadelfutbol #futbolargentino #futbolde1era"],
};

const browser = await chromium.launch();
const base = Number(arg("seed", String(Math.floor(Math.random() * 1e5))));
for (let k = 0; k < N; k++) {
  const seed = base + k;
  // "mezcla": en una tanda no repite "hoy" (sería el mismo día).
  const mix = k > 0 ? FORMATS.filter((f) => f !== "hoy") : FORMATS;
  const fmt = FORMATS.includes(FORMATO) ? FORMATO : mix[(base + k) % mix.length];
  const id = arg("id", "");
  const url = `${BASE}/clip?f=${fmt}&seed=${seed}${id ? `&id=${id}` : ""}${FECHA ? `&d=${FECHA}` : ""}`;
  // Pasada previa (sin grabar): se genera la voz de cada línea y se mide cuánto dura de verdad,
  // así la página arma las escenas con esos tiempos y una frase nunca se pisa con la siguiente.
  const vfiles = new Map(), vd = {};
  if (VOICE !== "none") {
    const pre = await browser.newPage();
    await pre.goto(url, { waitUntil: "networkidle" });
    await pre.waitForFunction(() => window.__clip, null, { timeout: 30000 });
    const lines0 = (await pre.evaluate(() => window.__clip)).lines;
    await pre.close();
    lines0.forEach(([, text], i) => {
      const f = join(tmp, `v${k}-${i}.mp3`);
      if (!tts(text, f)) return;
      const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
      if (d > 0) { vfiles.set(text, f); vd[text] = d; }
    });
  }
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: { width: 1080, height: 1920 } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(`${url}${Object.keys(vd).length ? `&vd=${encodeURIComponent(JSON.stringify(vd))}` : ""}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__clip, null, { timeout: 30000 });
  const offset = (Date.now() - t0) / 1000;
  const info = await page.evaluate(() => window.__clip);
  await page.waitForTimeout(info.total * 1000 + 400);
  await ctx.close();
  const webm = readdirSync(tmp).filter((f) => f.endsWith(".webm")).map((f) => join(tmp, f))[0];
  const name = `${new Date().toISOString().slice(0, 10)}-${fmt}-${slug(info.name)}`.slice(0, 90);

  // Voz: cada línea del guion en su momento (son las mismas que se ven como subtítulos).
  const voice = info.lines.filter(([, text]) => vfiles.has(text)).map(([at, text]) => ({ at, text, file: vfiles.get(text), dur: vd[text] }));
  // Aviso si, aun así, una voz empieza antes de que termine la anterior.
  voice.forEach((a, i) => { if (i && voice[i - 1].at + voice[i - 1].dur > a.at + 0.05) console.warn(`  ⚠ voz pisada en ${a.at.toFixed(1)} s: "${a.text.slice(0, 40)}"`); });
  const total = info.total + 0.2;
  const cues = [
    ...(SFX === "ninguno" ? [] : info.cues.map(([at, kind]) => ({ file: FX[kind][0], at, vol: FX[kind][1] }))),
    ...voice.map((a) => ({ file: a.file, at: a.at, vol: 1.6 })),
  ];
  if (!cues.length) cues.push({ file: sfx("mute.wav", `anullsrc=r=44100:cl=stereo:d=${total.toFixed(2)}`), at: 0, vol: 1 });

  const mp4 = join(OUT, `${name}.mp4`);
  const args = ["-y", "-ss", offset.toFixed(2), "-i", webm];
  cues.forEach((c) => args.push("-i", c.file));
  const parts = cues.map((c, i) => `[${i + 1}:a]adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)},volume=${c.vol}[a${i}]`).join(";");
  args.push("-filter_complex", `${parts};${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,alimiter=limit=0.9[aout]`,
    "-map", "0:v", "-map", "[aout]", "-t", total.toFixed(2), "-c:a", "aac", "-b:a", "160k");
  args.push("-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", mp4);
  execFileSync("ffmpeg", args, { stdio: "ignore" });
  // Portada: el momento de la revelación.
  execFileSync("ffmpeg", ["-y", "-ss", (info.reveal + 0.9).toFixed(2), "-i", mp4, "-frames:v", "1", "-q:v", "3", join(OUT, `${name}.jpg`)], { stdio: "ignore" });

  const [text, tags] = CAPTION[fmt];
  writeFileSync(join(OUT, `${name}.txt`), [text, "", "Retos de fútbol nuevos todos los días, gratis: futbol-de1era.vercel.app", "", tags, "",
    "--- Voz (para 'Texto a voz' si el video salió sin voz) ---", ...info.lines.map(([, t]) => t)].join("\n") + "\n");
  rmSync(webm);
  voice.forEach((a) => rmSync(a.file, { force: true }));
  console.log(`✓ ${mp4} (${fmt}: ${info.name}, ${info.total.toFixed(1)} s, ${voice.length ? "con voz" : "sin voz"})`);
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
