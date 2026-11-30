/** ads.txt para AdSense: se arma solo con NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-…). Sin eso, queda vacío. */
export const dynamic = "force-static";
export function GET() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
  const pub = client.replace(/^ca-/, "");
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
