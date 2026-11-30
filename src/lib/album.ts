/**
 * Álbum de figuritas: los sobres se ganan jugando los retos del día o se canjean por reputación en la tienda (nunca con plata).
 * Cada reto diario terminado da un sobre (3 figuritas si ganaste, 1 si no). Determinístico por día y juego.
 * Las figuritas nuevas quedan "para pegar" hasta que las pegás en su lugar del álbum.
 */
import photosData from "@/data/photos.json";
import playersData from "@/data/players.json";
import coachesData from "@/data/coaches.json";
import careersData from "@/data/careers.json";
import valuesData from "@/data/values.json";
import { rng } from "./game/daily";
import { read, write } from "./storage";

export type Rarity = "comun" | "especial" | "leyenda";
export interface Sticker { id: string; name: string; club: string; nationality: string; n: number; rarity: Rarity; section: string; note?: string; since?: string }
export const RARITY_LABEL: Record<Rarity, string> = { comun: "Común", especial: "Estrella", leyenda: "Leyenda" };

const PH = photosData as Record<string, unknown>;
const VAL = valuesData as unknown as Record<string, [number, number]>;
type P = { id: string; name: string; club: string; nationality: string; league: string; check?: boolean };
const PLAYERS = (playersData as P[]).filter((p) => !p.check && PH[p.id]);

/** Ex jugadores que hoy son DT y fueron figuras: van como leyendas. */
const COACH_LEGENDS = ["diego-simeone", "marcelo-gallardo", "xabi-alonso", "didier-deschamps", "hernan-crespo", "cesc-fabregas", "gennaro-gattuso", "ronald-koeman",
  "pep-guardiola", "luis-enrique", "carlo-ancelotti", "filipe-luis", "vincent-kompany", "mauricio-pochettino", "guillermo-barros-schelotto"];

const SECTIONS: { title: string; test: (p: P) => boolean }[] = [
  { title: "Liga Profesional", test: (p) => p.league === "Liga Profesional" },
  { title: "Sudamérica", test: (p) => ["Brasileirão", "Liga Uruguaya", "Primera Chile", "Liga Colombiana"].includes(p.league) },
  { title: "Premier League", test: (p) => p.league === "Premier League" },
  { title: "LaLiga", test: (p) => p.league === "LaLiga" },
  { title: "Serie A", test: (p) => p.league === "Serie A" },
  { title: "Bundesliga y Ligue 1", test: (p) => ["Bundesliga", "Ligue 1"].includes(p.league) },
  { title: "Resto de Europa", test: (p) => ["Primeira Liga", "Eredivisie", "Süper Lig", "Liga Belga", "Liga Rusa"].includes(p.league) },
  { title: "América del Norte", test: (p) => ["MLS", "Liga MX"].includes(p.league) },
  { title: "Arabia y Asia", test: () => true },
];

function build(): Sticker[] {
  const out: Omit<Sticker, "n">[] = [];
  // Leyendas: retirados de las trayectorias curadas + ex cracks que hoy dirigen.
  const playerIds = new Set((playersData as P[]).map((p) => p.id));
  for (const c of careersData as { id: string; kind: string; name: string; nationality: string; career: { club: string }[] }[])
    if (c.kind === "jugador" && !playerIds.has(c.id) && PH[c.id]) out.push({ id: c.id, name: c.name, club: c.career[c.career.length - 1]?.club ?? "", nationality: c.nationality, rarity: "leyenda", section: "Leyendas", note: "Retirado" });
  for (const c of coachesData as { id: string; name: string; team: string; nationality: string }[])
    if (COACH_LEGENDS.includes(c.id) && PH[c.id]) out.push({ id: c.id, name: c.name, club: c.team, nationality: c.nationality, rarity: "leyenda", section: "Leyendas", note: `Hoy DT de ${c.team}` });
  // Estrellas: los de mayor valor de mercado actual.
  const stars = new Set(PLAYERS.filter((p) => (VAL[p.id]?.[0] ?? 0) >= 80).map((p) => p.id));
  PLAYERS.filter((p) => stars.has(p.id)).forEach((p) => out.push({ id: p.id, name: p.name, club: p.club, nationality: p.nationality, rarity: "especial", section: "Estrellas" }));
  // Comunes, por liga.
  const rest = PLAYERS.filter((p) => !stars.has(p.id));
  const used = new Set<string>();
  for (const s of SECTIONS)
    for (const p of rest) if (!used.has(p.id) && s.test(p)) { used.add(p.id); out.push({ id: p.id, name: p.name, club: p.club, nationality: p.nationality, rarity: "comun", section: s.title }); }
  return out.map((s, i) => ({ ...s, n: i + 1 }));
}
/**
 * Ediciones del álbum (una por temporada). Cada edición queda CONGELADA en su archivo: si después un jugador
 * cambia de club o sale de la base, su figurita sigue igual en ese álbum. Para abrir una edición nueva:
 * `npx tsx tools/freeze_album.ts 2027` (arma src/data/album-2027.json con los datos del momento) y sumarla acá
 * con su fecha de inicio. Las figuritas con `since` (ej. la sección "Fichajes" de mitad de temporada) aparecen
 * recién desde esa fecha.
 */
