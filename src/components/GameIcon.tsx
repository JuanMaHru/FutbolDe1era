/**
 * Íconos de línea propios (mismo estilo que la barra de navegación): uno por juego y los de secciones.
 * Reemplazan a los emojis del teclado en listas, archivo y perfil.
 */
const I = (d: React.ReactNode, size = 22) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="gicon">{d}</svg>
);

const PATHS: Record<string, React.ReactNode> = {
  // ===== Jugadas del partido =====
  // Penal: arco con la pelota en el punto.
  "mo-penalty": <><path d="M3 13V4h18v9" /><path d="M3 7.5h18M7.5 4v9M12 4v9M16.5 4v9" strokeOpacity=".45" /><circle cx="12" cy="19" r="2.6" /><path d="M2 13h20" /></>,
  // Guante abierto.
  "mo-save": <><path d="M7 12V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5V4a1.5 1.5 0 0 1 3 0v6M13 10V5a1.5 1.5 0 0 1 3 0v6M16 11V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.3 14.6a1.6 1.6 0 0 1 2.4-2L7 14" /><path d="M8 18.5h7" /></>,
  // Barrera y pelota con comba.
  "mo-freekick": <><circle cx="4.5" cy="19.5" r="2" /><path d="M5.5 16.5C6.5 8 13 4 20 4.5" strokeDasharray="2 2.2" /><path d="M20 4.5l-2.6-1.2M20 4.5l-2 2" /><path d="M10 14v7M13.5 14v7M17 14v7" /><circle cx="10" cy="11.8" r="1.3" /><circle cx="13.5" cy="11.8" r="1.3" /><circle cx="17" cy="11.8" r="1.3" /></>,
  // Mano a mano: el delantero frente al arquero.
  "mo-placement": <><path d="M3 10V3h18v7" /><circle cx="12" cy="6" r="1.5" /><path d="M7.5 8.5 10 9h4l2.5-.5M12 9v2.5" /><circle cx="12" cy="19" r="2.4" /><path d="M12 16.3v-3" strokeDasharray="1.4 1.6" /></>,
  // Banderín de córner.
  "mo-corner": <><path d="M5 21V3" /><path d="M5 3.5l9 3-9 3.5" /><path d="M3 21c4 0 8-2 8-6" strokeOpacity=".6" /><circle cx="17.5" cy="18" r="2.3" /></>,
  // Cabezazo: cabeza y pelota.
  "mo-header": <><circle cx="9" cy="10" r="4.2" /><path d="M5 21c.5-3 2-4.5 4-4.5s3.5 1.5 4 4.5" /><circle cx="17.5" cy="5.5" r="2.5" /><path d="M13.5 8.2l1.8-1.2" /></>,
  // Pase: botín y trayectoria hacia un compañero.
  "mo-pass": <><circle cx="5" cy="17" r="2" /><path d="M7 16l9-7" strokeDasharray="2 2" /><path d="M13.5 8.5 16.5 8.8 16 12" /><circle cx="19" cy="6" r="2" /><path d="M17.5 21c.3-2 1-3 1.5-3s1.2 1 1.5 3" /></>,
  // Anticipo: escudo con una flecha cortada.
  "mo-intercept": <><path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z" /><path d="M8 12h8" /><path d="M13.5 9.5 16 12l-2.5 2.5" /></>,
  // Cruce: pierna barriendo hacia la pelota.
  "mo-tackle": <><path d="M3 9c3 0 5 2 7 5l3 4h6" /><path d="M16 18v-2.5" /><circle cx="20" cy="13" r="2" /><path d="M3 21h18" strokeOpacity=".5" /></>,
  // Definición: pelota entrando a la red.
  "mo-finish": <><path d="M14 4h7v16h-7" /><path d="M14 8h7M14 12h7M14 16h7M17.5 4v16" strokeOpacity=".45" /><circle cx="6" cy="12" r="3" /><path d="M9.5 12H13" /><path d="M11.5 10.5 13 12l-1.5 1.5" /></>,
  // Lectura de juego: pizarra con flechas.
  "mo-trivia": <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7" /><circle cx="12" cy="17" r=".6" fill="currentColor" /></>,
  // Tateti.
  "mo-ttt": <><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /><path d="M4.5 4.5l3 3M7.5 4.5l-3 3" /><circle cx="12" cy="12" r="1.7" /><path d="M16.5 16.5l3 3M19.5 16.5l-3 3" /></>,
  // Botín.
  jugador: <><path d="M3 15.5V11l5-1 2-4h3l1 5 5.5 2.2A2.5 2.5 0 0 1 21 15.5V17H3z" /><path d="M3 17h18" /><path d="M6 17v2M10 17v2M14 17v2M18 17v2" /><path d="M10.5 9l2 .8M10 11l2.6.8" /></>,
  // Pizarra de DT con una jugada.
  dt: <><rect x="4" y="4" width="16" height="17" rx="2" /><path d="M9 2.5h6v3H9z" /><circle cx="8.5" cy="10" r="1.2" /><path d="M14 9l2 2M16 9l-2 2" /><path d="M9.5 11.5c1 3 3.5 4 6 4.5" /><path d="M14.3 15l1.4 1-1.2 1.2" /></>,
  // Camino con escalas.
  tray: <><circle cx="5" cy="18" r="2" /><circle cx="12" cy="8" r="2" /><circle cx="19" cy="15" r="2" /><path d="M6.6 16.6 10.5 9.6M13.6 9.4l4 4.2" /><path d="M19 4v4M19 4h3l-1 1 1 1h-3" /></>,
  // Camino del DT: mapa plegado.
  traydt: <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /><path d="M5.5 13l2-2 3 2 3-3 2.5 2" /></>,
  // Cancha con el 11.
  once: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 12h18" /><circle cx="12" cy="12" r="2.6" /><path d="M8 3v3.5h8V3M8 21v-3.5h8V21" /></>,
  // Casilleros de letras.
  palabra: <><rect x="2.5" y="8" width="5.5" height="8" rx="1.2" /><rect x="9.25" y="8" width="5.5" height="8" rx="1.2" /><rect x="16" y="8" width="5.5" height="8" rx="1.2" /><path d="M4.2 14l1-4 1 4M4.6 12.6h1.3M11 14v-4h1.2a1 1 0 0 1 0 2H11h1.4a1 1 0 0 1 0 2z" /></>,
  // Cartón de bingo.
  // Tateti: grilla con una línea ganadora.
  tateti: <><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /><circle cx="6" cy="6" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="18" cy="18" r="1.8" /><path d="M16.5 4.5l3 3M19.5 4.5l-3 3" /></>,
  bingo: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><path d="M4.8 4.8l2.4 2.4M7.2 4.8 4.8 7.2" /></>,
  // Lupa sobre tres camisetas (una distinta).
  intruso: <><path d="M3 9l2-2h2l1 1 1-1h2l2 2-1.5 1.5L11 10v5H5v-5l-.5.5z" /><circle cx="16.5" cy="14.5" r="4" /><path d="m19.5 17.5 2.5 2.5" /><path d="M15 13l3 3M18 13l-3 3" /></>,
  // Dos jugadores unidos.
  conexion: <><circle cx="6" cy="7" r="2.5" /><circle cx="18" cy="7" r="2.5" /><path d="M2.5 17c.6-3 1.8-4.5 3.5-4.5S8.9 14 9.5 17M14.5 17c.6-3 1.8-4.5 3.5-4.5s2.9 1.5 3.5 4.5" /><path d="M8.5 7h7" strokeDasharray="1.5 2" /></>,
  // Estadio.
  club: <><path d="M3 10c3-2 6-3 9-3s6 1 9 3" /><path d="M3 10v7c3 1.5 6 2 9 2s6-.5 9-2v-7" /><path d="M7 8.3V12M12 7v5.5M17 8.3V12" /><path d="M5 4l2 2M12 2.5V5M19 4l-2 2" /></>,
  // Calendario con año.
  anios: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="M8 17v-4l-1.2 1M11 13h2.5l-2 4M15.5 13h2l-1.8 2a1.2 1.2 0 1 1-1 2" /></>,
  // Balanza.
  masomenos: <><path d="M12 3v18M7 21h10" /><path d="M4 7h16" /><path d="M6 7l-3 6a3 3 0 0 0 6 0zM18 7l-3 6a3 3 0 0 0 6 0z" /><circle cx="12" cy="4.5" r="1" fill="currentColor" /></>,
  // Pirámide de posiciones.
  piramide: <><path d="M12 3 2.5 20h19z" /><path d="M7.3 12h9.4M5 16.3h14" /><path d="M11.4 9.5l.8-.5v2" /></>,
  // Secciones.
  partido: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5l3.5 2.5-1.3 4h-4.4l-1.3-4z" /><path d="M12 3v4.5M15.5 10l4.6-1.6M14.2 14l2.6 4.2M9.8 14l-2.6 4.2M8.5 10 3.9 8.4" /></>,
  plantel: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c.8-3.6 3-5.5 6-5.5s5.2 1.9 6 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14.6c2.6.1 4.3 1.8 5 4.9" /></>,
  tabla: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14h18M8 4v16" /><path d="M11 6.5h6M11 11.5h4M11 16.5h5" /></>,
  fixture: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /><circle cx="8" cy="14.5" r="1" fill="currentColor" /><circle cx="12" cy="14.5" r="1" fill="currentColor" /><circle cx="16" cy="14.5" r="1" fill="currentColor" /><circle cx="8" cy="18" r="1" fill="currentColor" /></>,
  noticias: <><path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z" /><path d="M17 9h3v10a2 2 0 0 1-4 0" /><path d="M7 8.5h7M7 12h7M7 15.5h4" /></>,
  historial: <><path d="M4 4v6h6" /><path d="M4.6 10A8 8 0 1 1 4 13" /><path d="M12 8v4.5l3 2" /></>,
  // Competencias (partidos y fixture).
  "comp-league": <><path d="M3 10c3-2 6-3 9-3s6 1 9 3" /><path d="M3 10v7c3 1.5 6 2 9 2s6-.5 9-2v-7" /><path d="M7 8.3V12M12 7v5.5M17 8.3V12" /></>,
  "comp-playoff": <><path d="M4 5h5v5H4zM4 14h5v5H4z" /><path d="M9 7.5h3v9H9M12 12h3" /><path d="M15 9.5h5v5h-5z" /></>,
  "comp-cup": <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><path d="M12 13v4M9 21h6M10 17h4v4h-4z" /></>,
  "comp-intl": <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  "comp-national": <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  "comp-super": <><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></>,
  // Tienda: cosas del Modo Carrera.
  ojeador: <><path d="M3 15a3 3 0 1 0 6 0 3 3 0 0 0-6 0zM15 15a3 3 0 1 0 6 0 3 3 0 0 0-6 0z" /><path d="M9 15h6M4.5 12.5 7 5h3l1 4M19.5 12.5 17 5h-3l-1 4" /></>,
  representante: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M3 12h18" /><path d="M11 12v2h2v-2" /></>,
  dorsal: <><path d="M8 3 4 5.5 2.5 10l3 1.2V21h13v-9.8l3-1.2L20 5.5 16 3c-.6 1.6-2.2 2.5-4 2.5S8.6 4.6 8 3z" /><path d="M10 12.5l1.5-1v6M13.5 12h2.5l-2 5.5" /></>,
  // Niveles y reloj.
  facil: <><path d="M3 10v4h3l7 4V6L6 10z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>,
  medio: <><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></>,
  dificil: <><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></>,
  reloj: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M10 2h4" /></>,
  // Estadísticas y estados.
  pj: <><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="M12 5v14" /><circle cx="12" cy="12" r="2.5" /><path d="M3 9h3v6H3M21 9h-3v6h3" /></>,
  gol: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5l3.5 2.5-1.3 4h-4.4l-1.3-4z" /><path d="M12 3v4.5M15.5 10l4.6-1.6M14.2 14l2.6 4.2M9.8 14l-2.6 4.2M8.5 10 3.9 8.4" /></>,
  asist: <><path d="M3 15.5V11l5-1 2-4h3l1 5 5.5 2.2A2.5 2.5 0 0 1 21 15.5V17H3z" /><path d="M3 17h18" /><path d="M6 17v2M10 17v2M14 17v2M18 17v2" /></>,
  valla: <><path d="M3 20V6h18v14" /><path d="M3 10h18M3 14h18M7 6v14M11 6v14M15 6v14M19 6v14" strokeOpacity=".45" /><path d="M8 13l3 3 5-6" /></>,
  atajada: <><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5V4a1.5 1.5 0 0 1 3 0v6M13 10V5a1.5 1.5 0 0 1 3 0v6M16 11V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.3 14.6a1.6 1.6 0 0 1 2.4-2L7 14" /></>,
  dinero: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.8" /><path d="M6 9.5v5M18 9.5v5" /></>,
  rayo: <><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></>,
  lesion: <><rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-35 12 12)" /><path d="M10 10.5l1.5 1.5M12.5 11l-1 1M12 13.5l1.5-1.5" /></>,
  roja: <><rect x="7" y="3" width="10" height="16" rx="1.5" fill="currentColor" fillOpacity=".25" /><path d="M10 21h4" /></>,
  titular: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
  banco: <><path d="M3 11h18M5 11v7M19 11v7M4 15h16M7 7h10v4H7z" /></>,
  bateria: <><rect x="2.5" y="7" width="17" height="10" rx="2" /><path d="M21.5 10.5v3M6 10v4M9.5 10v4" /></>,
  foco: <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" /></>,
  candado: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  camara: <><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="4" /></>,
  pin: <><path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></>,
  descarga: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 17v3h16v-3" /></>,
  corazon: <><path d="M12 20s-7-4.4-9-9.2C1.6 7.4 4 4 7.5 4c2 0 3.5 1.2 4.5 2.6C13 5.2 14.5 4 16.5 4 20 4 22.4 7.4 21 10.8 19 15.6 12 20 12 20z" /></>,
  torta: <><path d="M4 21V13h16v8M3 21h18M4 16c2 1.2 3.5 1.2 5.3 0s3.5-1.2 5.4 0 3.5 1.2 5.3 0" /><path d="M8 13V10M12 13V10M16 13V10" /><path d="M8 7.5v.5M12 7v.5M16 7.5v.5" strokeWidth="2.6" /></>,
  arena: <><path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9" /></>,
  envivo: <><circle cx="12" cy="12" r="3" fill="currentColor" /><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.7 4.7a10.4 10.4 0 0 0 0 14.6M19.3 4.7a10.4 10.4 0 0 1 0 14.6" /></>,
  tienda: <><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z" /><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" /><path d="M9 13.5h6" /></>,
  sobre: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M4 7.5h16" /><path d="m4 3 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2" /><path d="M12 11l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" /></>,
};

export function GameIcon({ id, size = 22 }: { id: string; size?: number }) {
  return I(PATHS[id] ?? <circle cx="12" cy="12" r="8" />, size);
}

/** Ícono chico para ir al lado de un texto o un número. */
export const Ico = ({ id, size = 15 }: { id: string; size?: number }) => <span className="ico" aria-hidden><GameIcon id={id} size={size} /></span>;
