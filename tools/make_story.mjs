/**
 * Videos de historias con escenas 3D (1080×1920 MP4) a partir de /historia. Graba cuadro por cuadro (no depende de la velocidad de la compu).
 *   node tools/make_story.mjs --base http://localhost:3000 --historia pickles --out clips
 * Opciones: --historia (id | todas), --voice (edge-tts; "none" = sin voz), --velocidad (-4%), --fps (30; menos = prueba rápida), --out.
 * Deja: <id>.mp4, <id>.jpg (portada) y <id>.txt (descripción + hashtags).
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3000"), OUT = arg("out", "clips"), VOICE = arg("voice", "es-AR-TomasNeural");
const RATE = arg("velocidad", "-4%"), FPS = Number(arg("fps", "30")), WHICH = arg("historia", "todas");
const IDS = ["pickles", "dospelotas", "debajocama", "palermo"];
mkdirSync(OUT, { recursive: true });
const tmp = join(OUT, ".tmp-story"); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const tts = (text, file) => VOICE !== "none" && spawnSync("edge-tts", ["--voice", VOICE, `--rate=${RATE}`, "--text", text, "--write-media", file], { stdio: "ignore", timeout: 60000 }).status === 0 && existsSync(file);
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const id of WHICH === "todas" ? IDS : [WHICH]) {
  const url = `${BASE}/historia?s=${id}&frames=1`;
  // Pasada previa: las frases del guion → voz → cuánto dura cada una de verdad.
  const vfiles = new Map(), vd = {};
  const pre = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pre.goto(url, { waitUntil: "networkidle" });
  await pre.waitForFunction(() => window.__story, null, { timeout: 60000 });
  const lines0 = await pre.evaluate(() => window.__story.lines);
  await pre.close();
  lines0.forEach(([, text], i) => { const f = join(tmp, `${id}-${i}.mp3`); if (tts(text, f)) { const d = dur(f); if (d > 0) { vfiles.set(text, f); vd[text] = d; } } });

  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`${url}${Object.keys(vd).length ? `&vd=${encodeURIComponent(JSON.stringify(vd))}` : ""}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__story, null, { timeout: 60000 });
  const info = await page.evaluate(() => { const s = window.__story; return { total: s.total, title: s.title, tags: s.tags, lines: s.lines }; });
  const voice = info.lines.filter(([, t]) => vfiles.has(t)).map(([at, text]) => ({ at, file: vfiles.get(text) }));
  const mp4 = join(OUT, `${new Date().toISOString().slice(0, 10)}-historia-${id}.mp4`);
  const args = ["-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-"];
  voice.forEach((v) => args.push("-i", v.file));
  if (voice.length) {
    const parts = voice.map((v, i) => `[${i + 1}:a]adelay=${Math.round(v.at * 1000)}|${Math.round(v.at * 1000)},volume=1.6[a${i}]`).join(";");
    args.push("-filter_complex", `${parts};${voice.map((_, i) => `[a${i}]`).join("")}amix=inputs=${voice.length}:normalize=0,alimiter=limit=0.9[aout]`, "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-b:a", "160k");
  } else args.push("-an");
  args.push("-t", info.total.toFixed(2), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20", "-r", String(FPS), "-movflags", "+faststart", mp4);
  const ff = spawn("ffmpeg", args, { stdio: ["pipe", "ignore", "ignore"] });
  const frames = Math.ceil(info.total * FPS);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.__story.setT(t), f / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 88 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 90 === 0) console.log(`  ${id}: ${f}/${frames}`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r));
  await page.evaluate((t) => window.__story.setT(t), 1.2);
  writeFileSync(join(OUT, `${new Date().toISOString().slice(0, 10)}-historia-${id}.jpg`), await page.screenshot({ type: "jpeg", quality: 90 }));
  writeFileSync(mp4.replace(".mp4", ".txt"), [`${info.title} ⚽`, "", "Más historias de fútbol en NoHruz. Jugá gratis a Fútbol de Primera: futbol-de1era.vercel.app", "", `${info.tags} #indiegame`, "", "--- Texto de la voz ---", ...info.lines.map(([, t]) => t)].join("\n") + "\n");
  await page.close();
  console.log(`✓ ${mp4} (${info.total.toFixed(1)} s, ${voice.length ? "con voz" : "sin voz"})`);
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
