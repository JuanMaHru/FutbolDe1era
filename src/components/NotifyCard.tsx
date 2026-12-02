"use client";
import { embedded } from "@/lib/embed";
import { track } from "@/lib/metrics";
import { useEffect, useState } from "react";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import { read } from "@/lib/storage";
import { play } from "@/lib/sound";
import { Ico } from "./GameIcon";

/** Perfil: activar o desactivar las notificaciones al celular. */
export function NotifyCard() {
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  useEffect(() => { pushState().then(setSt).catch(() => setSt("unsupported")); }, []);
  if (!st || st === "unsupported" || embedded()) return null;
  const toggle = async () => {
    play("click"); setBusy(true); setFail(false);
    if (st === "on") { await disablePush(); setSt("off"); }
    else { const ok = await enablePush(read<string>("lang", "es")); setSt(ok ? "on" : Notification.permission === "denied" ? "denied" : "off"); setFail(!ok); track(ok ? "notif_on" : "notif_fail"); }
    setBusy(false);
  };
  return (
    <section className="card notify">
      <div className="notify-txt">
        <b><Ico id="reloj" size={18} /> Notificaciones</b>
        <p className="muted small">
          {st === "ios-install" ? "En iPhone, para recibir notificaciones primero agregá la app a tu pantalla de inicio (Compartir → Agregar a inicio) y abrila desde ahí."
            : st === "denied" ? "Bloqueaste las notificaciones de este sitio. Para activarlas, habilitá las notificaciones en los ajustes del navegador."
            : st === "on" ? "Te mandamos una notificación cuando salen los retos del día y cuando hay novedades."
            : "Recibí una notificación cuando salen los retos nuevos del día y cuando hay novedades. Nada más."}
        </p>
        {fail && <p className="small" style={{ color: "#f87171", margin: 0 }}>No se pudo activar. Probá de nuevo en un rato.</p>}
      </div>
      {(st === "on" || st === "off") && <button className={`btn ${st === "on" ? "btn-ghost" : "btn-primary"}`} disabled={busy} onClick={toggle}>{st === "on" ? "Desactivar" : "Activar notificaciones"}</button>}
    </section>
  );
}