import album2026 from "@/data/album-2026.json";
type Frozen = [string, string, string, string, Rarity, string, string, string?][];
export interface Edition { id: string; title: string; from: string; stickers: Sticker[] }
const thaw = (rows: Frozen): Sticker[] => rows.map(([id, name, club, nationality, rarity, section, note, since], i) => ({ id, name, club, nationality, rarity, section, n: i + 1, ...(note ? { note } : {}), ...(since ? { since } : {}) }));
export const EDITIONS: Edition[] = [
  { id: "2026", title: "Álbum 2026", from: "2026-01-01", stickers: thaw(album2026 as Frozen) },
];
const today = () => new Date().toISOString().slice(0, 10);
/** La edición vigente: la última que ya empezó. */
export const currentEdition = (day = today()) => [...EDITIONS].reverse().find((e) => e.from <= day) ?? EDITIONS[0];
export const editionById = (id?: string) => EDITIONS.find((e) => e.id === id) ?? currentEdition();
/** Figuritas visibles de una edición (las de actualizaciones, desde su fecha). */
export const stickersOf = (ed: Edition, day = today()) => ed.stickers.filter((s) => !s.since || s.since <= day);
export const sectionsOf = (ed: Edition) => [...new Set(stickersOf(ed).map((s) => s.section))];

/** Compatibilidad: la edición vigente. */
export const STICKERS = stickersOf(currentEdition());
export const SECTION_ORDER = sectionsOf(currentEdition());
const byId = (ed: Edition) => new Map(ed.stickers.map((s) => [s.id, s]));
export const stickerOf = (id: string, ed: Edition = currentEdition()) => byId(ed).get(id);
/** Para herramientas: las figuritas que tendría una edición nueva con los datos de hoy. */
export const buildStickers = build;

/** pasted: pegadas en el álbum. tray: figuritas sueltas (nuevas para pegar o repetidas). */
/** Tipos de sobre: el Clásico es al azar; el Dorado asegura una estrella; el de Leyenda, una leyenda. */
export type PackTier = "clasico" | "dorado" | "leyenda";
export const PACK_INFO: Record<PackTier, { name: string; promise: string }> = {
  clasico: { name: "Sobre Clásico", promise: "Figuritas al azar" },
  dorado: { name: "Sobre Dorado", promise: "Trae al menos una Estrella" },
  leyenda: { name: "Sobre Leyenda", promise: "Trae al menos una Leyenda" },
};
export interface Pack { from: string; size: number; tier?: PackTier }
export interface AlbumState { pasted: string[]; tray: string[]; packs: Pack[]; claimed: string[] }
const EMPTY: AlbumState = { pasted: [], tray: [], packs: [], claimed: [] };

/** El álbum 2026 usa la clave original ("album"): así nadie pierde lo que ya pegó. */
const keyOf = (ed: Edition) => (ed.id === "2026" ? "album" : `album:${ed.id}`);

