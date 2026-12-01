import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = { title: "Privacidad · Fútbol de Primera", description: "Qué datos usa Fútbol de Primera y cómo borrarlos.", alternates: { canonical: "/privacidad" } };

export default function Page() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}?subject=Privacidad%20-%20F%C3%BAtbol%20de%20Primera`}>{CONTACT_EMAIL}</a>;
  return (
    <div className="legal">
      <h1>Política de privacidad</h1>
      <p className="lead">Última actualización: 1 de diciembre de 2026. Fútbol de Primera se puede jugar sin crear una cuenta y sin dar ningún dato personal.</p>

      <h2>Lo que queda en tu dispositivo</h2>
      <p>Tu progreso (retos jugados, rachas, reputación, álbum, carrera, Modo DT, preferencias) se guarda en el almacenamiento de tu navegador o de la app, en tu dispositivo. No lo vemos nosotros. Si borrás los datos del navegador o desinstalás la app, se pierde.</p>

      <h2>Si iniciás sesión con Google (opcional)</h2>
      <p>Para guardar tu progreso en la nube y pasarlo a otro dispositivo, podés entrar con tu cuenta de Google. En ese caso guardamos tu nombre, tu correo, tu foto de perfil de Google y una copia de tu progreso. Lo usamos solo para eso. El servicio que lo almacena es Supabase.</p>

      <h2>Notificaciones (opcional)</h2>
      <p>Si activás las notificaciones, guardamos la dirección técnica que da tu navegador para mandarte avisos (por ejemplo, cuando salen los retos del día). No incluye tu nombre ni tu correo. Las podés desactivar en Perfil o en los ajustes de tu dispositivo.</p>

      <h2>Métricas de uso</h2>
      <p>Para saber qué juegos gustan más y mejorar el sitio, registramos datos de uso anónimos: un identificador al azar del dispositivo y acciones como “abrió un reto”, “terminó un reto”, “compartió” o “abrió un sobre”, con la fecha. No guardamos tu IP, tu nombre ni tu correo en estas métricas. Además usamos Vercel Analytics, que cuenta visitas de forma agregada y sin cookies.</p>

      <h2>Anuncios</h2>
      <p>El sitio puede mostrar anuncios de Google AdSense, y algunos premios se pueden ganar mirando un anuncio de forma voluntaria. Google puede usar cookies o identificadores para mostrar y medir esos anuncios, según su <a href="https://policies.google.com/technologies/ads?hl=es" target="_blank" rel="noopener noreferrer">política de publicidad</a>. Donde la ley lo exige, se te pide consentimiento antes.</p>

      <h2>Con quién se comparte</h2>
      <p>No vendemos datos. Solo los procesan los servicios que hacen funcionar el sitio: Vercel (alojamiento y métricas), Supabase (cuentas, progreso en la nube, notificaciones y métricas propias), Google (inicio de sesión y anuncios) y el servicio de notificaciones de tu navegador.</p>

      <h2>Cómo borrar tus datos</h2>
      <ul>
        <li><b>Tu cuenta y tu progreso en la nube:</b> en <Link href="/perfil">Perfil</Link>, “Borrar mi cuenta”. Se borra al instante.</li>
        <li><b>Lo guardado en tu dispositivo:</b> borrá los datos del sitio en tu navegador o desinstalá la app.</li>
        <li><b>Cualquier otro pedido</b> (incluidas las métricas anónimas de tu dispositivo): escribinos a {mail}.</li>
      </ul>

      <h2>Menores</h2>
      <p>El juego es apto para todo público. No pedimos datos personales para jugar y no buscamos reunir datos de menores. Si sos padre, madre o tutor y querés que borremos algo, escribinos.</p>

      <h2>Contacto</h2>
      <p>Por cualquier consulta sobre privacidad: {mail}.</p>
    </div>
  );
}
