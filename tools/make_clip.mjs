/**
 * Genera clips verticales (1080×1920, MP4) para TikTok / Reels / Shorts a partir de /clip.
 *   node tools/make_clip.mjs --base https://futbol-de1era.vercel.app --n 3
 * Opciones: --base (sitio), --n (cuántos), --seed (para repetir uno), --id (jugador puntual), --out (carpeta, por defecto clips/),
 *           --voice (voz de edge-tts; por defecto es-AR-TomasNeural; "none" = sin voz).
 * Por cada clip deja: <nombre>.mp4, <nombre>.jpg (portada) y <nombre>.txt (descripción con hashtags y el texto de la voz).
 * La voz usa edge-tts (pip install edge-tts) y necesita internet; si no está, el clip sale sin voz y en el .txt
 * queda el texto para pegarlo en la voz de TikTok ("Texto a voz").
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3000");
const N = Number(arg("n", "1"));
const OUT = arg("out", "clips");
const VOICE = arg("voice", "es-AR-TomasNeural");
/** Efectos: "suaves" (whoosh, tic y festejo bajitos), "ninguno" (solo voz: para sumar música en TikTok/Instagram). */
const SFX = arg("efectos", "suaves");
const T = { hook: 2.6, perClub: 1.5, think: 3.2, reveal: 3.4, cta: 3.6 }; // igual que CLIP_TIMES en src/components/Clip.tsx
mkdirSync(OUT, { recursive: true });
const tmp = join(OUT, ".tmp"); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function tts(text, file) {
  if (VOICE === "none") return false;
  const r = spawnSync("edge-tts", ["--voice", VOICE, "--rate=+8%", "--text", text, "--write-media", file], { stdio: "ignore", timeout: 60000 });
  return r.status === 0 && existsSync(file);
}

const browser = await chromium.launch();
for (let k = 0; k < N; k++) {
  const seed = Number(arg("seed", String(Math.floor(Math.random() * 1e5)))) + k;
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: { width: 1080, height: 1920 } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const id = arg("id", "");
  await page.goto(`${BASE}/clip?seed=${seed}${id ? `&id=${id}` : ""}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__clip, null, { timeout: 30000 });
  const offset = (Date.now() - t0) / 1000;
  const info = await page.evaluate(() => window.__clip);
  await page.waitForTimeout(info.total * 1000 + 400);
  await ctx.close();
  const webm = readdirSync(tmp).filter((f) => f.endsWith(".webm")).map((f) => join(tmp, f))[0];
  const name = `${new Date().toISOString().slice(0, 10)}-${slug(info.name)}`;

  // Voz: un texto por parte del clip, ubicado en su momento.
  const tClubs = T.hook, tThink = tClubs + info.clubs.length * T.perClub, tReveal = tThink + T.think, tCta = tReveal + T.reveal;
  const lines = [
    [0.2, "¿Lo adivinás por su carrera? Mirá los clubes."],
    [tClubs + 0.3, `Arrancó en ${info.clubs[0]}.`],
    [tThink + 0.1, "Tenés tres segundos. ¿Quién es?"],
    [tReveal + 0.2, `¡Es ${info.name}!`],
    [tCta + 0.2, "Retos de fútbol nuevos todos los días, gratis. Fútbol de Primera, link en el perfil."],
  ];
  const audio = lines.map(([at, text], i) => ({ at, text, file: join(tmp, `v${i}.mp3`) })).filter((l) => tts(l.text, l.file));

  // Efectos de sonido sintetizados (sin derechos de terceros): whoosh por club, tic de cuenta,
  // acorde en la revelación y una hinchada corta al final. Sin pulso de fondo: cansaba y tapa la música
  // que se suma en la app (los sonidos en tendencia de TikTok/Reels ayudan al alcance).
  const sfx = (file, expr) => { const f = join(tmp, file); execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", expr, "-ar", "44100", "-ac", "2", f], { stdio: "ignore" }); return f; };
  const total = info.total + 0.2;
  const whoosh = sfx("whoosh.wav", "anoisesrc=d=0.45:c=pink:a=0.5,highpass=f=700,lowpass=f=6000,afade=t=in:d=0.18,afade=t=out:st=0.18:d=0.27");
  const tick = sfx("tick.wav", "sine=f=1250:d=0.09,afade=t=out:st=0.02:d=0.07");
  const ding = sfx("ding.wav", "aevalsrc='0.22*(sin(2*PI*784*t)+sin(2*PI*988*t)+sin(2*PI*1175*t)+sin(2*PI*1568*t))*exp(-2.6*t)':d=1.8:s=44100");
  const crowd = sfx("crowd.wav", "anoisesrc=d=3.2:c=brown:a=0.45,bandpass=f=900:w=800,afade=t=in:d=0.3,afade=t=out:st=2:d=1.2");
  const fx = SFX === "ninguno" ? [] : [
    ...info.clubs.map((_, i) => ({ file: whoosh, at: tClubs + i * T.perClub, vol: 0.45 })),
    ...[0, 1, 2].map((k) => ({ file: tick, at: tThink + (k * T.think) / 3, vol: 0.35 })),
    { file: ding, at: tReveal, vol: 0.6 },
    { file: crowd, at: tReveal + 0.05, vol: 0.45 },
  ];
  const cues = [...fx, ...audio.map((a) => ({ file: a.file, at: a.at, vol: 1.6 }))];
  // Sin voz ni efectos: un silencio, para que el video igual tenga pista de audio.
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
  execFileSync("ffmpeg", ["-y", "-ss", (tReveal + 0.8).toFixed(2), "-i", mp4, "-frames:v", "1", "-q:v", "3", join(OUT, `${name}.jpg`)], { stdio: "ignore" });

  const caption = [
    "¿Lo adivinaste antes de la respuesta? ⚽ Contá en los comentarios con cuántos clubes lo sacaste.",
    "",
    "Retos de fútbol nuevos todos los días, gratis: futbol-de1era.vercel.app",
    "",
    "#futbol #futbolargentino #trivia #quienes #retofutbolero #futbolde1era",
    "",
    "--- Voz (para 'Texto a voz' si el video salió sin voz) ---",
    ...lines.map(([, t]) => t),
  ].join("\n");
  writeFileSync(join(OUT, `${name}.txt`), caption + "\n");
  rmSync(webm);
  [...audio.map((a) => a.file), whoosh, tick, ding, crowd, join(tmp, "mute.wav")].forEach((f) => rmSync(f, { force: true }));
  console.log(`✓ ${mp4} (${info.name}, ${info.clubs.length} clubes, ${audio.length ? "con voz" : "sin voz"})`);
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
