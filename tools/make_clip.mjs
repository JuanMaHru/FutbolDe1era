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

  const mp4 = join(OUT, `${name}.mp4`);
  const args = ["-y", "-ss", offset.toFixed(2), "-i", webm];
  audio.forEach((a) => args.push("-i", a.file));
  args.push("-t", (info.total + 0.2).toFixed(2));
  if (audio.length) {
    const mix = audio.map((a, i) => `[${i + 1}:a]adelay=${Math.round(a.at * 1000)}|${Math.round(a.at * 1000)}[a${i}]`).join(";");
    args.push("-filter_complex", `${mix};${audio.map((_, i) => `[a${i}]`).join("")}amix=inputs=${audio.length}:normalize=0[aout]`, "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-b:a", "160k");
  } else {
    args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-map", "0:v", "-map", `${1}:a`, "-shortest", "-c:a", "aac");
  }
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
  audio.forEach((a) => rmSync(a.file, { force: true }));
  console.log(`✓ ${mp4} (${info.name}, ${info.clubs.length} clubes, ${audio.length ? "con voz" : "sin voz"})`);
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
