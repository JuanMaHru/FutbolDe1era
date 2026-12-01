import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SEO_PLAYERS, playerFacts, slug, years } from "@/lib/seo";
import { clubName } from "@/lib/clubs";
import { Crest } from "@/components/art/Crest";

export const dynamicParams = false;
export const generateStaticParams = () => SEO_PLAYERS.map((p) => ({ id: p.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const f = playerFacts((await params).id);
  if (!f) return {};
  const clubs = f.career.map((s) => clubName(s.club));
  const title = `${f.p.name}: trayectoria y clubes · Fútbol de Primera`;
  const description = `${f.p.name} (${f.country}, ${f.pos.toLowerCase()}). Jugó en ${[...new Set(clubs)].join(", ")}. ¿Lo reconocerías? Jugá a adivinarlo en Fútbol de Primera.`;
  return { title, description, alternates: { canonical: `/jugadores/${f.p.id}` },
    openGraph: { title, description, ...(f.photo ? { images: [f.photo.url] } : {}) } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const f = playerFacts((await params).id);
  if (!f) notFound();
  const { p, career, photo } = f;
  const ld = { "@context": "https://schema.org", "@type": "Person", name: p.name, nationality: f.country, birthDate: p.birthDate, jobTitle: "Futbolista",
    ...(photo ? { image: photo.url } : {}), memberOf: career.map((s) => ({ "@type": "SportsTeam", name: clubName(s.club) })) };
  return (
    <article className="seo-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="seo-crumbs"><Link href="/">Inicio</Link> › <Link href="/jugadores">Jugadores</Link> › {p.name}</nav>
      <header className="seo-head">
        {photo && <figure className="seo-photo"><img src={photo.url} alt={p.name} width={160} height={200} /><figcaption>Foto: {photo.author} · {photo.license}</figcaption></figure>}
        <div>
          <h1>{p.name}</h1>
          <ul className="seo-facts">
            <li><span>País</span><b>{f.flag} {f.country}</b></li>
            <li><span>Puesto</span><b>{f.pos}</b></li>
            {f.age != null && <li><span>Edad</span><b>{f.age} años</b></li>}
            <li><span>Club actual</span><b>{clubName(p.club)}</b></li>
            {p.number ? <li><span>Número</span><b>{p.number}</b></li> : null}
          </ul>
        </div>
      </header>
      <h2>Trayectoria</h2>
      <ol className="seo-career">
        {career.map((s, i) => (
          <li key={i}><Crest club={s.club} size={28} /><Link href={`/clubes/${slug(clubName(s.club))}`}>{clubName(s.club)}</Link><span>{years(s.from, s.to)}{s.loan ? " · préstamo" : ""}</span></li>
        ))}
      </ol>
      <section className="card seo-cta">
        <h2>¿Lo hubieras adivinado?</h2>
        <p>Todos los días hay un jugador misterioso y una trayectoria para adivinar. Probá tu conocimiento.</p>
        <div className="row"><Link className="btn btn-primary" href="/jugador">Adiviná el jugador</Link><Link className="btn" href="/trayectoria">Trayectoria del día</Link></div>
      </section>
    </article>
  );
}
