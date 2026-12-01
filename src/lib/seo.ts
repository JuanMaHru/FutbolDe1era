/**
 * Páginas para buscadores: una ficha por jugador de la base (trayectoria, foto, datos) y una por club.
 * Son estáticas y llevan a los juegos; así Google encuentra el sitio por "trayectoria de …", "jugadores que pasaron por …".
 */
import { PLAYERS } from "./game/games";
import { careerOf, photoOf } from "./game/bios";
import { COUNTRIES, POSITIONS } from "./game/meta";
import { clubName } from "./clubs";

export const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const SEO_PLAYERS = PLAYERS.filter((p) => !p.extra);
export const seoPlayer = (id: string) => SEO_PLAYERS.find((p) => p.id === id);

export function playerFacts(id: string) {
  const p = seoPlayer(id);
  if (!p) return null;
  const career = careerOf(id);
  const born = p.birthDate ? new Date(p.birthDate + "T12:00:00Z") : null;
  const age = born ? Math.floor((Date.now() - born.getTime()) / 3.15576e10) : null;
  return {
    p, career, photo: photoOf(id), age,
    country: COUNTRIES[p.nationality]?.name ?? p.nationality,
    flag: COUNTRIES[p.nationality]?.flag ?? "",
    pos: POSITIONS[p.position]?.label ?? p.position,
  };
}

/** Clubes con al menos 3 jugadores de la base que pasaron por ahí. */
export function seoClubs() {
  const m = new Map<string, { name: string; ids: Set<string> }>();
  for (const p of SEO_PLAYERS) for (const s of careerOf(p.id)) {
    const k = slug(clubName(s.club));
    if (!m.has(k)) m.set(k, { name: s.club, ids: new Set() });
    m.get(k)!.ids.add(p.id);
  }
  return [...m.entries()].filter(([, v]) => v.ids.size >= 3).map(([id, v]) => ({ id, name: v.name, ids: [...v.ids] }))
    .sort((a, b) => b.ids.length - a.ids.length);
}
export const seoClub = (id: string) => seoClubs().find((c) => c.id === id);
export const years = (from: number, to: number | null) => (to === from ? `${from}` : `${from}–${to ?? "hoy"}`);
