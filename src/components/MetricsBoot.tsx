"use client";
import { useEffect } from "react";
import { flushMetrics, track, trackVisit } from "@/lib/metrics";
import { syncPushState } from "@/lib/push";

/** Montado una vez (layout): visita del día, instalación de la app y envío de lo pendiente al salir. */
export function MetricsBoot() {
  useEffect(() => {
    trackVisit();
    void syncPushState();
    const onHide = () => { if (document.visibilityState === "hidden") { flushMetrics(true); void syncPushState(true); } };
    const onInstall = () => track("install");
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("appinstalled", onInstall);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("appinstalled", onInstall); };
  }, []);
  return null;
}