export function loadAlbum(edId?: string): AlbumState {
  const ed = editionById(edId);
  const BY_ID = byId(ed);
  const a = read<AlbumState & { have?: Record<string, number> }>(keyOf(ed), EMPTY);
  // Migración del álbum anterior (todo pegado, repetidas a la pila).
  if (a.have && !a.pasted) {
    const pasted = Object.keys(a.have).filter((id) => BY_ID.has(id));
    const tray = Object.entries(a.have).flatMap(([id, n]) => (BY_ID.has(id) ? Array(Math.max(0, n - 1)).fill(id) : []));
    return { pasted, tray, packs: a.packs ?? [], claimed: a.claimed ?? [] };
  }
  return { ...EMPTY, ...a };
}
const save = (a: AlbumState, ed: Edition = currentEdition()) => {
  write(keyOf(ed), { pasted: a.pasted, tray: a.tray, packs: a.packs, claimed: a.claimed });
  if (typeof window !== "undefined") window.dispatchEvent(new Event("primera:album"));
};

/** Al terminar un reto del día: deja un sobre para abrir (una sola vez por juego y día). */
export function grantPack(game: string, key: string, won: boolean) {
  const a = loadAlbum(); const tag = `${key}:${game}`;
  if (a.claimed.includes(tag)) return;
  save({ ...a, claimed: [...a.claimed, tag].slice(-400), packs: [...a.packs, { from: tag, size: won ? 3 : 1 }] });
}

/** Abre el próximo sobre: 6% leyenda, 16% estrella, el resto comunes. Suele traer figuritas que te faltan. */
export function openPack(edId?: string): Sticker[] {
  return openPackFull(edId).got;
}
/** Abre el próximo sobre y devuelve también de qué tipo era y cuáles son nuevas (para la animación). */
export function openPackFull(edId?: string, index = 0): { got: Sticker[]; tier: PackTier; fresh: boolean[] } {
  const ed = editionById(edId);
  const STICKERS = stickersOf(ed);
  const a = loadAlbum(ed.id); const pack = a.packs[index] ?? a.packs[0];
  if (!pack) return { got: [], tier: "clasico", fresh: [] };
  let seed = 0; for (const ch of pack.from) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const r = rng(seed); const got: Sticker[] = [];
  const owned = new Set([...a.pasted, ...a.tray]);
  const before = new Set(owned);
  const tier = pack.tier ?? "clasico";
  for (let i = 0; i < pack.size; i++) {
    const x = r();
    let rarity: Rarity = x < 0.06 ? "leyenda" : x < 0.22 ? "especial" : "comun";
    // Lo que promete el sobre va en la última figurita (la más emocionante de dar vuelta).
    const last = i === pack.size - 1;
    if (last && tier === "leyenda" && !got.some((g) => g.rarity === "leyenda")) rarity = "leyenda";
    if (last && tier === "dorado" && !got.some((g) => g.rarity !== "comun") && rarity === "comun") rarity = "especial";
    const ofRarity = STICKERS.filter((s) => s.rarity === rarity);
    const missing = ofRarity.filter((s) => !owned.has(s.id) && !got.includes(s));
    const pool = missing.length && r() < 0.7 ? missing : ofRarity;
    const s = pool[Math.floor(r() * pool.length)];
    got.push(s); owned.add(s.id);
  }
  save({ ...a, tray: [...a.tray, ...got.map((s) => s.id)], packs: a.packs.filter((p) => p !== pack) }, ed);
  const seen = new Set<string>();
  return { got, tier, fresh: got.map((g) => { const f = !before.has(g.id) && !seen.has(g.id); seen.add(g.id); return f; }) };
}

/** Pega una figurita de la pila en su lugar. Devuelve false si no la tenés o ya estaba pegada. */
export function paste(id: string, edId?: string): boolean {
  const ed = editionById(edId);
  const a = loadAlbum(ed.id);
  const i = a.tray.indexOf(id);
  if (i < 0 || a.pasted.includes(id)) return false;
  const tray = [...a.tray]; tray.splice(i, 1);
  save({ ...a, pasted: [...a.pasted, id], tray }, ed);
  return true;
}

/** Tienda: sobres de 5 figuritas a cambio de reputación (lo cobra quien llama, con spendRep). */
export const SHOP_PACK_SIZE = 5;
export function addShopPacks(n: number, tier: PackTier = "clasico") {
  const a = loadAlbum();
  const t = Date.now().toString(36);
  save({ ...a, packs: [...a.packs, ...Array.from({ length: n }, (_, i) => ({ from: `shop:${tier}:${t}:${i}`, size: SHOP_PACK_SIZE, tier }))] });
}
