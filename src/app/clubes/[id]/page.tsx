import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { seoClub, seoClubs, seoPlayer, years } from "@/lib/seo";
import { careerOf } from "@/lib/game/bios";
import { clubName } from "@/lib/clubs";
import { Crest } from "@/components/art/Crest";

export const dynamicParams = false;
export const generateStaticParams = () => seoClubs().map((c) => ({ id: c.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = seoClub((await params).id);
  if (!c) return {};
  const title = `Jugadores que pasaron por ${clubName(c.name)} · Fútbol de Primera`;
  const description = `${c.ids.length} jugadores actuales que jugaron en ${clubName(c.name)}: ${c.ids.slice(0, 6).map((id) => seoPlayer(id)?.name).join(", ")} y más. Jugá a adivinarlos.`;
  return { title, description, alternates: { canonical: `/clubes/${c.id}` }, openGraph: { title, description } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = seoClub((await params).id);
  if (!c) notFound();
  const rows = c.ids.map((id) => {
    const p = seoPlayer(id)!;
    const st = careerOf(id).filter((s) => clubName(s.club) === clubName(c.name));
    return { p, when: st.map((s) => years(s.from, s.to)).join(", "), from: st[0]?.from ?? 0 };
  }).sort((a, b) => a.from - b.from);
  return (
    <article className="seo-page">
      <nav className="seo-crumbs"><Link href="/">Inicio</Link> › <Link href="/jugadores">Jugadores</Link> › {clubName(c.name)}</nav>
      <header className="seo-head seo-club"><Crest club={c.name} size={72} /><h1>Jugadores que pasaron por {clubName(c.name)}</h1></header>
      <p className="muted">Futbolistas en actividad de nuestra base que jugaron en {clubName(c.name)}, ordenados por año de llegada.</p>
      <ol className="seo-career">
        {rows.map(({ p, when }) => <li key={p.id}><Link href={`/jugadores/${p.id}`}>{p.name}</Link><span>{when}</span></li>)}
      </ol>
      <section className="card seo-cta">
        <h2>¿Cuántos te sabías?</h2>
        <p>Desafiá a un amigo: apuesten cuántos jugadores de un club pueden nombrar, o armen el tateti futbolero.</p>
        <div className="row"><Link className="btn btn-primary" href="/mentiroso">Mentiroso 1 vs 1</Link><Link className="btn" href="/tateti">Tateti 1 vs 1</Link></div>
      </section>
    </article>
  );
}
