"use client";
import { useEffect } from "react";
import { flushMetrics, track, trackVisit } from "@/lib/metrics";

/** Montado una vez (layout): visita del día, instalación de la app y envío de lo pendiente al salir. */
export function MetricsBoot() {
  useEffect(() => {
    trackVisit();
    const onHide = () => { if (document.visibilityState === "hidden") flushMetrics(true); };
    const onInstall = () => track("install");
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("appinstalled", onInstall);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("appinstalled", onInstall); };
  }, []);
  return null;
}
