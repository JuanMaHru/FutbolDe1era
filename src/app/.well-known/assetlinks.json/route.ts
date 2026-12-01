/**
 * Digital Asset Links: le dice a Android que la app de Play Store (TWA) y este sitio son del mismo dueño,
 * así la app abre el sitio a pantalla completa, sin barra del navegador.
 * Variables en Vercel: ANDROID_PACKAGE (ej. com.futboldeprimera.app) y ANDROID_SHA256 (huella del certificado
 * de firma que muestra Play Console → Integridad de la app; si hay varias, separadas por coma).
 */
export const dynamic = "force-static";
export function GET() {
  const pkg = process.env.ANDROID_PACKAGE ?? "";
  const prints = (process.env.ANDROID_SHA256 ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const body = pkg && prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]
    : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
