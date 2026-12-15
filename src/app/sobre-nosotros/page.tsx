import Link from "next/link";

export const metadata = {
  title: "Sobre nosotros · Fútbol de Primera",
  description: "Quiénes somos, por qué hicimos Fútbol de Primera y cómo trabajamos: un proyecto independiente de juegos de fútbol, gratis y sin apuestas.",
  alternates: { canonical: "/sobre-nosotros" },
};

export default function Page() {
  return (
    <div className="legal guide">
      <h1>Sobre nosotros</h1>
      <p className="lead">Fútbol de Primera es un proyecto independiente de juegos de fútbol, hecho por hinchas para quienes disfrutan de mostrar lo que saben.</p>
      <h2>Qué hacemos</h2>
      <p>Hacemos juegos de fútbol que se juegan en el navegador, gratis y sin instalar nada: retos nuevos todos los días, duelos 1 vs 1 con amigos, un modo Carrera para vivir la historia de un jugador y un Modo DT para dirigir un club. Todo se arma con datos públicos de jugadores, entrenadores y clubes.</p>
      <h2>Por qué lo hacemos</h2>
      <p>Nos gusta el fútbol y nos gustan los juegos de ingenio. Queríamos un lugar donde compartir un desafío diario con amigos y familia, sin apuestas, sin trampas y sin vueltas. Todos los jugadores ven el mismo reto el mismo día: eso hace que se pueda comparar y charlar el resultado.</p>
      <h2>Cómo trabajamos</h2>
      <ul>
        <li>Los datos salen de información pública y se verifican contra bases abiertas, como Wikidata. Más detalles en <Link href="/guias/datos-y-fuentes">de dónde sacamos los datos</Link>.</li>
        <li>Las fotos de jugadores vienen de Wikimedia Commons y se muestran con el crédito que exige cada licencia.</li>
        <li>Los escudos son de sus clubes y se usan solo para identificarlos. No tenemos relación oficial con ningún club, liga ni federación. Ver el <Link href="/aviso-legal">aviso legal</Link>.</li>
        <li>Respetamos tu privacidad: lo que necesitamos y cómo borrarlo está en la <Link href="/privacidad">política de privacidad</Link>.</li>
      </ul>
      <h2>Quién está detrás</h2>
      <p>El proyecto lo desarrolla el estudio independiente NoHru. También publicamos en <a href="https://nohru.itch.io/futbol-de-primera" target="_blank" rel="noopener">itch.io</a> y en <a href="https://www.instagram.com/futbol.de1era/" target="_blank" rel="noopener">Instagram</a>.</p>
      <h2>Cómo nos sostenemos</h2>
      <p>El sitio es gratuito. Se mantiene con donaciones voluntarias de quienes quieren apoyar el proyecto, y podés hacerlo con el botón Apoyar de la parte de arriba. Nunca hay apuestas ni cobros obligatorios para jugar.</p>
      <h2>Hablemos</h2>
      <p>Si tenés una sugerencia, encontraste un error o querés pedir la baja de una imagen, escribinos desde <Link href="/contacto">Contacto</Link>.</p>
    </div>
  );
}
