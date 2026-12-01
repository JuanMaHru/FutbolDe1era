/** Notificación manual (desde /metricas). Solo administradores (tabla admins), con su sesión de Supabase. */
import { NextResponse } from "next/server";
import { isAdminToken, sendPush } from "@/lib/server/push";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!(await isAdminToken(token))) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { titulo?: string; texto?: string; ruta?: string };
  const title = (b.titulo ?? "").trim().slice(0, 80), body = (b.texto ?? "").trim().slice(0, 200);
  if (!title) return NextResponse.json({ error: "falta el título" }, { status: 400 });
  const url = (b.ruta ?? "/").startsWith("/") ? b.ruta! : "/";
  return NextResponse.json(await sendPush("manual", { title, body, url }));
}
