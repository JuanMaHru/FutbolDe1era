/** Escenas 3D low-poly (Three.js) para los videos de historias. Cada escena: un grupo + tick(segundos locales, cámara). */
import * as THREE from "three";

export interface Scene3D { root: THREE.Group; bg: number; tick: (l: number, cam: THREE.PerspectiveCamera) => void }

const M = (c: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85, metalness: 0, ...o });
const box = (w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); return m; };
const cyl = (rt: number, rb: number, h: number, c: number, x = 0, y = 0, z = 0, seg = 10, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c, o)); m.position.set(x, y, z); return m; };
const sph = (r: number, c: number, x = 0, y = 0, z = 0, d = 1) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), M(c)); m.position.set(x, y, z); return m; };
const GOLD = { metalness: 0.7, roughness: 0.3, emissive: 0x6b4a00, emissiveIntensity: 0.5 };

function ball(r = 0.35, dark = 0x151515, light = 0xffffff) {
  const geo = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
  const n = geo.attributes.position.count / 3, col: number[] = [];
  const a = new THREE.Color(light), b = new THREE.Color(dark);
  for (let i = 0; i < n; i++) { const c = i % 4 === 0 ? b : a; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6 }));
}
function person(shirt: number, shorts = 0xffffff, skin = 0xf0b98d, hair = 0x2b1b12) {
  const g = new THREE.Group();
  const legL = box(0.22, 0.7, 0.26, skin, -0.14, 0.35), legR = box(0.22, 0.7, 0.26, skin, 0.14, 0.35);
  g.add(legL, legR, box(0.56, 0.3, 0.3, shorts, 0, 0.8), box(0.6, 0.65, 0.34, shirt, 0, 1.25));
  const mkArm = (x: number) => { const p = new THREE.Group(); p.position.set(x, 1.5, 0); p.add(box(0.16, 0.6, 0.16, skin, 0, -0.28)); g.add(p); return p; };
  const armL = mkArm(-0.42), armR = mkArm(0.42);
  g.add(sph(0.24, skin, 0, 1.82, 0), (() => { const h = sph(0.25, hair, 0, 1.9, -0.02); h.scale.y = 0.65; return h; })());
  return { g, legL, legR, armL, armR };
}
function pitch(w = 30, l = 46) {
  const g = new THREE.Group();
  for (let i = 0; i < 10; i++) g.add(box(w, 0.1, l / 10, i % 2 ? 0x1f7a3a : 0x25903f, 0, -0.05, -l / 2 + (i + 0.5) * (l / 10)));
  const line = (ww: number, dd: number, x: number, z: number) => g.add(box(ww, 0.02, dd, 0xffffff, x, 0.01, z));
  line(w - 2, 0.12, 0, -l / 2 + 1); line(w - 2, 0.12, 0, l / 2 - 1); line(0.12, l - 2, -w / 2 + 1, 0); line(0.12, l - 2, w / 2 - 1, 0); line(w - 2, 0.12, 0, 0);
  return g;
}
function goal(x = 0, z = 0) {
  const g = new THREE.Group();
  g.add(cyl(0.07, 0.07, 2.44, 0xffffff, -3.66, 1.22, 0), cyl(0.07, 0.07, 2.44, 0xffffff, 3.66, 1.22, 0));
  const bar = cyl(0.07, 0.07, 7.32, 0xffffff, 0, 2.44, 0); bar.rotation.z = Math.PI / 2; g.add(bar);
  const net = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.25 }));
  net.position.set(0, 1.22, -0.8); g.add(net);
  g.position.set(x, 0, z); return g;
}
function lights(g: THREE.Group, sun = 0xffffff, k = 1.4) {
  g.add(new THREE.HemisphereLight(0xcfe8ff, 0x1b3a22, 0.9));
  const d = new THREE.DirectionalLight(sun, k); d.position.set(8, 14, 6); g.add(d);
}
const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

