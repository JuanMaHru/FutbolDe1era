"use client";
import { useId } from "react";

/**
 * Trofeos dibujados a mano (SVG) con la forma y los detalles de los reales.
 * Lienzo de 100 × 110; el piso está en y≈106.
 */
type F = (id: string) => string;
type Draw = (f: F) => React.ReactNode;

/* ================= Materiales ================= */
function Defs({ u }: { u: string }) {
  const lin = (id: string, stops: [number, string][], v = false) => (
    <linearGradient id={`${id}${u}`} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
  const rad = (id: string, a: string, b: string, c: string) => (
    <radialGradient id={`${id}${u}`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor={a} /><stop offset="0.4" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>
  );
  return (
    <defs>
      {lin("ag", [[0, "#5d666f"], [0.18, "#c9d1d8"], [0.32, "#ffffff"], [0.45, "#aeb8c1"], [0.7, "#e9eef2"], [0.88, "#8b959e"], [1, "#4a525a"]])}
      {lin("au", [[0, "#6b4a06"], [0.18, "#c8971d"], [0.33, "#fff2b8"], [0.48, "#e0ae2e"], [0.72, "#f6d572"], [0.9, "#a9790f"], [1, "#5a3d04"]])}
      {lin("wd", [[0, "#2a160c"], [0.3, "#5b3420"], [0.55, "#6e4129"], [1, "#24120a"]])}
      {lin("ml", [[0, "#0d3b22"], [0.4, "#1f8a4c"], [0.6, "#2fb36a"], [1, "#0b3320"]])}
      {lin("wt", [[0, "#9aa3ab"], [0.25, "#e9edf0"], [0.45, "#ffffff"], [0.75, "#dfe4e8"], [1, "#8d969e"]])}
      {lin("bk", [[0, "#0b0c0f"], [0.35, "#3b3f47"], [0.55, "#262930"], [1, "#07080a"]])}
      {lin("mb", [[0, "#10241a"], [0.4, "#2c4a3a"], [0.6, "#1d3428"], [1, "#0a1710"]])}
      {rad("gl", "#ffffff", "#d6dde3", "#5d666f")}
      {rad("ga", "#fff6cc", "#e3b33a", "#6b4a06")}
    </defs>
  );
}
const LINE = { ag: "#3d454c", au: "#5a3d04", wt: "#7c858d" } as Record<string, string>;
const ln = (m: string) => LINE[m] ?? "#3d454c";

/* ================= Piezas ================= */
const Floor = () => <ellipse cx="50" cy="106.5" rx="30" ry="3" fill="rgba(0,0,0,0.35)" />;
const Gleam = ({ d, o = 0.75 }: { d: string; o?: number }) => <path d={d} fill="#fff" opacity={o} />;
const P = ({ d, fill, m = "ag", sw = 0.6 }: { d: string; fill: string; m?: string; sw?: number }) => <path d={d} fill={fill} stroke={ln(m)} strokeWidth={sw} strokeLinejoin="round" />;
/** Asa: trazo grueso de metal con contorno; se dibuja la izquierda y se espeja. */
const Ear = ({ d, f, m = "ag", w = 4.6 }: { d: string; f: F; m?: string; w?: number }) => {
  const one = (<><path d={d} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={w + 1.3} strokeLinecap="round" /><path d={d} fill="none" stroke={f(m)} strokeWidth={w} strokeLinecap="round" /></>);
  return <>{one}<g transform="translate(100 0) scale(-1 1)">{one}</g></>;
};
/** Pedestal negro con placa dorada. */
const Block = ({ f, y, w = 36, fill = "bk", plate = true }: { f: F; y: number; w?: number; fill?: string; plate?: boolean }) => (
  <g>
    <rect x={50 - w / 2} y={y + 1.5} width={w} height={104 - y - 1.5} rx="1.5" fill={f(fill)} stroke="#000" strokeWidth="0.5" />
    <rect x={50 - w / 2 - 1.6} y={y} width={w + 3.2} height="2.6" rx="1" fill={f(fill)} stroke="#000" strokeWidth="0.4" />
    {plate && <rect x="43" y={(y + 104) / 2 - 1.8} width="14" height="5" rx="0.6" fill={f("au")} />}
  </g>
);
/** Base de madera en escalones con placas de campeones. */
const Tiers = ({ f, y, n = 3, w = 46 }: { f: F; y: number; n?: number; w?: number }) => {
  const h = (104 - y) / n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const ww = w - (n - 1 - i) * 4, x = 50 - ww / 2, yy = y + i * h;
        return (
          <g key={i}>
            <rect x={x} y={yy} width={ww} height={h} rx="1" fill={f("wd")} stroke="#140a05" strokeWidth="0.5" />
            {Array.from({ length: 5 }, (_, k) => <rect key={k} x={x + 3 + k * ((ww - 6) / 5)} y={yy + h * 0.22} width={(ww - 6) / 5 - 1.6} height={h * 0.56} rx="0.5" fill={f("ag")} opacity="0.9" />)}
          </g>
        );
      })}
    </g>
  );
};
/** Base redonda escalonada (metal). */
const Steps = ({ f, y, w = 34, m = "ag" }: { f: F; y: number; w?: number; m?: string }) => {
  const a = 50 - w / 2, b = 50 + w / 2, h = 104 - y;
  return (
    <g>
      <P d={`M${a} 104 V${y + h * 0.55} C${a} ${y + h * 0.3} ${b} ${y + h * 0.3} ${b} ${y + h * 0.55} V104 Z`} fill={f(m)} m={m} />
      <ellipse cx="50" cy={y + h * 0.48} rx={w / 2 - 0.2} ry={h * 0.18} fill={f(m)} stroke={ln(m)} strokeWidth="0.5" />
      <P d={`M${a + 5} ${y + h * 0.5} V${y + h * 0.2} C${a + 5} ${y} ${b - 5} ${y} ${b - 5} ${y + h * 0.2} V${y + h * 0.5} Z`} fill={f(m)} m={m} />
    </g>
  );
};
/** Cintas colgando de las asas. */
const Ribbons = ({ c1, c2, y = 22, x = 22 }: { c1: string; c2: string; y?: number; x?: number }) => {
  const one = (<>
    <path d={`M${x} ${y} q-5 10 -1.5 22 l3.5 -4 l3 4.5 q-3 -11 0 -22 z`} fill={c1} stroke="rgba(0,0,0,0.3)" strokeWidth="0.5" />
    <path d={`M${x + 2} ${y} q-1.5 11 3 19 l1.6 -4.6 l3.6 2.6 q-4.6 -7.5 -3.6 -17 z`} fill={c2} stroke="rgba(0,0,0,0.3)" strokeWidth="0.5" />
  </>);
  return <>{one}<g transform="translate(100 0) scale(-1 1)">{one}</g></>;
};
/** Pelota de fútbol (gajos negros). */
const Ball = ({ cx, cy, r, f, m }: { cx: number; cy: number; r: number; f: F; m?: string }) => {
  const k = r / 10;
  const pent = (x: number, y: number, s: number) => `M${x} ${y - 3.2 * s} l${3 * s} ${2.2 * s} -${1.15 * s} ${3.5 * s} h-${3.7 * s} l-${1.15 * s} -${3.5 * s} z`;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={m ? f(m) : "#f5f6f7"} stroke={m ? ln(m) : "#222"} strokeWidth="0.7" />
      <path d={pent(cx, cy, k)} fill={m ? "rgba(0,0,0,0.35)" : "#1d1f22"} />
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d={pent(cx + Math.sin((a * Math.PI) / 180) * 7.6 * k, cy - Math.cos((a * Math.PI) / 180) * 7.6 * k, k * 0.8)} fill={m ? "rgba(0,0,0,0.25)" : "#1d1f22"} />)}
      <circle cx={cx - r * 0.35} cy={cy - r * 0.4} r={r * 0.3} fill="#fff" opacity="0.45" />
    </g>
  );
};

