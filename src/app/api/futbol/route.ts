/**
 * Tablas y resultados (football-data.org, plan gratis). La clave vive solo en el servidor
 * (variable FOOTBALL_DATA_TOKEN en Vercel) y las respuestas se guardan unos minutos para no gastar consultas.
 */
import { NextResponse } from "next/server";

const COMPS = ["PL", "PD", "SA", "BL1", "FL1", "CL", "CLI", "BSA", "DED", "PPL", "ELC"] as const;
const API = "https://api.football-data.org/v4";

type Team = { id: number; name: string; shortName?: string; tla?: string; crest?: string };
const team = (t: Team) => ({ id: t.id, name: t.shortName || t.name, crest: t.crest ?? "" });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const comp = url.searchParams.get("comp") ?? "PL";
  if (!(COMPS as readonly string[]).includes(comp)) return NextResponse.json({ error: "competencia" }, { status: 400 });
  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) return NextResponse.json({ error: "sin-clave" }, { status: 503 });
  const headers = { "X-Auth-Token": token };
  const today = new Date();
  const d = (n: number) => new Date(today.getTime() + n * 864e5).toISOString().slice(0, 10);
  try {
    const [st, mt] = await Promise.all([
      fetch(`${API}/competitions/${comp}/standings`, { headers, next: { revalidate: 900 } }).then((r) => r.json()),
      fetch(`${API}/competitions/${comp}/matches?dateFrom=${d(-8)}&dateTo=${d(10)}`, { headers, next: { revalidate: 300 } }).then((r) => r.json()),
    ]);
    if (st.errorCode || mt.errorCode) return NextResponse.json({ error: "limite", message: st.message ?? mt.message }, { status: 429 });
    type Row = { position: number; team: Team; playedGames: number; won: number; draw: number; lost: number; goalsFor: number; goalsAgainst: number; points: number; form?: string };
    const tables = ((st.standings ?? []) as { type: string; group?: string; stage?: string; table: Row[] }[])
      .filter((s) => s.type === "TOTAL" && s.table.length)
      .map((s) => ({ group: s.group ?? "", rows: s.table.map((r) => ({ pos: r.position, team: team(r.team), pj: r.playedGames, g: r.won, e: r.draw, p: r.lost, gf: r.goalsFor, gc: r.goalsAgainst, pts: r.points })) }));
    type M = { utcDate: string; status: string; matchday?: number; stage?: string; homeTeam: Team; awayTeam: Team; score: { fullTime: { home: number | null; away: number | null } } };
    const matches = ((mt.matches ?? []) as M[]).map((m) => ({
      date: m.utcDate, status: m.status, matchday: m.matchday ?? null, stage: m.stage ?? "",
      home: team(m.homeTeam), away: team(m.awayTeam), hs: m.score.fullTime.home, as: m.score.fullTime.away,
    }));
    return NextResponse.json({ comp: st.competition?.name ?? comp, emblem: st.competition?.emblem ?? "", season: st.season?.startDate?.slice(0, 4) ?? "", tables, matches },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
  } catch {
    return NextResponse.json({ error: "red" }, { status: 502 });
  }
}
