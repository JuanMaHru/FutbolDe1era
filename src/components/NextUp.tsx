"use client";
/** Al terminar un reto: seguí con el próximo y, una sola vez, avisame cuando salga el de mañana. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { remainingToday } from "@/lib/nextdaily";
import { enablePush, pushState, type PushState } from "@/lib/push";
import { embedded } from "@/lib/embed";
import { read, write } from "@/lib/storage";
import { track } from "@/lib/metrics";
import { play } from "@/lib/sound";
import { DAILY, type DailyMeta } from "@/lib/game/daily-games";
import { GameIcon } from "./GameIcon";

const SNOOZE = "notifAsk"; // timestamp hasta el que no se vuelve a preguntar

export function NextUp({ current }: { current?: string }) {
  const [left, setLeft] = useState<DailyMeta[] | null>(null);
  const [push, setPush] = useState<PushState | null>(null);
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setLeft(remainingToday(current));
    pushState().then((s) => { setPush(s); setAsk(s === "off" && !embedded() && Date.now() > read<number>(SNOOZE, 0)); }).catch(() => {});
  }, [current]);
  if (!left) return null;
  const next = left[0];
  return (
    <div className="nextup">
      {next ? (
        <Link href={next.path} className="nextup-go" onClick={() => { play("click"); track("nextup", { to: next.id }); }}>
          <span className="nextup-ic" aria-hidden><GameIcon id={next.id} /></span>
          <span className="nextup-txt"><small>Seguí con el próximo reto · te quedan {left.length}</small><b>{next.title}</b></span>
          <span aria-hidden>▶</span>
        </Link>
      ) : (
        <Link href="/mejor-11" className="nextup-go" onClick={() => track("nextup", { to: "duelos" })}>
          <span className="nextup-txt"><small>¡Completaste los {DAILY.length} retos de hoy!</small><b>Ahora desafiá a un amigo 1 vs 1</b></span>
          <span aria-hidden>▶</span>
        </Link>
      )}
      {ask && !done && (
        <div className="nextup-ask">
          <span>🔔 ¿Te avisamos cuando salga el reto de mañana?</span>
          <button className="btn btn-primary" onClick={async () => {
            play("click");
            const ok = await enablePush(read<string>("lang", "es"));
            track(ok ? "notif_on" : "notif_fail", { from: "result" });
            if (ok) setDone(true); else setAsk(false);
          }}>Avisarme</button>
          <button className="link-btn" onClick={() => { write(SNOOZE, Date.now() + 14 * 864e5); setAsk(false); }}>Ahora no</button>
        </div>
      )}
      {done && <p className="muted small">Listo, te avisamos mañana. 🔔</p>}
    </div>
  );
}
