"use client";
import { useId } from "react";

/**
 * Trofeos dibujados a mano (SVG) con la forma y los detalles de los reales.
 * Mismo lienzo que los íconos viejos (100 × 110) para poder reemplazarlos de a uno.
 */
export type ArtId = "champions" | "libertadores" | "mundial" | "america" | "lpf";

export function artFor(name: string): ArtId | null {
  if (/^Champions League/.test(name)) return "champions";
  if (/^Copa Libertadores/.test(name)) return "libertadores";
  if (/^Mundial(?! de Clubes)/.test(name)) return "mundial";
  if (/^Copa América/.test(name)) return "america";
  if (/^(Liga Profesional|Torneo Apertura|Torneo Clausura)/.test(name)) return "lpf";
  return null;
}

/** Degradés de metal: plata, oro, cobre, madera y malaquita. */
function Defs({ u }: { u: string }) {
  const lin = (id: string, stops: [number, string][], v = false) => (
    <linearGradient id={`${id}${u}`} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
  return (
    <defs>
      {lin("ag", [[0, "#5d666f"], [0.18, "#c9d1d8"], [0.32, "#ffffff"], [0.45, "#aeb8c1"], [0.7, "#e9eef2"], [0.88, "#8b959e"], [1, "#4a525a"]])}
      {lin("au", [[0, "#6b4a06"], [0.18, "#c8971d"], [0.33, "#fff2b8"], [0.48, "#e0ae2e"], [0.72, "#f6d572"], [0.9, "#a9790f"], [1, "#5a3d04"]])}
      {lin("cu", [[0, "#5e3b25"], [0.2, "#b98262"], [0.34, "#f3d3bd"], [0.5, "#c08a69"], [0.75, "#e2b597"], [1, "#4e3020"]])}
      {lin("wd", [[0, "#2a160c"], [0.3, "#5b3420"], [0.55, "#6e4129"], [1, "#24120a"]])}
      {lin("ml", [[0, "#0d3b22"], [0.4, "#1f8a4c"], [0.6, "#2fb36a"], [1, "#0b3320"]])}
      {lin("wt", [[0, "#9aa3ab"], [0.25, "#e9edf0"], [0.45, "#ffffff"], [0.75, "#dfe4e8"], [1, "#8d969e"]])}
      <radialGradient id={`gl${u}`} cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#d6dde3" /><stop offset="1" stopColor="#5d666f" />
      </radialGradient>
      <radialGradient id={`ga${u}`} cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#fff6cc" /><stop offset="0.4" stopColor="#e3b33a" /><stop offset="1" stopColor="#6b4a06" />
      </radialGradient>
    </defs>
  );
}

const Floor = () => <ellipse cx="50" cy="106.5" rx="30" ry="3" fill="rgba(0,0,0,0.35)" />;
const Gleam = ({ d, o = 0.75 }: { d: string; o?: number }) => <path d={d} fill="#fff" opacity={o} />;

/* ---------- Champions League: la "orejona" ---------- */
function Champions({ f }: { f: (id: string) => string }) {
  const AG = f("ag");
  return (
    <g>
      <Floor />
      {/* Base redonda en dos escalones */}
      <path d="M30 104 C30 98 70 98 70 104 Z" fill={AG} stroke="#3d454c" strokeWidth="0.6" />
      <path d="M34 99 C35 93 65 93 66 99 Z" fill={AG} stroke="#3d454c" strokeWidth="0.6" />
      {/* Pie y nudo */}
      <path d="M45 93 L46 80 H54 L55 93 Z" fill={AG} />
      <ellipse cx="50" cy="80" rx="7" ry="2.4" fill={AG} stroke="#3d454c" strokeWidth="0.5" />
      <path d="M44 79 C44 74 56 74 56 79 Z" fill={AG} />
      {/* Copa: boca ancha que se angosta hacia el pie */}
      <path d="M27 12 C27 40 32 62 44 74 H56 C68 62 73 40 73 12 Z" fill={AG} stroke="#3d454c" strokeWidth="0.7" />
      <ellipse cx="50" cy="12" rx="23" ry="4" fill="#8b959e" stroke="#3d454c" strokeWidth="0.7" />
      <ellipse cx="50" cy="12.6" rx="20.5" ry="2.8" fill="#4a525a" />
      {/* Las orejas: dos asas enormes desde el borde hasta abajo */}
      <path d="M28 15 C10 12 4 30 10 46 C14 57 26 63 37 66" fill="none" stroke={AG} strokeWidth="6" strokeLinecap="round" />
      <path d="M28 15 C10 12 4 30 10 46 C14 57 26 63 37 66" fill="none" stroke="#3d454c" strokeWidth="6.8" strokeLinecap="round" opacity="0.35" />
      <path d="M28 15 C10 12 4 30 10 46 C14 57 26 63 37 66" fill="none" stroke={AG} strokeWidth="5.4" strokeLinecap="round" />
      <path d="M72 15 C90 12 96 30 90 46 C86 57 74 63 63 66" fill="none" stroke="#3d454c" strokeWidth="6.8" strokeLinecap="round" opacity="0.35" />
      <path d="M72 15 C90 12 96 30 90 46 C86 57 74 63 63 66" fill="none" stroke={AG} strokeWidth="5.4" strokeLinecap="round" />
      <path d="M12 26 C10 34 11 42 15 49" fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.8" strokeLinecap="round" />
      {/* Escudo grabado y leyenda */}
      <path d="M44 34 H56 V41 C56 45 53 47 50 48 C47 47 44 45 44 41 Z" fill="none" stroke="#5d666f" strokeWidth="0.9" />
      <path d="M36 52 C44 54 56 54 64 52" fill="none" stroke="#5d666f" strokeWidth="0.8" />
      <path d="M38 56 C45 58 55 58 62 56" fill="none" stroke="#5d666f" strokeWidth="0.6" strokeDasharray="1.4 1" />
      <Gleam d="M32 16 C33 38 37 56 44 68 C40 56 36.5 38 36 16 Z" />
      <Gleam d="M64 17 C64 34 62 48 58 60 C62 50 66 36 67 17 Z" o={0.35} />
    </g>
  );
}

/* ---------- Copa Libertadores ---------- */
function Libertadores({ f }: { f: (id: string) => string }) {
  const AG = f("ag"), WD = f("wd"), GL = f("gl");
  const tiers = [[24, 76, 101], [26, 74, 93.5], [28, 72, 86], [30, 70, 78.5]];
  return (
    <g>
      <Floor />
      {/* Base de madera con placas de los campeones */}
      {tiers.map(([x1, x2, y], i) => (
        <g key={i}>
          <rect x={x1} y={y - 6.5} width={x2 - x1} height="7" rx="1" fill={WD} stroke="#140a05" strokeWidth="0.5" />
          {Array.from({ length: 5 }, (_, k) => <rect key={k} x={x1 + 3 + k * ((x2 - x1 - 6) / 5)} y={y - 5} width={(x2 - x1 - 6) / 5 - 1.6} height="4" rx="0.5" fill={AG} opacity="0.9" />)}
        </g>
      ))}
      <rect x="23" y="101" width="54" height="3" rx="1" fill="#1a0d06" />
      <ellipse cx="50" cy="71.5" rx="18" ry="2.2" fill={AG} />
      {/* Pie: platillo y columna fina */}
      <path d="M38 71 C42 66 46 64 47.5 58 H52.5 C54 64 58 66 62 71 Z" fill={AG} stroke="#3d454c" strokeWidth="0.5" />
      <rect x="47.6" y="40" width="4.8" height="19" fill={AG} />
      <ellipse cx="50" cy="50" rx="3.6" ry="1.4" fill={AG} stroke="#3d454c" strokeWidth="0.4" />
      <path d="M44 42 C46 38 54 38 56 42 Z" fill={AG} />
      {/* La bola con su faja y las dos asas */}
      <circle cx="50" cy="28" r="13.5" fill={GL} stroke="#3d454c" strokeWidth="0.7" />
      <path d="M36.6 27 C44 30.5 56 30.5 63.4 27 L63.4 30.5 C56 34 44 34 36.6 30.5 Z" fill="#7c868f" />
      <path d="M38 28.6 H62" stroke="#e9eef2" strokeWidth="0.6" strokeDasharray="1.2 1" />
      <path d="M36.5 26 C31 26 28 23 27 21 L25.5 22.5 C27 27 31 30.5 36.8 31.5" fill={AG} stroke="#3d454c" strokeWidth="0.5" />
      <path d="M63.5 26 C69 26 72 23 73 21 L74.5 22.5 C73 27 69 30.5 63.2 31.5" fill={AG} stroke="#3d454c" strokeWidth="0.5" />
      <circle cx="26" cy="21.6" r="1.7" fill={AG} /><circle cx="74" cy="21.6" r="1.7" fill={AG} />
      {/* El jugador de arriba */}
      <path d="M48.4 14.8 L49.2 10 L47.2 7.5 L48.6 6.4 L50.4 8.2 L52.6 6 L53.6 7.2 L51.4 9.8 L51.8 14.8 Z" fill={AG} stroke="#3d454c" strokeWidth="0.4" />
      <circle cx="50.3" cy="4.6" r="1.7" fill={AG} />
      <circle cx="54" cy="14.2" r="1.3" fill={AG} />
      <Gleam d="M42 19 C39 23 39 30 41 34 C41 29 42 24 45 20 Z" />
      <Gleam d="M48.4 42 V58 H49.4 V42 Z" o={0.6} />
    </g>
  );
}

/* ---------- Copa del Mundo ---------- */
function Mundial({ f }: { f: (id: string) => string }) {
  const AU = f("au"), ML = f("ml"), GA = f("ga");
  return (
    <g>
      <Floor />
      {/* Base con los dos anillos de malaquita */}
      <path d="M32 104 C32 100 68 100 68 104 Z" fill={AU} />
      <rect x="33" y="95" width="34" height="6" rx="1.2" fill={ML} stroke="#0a2a18" strokeWidth="0.5" />
      <rect x="33.6" y="93" width="32.8" height="2.4" fill={AU} />
      <rect x="34.4" y="87" width="31.2" height="6" rx="1.2" fill={ML} stroke="#0a2a18" strokeWidth="0.5" />
      <path d="M35 87.3 C36 84 64 84 65 87.3 Z" fill={AU} />
      {/* Las dos figuras que suben en espiral sosteniendo el mundo */}
      <path d="M38 85 C38 74 42 66 44 58 C46 50 38 46 36 38 C35 33 38 30 41 33 L45 40 C48 33 52 33 55 38 L59 33 C62 30 65 33 64 38 C62 46 54 50 56 58 C58 66 62 74 62 85 Z" fill={AU} stroke="#5a3d04" strokeWidth="0.7" />
      <path d="M42 84 C44 72 50 64 48 54 C47 49 43 46 42 41" fill="none" stroke="#5a3d04" strokeWidth="1.1" opacity="0.65" />
      <path d="M58 84 C55 74 51 66 53 56 C54 50 58 46 59 41" fill="none" stroke="#5a3d04" strokeWidth="1.1" opacity="0.65" />
      <path d="M45 72 C49 70 53 66 55 62 M46 64 C49 62 52 58 53 54" fill="none" stroke="#fff2b8" strokeWidth="0.8" opacity="0.7" />
      {/* El globo con los continentes */}
      <circle cx="50" cy="22" r="15" fill={GA} stroke="#5a3d04" strokeWidth="0.7" />
      <path d="M40 16 C43 13 47 14 46 18 C45 21 42 21 43 25 C44 28 41 29 39 26 C37 23 38 19 40 16 Z M51 11 C55 10 59 12 58 15 C56 17 53 15 52 18 C51 21 55 21 57 24 C59 28 55 32 52 30 C50 28 51 25 49 23 C47 20 48 13 51 11 Z M60 26 C62 25 63 28 61 30 C59 31 58 28 60 26 Z" fill="#a9790f" opacity="0.75" />
      <path d="M37 22 C42 25 58 25 63 22" fill="none" stroke="#5a3d04" strokeWidth="0.5" opacity="0.6" />
      <Gleam d="M41 12 C38 16 37 22 38.5 27 C39.5 21 41 16 45 12.5 Z" o={0.8} />
      <Gleam d="M39 42 C38 38 39.5 35 41 36 L40.5 44 Z" o={0.5} />
    </g>
  );
}

/* ---------- Copa América ---------- */
function America({ f }: { f: (id: string) => string }) {
  const CU = f("cu"), WD = f("wd"), AG = f("ag");
  return (
    <g>
      <Floor />
      {/* Base de madera en escalones con medallones */}
      <path d="M24 104 C24 99 76 99 76 104 Z" fill={WD} />
      <rect x="26" y="90" width="48" height="10" rx="2" fill={WD} stroke="#140a05" strokeWidth="0.5" />
      {[30, 38.5, 47, 55.5, 64].map((x) => <ellipse key={x} cx={x + 3} cy="95" rx="3.6" ry="3" fill={AG} stroke="#3d454c" strokeWidth="0.4" />)}
      <rect x="29" y="82" width="42" height="8.6" rx="2" fill={WD} stroke="#140a05" strokeWidth="0.5" />
      {[33, 41, 49, 57, 65].map((x) => <ellipse key={x} cx={x + 1} cy="86.3" rx="3" ry="2.5" fill={AG} stroke="#3d454c" strokeWidth="0.4" />)}
      <path d="M34 82.5 C36 79 64 79 66 82.5 Z" fill={CU} />
      {/* Pie del jarrón */}
      <path d="M43 80 C45 76 46 72 46.5 68 H53.5 C54 72 55 76 57 80 Z" fill={CU} stroke="#3e2516" strokeWidth="0.5" />
      <path d="M40 69 C42 64 58 64 60 69 Z" fill={CU} stroke="#3e2516" strokeWidth="0.5" />
      {/* Cuerpo ancho con hombros, cuello y boca abierta */}
      <path d="M33 66 C28 58 27 46 30 38 C32 33 36 31 38 28 C39 25 37 20 36 16 L34 12 H66 L64 16 C63 20 61 25 62 28 C64 31 68 33 70 38 C73 46 72 58 67 66 Z" fill={CU} stroke="#3e2516" strokeWidth="0.7" />
      <ellipse cx="50" cy="12" rx="16.5" ry="3" fill="#8a5a3e" stroke="#3e2516" strokeWidth="0.6" />
      <ellipse cx="50" cy="12.4" rx="14" ry="1.9" fill="#3e2516" />
      {/* Guarda labrada de los hombros y relieve del cuerpo */}
      <path d="M30.5 37 C40 40.5 60 40.5 69.5 37 L70.2 43 C60 46.5 40 46.5 29.8 43 Z" fill="#9b6a4c" stroke="#3e2516" strokeWidth="0.4" />
      <path d="M32 40.5 C40 43 60 43 68 40.5" fill="none" stroke="#f3d3bd" strokeWidth="0.7" strokeDasharray="1.6 1.2" />
      <path d="M37 28.5 C45 30.5 55 30.5 63 28.5" fill="none" stroke="#3e2516" strokeWidth="0.6" />
      <path d="M35 60 C44 62.5 56 62.5 65 60" fill="none" stroke="#3e2516" strokeWidth="0.6" />
      {[38, 44, 50, 56, 62].map((x) => <path key={x} d={`M${x} 61.6 C${x - 1.5} 64 ${x + 1.5} 64 ${x} 66`} stroke="#f3d3bd" strokeWidth="0.6" fill="none" opacity="0.7" />)}
      <Gleam d="M34 46 C33.5 52 35 58 38 63 C36.5 56 36 50 37 46 Z" o={0.8} />
      <Gleam d="M39 17 C40 21 41 25 40 28 C42 25 42 20 41 16 Z" o={0.6} />
    </g>
  );
}

/* ---------- Liga Profesional (Argentina) ---------- */
function LPF({ f }: { f: (id: string) => string }) {
  const WT = f("wt"), AU = f("au");
  return (
    <g>
      <Floor />
      {/* Copa blanca: boca recta ancha, cintura fina y base que se abre */}
      <path d="M30 6 H70 L70 16 C70 20 66 22 64 30 C62 40 60 50 57 60 C55 66 55 72 57 78 L63 92 C64 96 64 100 64 104 H36 C36 100 36 96 37 92 L43 78 C45 72 45 66 43 60 C40 50 38 40 36 30 C34 22 30 20 30 16 Z" fill={WT} stroke="#7c858d" strokeWidth="0.7" />
      <path d="M30 6 H70 V9 H30 Z" fill="#c8cfd5" />
      <path d="M36 104 H64" stroke="#7c858d" strokeWidth="0.8" />
      {/* Placa dorada y leyenda */}
      <rect x="45" y="22" width="10" height="12" rx="1" fill={AU} stroke="#7a5404" strokeWidth="0.4" />
      <path d="M47.5 25 H52.5 M47.5 27.5 H52.5 M47.5 30 H51" stroke="#7a5404" strokeWidth="0.6" />
      <text x="50" y="92" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#b8901f" fontFamily="system-ui, sans-serif">CAMPEÓN</text>
      <text x="50" y="97.5" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#b8901f" fontFamily="system-ui, sans-serif">DE LIGA</text>
      <Gleam d="M33 12 C35 22 38 30 40 42 C42 52 44 60 45 66 C43 56 41 46 39 36 C37 26 35 18 33 12 Z" o={0.7} />
    </g>
  );
}

export function TrophyArt({ id, name, size = 28 }: { id: ArtId; name: string; size?: number }) {
  const u = useId().replace(/:/g, "");
  const f = (k: string) => `url(#${k}${u})`;
  const C = { champions: Champions, libertadores: Libertadores, mundial: Mundial, america: America, lpf: LPF }[id];
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" className="trophy trophy-art" role="img" aria-label={name}>
      <Defs u={u} />
      <C f={f} />
    </svg>
  );
}