/** Copa clásica paramétrica: boca, cuerpo que se angosta, nudo, pie y base. */
type Classic = {
  m?: string; ry?: number; rw?: number; bulge?: number; by?: number; bw?: number; sy?: number; fw?: number;
  handles?: "loop" | "ear" | "side" | "none"; lid?: "dome" | "ball" | "figure" | null;
  base?: "block" | "tiers" | "steps" | "marble" | "green"; baseW?: number; ribbon?: [string, string]; extra?: Draw;
};
function classic(o: Classic): Draw {
  const { m = "ag", ry = 16, rw = 40, bulge = 4, by = 60, bw = 10, sy = 76, fw = 26, handles = "loop", lid = null, base = "block", baseW, ribbon, extra } = o;
  const L = 50 - rw / 2, R = 50 + rw / 2, mid = ry + (by - ry) * 0.45;
  return (f) => (
    <g>
      <Floor />
      {base === "block" && <Block f={f} y={sy + 2} w={baseW ?? 34} />}
      {base === "marble" && <Block f={f} y={sy + 2} w={baseW ?? 36} fill="mb" />}
      {base === "green" && <Block f={f} y={sy + 2} w={baseW ?? 36} fill="ml" />}
      {base === "tiers" && <Tiers f={f} y={sy + 2} w={baseW ?? 44} />}
      {base === "steps" && <Steps f={f} y={sy + 1} w={baseW ?? 36} m={m} />}
      {/* Pie */}
      <P d={`M${50 - fw / 2} ${sy + 2.4} C${50 - fw / 2 + 2} ${sy - 3} ${47} ${sy - 4} ${47} ${sy - 9} V${by + 2} H53 V${sy - 9} C53 ${sy - 4} ${50 + fw / 2 - 2} ${sy - 3} ${50 + fw / 2} ${sy + 2.4} Z`} fill={f(m)} m={m} />
      <ellipse cx="50" cy={(by + sy) / 2 - 2} rx="5" ry="1.8" fill={f(m)} stroke={ln(m)} strokeWidth="0.5" />
      {/* Cuerpo */}
      <P d={`M${L} ${ry} C${L - bulge} ${mid} ${50 - bw / 2 - 3} ${by - 7} ${50 - bw / 2} ${by} H${50 + bw / 2} C${50 + bw / 2 + 3} ${by - 7} ${R + bulge} ${mid} ${R} ${ry} Z`} fill={f(m)} m={m} sw={0.7} />
      <ellipse cx="50" cy={by + 0.5} rx={bw / 2 + 2} ry="1.6" fill={f(m)} stroke={ln(m)} strokeWidth="0.5" />
      {/* Asas */}
      {handles === "loop" && <Ear f={f} m={m} d={`M${L + 1.5} ${ry + 3} C${L - 11} ${ry} ${L - 12} ${ry + 19} ${L + 3} ${ry + 24}`} />}
      {handles === "ear" && <Ear f={f} m={m} w={5} d={`M${L + 1.5} ${ry + 2} C${L - 17} ${ry - 3} ${L - 20} ${ry + 30} ${50 - bw / 2 - 3} ${by - 5}`} />}
      {handles === "side" && <Ear f={f} m={m} w={3.4} d={`M${L + 1} ${ry + 8} C${L - 6} ${ry + 8} ${L - 8} ${ry + 3} ${L - 8} ${ry}`} />}
      {ribbon && handles !== "none" && <Ribbons c1={ribbon[0]} c2={ribbon[1]} y={ry + 8} x={L - 5} />}
      {/* Boca o tapa */}
      <ellipse cx="50" cy={ry} rx={rw / 2} ry="3.6" fill={f(m)} stroke={ln(m)} strokeWidth="0.6" />
      {!lid && <ellipse cx="50" cy={ry + 0.5} rx={rw / 2 - 2.4} ry="2.4" fill="rgba(0,0,0,0.45)" />}
      {lid && <P d={`M${L + 3} ${ry} C${L + 5} ${ry - 9} ${R - 5} ${ry - 9} ${R - 3} ${ry} Z`} fill={f(m)} m={m} />}
      {lid === "ball" && <circle cx="50" cy={ry - 10} r="3.6" fill={f(m === "au" ? "ga" : "gl")} stroke={ln(m)} strokeWidth="0.5" />}
      {lid === "dome" && <><rect x="48.6" y={ry - 11} width="2.8" height="4" fill={f(m)} /><circle cx="50" cy={ry - 12} r="2" fill={f(m)} stroke={ln(m)} strokeWidth="0.4" /></>}
      {lid === "figure" && <g transform={`translate(0 ${ry - 23})`}>
        <path d="M48.4 14.8 L49.2 10 L47.2 7.5 L48.6 6.4 L50.4 8.2 L52.6 6 L53.6 7.2 L51.4 9.8 L51.8 14.8 Z" fill={f(m)} stroke={ln(m)} strokeWidth="0.4" />
        <circle cx="50.3" cy="4.6" r="1.7" fill={f(m)} />
      </g>}
      <Gleam d={`M${L + 4} ${ry + 4} C${L + 4} ${mid} ${50 - bw / 2 - 1} ${by - 10} ${50 - bw / 2 + 1} ${by - 3} C${L + 8} ${mid + 8} ${L + 7} ${mid} ${L + 7} ${ry + 4} Z`} />
      {extra?.(f)}
    </g>
  );
}

/** Plato (Meisterschale, Eredivisie, Community Shield…) apoyado de canto en un atril. */
function plate(o: { m?: string; gems?: boolean; rings?: number; center?: string; octagon?: boolean }): Draw {
  const { m = "ag", gems = false, rings = 2, center, octagon } = o;
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 8) * (2 * i + 1); return `${50 + r * Math.cos(a)},${48 + r * Math.sin(a)}`; }).join(" ");
  return (f) => (
    <g>
      <Floor />
      <P d="M36 104 L44 82 H56 L64 104 Z" fill={f("bk")} m="ag" />
      {octagon ? <polygon points={oct(34)} fill={f(m)} stroke={ln(m)} strokeWidth="0.8" /> : <circle cx="50" cy="48" r="34" fill={f(m)} stroke={ln(m)} strokeWidth="0.8" />}
      {Array.from({ length: rings }, (_, i) => octagon
        ? <polygon key={i} points={oct(29 - i * 7)} fill="none" stroke={ln(m)} strokeWidth="0.7" opacity="0.6" />
        : <circle key={i} cx="50" cy="48" r={29 - i * 7} fill="none" stroke={ln(m)} strokeWidth="0.7" opacity="0.6" />)}
      {gems && Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; return <circle key={i} cx={50 + 25.5 * Math.cos(a)} cy={48 + 25.5 * Math.sin(a)} r="2.6" fill={f("au")} stroke="#5a3d04" strokeWidth="0.4" />; })}
      {gems && Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return <circle key={i} cx={50 + 13 * Math.cos(a)} cy={48 + 13 * Math.sin(a)} r="2.2" fill={f("au")} stroke="#5a3d04" strokeWidth="0.4" />; })}
      <circle cx="50" cy="48" r={gems ? 6 : 9} fill={center ?? f(m)} stroke={ln(m)} strokeWidth="0.6" />
      <Gleam d="M24 34 C28 24 36 18 46 16 C38 20 31 27 27 37 Z" o={0.7} />
    </g>
  );
}

/* ================= Los trofeos ================= */
const ARG: [string, string] = ["#6cace4", "#ffffff"];