function trophyMesh() {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.55, 0], [0.55, 0.12], [0.3, 0.2], [0.18, 0.5], [0.16, 0.9], [0.5, 1.15], [0.62, 1.55], [0.4, 1.8], [0.1, 1.85], [0, 1.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), M(0xf5c518, GOLD));
  g.add(cup, cyl(0.7, 0.8, 0.2, 0x2a5fd4, 0, -0.1, 0, 8));
  return g;
}

export function build(kind: string, v = ""): Scene3D {
  const root = new THREE.Group();
  let bg = 0x07122a;
  let tick: Scene3D["tick"] = () => {};

  if (kind === "trophy") {
    lights(root);
    const stage = cyl(3, 3.2, 0.3, 0x14284d, 0, -0.15, 0, 24); root.add(stage, cyl(0.9, 1, 1, 0x1c3a73, 0, 0.5, 0, 12));
    const t = trophyMesh(); t.position.y = 1; root.add(t);
    const spot = new THREE.SpotLight(0xfff2c0, 90, 30, 0.5, 0.5); spot.position.set(0, 9, 3); spot.target = t; root.add(spot);
    if (v === "empty") { t.visible = false; spot.color.set(0xff3b3b); }
    tick = (l, cam) => {
      t.rotation.y = l * 1.6;
      if (v === "vanish") { const k = Math.max(0, (l - 1.1) / 0.7); t.position.y = 1 + k * 4; t.scale.setScalar(Math.max(0.001, 1 - k)); t.visible = k < 1; spot.intensity = 90 * (1 - Math.min(1, k)); }
      if (v === "empty") spot.intensity = 60 + Math.sin(l * 8) * 30;
      const a = 0.4 + l * 0.25; cam.position.set(Math.sin(a) * 7, 3.4, Math.cos(a) * 7); cam.lookAt(0, 1.6, 0);
    };
  } else if (kind === "dog") {
    bg = 0x7fc4f0; lights(root, 0xfff3d0, 1.6);
    const ground = box(40, 0.3, 40, 0x4c9a3a, 0, -0.15); root.add(ground);
    const hedge = new THREE.Group();
    for (let i = 0; i < 9; i++) hedge.add(sph(0.9 + (i % 3) * 0.15, [0x2f7d32, 0x3a8f3a, 0x2a6e2c][i % 3], -3 + i * 0.75, 0.9, -1.4 + (i % 2) * 0.3, 1));
    root.add(hedge);
    const dog = new THREE.Group();
    const body = box(1.5, 0.7, 0.6, 0xc9a06a, 0, 0.8), head = new THREE.Group(); head.position.set(0.95, 1.05, 0);
    head.add(box(0.55, 0.5, 0.5, 0xc9a06a), box(0.35, 0.22, 0.36, 0x7a5a35, 0.35, -0.08), box(0.1, 0.3, 0.14, 0x7a5a35, -0.1, 0.1, 0.3), box(0.1, 0.3, 0.14, 0x7a5a35, -0.1, 0.1, -0.3));
    const tail = new THREE.Group(); tail.position.set(-0.75, 1, 0); tail.add(box(0.5, 0.12, 0.12, 0xc9a06a, -0.25, 0.1));
    dog.add(body, head, tail, box(0.2, 0.55, 0.2, 0xc9a06a, 0.55, 0.28, 0.2), box(0.2, 0.55, 0.2, 0xc9a06a, 0.55, 0.28, -0.2), box(0.2, 0.55, 0.2, 0xc9a06a, -0.55, 0.28, 0.2), box(0.2, 0.55, 0.2, 0xc9a06a, -0.55, 0.28, -0.2));
    dog.position.set(-1.2, 0, 0.6); root.add(dog);
    const news = box(0.9, 1.2, 0.9, 0xe9e4d0, 1.6, 0.6, -0.9); news.rotation.y = 0.5; root.add(news);
    const tr = trophyMesh(); tr.scale.setScalar(0.8); tr.position.set(1.6, v === "found" ? 1.3 : 0.9, -0.9); root.add(tr);
    tick = (l, cam) => {
      if (v === "sniff") { head.rotation.z = -0.35 + Math.sin(l * 6) * 0.1; dog.position.x = -2.6 + Math.min(l, 2) * 0.7; news.visible = true; tr.visible = false; }
      else { head.rotation.z = 0; dog.position.set(0.2, Math.abs(Math.sin(l * 6)) * 0.35, 1.2); news.visible = l < 0.6; tr.visible = true; tr.rotation.y = l * 1.5; tr.position.y = 1.3 + Math.min(1, l) * 0.2; }
      tail.rotation.y = Math.sin(l * 18) * 0.7;
      const a = -0.3 + l * 0.12; cam.position.set(Math.sin(a) * 12 + 0.5, 4.2, Math.cos(a) * 12); cam.lookAt(0.3, 1.3, 0);
    };
  } else if (kind === "ship") {
    bg = 0x7fc4f0; lights(root, 0xfff3d0, 1.6);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 40, 40), M(0x1e6fb8)); sea.rotation.x = -Math.PI / 2; root.add(sea);
    const ship = new THREE.Group();
    ship.add(box(6, 1.2, 2, 0x333a4a, 0, 0.5), box(3.2, 0.9, 1.6, 0xf2f2f2, -0.4, 1.5), box(1.6, 0.8, 1.4, 0xf2f2f2, -0.6, 2.3), cyl(0.3, 0.3, 1.2, 0xd8392b, -0.8, 3.1, 0, 8));
    root.add(ship);
    tick = (l, cam) => { ship.position.y = Math.sin(l * 2) * 0.12; ship.rotation.z = Math.sin(l * 1.7) * 0.04; const a = 0.5 + l * 0.2; cam.position.set(Math.sin(a) * 11, 3.5, Math.cos(a) * 11); cam.lookAt(0, 1.4, 0); };
  } else if (kind === "stadium") {
    lights(root, 0xffffff, 1.2); root.add(pitch(30, 46));
    const colors = [0xd8392b, 0x2a5fd4, 0xf5c518, 0xffffff, 0x22c55e, 0x75aadb];
    const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), M(0xffffff), 900); const dummy = new THREE.Object3D(); let n = 0;
    const N = 40;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, rx = 24, rz = 34;
      for (let row = 0; row < 4; row++) {
        const x = Math.cos(a) * (rx + row * 1.5), z = Math.sin(a) * (rz + row * 1.8);
        const step = box(2.6, 0.7 + row * 0.7, 1.6, 0x39424f, x, (0.7 + row * 0.7) / 2, z); step.rotation.y = -a; root.add(step);
        for (let k = 0; k < 3 && n < 900; k++) { dummy.position.set(x + (k - 1) * 0.5, 1.2 + row * 0.7, z); dummy.rotation.y = -a; dummy.updateMatrix(); crowd.setMatrixAt(n, dummy.matrix); crowd.setColorAt(n, new THREE.Color(colors[(i * 7 + row * 3 + k) % colors.length])); n++; }
      }
    }
    crowd.count = n; root.add(crowd);
    for (const [sx, sz] of [[-26, -36], [26, -36], [-26, 36], [26, 36]]) { root.add(cyl(0.25, 0.3, 14, 0x555d6b, sx, 7, sz)); root.add(box(3, 1.2, 0.6, 0xfffbe0, sx, 14.4, sz)); const pl = new THREE.PointLight(0xfffbe0, 160, 60); pl.position.set(sx, 14, sz); root.add(pl); }
    tick = (l, cam) => { const a = 0.5 + l * 0.15; cam.position.set(Math.sin(a) * 20, 36 - Math.min(l, 4) * 1.5, Math.cos(a) * 20 + 8); cam.lookAt(0, 0, 0); };
  } else if (kind === "pitch") {
    lights(root); root.add(pitch(30, 46));
    const b1 = ball(0.9, 0x151515, 0xffffff), b2 = ball(0.9, 0x5a3416, 0xb97a3b); root.add(b1, b2);
    const st1 = cyl(1, 1.1, 1.2, 0x75aadb, -2, 0.6, 0, 12), st2 = cyl(1, 1.1, 1.2, 0x2a5fd4, 2, 0.6, 0, 12); root.add(st1, st2);
    tick = (l, cam) => { b1.position.set(-2, 2.1 + Math.sin(l * 3) * 0.15, 0); b2.position.set(2, 2.1 + Math.cos(l * 3) * 0.15, 0); b1.rotation.y = l * 1.5; b2.rotation.y = -l * 1.5; b1.rotation.x = l; const a = Math.sin(l * 0.5) * 0.25; cam.position.set(Math.sin(a) * 16, 4.5, Math.cos(a) * 16); cam.lookAt(0, 1.6, 0); };
  } else if (kind === "ball") {
    lights(root); root.add(pitch(30, 46));
    const pal = v === "gold" ? [0x151515, 0xf5c518] : v === "dark" ? [0x151515, 0x7a4a1c] : [0x151515, 0xffffff];
    const b = ball(1.1, pal[0], pal[1]); root.add(b);
    tick = (l, cam) => { b.position.y = 1.2 + Math.abs(Math.sin(l * 3.2)) * 2; b.rotation.x = l * 2; b.rotation.y = l; const a = 0.3 + l * 0.2; cam.position.set(Math.sin(a) * 12, 4, Math.cos(a) * 12); cam.lookAt(0, 2.2, 0); };
  } else if (kind === "penalty") {
    lights(root); root.add(pitch(30, 46));
    const gz = -14; root.add(goal(0, gz));
    const keeper = person(0xf5c518, 0x222222), shooter = person(0x75aadb, 0x1b2a6b), bl = ball(0.28);
    root.add(keeper.g, shooter.g, bl);
    const spot = new THREE.Vector3(0, 0.28, gz + 7);
    const dir = v === "1" ? -2.4 : v === "2" ? 1.6 : 3.66; // x del remate
    tick = (l, cam) => {
      shooter.g.rotation.y = 0; keeper.g.rotation.y = Math.PI;
      const run = Math.min(1, l / 0.9);
      shooter.g.position.set(-1.4 + 0.9 * run, 0, spot.z + 3.4 - 3 * ease(run));
      shooter.legR.rotation.x = l < 0.9 ? Math.sin(l * 14) * 0.5 : -1 * Math.max(0, 1 - (l - 0.9) * 4);
      shooter.legL.rotation.x = l < 0.9 ? -Math.sin(l * 14) * 0.5 : 0.3;
      const k = Math.max(0, (l - 0.95) / 0.55); // vuelo
      const ty = v === "2" ? 3.4 : 1.2, tz = gz + (v === "3" ? 0.05 : 0.4);
      if (l < 0.95) bl.position.copy(spot);
      else bl.position.set(THREE.MathUtils.lerp(0, dir, ease(k)), 0.28 + Math.sin(Math.min(1, k) * Math.PI) * 0.4 + (ty - 0.28) * ease(k), THREE.MathUtils.lerp(spot.z, tz, k));
      if (v === "3" && k >= 1) { const r = l - 1.5; bl.position.set(dir - r * 0.8, Math.abs(Math.sin(r * 5)) * 0.6 * Math.max(0, 1 - r), tz + r * 3.5); }
      if (v === "2" && k >= 1) { const r = l - 1.5; bl.position.set(dir, ty - r * r * 3, tz - r * 3); }
      const dive = v === "1" ? Math.min(1, Math.max(0, (l - 1) / 0.45)) : 0;
      keeper.g.position.set(-2.2 * ease(dive), 0, gz + 0.5); keeper.g.rotation.z = 1.2 * ease(dive); keeper.g.position.y = 0.4 * ease(dive);
      if (v !== "1") { keeper.armL.rotation.z = -0.9; keeper.armR.rotation.z = 0.9; } else { keeper.armL.rotation.z = 0; keeper.armR.rotation.z = 0; }
      bl.rotation.x = l * 12;
      cam.fov = 62; cam.position.set(3.6, 2.7, spot.z + 3.6 - Math.min(l, 2) * 0.3); cam.lookAt(0, 1.2, gz + 1);
    };
  } else if (kind === "city") {
    bg = 0x050a16; root.add(new THREE.HemisphereLight(0x8fa3d8, 0x222233, 1.5));
    const mo = new THREE.DirectionalLight(0xb7c8ff, 1.4); mo.position.set(-8, 14, 6); root.add(mo);
    for (let i = 0; i < 26; i++) { const w = 1.5 + (i * 7 % 3), h = 2 + (i * 13 % 7), x = -14 + (i * 37 % 28), z = -10 - (i * 11 % 14); root.add(box(w, h, 2, 0x4a5878, x, h / 2, z)); root.add(box(0.3, 0.3, 0.05, 0xffd84a, x + 0.3, h * 0.6, z + 1.02)); }
    root.add(box(60, 0.3, 40, 0x0c111f, 0, -0.15, -4));
    const beams = [0, 1].map((i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); c.geometry.translate(0, -11, 0); c.position.set(-8 + i * 16, 0.2, 2); root.add(c); return c; });
    tick = (l, cam) => { beams.forEach((b, i) => { b.rotation.z = Math.sin(l * 0.9 + i * 2) * 0.7 + (i ? -0.2 : 0.2); b.rotation.x = Math.cos(l * 0.6 + i) * 0.3; b.position.y = 22; }); cam.position.set(Math.sin(l * 0.15) * 3, 4, 14); cam.lookAt(0, 5, -6); };
  } else if (kind === "bed") {
    bg = 0x1a1424; root.add(new THREE.HemisphereLight(0xffe2b8, 0x221a2a, 0.9));
    const lamp = new THREE.PointLight(0xffc27a, 80, 30); lamp.position.set(3, 4, 3); root.add(lamp);
    root.add(box(20, 0.2, 20, 0x6b4a33, 0, -0.1), box(20, 8, 0.2, 0x3a2f4a, 0, 4, -6));
    root.add(box(4.4, 0.25, 6.4, 0x3b2a1c, 0, 1.2), box(0.25, 1.2, 0.25, 0x3b2a1c, -2.1, 0.6, -3), box(0.25, 1.2, 0.25, 0x3b2a1c, 2.1, 0.6, -3), box(0.25, 1.2, 0.25, 0x3b2a1c, -2.1, 0.6, 3), box(0.25, 1.2, 0.25, 0x3b2a1c, 2.1, 0.6, 3));
    root.add(box(4.2, 0.5, 6.2, 0xe9e9f2, 0, 1.55), box(4.3, 0.2, 3.4, 0x2a5fd4, 0, 1.9, 1), box(2.2, 0.35, 1.2, 0xffffff, 0, 1.95, -2.3));
    const shoe = box(1.2, 0.5, 0.7, 0xb8863b, 0.4, 0.3, 0); const lid = box(1.25, 0.12, 0.75, 0x8a6126, 0.4, 0.62, 0); root.add(shoe, lid);
    const gl = new THREE.PointLight(0xffd84a, 20, 8); gl.position.set(0.4, 0.5, 0.5); root.add(gl);
    tick = (l, cam) => { lid.rotation.z = Math.min(0.4, l * 0.2); lid.position.y = 0.62 + Math.min(0.1, l * 0.04); gl.intensity = 12 + Math.sin(l * 6) * 8; const k = ease(l / 3); cam.position.set(9 - 2.8 * k, 5.5 - 4.6 * k, 9 - 7.2 * k); cam.lookAt(0.4, 0.9 - 0.4 * k, 0); };
  }
  return { root, bg, tick };
}
