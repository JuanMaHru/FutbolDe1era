import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = {
  title: "Contacto · Fútbol de Primera",
  description: "Escribinos para reportar un error, sugerir un juego o pedir la baja de una imagen.",
  alternates: { canonical: "/contacto" },
};

export default function Page() {
  return (
    <div className="legal guide">
      <h1>Contacto</h1>
      <p className="lead">Leemos todo lo que nos escriben. Contanos qué pasó o qué te gustaría ver en el sitio.</p>
      <h2>Por correo</h2>
      <p><a href={`mailto:${CONTACT_EMAIL}?subject=Contacto%20-%20F%C3%BAtbol%20de%20Primera`}>{CONTACT_EMAIL}</a></p>
      <h2>En redes</h2>
      <p>También nos podés escribir por mensaje directo en <a href="https://www.instagram.com/futbol.de1era/" target="_blank" rel="noopener">Instagram</a>.</p>
      <h2>Qué podés contarnos</h2>
      <ul>
        <li><b>Un error en un dato:</b> indicá el juego, el jugador, club o entrenador y cuál es el dato correcto.</li>
        <li><b>Una sugerencia o idea de juego nuevo.</b></li>
        <li><b>Un problema técnico:</b> decinos qué dispositivo y navegador usás y qué pasó.</li>
        <li><b>Un pedido de baja:</b> si sos titular de una marca, escudo o imagen y querés que la retiremos, indicá qué contenido es. Lo retiramos a la brevedad.</li>
        <li><b>Privacidad:</b> para consultas sobre tus datos, mirá la política de privacidad o escribinos.</li>
      </ul>
    </div>
  );
}
