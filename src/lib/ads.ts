/**
 * Anuncios recompensados (Google H5 Games Ads / Ad Placement API: adBreak).
 * Se activan solo con NEXT_PUBLIC_ADSENSE_CLIENT (ej. "ca-pub-123…") y una cuenta de AdSense aprobada para juegos.
 * Sin eso, todo lo que depende de un anuncio aparece como "Próximamente".
 * Regla de la casa: nunca anuncios a mitad de un reto; solo cuando la persona elige mirar uno a cambio de algo.
 */
import { dateKey } from "./game/daily";
import { read, write } from "./storage";

export const ADS_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
export const adsEnabled = !!ADS_CLIENT;
/** En desarrollo, Google muestra anuncios de prueba. */
export const ADS_TEST = process.env.NODE_ENV !== "production";

type AdBreak = (o: Record<string, unknown>) => void;
const w = () => (typeof window === "undefined" ? null : (window as unknown as { adBreak?: AdBreak }));

/** Muestra un anuncio recompensado. true si la persona lo vio completo (y corresponde el premio). */
export function showRewarded(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    const ab = w()?.adBreak;
    if (!adsEnabled || !ab) return resolve(false);
    let rewarded = false, settled = false;
    const done = () => { if (!settled) { settled = true; resolve(rewarded); } };
    ab({
      type: "reward",
      name,
      beforeReward: (showAdFn: () => void) => showAdFn(),
      adViewed: () => { rewarded = true; },
      adDismissed: () => {},
      adBreakDone: () => done(),
    });
    setTimeout(done, 60_000); // por si el anuncio nunca responde
  });
}

/** Límite diario por premio (ej. 3 sobres gratis por día). */
export function rewardsLeft(kind: string, max: number): number {
  return Math.max(0, max - read<number>(`ads:${kind}:${dateKey()}`, 0));
}
export function countReward(kind: string) {
  const k = `ads:${kind}:${dateKey()}`;
  write(k, read<number>(k, 0) + 1);
}