const DRAW: Record<string, Draw> = {
  /* ---- Champions League: la orejona ---- */
  champions: (f) => (
    <g>
      <Floor />
      <P d="M30 104 C30 98 70 98 70 104 Z" fill={f("ag")} />
      <P d="M34 99 C35 93 65 93 66 99 Z" fill={f("ag")} />
      <P d="M45 93 L46 80 H54 L55 93 Z" fill={f("ag")} />
      <ellipse cx="50" cy="80" rx="7" ry="2.4" fill={f("ag")} stroke="#3d454c" strokeWidth="0.5" />
      <P d="M44 79 C44 74 56 74 56 79 Z" fill={f("ag")} />
      <P d="M27 12 C27 40 32 62 44 74 H56 C68 62 73 40 73 12 Z" fill={f("ag")} sw={0.7} />
      <ellipse cx="50" cy="12" rx="23" ry="4" fill="#8b959e" stroke="#3d454c" strokeWidth="0.7" />
      <ellipse cx="50" cy="12.6" rx="20.5" ry="2.8" fill="#4a525a" />
      <Ear f={f} w={5.4} d="M28 15 C10 12 4 30 10 46 C14 57 26 63 37 66" />
      <path d="M12 26 C10 34 11 42 15 49" fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.8" strokeLinecap="round" />
      <path d="M44 34 H56 V41 C56 45 53 47 50 48 C47 47 44 45 44 41 Z" fill="none" stroke="#5d666f" strokeWidth="0.9" />
      <path d="M36 52 C44 54 56 54 64 52" fill="none" stroke="#5d666f" strokeWidth="0.8" />
      <path d="M38 56 C45 58 55 58 62 56" fill="none" stroke="#5d666f" strokeWidth="0.6" strokeDasharray="1.4 1" />
      <Gleam d="M32 16 C33 38 37 56 44 68 C40 56 36.5 38 36 16 Z" />
      <Gleam d="M64 17 C64 34 62 48 58 60 C62 50 66 36 67 17 Z" o={0.35} />
    </g>
  ),
  /* ---- Europa League: la copa más pesada, asas que recorren todo el cuerpo ---- */
  europa: (f) => (
    <g>
      <Floor />
      <P d="M28 104 C30 92 40 88 44 80 H56 C60 88 70 92 72 104 Z" fill={f("ag")} sw={0.7} />
      <path d="M33 99 C44 96 56 96 67 99" fill="none" stroke="#5d666f" strokeWidth="0.7" />
      <P d="M44 80 C42 70 34 62 32 48 C30 34 34 24 28 14 H72 C66 24 70 34 68 48 C66 62 58 70 56 80 Z" fill={f("ag")} sw={0.7} />
      <ellipse cx="50" cy="14" rx="22" ry="3.6" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      <ellipse cx="50" cy="14.5" rx="19.5" ry="2.4" fill="rgba(0,0,0,0.45)" />
      <Ear f={f} w={4} d="M30 18 C16 20 14 34 22 44 C28 52 24 64 34 72 C38 75 42 76 44 78" />
      <path d="M36 40 C44 43 56 43 64 40 M35 47 C44 50 56 50 65 47" fill="none" stroke="#5d666f" strokeWidth="0.7" />
      <Gleam d="M35 20 C38 30 35 42 37 54 C39 64 42 70 45 76 C40 66 38 56 39 46 C40 36 40 26 38 20 Z" />
    </g>
  ),
  /* ---- Conference League: espiral de varillas ---- */
  conference: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={26} />
      <P d="M36 10 C36 30 44 50 46 70 C46.5 78 45 84 42 88 H58 C55 84 53.5 78 54 70 C56 50 64 30 64 10 Z" fill={f("ag")} sw={0.7} />
      <ellipse cx="50" cy="10" rx="14" ry="2.6" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      {[-10, -5, 0, 5, 10].map((x) => <path key={x} d={`M${50 + x} 11 C${50 + x * 0.9 - 3} 34 ${50 + x * 0.4 + 3} 56 ${50 + x * 0.25} 86`} fill="none" stroke="#5d666f" strokeWidth="0.9" />)}
      <Gleam d="M39 13 C40 32 44 50 46 66 C43 52 41 34 41 13 Z" />
    </g>
  ),
  /* ---- Supercopa de Europa: alta, fina y con una curva ---- */
  supereuropa: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={28} />
      <P d="M34 8 C34 24 40 38 44 50 C47 60 46 76 43 90 H57 C54 76 53 60 56 50 C60 38 66 24 66 8 C60 12 40 12 34 8 Z" fill={f("ag")} sw={0.7} />
      <ellipse cx="50" cy="9" rx="16" ry="3" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      <ellipse cx="50" cy="9.4" rx="13.5" ry="1.8" fill="rgba(0,0,0,0.45)" />
      <path d="M44 50 C48 54 52 54 56 50" fill="none" stroke="#5d666f" strokeWidth="0.8" />
      <Gleam d="M37 12 C38 26 42 38 46 48 C43 38 40 26 40 12 Z" />
      <Gleam d="M46 56 C47 66 46 78 45 88 H46.5 C48 78 48.5 66 47.5 56 Z" o={0.5} />
    </g>
  ),
  /* ---- Copa Libertadores ---- */
  libertadores: (f) => (
    <g>
      <Floor />
      <Tiers f={f} y={72.5} n={4} w={52} />
      <ellipse cx="50" cy="71.5" rx="18" ry="2.2" fill={f("ag")} />
      <P d="M38 71 C42 66 46 64 47.5 58 H52.5 C54 64 58 66 62 71 Z" fill={f("ag")} />
      <rect x="47.6" y="40" width="4.8" height="19" fill={f("ag")} />
      <ellipse cx="50" cy="50" rx="3.6" ry="1.4" fill={f("ag")} stroke="#3d454c" strokeWidth="0.4" />
      <P d="M44 42 C46 38 54 38 56 42 Z" fill={f("ag")} />
      <circle cx="50" cy="28" r="13.5" fill={f("gl")} stroke="#3d454c" strokeWidth="0.7" />
      <path d="M36.6 27 C44 30.5 56 30.5 63.4 27 L63.4 30.5 C56 34 44 34 36.6 30.5 Z" fill="#7c868f" />
      <path d="M38 28.6 H62" stroke="#e9eef2" strokeWidth="0.6" strokeDasharray="1.2 1" />
      <Ear f={f} w={2.6} d="M36.6 28.5 C31 28 28 24 26.4 21.5" />
      <circle cx="26" cy="21.4" r="1.8" fill={f("ag")} /><circle cx="74" cy="21.4" r="1.8" fill={f("ag")} />
      <path d="M48.4 14.8 L49.2 10 L47.2 7.5 L48.6 6.4 L50.4 8.2 L52.6 6 L53.6 7.2 L51.4 9.8 L51.8 14.8 Z" fill={f("ag")} stroke="#3d454c" strokeWidth="0.4" />
      <circle cx="50.3" cy="4.6" r="1.7" fill={f("ag")} />
      <circle cx="54" cy="14.2" r="1.3" fill={f("ag")} />
      <Gleam d="M42 19 C39 23 39 30 41 34 C41 29 42 24 45 20 Z" />
      <Gleam d="M48.4 42 V58 H49.4 V42 Z" o={0.6} />
    </g>
  ),
  /* ---- Copa Sudamericana: copa alta con la pelota arriba ---- */
  sudamericana: classic({ ry: 24, rw: 30, bulge: 2, by: 64, bw: 9, sy: 80, handles: "side", lid: "ball", base: "block", baseW: 30,
    extra: (f) => <><path d="M37 40 C44 42 56 42 63 40" fill="none" stroke="#5d666f" strokeWidth="0.7" /><Ball cx={50} cy={10} r={5.5} f={f} m="ag" /></> }),
  recopa: classic({ ry: 20, rw: 36, by: 58, sy: 74, handles: "loop", base: "tiers", baseW: 44 }),
  /* ---- Copa del Mundo ---- */
  mundial: (f) => (
    <g>
      <Floor />
      <path d="M32 104 C32 100 68 100 68 104 Z" fill={f("au")} />
      <rect x="33" y="95" width="34" height="6" rx="1.2" fill={f("ml")} stroke="#0a2a18" strokeWidth="0.5" />
      <rect x="33.6" y="93" width="32.8" height="2.4" fill={f("au")} />
      <rect x="34.4" y="87" width="31.2" height="6" rx="1.2" fill={f("ml")} stroke="#0a2a18" strokeWidth="0.5" />
      <path d="M35 87.3 C36 84 64 84 65 87.3 Z" fill={f("au")} />
      <P m="au" d="M38 85 C38 74 42 66 44 58 C46 50 38 46 36 38 C35 33 38 30 41 33 L45 40 C48 33 52 33 55 38 L59 33 C62 30 65 33 64 38 C62 46 54 50 56 58 C58 66 62 74 62 85 Z" fill={f("au")} sw={0.7} />
      <path d="M42 84 C44 72 50 64 48 54 C47 49 43 46 42 41" fill="none" stroke="#5a3d04" strokeWidth="1.1" opacity="0.65" />
      <path d="M58 84 C55 74 51 66 53 56 C54 50 58 46 59 41" fill="none" stroke="#5a3d04" strokeWidth="1.1" opacity="0.65" />
      <path d="M45 72 C49 70 53 66 55 62 M46 64 C49 62 52 58 53 54" fill="none" stroke="#fff2b8" strokeWidth="0.8" opacity="0.7" />
      <circle cx="50" cy="22" r="15" fill={f("ga")} stroke="#5a3d04" strokeWidth="0.7" />
      <path d="M40 16 C43 13 47 14 46 18 C45 21 42 21 43 25 C44 28 41 29 39 26 C37 23 38 19 40 16 Z M51 11 C55 10 59 12 58 15 C56 17 53 15 52 18 C51 21 55 21 57 24 C59 28 55 32 52 30 C50 28 51 25 49 23 C47 20 48 13 51 11 Z M60 26 C62 25 63 28 61 30 C59 31 58 28 60 26 Z" fill="#a9790f" opacity="0.75" />
      <Gleam d="M41 12 C38 16 37 22 38.5 27 C39.5 21 41 16 45 12.5 Z" o={0.8} />
    </g>
  ),
  /* ---- Mundial de Clubes: dorado, fino, con la pelota en un aro ---- */
  clubwc: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={28} />
      <P m="au" d="M42 90 C44 80 46 70 46 58 L44 36 H56 L54 58 C54 70 56 80 58 90 Z" fill={f("au")} />
      <path d="M50 4 C64 4 70 16 66 28 C63 36 57 38 50 38 C43 38 37 36 34 28 C30 16 36 4 50 4 Z M50 10 C42 10 39 18 41 25 C43 31 47 32 50 32 C53 32 57 31 59 25 C61 18 58 10 50 10 Z" fill={f("au")} stroke="#5a3d04" strokeWidth="0.6" fillRule="evenodd" />
      <Ball cx={50} cy={21} r={8.6} f={f} m="au" />
      <Gleam d="M45 40 C45.5 54 46 70 44 86 H45 C47.5 70 47.5 54 46.6 40 Z" o={0.6} />
    </g>
  ),
  /* ---- Copa Intercontinental (FIFA, 2024) ---- */
  intercont: (f) => (
    <g>
      <Floor />
      <Block f={f} y={92} w={26} />
      <P m="au" d="M40 92 C44 76 46 56 44 34 H56 C54 56 56 76 60 92 Z" fill={f("au")} />
      <path d="M44 34 C46 30 54 30 56 34" fill={f("au")} stroke="#5a3d04" strokeWidth="0.5" />
      {[44, 50, 56].map((x, i) => <path key={x} d={`M${x} 34 C${x + (i - 1) * 2} 40 ${50 + (i - 1) * 2} 70 50 90`} fill="none" stroke="#5a3d04" strokeWidth="0.6" opacity="0.6" />)}
      <Ball cx={50} cy={21} r={11} f={f} m="au" />
      <Gleam d="M46 38 C47 56 46 74 43 90 H44.5 C48 74 48.5 56 47.6 38 Z" o={0.6} />
    </g>
  ),
  /* ---- Copa América: plateada, jarrón con guarda labrada ---- */
  america: (f) => (
    <g>
      <Floor />
      <path d="M24 104 C24 99 76 99 76 104 Z" fill={f("wd")} />
      <rect x="26" y="90" width="48" height="10" rx="2" fill={f("wd")} stroke="#140a05" strokeWidth="0.5" />
      {[30, 38.5, 47, 55.5, 64].map((x) => <ellipse key={x} cx={x + 3} cy="95" rx="3.6" ry="3" fill={f("ag")} stroke="#3d454c" strokeWidth="0.4" />)}
      <rect x="29" y="82" width="42" height="8.6" rx="2" fill={f("wd")} stroke="#140a05" strokeWidth="0.5" />
      {[33, 41, 49, 57, 65].map((x) => <ellipse key={x} cx={x + 1} cy="86.3" rx="3" ry="2.5" fill={f("ag")} stroke="#3d454c" strokeWidth="0.4" />)}
      {/* Pie de una sola pieza que sube hasta el cuerpo */}
      <P d="M35 82.6 C36 78.5 42 77.5 45 75 C47 73 47 71 46.6 68 H53.4 C53 71 53 73 55 75 C58 77.5 64 78.5 65 82.6 Z" fill={f("ag")} />
      <ellipse cx="50" cy="73.4" rx="5.4" ry="1.5" fill={f("ag")} stroke="#3d454c" strokeWidth="0.4" />
      {/* Cuerpo: boca abierta, cuello, hombros anchos y se cierra sobre el pie */}
      <P sw={0.7} d="M34 12 H66 L64 16 C63 20 61 25 62 28 C64 31 68 33 70 38 C73 46 72 56 67 62 C63 66.5 57 67 54 68.5 H46 C43 67 37 66.5 33 62 C28 56 27 46 30 38 C32 33 36 31 38 28 C39 25 37 20 36 16 Z" fill={f("ag")} />
      <ellipse cx="50" cy="12" rx="16.5" ry="3" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      <ellipse cx="50" cy="12.4" rx="14" ry="1.9" fill="rgba(0,0,0,0.5)" />
      <path d="M30.5 37 C40 40.5 60 40.5 69.5 37 L70.2 43 C60 46.5 40 46.5 29.8 43 Z" fill="#9aa4ad" stroke="#3d454c" strokeWidth="0.4" />
      <path d="M32 40.5 C40 43 60 43 68 40.5" fill="none" stroke="#ffffff" strokeWidth="0.7" strokeDasharray="1.6 1.2" />
      <path d="M37 28.5 C45 30.5 55 30.5 63 28.5 M34 58 C44 61 56 61 66 58" fill="none" stroke="#5d666f" strokeWidth="0.6" />
      {[39, 44.5, 50, 55.5, 61].map((x) => <path key={x} d={`M${x} 59.6 C${x - 1.5} 62 ${x + 1.5} 62 ${x} 64.5`} stroke="#5d666f" strokeWidth="0.6" fill="none" />)}
      <Gleam d="M34 46 C33.5 52 35 57 38 61 C36.5 55 36 50 37 46 Z" o={0.85} />
      <Gleam d="M39 17 C40 21 41 25 40 28 C42 25 42 20 41 16 Z" o={0.6} />
    </g>
  ),
  /* ---- Eurocopa (Henri Delaunay): ánfora alta con asas largas ---- */
  euro: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={30} plate={false} />
      <P d="M40 88 C42 84 46 82 46.5 78 H53.5 C54 82 58 84 60 88 Z" fill={f("ag")} />
      <P sw={0.7} d="M38 8 H62 C60 12 57 16 57 22 C57 28 66 34 66 48 C66 62 58 70 53.5 78 H46.5 C42 70 34 62 34 48 C34 34 43 28 43 22 C43 16 40 12 38 8 Z" fill={f("ag")} />
      <ellipse cx="50" cy="8" rx="12" ry="2.4" fill={f("ag")} stroke="#3d454c" strokeWidth="0.5" />
      <ellipse cx="50" cy="8.3" rx="10" ry="1.5" fill="rgba(0,0,0,0.5)" />
      <Ear f={f} w={3} d="M43.5 14 C34 12 28 18 30 26 C31.5 32 35 34 37 35" />
      <path d="M36 48 C44 51 56 51 64 48" fill="none" stroke="#5d666f" strokeWidth="0.6" />
      <Gleam d="M37 38 C36 46 37 56 41 64 C39 56 38.5 46 39.5 38 Z" />
    </g>
  ),
  /* ---- AFC Champions League: dos aros que abrazan la pelota ---- */
  afc: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={34} fill="bk" />
      <P m="au" d="M38 88 C40 82 46 80 47 76 H53 C54 80 60 82 62 88 Z" fill={f("au")} />
      <path d="M47 76 C34 66 34 46 44 34 C50 27 50 20 46 14" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="6.4" strokeLinecap="round" />
      <path d="M47 76 C34 66 34 46 44 34 C50 27 50 20 46 14" fill="none" stroke={f("ag")} strokeWidth="5" strokeLinecap="round" />
      <path d="M53 76 C66 66 66 46 56 34 C50 27 50 20 54 14" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="6.4" strokeLinecap="round" />
      <path d="M53 76 C66 66 66 46 56 34 C50 27 50 20 54 14" fill="none" stroke={f("au")} strokeWidth="5" strokeLinecap="round" />
      <Ball cx={50} cy={54} r={8} f={f} m="au" />
    </g>
  ),
  /* ---- Concacaf Champions Cup ---- */
  concacaf: classic({ ry: 14, rw: 34, bulge: 1, by: 62, bw: 8, sy: 80, handles: "none", base: "block", baseW: 28,
    extra: (f) => <><path d="M36 30 C44 34 56 34 64 30" fill="none" stroke={f("au")} strokeWidth="2.4" /><path d="M38 44 C45 47 55 47 62 44" fill="none" stroke={f("au")} strokeWidth="1.6" /></> }),

  /* ---- Argentina ---- */
  lpf: (f) => (
    <g>
      <Floor />
      <P m="wt" d="M30 6 H70 L70 16 C70 20 66 22 64 30 C62 40 60 50 57 60 C55 66 55 72 57 78 L63 92 C64 96 64 100 64 104 H36 C36 100 36 96 37 92 L43 78 C45 72 45 66 43 60 C40 50 38 40 36 30 C34 22 30 20 30 16 Z" fill={f("wt")} sw={0.7} />
      <path d="M30 6 H70 V9 H30 Z" fill="#c8cfd5" />
      <rect x="45" y="22" width="10" height="12" rx="1" fill={f("au")} stroke="#7a5404" strokeWidth="0.4" />
      <path d="M47.5 25 H52.5 M47.5 27.5 H52.5 M47.5 30 H51" stroke="#7a5404" strokeWidth="0.6" />
      <text x="50" y="92" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#b8901f" fontFamily="system-ui, sans-serif">CAMPEÓN</text>
      <text x="50" y="97.5" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#b8901f" fontFamily="system-ui, sans-serif">DE LIGA</text>
      <Gleam d="M33 12 C35 22 38 30 40 42 C42 52 44 60 45 66 C43 56 41 46 39 36 C37 26 35 18 33 12 Z" o={0.7} />
    </g>
  ),
  copaarg: classic({ ry: 18, rw: 38, by: 58, sy: 74, handles: "ear", base: "block", ribbon: ARG }),
  /* Supercopa Argentina: llama plateada que envuelve una pelota. */
  superarg: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={28} />
      <P d="M42 88 C40 76 46 70 44 60 C42 50 34 46 36 32 C38 20 48 14 56 6 C54 16 62 20 62 32 C62 42 56 48 56 60 C56 70 60 76 58 88 Z" fill={f("ag")} sw={0.7} />
      <path d="M56 6 C50 18 40 26 42 40 C43 48 50 52 50 60 C50 70 46 78 47 88" fill="none" stroke="#5d666f" strokeWidth="0.8" />
      <Ball cx={51} cy={36} r={8} f={f} />
      <Gleam d="M39 34 C38 44 42 50 44 58 C42 50 40 44 41 34 Z" />
    </g>
  ),
  primeranac: classic({ ry: 18, rw: 36, by: 56, sy: 72, handles: "loop", base: "tiers", baseW: 46 }),

  /* ---- Inglaterra ---- */
  premier: (f) => (
    <g>
      <Floor />
      <Block f={f} y={84} w={36} fill="ml" plate={false} />
      <P d="M41 84 C43 79 46 77 46.5 72 H53.5 C54 77 57 79 59 84 Z" fill={f("ag")} />
      <P sw={0.7} d="M30 26 H70 C70 46 63 62 53.5 72 H46.5 C37 62 30 46 30 26 Z" fill={f("ag")} />
      <Ear f={f} w={4.2} d="M31 30 C20 27 16 36 20 44 C23 50 30 52 34 56" />
      <circle cx="19" cy="38" r="3.4" fill={f("au")} stroke="#5a3d04" strokeWidth="0.4" /><circle cx="81" cy="38" r="3.4" fill={f("au")} stroke="#5a3d04" strokeWidth="0.4" />
      <ellipse cx="50" cy="26" rx="20" ry="3.6" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      <P d="M36 25 C38 19 62 19 64 25 Z" fill={f("ag")} />
      <P m="au" d="M37 19 L35.5 7 L42.5 12 L50 3 L57.5 12 L64.5 7 L63 19 Z" fill={f("au")} />
      <rect x="36" y="17" width="28" height="3.4" rx="1" fill={f("au")} stroke="#5a3d04" strokeWidth="0.5" />
      <circle cx="43" cy="18.7" r="0.9" fill="#c62828" /><circle cx="50" cy="18.7" r="0.9" fill="#1e63b8" /><circle cx="57" cy="18.7" r="0.9" fill="#c62828" />
      <Gleam d="M33 30 C34 44 39 56 45 66 C40 56 37 44 37 30 Z" />
    </g>
  ),
  facup: classic({ ry: 24, rw: 30, bulge: 3, by: 62, bw: 8, sy: 78, handles: "ear", lid: "figure", base: "steps", ribbon: ["#ffffff", "#c8102e"] }),
  community: plate({ octagon: true, rings: 2, center: "#c8102e" }),

  /* ---- España ---- */
  laliga: classic({ ry: 14, rw: 42, bulge: 5, by: 58, bw: 10, sy: 76, handles: "ear", base: "marble", baseW: 38 }),
  copadelrey: classic({ ry: 16, rw: 40, bulge: 3, by: 56, bw: 9, sy: 74, handles: "loop", base: "block",
    extra: (f) => <g><P m="au" d="M44 34 L43 27 L46.5 30 L50 25 L53.5 30 L57 27 L56 34 Z" fill={f("au")} /><rect x="43.5" y="33.6" width="13" height="2.4" rx="0.6" fill={f("au")} /></g> }),
  superesp: classic({ ry: 12, rw: 48, bulge: 0, by: 50, bw: 8, sy: 74, handles: "none", base: "steps", baseW: 40 }),

  /* ---- Italia ---- */
  seriea: (f) => (
    <g>
      <Floor />
      <Block f={f} y={92} w={26} />
      <P m="au" sw={0.7} d="M22 8 C22 20 40 40 45 62 C46.5 70 45 82 42 92 H58 C55 82 53.5 70 55 62 C60 40 78 20 78 8 Z" fill={f("au")} />
      <ellipse cx="50" cy="8" rx="28" ry="3.8" fill={f("au")} stroke="#5a3d04" strokeWidth="0.6" />
      <ellipse cx="50" cy="8.6" rx="25" ry="2.4" fill="rgba(0,0,0,0.4)" />
      <path d="M44 86 H56" stroke="#009246" strokeWidth="2" /><path d="M44 88 H56" stroke="#fff" strokeWidth="2" /><path d="M44 90 H56" stroke="#ce2b37" strokeWidth="2" />
      <Gleam d="M27 12 C32 24 42 40 46 58 C42 42 34 26 31 12 Z" />
    </g>
  ),
  coppaita: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={26} />
      <P m="au" sw={0.7} d="M38 6 H62 C61 12 58 18 58 26 C58 38 60 48 56 58 C54 64 53 70 53 78 C53 84 56 86 57 90 H43 C44 86 47 84 47 78 C47 70 46 64 44 58 C40 48 42 38 42 26 C42 18 39 12 38 6 Z" fill={f("au")} />
      <ellipse cx="50" cy="6" rx="12" ry="2.4" fill={f("au")} stroke="#5a3d04" strokeWidth="0.5" />
      <path d="M42.6 44 H57.4" stroke="#009246" strokeWidth="2.2" /><path d="M42.4 46.2 H57.6" stroke="#fff" strokeWidth="2.2" /><path d="M42.6 48.4 H57.4" stroke="#ce2b37" strokeWidth="2.2" />
      <Gleam d="M42 10 C44 22 44 36 46 50 C44 38 43 22 44 10 Z" />
    </g>
  ),
  superita: classic({ ry: 12, rw: 30, bulge: 1, by: 60, bw: 8, sy: 78, handles: "side", base: "block", baseW: 28,
    extra: () => <g><path d="M42 98 H58" stroke="#009246" strokeWidth="1.6" /><path d="M42 99.6 H58" stroke="#fff" strokeWidth="1.6" /><path d="M42 101.2 H58" stroke="#ce2b37" strokeWidth="1.6" /></g> }),

  /* ---- Alemania ---- */
  bundesliga: plate({ gems: true, rings: 3 }),
  dfbpokal: classic({ m: "au", ry: 10, rw: 32, bulge: 2, by: 60, bw: 10, sy: 80, handles: "none", base: "block", baseW: 28,
    extra: (f) => <g>
      <path d="M35 24 C44 27 56 27 65 24" fill="none" stroke="#5a3d04" strokeWidth="0.8" />
      {[38, 44, 50, 56, 62].map((x, i) => <ellipse key={x} cx={x} cy={i === 2 ? 34 : 33} rx={i === 2 ? 3.6 : 2.2} ry={i === 2 ? 4.2 : 2.6} fill="#1f8a4c" stroke="#0b3320" strokeWidth="0.5" />)}
      <path d="M37 44 C45 47 55 47 63 44" fill="none" stroke="#5a3d04" strokeWidth="0.8" />
      <circle cx="50" cy={70} r="2.4" fill="#1f8a4c" stroke="#0b3320" strokeWidth="0.4" />
      {void f}
    </g> }),
  superger: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={26} />
      <P sw={0.7} d="M43 90 C40 80 44 70 46 62 C48 54 40 46 40 36 C40 24 48 22 50 14 C52 22 60 24 60 36 C60 46 52 54 54 62 C56 70 60 80 57 90 Z" fill={f("ag")} />
      <path d="M50 14 C46 26 54 34 48 48 C44 58 52 70 47 88" fill="none" stroke="#5d666f" strokeWidth="0.8" />
      <Ball cx={50} cy={38} r={7.6} f={f} m="ag" />
      <Gleam d="M42 30 C41 38 44 46 46 54 C44 46 43 38 44 30 Z" />
    </g>
  ),

  /* ---- Francia ---- */
  ligue1: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={30} />
      <P sw={0.7} d="M34 8 L50 2 L66 8 L64 30 C62 46 56 56 54 70 L56 90 H44 L46 70 C44 56 38 46 36 30 Z" fill={f("ag")} />
      <path d="M50 2 L50 90 M34 8 L44 40 L46 70 M66 8 L56 40 L54 70" fill="none" stroke="#5d666f" strokeWidth="0.7" />
      <path d="M38 24 L50 18 L62 24" fill="none" stroke="#5d666f" strokeWidth="0.6" />
      <Gleam d="M37 10 L44 38 L46 62 L43 38 Z" />
    </g>
  ),
  coupefr: (f) => (
    <g>
      <Floor />
      <Block f={f} y={84} w={40} />
      <P d="M40 84 C42 79 46 77 47 72 H53 C54 77 58 79 60 84 Z" fill={f("ag")} />
      <rect x="47" y="58" width="6" height="15" fill={f("ag")} />
      <P sw={0.7} d="M16 30 C18 46 32 56 47 58 H53 C68 56 82 46 84 30 Z" fill={f("ag")} />
      <ellipse cx="50" cy="30" rx="34" ry="5" fill={f("ag")} stroke="#3d454c" strokeWidth="0.6" />
      <ellipse cx="50" cy="30.6" rx="31" ry="3.4" fill="rgba(0,0,0,0.45)" />
      <Ear f={f} w={3.4} d="M18 36 C10 34 8 42 14 46 C17 48 22 48 26 49" />
      <path d="M24 42 C38 48 62 48 76 42" fill="none" stroke="#5d666f" strokeWidth="0.7" strokeDasharray="1.6 1.2" />
      <Gleam d="M22 34 C26 44 34 50 44 54 C36 49 29 43 26 34 Z" />
    </g>
  ),
  tropheefr: classic({ ry: 12, rw: 28, bulge: 0, by: 66, bw: 8, sy: 82, handles: "none", base: "block", baseW: 26,
    extra: (f) => <path d="M38 30 L50 22 L62 30" fill="none" stroke={f("au")} strokeWidth="1.8" /> }),

  /* ---- Portugal ---- */
  primeira: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={30} />
      <P m="au" sw={0.6} d="M42 88 C44 78 46 66 45 56 L38 32 H62 L55 56 C54 66 56 78 58 88 Z" fill={f("au")} />
      <polygon points="50,4 66,13 66,31 50,40 34,31 34,13" fill={f("ag")} stroke="#3d454c" strokeWidth="0.7" />
      <polygon points="50,12 58,17 58,27 50,32 42,27 42,17" fill={f("au")} stroke="#5a3d04" strokeWidth="0.5" />
      <Gleam d="M36 14 L36 29 L39 30 L39 15 Z" />
    </g>
  ),
  taca: classic({ ry: 22, rw: 32, bulge: 3, by: 60, bw: 9, sy: 78, handles: "ear", lid: "dome", base: "block", ribbon: ["#006600", "#ff0000"] }),
  supertaca: classic({ ry: 20, rw: 34, bulge: 3, by: 58, bw: 9, sy: 76, handles: "loop", lid: "ball", base: "tiers", baseW: 42 }),

  /* ---- Países Bajos ---- */
  eredivisie: plate({ rings: 3 }),
  knvb: classic({ ry: 16, rw: 46, bulge: 2, by: 56, bw: 10, sy: 76, handles: "ear", base: "block", ribbon: ["#ff7f00", "#21468b"] }),
  cruijff: plate({ rings: 2, center: "#ff7f00" }),

  /* ---- Brasil ---- */
  brasileirao: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={32} />
      <P m="au" sw={0.7} d="M50 4 C56 20 66 40 66 62 C66 74 60 84 58 88 H42 C40 84 34 74 34 62 C34 40 44 20 50 4 Z" fill={f("au")} />
      <path d="M50 4 C48 30 44 54 46 86 M50 4 C52 30 56 54 54 86" fill="none" stroke="#5a3d04" strokeWidth="0.7" opacity="0.7" />
      <Ball cx={50} cy={58} r={9} f={f} m="au" />
      <Gleam d="M44 22 C40 36 37 50 38 66 C40 52 42 38 46 22 Z" />
    </g>
  ),
  copabr: classic({ m: "au", ry: 16, rw: 38, by: 58, sy: 76, handles: "loop", base: "block", ribbon: ["#009c3b", "#ffdf00"] }),
  superbr: (f) => (
    <g>
      <Floor />
      <P m="wt" sw={0.7} d="M26 12 H74 C72 30 60 46 56 60 C54 68 54 76 58 84 L62 104 H38 L42 84 C46 76 46 68 44 60 C40 46 28 30 26 12 Z" fill={f("wt")} />
      <P m="au" d="M38 34 C42 46 46 56 50 64 C54 56 58 46 62 34 Z" fill={f("au")} />
      <path d="M44 92 H56" stroke="#009c3b" strokeWidth="2.4" /><path d="M43.5 95 H56.5" stroke="#ffdf00" strokeWidth="2.4" />
      <P m="au" d="M30 12 L33 4 L38 10 L44 3 L50 10 L56 3 L62 10 L67 4 L70 12 Z" fill={f("au")} />
      <Gleam d="M30 16 C34 30 40 42 44 54 C40 40 34 28 33 16 Z" />
    </g>
  ),

  /* ---- Uruguay ---- */
  uruguaya: classic({ ry: 20, rw: 34, bulge: 4, by: 58, bw: 9, sy: 76, handles: "loop", lid: "dome", base: "tiers", baseW: 44 }),
  auf: (f) => (
    <g>
      <Floor />
      <Block f={f} y={90} w={24} />
      <P sw={0.7} d="M44 90 C42 78 46 66 46 54 C46 44 40 36 40 24 C40 14 46 8 50 4 C54 8 60 14 60 24 C60 36 54 44 54 54 C54 66 58 78 56 90 Z" fill={f("ag")} />
      <path d="M41 30 C47 33 53 33 59 30" fill="none" stroke="#5cbfeb" strokeWidth="2" />
      <Gleam d="M43 18 C42 28 44 38 46 48 C45 38 44 28 45 18 Z" />
    </g>
  ),

  /* ---- México y Estados Unidos ---- */
  ligamx: (f) => (
    <g>
      <Floor />
      <Block f={f} y={92} w={30} />
      <P sw={0.7} d="M50 4 C64 4 70 16 66 32 C63 44 54 52 54 62 C54 72 62 80 64 92 H36 C38 80 46 72 46 62 C46 52 37 44 34 32 C30 16 36 4 50 4 Z" fill={f("ag")} />
      <path d="M37 30 C45 34 55 34 63 30 M40 40 C46 43 54 43 60 40" fill="none" stroke="#5d666f" strokeWidth="0.7" />
      <path d="M46 70 H54" stroke="#006847" strokeWidth="2" /><path d="M45.6 72.2 H54.4" stroke="#fff" strokeWidth="2" /><path d="M45.2 74.4 H54.8" stroke="#ce1126" strokeWidth="2" />
      <Gleam d="M38 12 C35 20 36 30 40 38 C38 30 38 20 41 12 Z" />
    </g>
  ),
  leaguescup: (f) => (
    <g>
      <Floor />
      <P sw={0.7} d="M30 6 H70 L66 22 L56 46 V60 L66 84 L70 104 H30 L34 84 L44 60 V46 L34 22 Z" fill={f("ag")} />
      <path d="M40 6 L44 46 M50 6 V104 M60 6 L56 46 M44 60 L40 104 M56 60 L60 104 M34 22 H66 M34 84 H66" fill="none" stroke="#5d666f" strokeWidth="0.6" />
      <Gleam d="M32 8 L36 22 L44 44 L38 22 L34 8 Z" />
    </g>
  ),
  mls: classic({ ry: 24, rw: 34, bulge: 3, by: 62, bw: 9, sy: 80, handles: "none", lid: "ball", base: "block", baseW: 30,
    extra: (f) => <Ball cx={50} cy={12} r={6} f={f} m="ag" /> }),
  usopen: classic({ m: "au", ry: 16, rw: 30, bulge: 2, by: 62, bw: 8, sy: 80, handles: "loop", base: "tiers", baseW: 38 }),
  supporters: (f) => (
    <g>
      <Floor />
      <P d="M50 4 L88 14 V44 C88 72 70 90 50 100 C30 90 12 72 12 44 V14 Z" fill={f("wd")} m="ag" sw={0.8} />
      <P d="M50 12 L80 20 V44 C80 66 66 80 50 88 C34 80 20 66 20 44 V20 Z" fill={f("ag")} />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={29 + (i % 4) * 11} y={30 + Math.floor(i / 4) * 12} width="8.5" height="8" rx="0.8" fill={f("au")} stroke="#5a3d04" strokeWidth="0.4" />)}
      <Gleam d="M24 22 V44 C24 58 30 70 38 78 C30 66 27 56 27 44 V23 Z" o={0.6} />
    </g>
  ),

  /* ---- Arabia Saudita ---- */
  saudi: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={30} fill="ml" />
      <P m="au" sw={0.7} d="M40 88 C42 78 46 70 46 62 C46 50 32 40 32 24 C32 14 40 8 50 4 C60 8 68 14 68 24 C68 40 54 50 54 62 C54 70 58 78 60 88 Z" fill={f("au")} />
      <path d="M50 4 C46 20 46 40 50 60 C54 40 54 20 50 4 Z" fill="#006c35" opacity="0.6" />
      <Gleam d="M36 18 C35 28 38 36 42 42 C39 34 38 26 38.5 18 Z" />
    </g>
  ),
  kingscup: classic({ m: "au", ry: 22, rw: 34, bulge: 4, by: 60, bw: 10, sy: 78, handles: "ear", lid: "dome", base: "green" }),
  supersaudi: classic({ m: "au", ry: 14, rw: 36, bulge: 0, by: 56, bw: 8, sy: 76, handles: "none", base: "green" }),

  /* ---- Premios individuales ---- */
  ballon: (f) => (
    <g>
      <Floor />
      <P d="M32 104 C32 98 68 98 68 104 Z" fill={f("bk")} m="ag" />
      <rect x="36" y="80" width="28" height="19" rx="2" fill={f("bk")} stroke="#000" strokeWidth="0.5" />
      <rect x="44" y="86" width="12" height="5" rx="0.6" fill={f("au")} />
      <P m="au" d="M40 80 C42 76 46 75 47 72 H53 C54 75 58 76 60 80 Z" fill={f("au")} />
      <circle cx="50" cy="44" r="28" fill={f("ga")} stroke="#5a3d04" strokeWidth="0.8" />
      {/* Gajos de la pelota grabados en el oro */}
      <path d="M50 30 l9 6.5-3.4 10.5h-11.2l-3.4-10.5z" fill="none" stroke="#7a5404" strokeWidth="1" />
      <path d="M50 30 V17 M59 36.5 l12-4 M55.6 47 l8 10 M44.4 47 l-8 10 M41 36.5 l-12-4 M27 50 C34 56 36 64 34 70 M73 50 C66 56 64 64 66 70 M38 18 C44 22 56 22 62 18" fill="none" stroke="#7a5404" strokeWidth="1" />
      <Gleam d="M30 34 C33 24 40 18 48 17 C41 21 35 27 33 36 Z" o={0.8} />
    </g>
  ),
  boot: (f) => (
    <g>
      <Floor />
      <rect x="22" y="88" width="56" height="16" rx="2" fill={f("bk")} stroke="#000" strokeWidth="0.5" />
      <rect x="42" y="93" width="16" height="5" rx="0.6" fill={f("au")} />
      {/* Botín de perfil: puntera a la izquierda, taco a la derecha y la caña abierta arriba */}
      <P m="au" sw={0.8} d="M12 74 C12 66 18 62 28 60 C38 58 46 54 52 46 L56 34 C57 31 60 30 63 31 L80 36 C84 37 86 41 86 45 L87 70 C87 77 84 80 78 80 H20 C15 80 12 78 12 74 Z" fill={f("au")} />
      <path d="M56 34 C62 38 72 40 81 39" fill="none" stroke="#5a3d04" strokeWidth="1.2" />
      <path d="M12 74 C30 76 60 76 87 72" fill="none" stroke="#5a3d04" strokeWidth="1.4" />
      {[22, 34, 50, 66, 79].map((x) => <path key={x} d={`M${x} 79 V86`} stroke={f("au")} strokeWidth="3.2" strokeLinecap="round" />)}
      <path d="M50 50 L58 53 M47.5 55 L55.5 58 M45 60 L53 63" stroke="#5a3d04" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M62 52 C66 60 72 64 80 64" fill="none" stroke="#7a5404" strokeWidth="0.8" />
      <Gleam d="M18 66 C26 62 36 61 44 58 C36 63 26 65 20 70 Z" o={0.8} />
    </g>
  ),
  glove: (f) => (
    <g>
      <Floor />
      <Block f={f} y={88} w={34} />
      <P m="au" sw={0.8} d="M30 62 V30 C30 25 37 25 37 30 V44 V20 C37 14 44 14 44 20 V44 V16 C44 10 52 10 52 16 V44 V20 C52 14 59 14 59 20 V48 L66 40 C70 35 77 40 74 46 L62 70 C58 78 52 82 44 82 C35 82 30 74 30 66 Z" fill={f("au")} />
      <path d="M31 72 H61" stroke="#5a3d04" strokeWidth="4" opacity="0.4" />
      <path d="M37 30 V44 M44 26 V44 M52 26 V44" stroke="#7a5404" strokeWidth="0.8" />
      <rect x="40" y="82" width="20" height="6" fill={f("au")} stroke="#5a3d04" strokeWidth="0.5" />
      <Gleam d="M32.5 32 V60 C34 50 35 40 35 32 Z" />
    </g>
  ),
  scorer: (f) => (
    <g>
      <Floor />
      <Block f={f} y={86} w={32} />
      <P m="au" d="M42 86 C44 80 46 78 47 74 H53 C54 78 56 80 58 86 Z" fill={f("au")} />
      <path d="M26 66 C16 50 20 26 34 16 M74 66 C84 50 80 26 66 16" stroke={f("au")} strokeWidth="3" fill="none" />
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><ellipse cx={24 - (i > 2 ? -2 : 0)} cy={60 - i * 10} rx="4.2" ry="2" fill={f("au")} transform={`rotate(-40 24 ${60 - i * 10})`} /><ellipse cx={76 + (i > 2 ? -2 : 0)} cy={60 - i * 10} rx="4.2" ry="2" fill={f("au")} transform={`rotate(40 76 ${60 - i * 10})`} /></g>)}
      <Ball cx={50} cy={48} r={22} f={f} />
    </g>
  ),
  mvp: (f) => (
    <g>
      <Floor />
      <Block f={f} y={86} w={32} />
      <P m="au" d="M44 86 L46 70 H54 L56 86 Z" fill={f("au")} />
      <P m="au" sw={0.8} d="M50 8 L60 30 L84 32 L66 48 L72 72 L50 59 L28 72 L34 48 L16 32 L40 30 Z" fill={f("au")} />
      <path d="M50 8 L50 59 M16 32 L66 48 M84 32 L34 48" stroke="#7a5404" strokeWidth="0.6" opacity="0.6" />
      <Gleam d="M40 30 L50 8 L46 30 Z" />
    </g>
  ),
  young: (f) => (
    <g>
      <Floor />
      <Block f={f} y={84} w={30} />
      <P m="au" d="M42 84 C44 78 46 76 47 72 H53 C54 76 56 78 58 84 Z" fill={f("au")} />
      <path d="M38 72 C30 60 30 44 36 34" fill="none" stroke={f("au")} strokeWidth="3" />
      <path d="M62 72 C70 60 70 44 64 34" fill="none" stroke={f("au")} strokeWidth="3" />
      <Ball cx={50} cy={44} r={18} f={f} m="au" />
      <text x="50" y="99" textAnchor="middle" fontSize="6" fontWeight="900" fill="#d9b44a" fontFamily="system-ui, sans-serif">U21</text>
    </g>
  ),
  promotion: (f) => (
    <g>
      <path d="M32 2 L50 40 L68 2 L58 2 L50 22 L42 2 Z" fill="#1f8a4c" />
      <circle cx="50" cy="66" r="30" fill={f("au")} stroke="#5a3d04" strokeWidth="2" />
      <circle cx="50" cy="66" r="23" fill="none" stroke="#5a3d04" strokeWidth="1.5" opacity="0.6" />
      <path d="M50 46 L64 62 H56 V82 H44 V62 H36 Z" fill="#1f8a4c" stroke="#0b3320" strokeWidth="1" />
      <Gleam d="M26 58 C28 46 36 40 46 38 C38 44 32 50 30 62 Z" o={0.6} />
    </g>
  ),
};

