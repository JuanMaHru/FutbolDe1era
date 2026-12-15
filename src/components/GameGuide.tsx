import Link from "next/link";
import { GAME_GUIDES } from "@/lib/guides";

/** Guía del juego (reglas, consejos y preguntas frecuentes) para mostrar debajo del juego. Texto renderizado en el servidor. */
export function GameGuide({ id }: { id: string }) {
  const g = GAME_GUIDES[id];
  if (!g) return null;
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section className="guide game-guide" aria-labelledby={`gg-${id}`}>
      <h2 id={`gg-${id}`}>Cómo se juega: {g.title}</h2>
      <p>{g.intro}</p>
      <h3>Paso a paso</h3>
      <ol>{g.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <h3>Consejos</h3>
      <ul>{g.tips.map((s) => <li key={s}>{s}</li>)}</ul>
      <h3>Preguntas frecuentes</h3>
      {g.faq.map((f) => (
        <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
      ))}
      <p className="guide-more"><Link href="/guias">Más guías y trucos</Link></p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </section>
  );
}
