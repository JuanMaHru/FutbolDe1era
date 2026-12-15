import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, articleBySlug } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) return {};
  return { title: `${a.title} · Fútbol de Primera`, description: a.description, alternates: { canonical: `/guias/${a.slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    inLanguage: "es",
    mainEntityOfPage: `${SITE_URL}/guias/${a.slug}`,
    publisher: { "@type": "Organization", name: "Fútbol de Primera" },
  };
  const others = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);
  return (
    <article className="legal guide">
      <p className="muted small"><Link href="/guias">‹ Guías</Link> · {a.readMin} min de lectura</p>
      <h1>{a.title}</h1>
      <p className="lead">{a.description}</p>
      {a.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p.map((t) => <p key={t}>{t}</p>)}
        </section>
      ))}
      <h2>Seguí leyendo</h2>
      <ul className="guide-list">
        {others.map((o) => <li key={o.slug}><Link href={`/guias/${o.slug}`}><b>{o.title}</b></Link></li>)}
      </ul>
      <p><Link className="btn btn-primary" href="/">Ir a jugar</Link></p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </article>
  );
}
