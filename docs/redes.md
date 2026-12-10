# Redes: qué publicar y cómo generarlo

Todo se genera desde GitHub → **Actions** (no hace falta instalar nada):

- **Generar clips para redes**: videos verticales de 11 a 14 segundos, con voz, subtítulos y efectos. Formatos: `trivia` (3 preguntas como las de los minijuegos, unos 30 s), `curiosidades` (3 datos contados con detalle), `hoy` (un día como hoy en el fútbol, con detalle; con el campo *fecha* podés pedir otro día, ej. `07-13`), `tray` (trayectoria), `quien` (4 pistas), `ordenar`, `vale` (¿quién vale más?) o `mezcla`.
- **Generar imágenes para redes**: posteos (1080×1350) e historias (1080×1920). Plantillas: `hoy` (un día como hoy), `dato` (¿sabías que…?), `encuesta` (¿quién fue mejor?), `reto`, `juegos`, `trofeos`, `carrera`, `album`, `dt`.

Al terminar cada corrida (unos 3 minutos), los archivos quedan **sueltos, listos para bajar desde el celular** en:
**https://github.com/JuanMaHru/FutbolDe1era/releases** (lo más nuevo arriba; los textos con hashtags de cada clip están copiados ahí mismo).

## Contenido automático

Todos los domingos a las 20:00 se genera solo el paquete de la semana (7 clips, uno por día del calendario de abajo, más las imágenes) y queda en **Releases**. Vos solo descargás y publicás. Para pedirlo a mano: Actions → **Contenido de la semana** → Run workflow.

## Calendario semanal sugerido

| Día | TikTok / Reels / Shorts | Instagram feed o historias | Para qué |
|---|---|---|---|
| Lunes | Clip `hoy` | Historia: `hoy` | Historia del día: genera nostalgia y comentarios |
| Martes | Clip `tray` | Posteo: `dato` | El formato que más se comparte |
| Miércoles | Clip `trivia` | Historia: `encuesta` (con la encuesta de Instagram) | Comentarios y votos |
| Jueves | Clip `ordenar` | Posteo: `trofeos` o `carrera` | Mostrar el Modo Carrera |
| Viernes | Clip `curiosidades` | Historia: `reto` | Llevar gente al reto del finde |
| Sábado | Clip `quien` | Historia: resultado propio del reto (botón "Imagen para historias") | Prueba social |
| Domingo | Clip `mezcla` | Posteo: `album` | Álbum y sobres |

## Consejos

- **Primer segundo**: el gancho ya viene en el clip; no lo cortes.
- **Música**: generá con efectos "ninguno" y poné un sonido en tendencia desde la app (más alcance y sin problemas de derechos).
- **Link en la bio**: `futbol-de1era.vercel.app/?ref=tiktok` (o `?ref=instagram`). En `/metricas` vas a ver cuántos llegaron de cada red.
- **Responder comentarios** en la primera hora ayuda mucho al alcance.
- **Constancia** > perfección: 1 clip por día durante 30 días rinde más que 5 en un día.
