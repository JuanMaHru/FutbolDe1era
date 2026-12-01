/**
 * Notificaciones automáticas (Vercel Cron, ver vercel.json). Vercel manda "Authorization: Bearer <CRON_SECRET>".
 * ?modo=diario|racha|semanal|sobres. El diario además anuncia las novedades nuevas de src/data/novedades.json.
 */
import { NextResponse } from "next/server";
import { sendNews, sendPush, type Modo } from "@/lib/server/push";
import news from "@/data/novedades.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const q = new URL(req.url).searchParams.get("modo") ?? "diario";
  if (!["diario", "racha", "semanal", "sobres", "novedades"].includes(q)) return NextResponse.json({ error: "modo" }, { status: 400 });
  const novedades = await sendNews(news as { id: string; titulo: string; texto?: string; ruta?: string }[]);
  // Si hubo una novedad, ese día no se manda además el aviso diario (para no mandar dos seguidas).
  const result = q === "novedades" ? null : novedades.length && q === "diario" ? { skipped: "hubo novedad" } : await sendPush(q as Modo);
  return NextResponse.json({ result, novedades });
}
