"use client";
/**
 * Videos de historias con escenas 3D low-poly (/historia?s=<id>). Los graba tools/make_story.mjs cuadro por cuadro:
 * llama a window.__setT(segundos) y saca una captura, así el video sale parejo aunque el 3D sea pesado.
 * Parámetros: ?s=<historia> · ?vd=<json texto→segundos de la voz> · ?frames=1 (sin reloj propio: lo maneja el grabador).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { BrandLogo } from "./Brand";
import { STORIES } from "@/lib/stories";
import { build, type Scene3D } from "@/lib/scenes3d";

let VD: Record<string, number> = {};
const speak = (s: string) => (VD[s] != null ? VD[s] : 0.6 + s.length / 13);
const back = (x: number) => { const c = 1.7, k = Math.min(1, Math.max(0, x)) - 1; return 1 + (c + 1) * k ** 3 + c * k ** 2; };

type Item = { say: string; big?: string; sub?: string; k: string; v?: string; at: number; dur: number };

export function Story() {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
  const story = STORIES.find((s) => s.id === q.get("s")) ?? STORIES[0];
  const plan = useMemo(() => {
    try { VD = JSON.parse(q.get("vd") ?? "{}"); } catch { VD = {}; }
    const first = story.beats[0];
    const raw = [{ say: `${story.hook}.`, big: story.hook, k: first.k, v: first.v }, ...story.beats, { say: `${story.ask} Contalo en los comentarios.`, big: story.ask, k: "ball", v: "gold" }];
    let at = 0;
    const items: Item[] = raw.map((b) => { const dur = Math.max(2.6, speak(b.say) + 0.45); const it = { ...b, at, dur }; at += dur; return it; });
    return { items, total: at };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const canvasHost = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ i: 0, local: 0 });
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); document.documentElement.classList.add("clip-mode"); return () => document.documentElement.classList.remove("clip-mode"); }, []);

  useEffect(() => {
    if (!mounted || !canvasHost.current) return;
    const w = window.innerWidth, h = window.innerHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(w, h);
    canvasHost.current.appendChild(renderer.domElement);
    const three = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    cam.setViewOffset(w, h, 0, -h * 0.09, w, h); // baja la escena para que el título no tape los objetos
    const cache = new Map<string, Scene3D>();
    let current: Scene3D | null = null;
    const frame = (t: number) => {
      const tt = Math.max(0, Math.min(plan.total - 0.001, t));
      let i = plan.items.findIndex((it) => tt < it.at + it.dur); if (i < 0) i = plan.items.length - 1;
      const it = plan.items[i], local = tt - it.at, key = `${it.k}:${it.v ?? ""}`;
      if (!cache.has(key)) cache.set(key, build(it.k, it.v ?? ""));
      const sc = cache.get(key)!;
      if (current !== sc) { if (current) three.remove(current.root); three.add(sc.root); current = sc; three.background = new THREE.Color(sc.bg); three.fog = new THREE.Fog(sc.bg, 40, 110); }
      // El "tiempo" de la escena sigue de corrido si la misma escena se repite en beats seguidos.
      let l = local, j = i;
      while (j > 0 && `${plan.items[j - 1].k}:${plan.items[j - 1].v ?? ""}` === key) { j--; l += plan.items[j].dur; }
      cam.fov = 40; sc.tick(l, cam); cam.updateProjectionMatrix();
      renderer.render(three, cam);
      setSt({ i, local });
    };
    const settle = () => new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res())));
    const info = { total: plan.total, name: story.id, title: story.title, tags: story.tags, lines: plan.items.map((it) => [it.at, it.say] as [number, string]), setT: async (t: number) => { frame(t); await settle(); } };
    (window as unknown as { __story?: typeof info }).__story = info;
    let raf = 0;
    if (q.get("frames") !== "1") {
      const start = performance.now();
      const loop = () => { frame(((performance.now() - start) / 1000) % plan.total); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    } else frame(0);
    return () => { cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); };
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;
  const it = plan.items[st.i];
  const pop = back(st.local / 0.45);
  return createPortal(
    <div className="st">
      <div className="st-canvas" ref={canvasHost} />
      <header className="st-top"><BrandLogo height={64} /></header>
      {it?.big && <div className="st-big" style={{ transform: `scale(${0.55 + 0.45 * pop})`, opacity: Math.min(1, st.local / 0.18) }}><h1>{it.big}</h1>{it.sub && <p>{it.sub}</p>}</div>}
      {it && <p className="st-sub">{it.say}</p>}
      <div className="st-bar"><span style={{ width: `${((it ? it.at + st.local : 0) / plan.total) * 100}%` }} /></div>
    </div>,
    document.body,
  );
}