/** Qué dibujo corresponde a cada título (el nombre incluye año y, a veces, el club). */
const RULES: [RegExp, string][] = [
  [/^Balón de Oro/, "ballon"], [/^Bota de Oro/, "boot"], [/^Guante de Oro/, "glove"], [/^Goleador/, "scorer"], [/^Mejor jugador/, "mvp"], [/^Golden Boy/, "young"], [/^Ascenso/, "promotion"],
  [/^Mundial de Clubes/, "clubwc"], [/^Copa Intercontinental/, "intercont"], [/^Mundial/, "mundial"], [/^Copa América/, "america"], [/^Eurocopa/, "euro"],
  [/^AFC Champions/, "afc"], [/^Champions League/, "champions"], [/^Europa League/, "europa"], [/^Conference League/, "conference"], [/^Supercopa de Europa/, "supereuropa"],
  [/^Copa Libertadores/, "libertadores"], [/^Copa Sudamericana/, "sudamericana"], [/^Recopa/, "recopa"], [/^Concacaf/, "concacaf"],
  [/^(Liga Profesional|Torneo Apertura|Torneo Clausura|Apertura|Clausura)/, "lpf"], [/^Copa Argentina/, "copaarg"], [/^Supercopa Argentina/, "superarg"], [/^Primera Nacional/, "primeranac"],
  [/^Premier League/, "premier"], [/^FA Cup/, "facup"], [/^Community Shield/, "community"],
  [/^LaLiga/, "laliga"], [/^Copa del Rey/, "copadelrey"], [/^Supercopa de España/, "superesp"],
  [/^Serie A/, "seriea"], [/^Coppa Italia/, "coppaita"], [/^Supercoppa/, "superita"],
  [/^Bundesliga/, "bundesliga"], [/^DFB/, "dfbpokal"], [/^Supercopa de Alemania/, "superger"],
  [/^Ligue 1/, "ligue1"], [/^Coupe de France/, "coupefr"], [/^Trophée/, "tropheefr"],
  [/^Primeira Liga/, "primeira"], [/^Taça/, "taca"], [/^Supertaça/, "supertaca"],
  [/^Eredivisie/, "eredivisie"], [/^KNVB/, "knvb"], [/^Johan Cruijff/, "cruijff"],
  [/^Brasileirão/, "brasileirao"], [/^Copa do Brasil/, "copabr"], [/^Supercopa do Brasil/, "superbr"],
  [/^Liga Uruguaya/, "uruguaya"], [/^Copa AUF/, "auf"],
  [/^Liga MX/, "ligamx"], [/^Leagues Cup/, "leaguescup"], [/^MLS/, "mls"], [/^US Open/, "usopen"], [/^Supporters/, "supporters"],
  [/^Saudi Pro League/, "saudi"], [/^King's Cup/, "kingscup"], [/^Supercopa de Arabia/, "supersaudi"],
];
export function artFor(name: string): string | null {
  return RULES.find(([re]) => re.test(name))?.[1] ?? null;
}
export const ART_IDS = Object.keys(DRAW);

export function TrophyArt({ id, name, size = 28 }: { id: string; name: string; size?: number }) {
  const u = useId().replace(/:/g, "");
  const f: F = (k) => `url(#${k}${u})`;
  const draw = DRAW[id] ?? DRAW.copaarg;
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" className="trophy trophy-art" role="img" aria-label={name}>
      <Defs u={u} />
      {draw(f)}
    </svg>
  );
}
