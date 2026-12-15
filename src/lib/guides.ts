/** Textos de ayuda: guía de cada juego (debajo del juego) y artículos de la sección /guias. */

export interface GameGuide {
  title: string;
  intro: string;
  steps: string[];
  tips: string[];
  faq: { q: string; a: string }[];
}

export const GAME_GUIDES: Record<string, GameGuide> = {
  jugador: {
    title: "Adiviná el jugador",
    intro: "Cada día hay un futbolista misterioso, igual para todos. Tu trabajo es descubrirlo escribiendo nombres de jugadores y leyendo cómo se compara cada uno con el escondido.",
    steps: [
      "Escribí el nombre de cualquier jugador y elegilo de la lista.",
      "Cada intento se compara con el misterioso en seis datos: club, liga, país, posición, edad y dorsal.",
      "Una casilla verde significa que coincide, una amarilla que estás cerca, y una gris que no coincide. En edad y dorsal, la flecha indica si el misterioso tiene un número mayor o menor.",
      "Ganás si lo descubrís antes de agotar los intentos. Cuantos menos uses, más puntos sumás.",
    ],
    tips: [
      "Arrancá con un jugador muy conocido y de una liga grande: así descartás rápido la liga, el país y la posición.",
      "Usá las flechas de edad y dorsal para acotar: si el dorsal es mayor que 9 y menor que 11, ya sabés cuál es.",
      "Un solo dato verde en el club o la liga vale más que tres grises: pensá en quiénes más jugaron ahí.",
    ],
    faq: [
      { q: "¿Cada cuánto cambia el jugador?", a: "Una vez por día, a la misma hora para todos. En la portada ves la cuenta regresiva hasta el próximo reto." },
      { q: "¿Puedo jugar los días que me perdí?", a: "Sí. En el Archivo podés jugar retos de días anteriores. Suman media reputación, no tocan tu racha y no cuentan para la liga." },
      { q: "¿Los niveles cambian el reto?", a: "Los dos jugadores comparan el mismo reto. Los niveles más difíciles dan menos intentos o menos ayudas, y a cambio suman más puntos." },
    ],
  },
  dt: {
    title: "Adiviná el DT",
    intro: "Igual que el jugador misterioso, pero con directores técnicos. Cada día hay uno distinto para descubrir.",
    steps: [
      "Escribí el nombre de un entrenador y elegilo de la lista.",
      "Se compara con el DT del día en equipo actual, liga, país, edad y estilo de juego.",
      "Verde es coincidencia, amarillo es cercanía y gris es que no coincide.",
      "Descubrilo antes de agotar los intentos.",
    ],
    tips: [
      "Probá primero con un técnico de una liga grande para descartar país y liga de una sola vez.",
      "El estilo de juego (por ejemplo, presión alta o juego de posición) suele separar entre DT que parecen similares.",
    ],
    faq: [
      { q: "¿Los técnicos son actuales?", a: "Hay entrenadores actuales y de la historia reciente. Los datos salen de fuentes públicas y los revisamos de forma periódica." },
      { q: "Vi un dato equivocado, ¿cómo aviso?", a: "Escribinos desde la página de Contacto. Si lo confirmamos, lo corregimos." },
    ],
  },
  trayectoria: {
    title: "Trayectoria",
    intro: "Te mostramos el primer club de la carrera de un futbolista y tenés que adivinar quién es. Si fallás, se revela el club siguiente.",
    steps: [
      "Mirá el primer club de la carrera.",
      "Escribí quién creés que es y elegilo de la lista.",
      "Cada error revela otro club de su recorrido, en orden cronológico.",
      "Si te quedás sin intentos, aparecen pistas finales como el país y las iniciales.",
    ],
    tips: [
      "Pensá en el orden: muchos cracks pasan por clubes formadores antes de dar el salto, y esa secuencia ya delata a varios.",
      "No gastes un intento a ciegas con el primer club: esperá el segundo o el tercero, que suelen ser más reveladores.",
    ],
    faq: [
      { q: "¿Hay una versión para entrenadores?", a: "Sí, Trayectoria DT muestra los equipos que dirigió un técnico, de a uno." },
      { q: "Un recorrido me parece incompleto, ¿qué hago?", a: "Avisanos desde Contacto con el nombre del jugador y qué falta. Si lo confirmamos, lo corregimos." },
    ],
  },
  once: {
    title: "Armá el 11",
    intro: "Una cancha con once posiciones y una consigna distinta en cada una. Tenés que completar el equipo con jugadores reales que cumplan cada condición.",
    steps: [
      "Tocá una posición de la cancha: cada una tiene su consigna.",
      "Escribí un jugador de esa línea que la cumpla, por ejemplo un delantero que juegue en la Premier League.",
      "Un mismo jugador no puede repetirse.",
      "Con tres errores te sacan la roja y se termina el partido.",
    ],
    tips: [
      "Empezá por las consignas más cerradas (un club o un país concreto) y dejá para el final las más amplias.",
      "Si dudás entre dos jugadores, elegí el que mejor sepas ubicar en tiempo y club: un error cuesta una tarjeta.",
    ],
    faq: [
      { q: "¿Qué pasa con las tarjetas?", a: "Cada error suma una amarilla; a la tercera es roja y termina el partido." },
    ],
  },
  palabra: {
    title: "Palabra Crack",
    intro: "Un Wordle de fútbol: hay que adivinar el apellido de un jugador o DT, letra por letra.",
    steps: [
      "Las casillas te dicen cuántas letras tiene el apellido.",
      "Escribí un apellido de esa cantidad de letras y enviá el intento.",
      "Verde: la letra está y en su lugar. Amarillo: está, pero en otra posición. Gris: no está.",
      "Tenés entre seis y ocho intentos, según el nivel. Después del tercer error podés pedir una pista (país, puesto y época).",
    ],
    tips: [
      "Para el primer intento conviene un apellido con muchas vocales y letras comunes en castellano, como A, E, O, R, S y N.",
      "Fijate en las grises: te dicen qué letras descartar, y eso achica muchísimo las opciones.",
    ],
    faq: [
      { q: "¿Sirven los apellidos compuestos?", a: "Se juega con el apellido principal tal como lo conocés en el mundo del fútbol." },
      { q: "¿Cuándo aparece la pista?", a: "Se habilita después del tercer error y te da el país, el puesto y la época del jugador." },
    ],
  },
  bingo: {
    title: "Bingo futbolero",
    intro: "Un cartón con casillas de fútbol y bolillas que son jugadores. Cada jugador que sale tiene que ir a la casilla que cumple.",
    steps: [
      "Sale un jugador por vez.",
      "Tocá la casilla del cartón que cumple: país, liga, club, edad, dorsal o puesto.",
      "Si ninguna casilla le sirve, tocá Pasar.",
      "Con tres errores se termina. Gana quien llena todo el cartón.",
    ],
    tips: [
      "Antes de empezar, leé todas las casillas: así sabés qué jugador buscar para cada una.",
      "Pasar no suma errores: es mejor pasar que meter un error por apuro, aunque sale una bolilla menos.",
    ],
    faq: [
      { q: "¿Una bolilla puede ir en dos casillas?", a: "Elegí la que prefieras: se usa en una sola. Pensá cuál conviene cubrir primero." },
    ],
  },
  club: {
    title: "¿De qué club es?",
    intro: "Se muestran los colores de una camiseta y, con cada error, nuevas pistas sobre un club.",
    steps: [
      "Arrancás con los colores de la camiseta.",
      "Cada error abre otra pista: la liga, el año de fundación, el estadio, un jugador que pasó por ahí y las iniciales.",
      "Escribí el nombre del club y elegilo de la lista.",
      "Tenés un número limitado de intentos.",
    ],
    tips: [
      "Los colores y el diseño (lisa, rayas, franja) ya descartan muchísimos equipos: pensá primero en eso.",
      "No arriesgues un intento con solo los colores si dudás: la liga y el estadio suelen resolverlo.",
    ],
    faq: [
      { q: "¿Los escudos son oficiales?", a: "Los escudos pertenecen a sus clubes y los mostramos solo para identificarlos. Más detalles en el Aviso legal." },
    ],
  },
  conexion: {
    title: "¿Quién jugó con quién?",
    intro: "Tenés que unir a dos futbolistas a través de compañeros de equipo, armando una cadena de jugadores que coincidieron en el mismo club.",
    steps: [
      "Arrancás con un jugador y tenés que llegar a otro.",
      "Escribí a alguien que haya sido compañero de equipo del último de la cadena: mismo club y años que se cruzan.",
      "Cuando el último de la cadena jugó con el objetivo, ganás.",
      "Menos pasos significa más puntos, y tenés un número limitado de errores.",
    ],
    tips: [
      "Buscá jugadores 'puente' que pasaron por muchos clubes: conectan casi cualquier extremo.",
      "Pensá también en selecciones nacionales, que cruzan jugadores de ligas distintas.",
    ],
    faq: [
      { q: "¿Qué cuenta como compañero?", a: "Haber jugado en el mismo club en años que se superponen. También hay casos con selecciones nacionales." },
    ],
  },
  intruso: {
    title: "El intruso",
    intro: "Cuatro jugadores en pantalla: tres comparten algo y uno no encaja. Tenés que encontrar al intruso.",
    steps: [
      "Te mostramos cuatro jugadores.",
      "Tres comparten algo: club, país, liga, puesto u otro dato. Tocá al que no encaja.",
      "Después te contamos qué tenían en común.",
      "Son varias rondas: con tres aciertos ganás el día.",
    ],
    tips: [
      "Mirá primero los datos más visibles (nacionalidad, club) y después los más sutiles (puesto, época).",
      "Si dos jugadores comparten varias cosas, probablemente el intruso sea otro.",
    ],
    faq: [
      { q: "¿Se puede fallar?", a: "Sí. Cuando fallás te explicamos qué tenían en común los otros tres." },
    ],
  },
  "en-que-anio": {
    title: "¿En qué año?",
    intro: "Te mostramos momentos de la historia del fútbol y tenés que decir en qué año ocurrieron.",
    steps: [
      "Leé el momento histórico.",
      "Elegí el año con el control deslizante o con los botones + y −.",
      "Acertar el año exacto vale 5 puntos; a un año de distancia, 3; a tres, 2; a cinco, 1.",
      "Con 12 puntos o más ganás el día.",
    ],
    tips: [
      "Ubicate por eras: Mundiales, finales y fichajes grandes ayudan a anclar la década.",
      "Si dudás, un año cercano al correcto igual suma puntos: no hace falta dar siempre en el clavo.",
    ],
    faq: [
      { q: "¿Cómo se puntúa?", a: "Cuanto más cerca del año real, más puntos. El máximo por momento es 5." },
    ],
  },
  "mas-o-menos": {
    title: "Más o Menos",
    intro: "Comparás dos datos de fútbol (valor de mercado, edad, goles, capacidad de estadios y más) y decidís cuál es mayor.",
    steps: [
      "Arriba está la referencia, con su dato a la vista.",
      "Decidí si el de abajo tiene más o menos que el de arriba.",
      "Si acertás, sigue la racha. Un error y se termina. La temática cambia cada cuatro rondas.",
      "Hay un modo libre sin límite, que no suma a la liga.",
    ],
    tips: [
      "Cuando la diferencia es grande, confiá en tu primera impresión; cuando es chica, pensá en la época o la liga.",
      "Algunos valores son aproximados: el juego lo aclara en la temática.",
    ],
    faq: [
      { q: "¿Los valores son exactos?", a: "Salen de fuentes públicas y pueden ser aproximados. Cuando es así, la temática lo dice." },
    ],
  },
  piramide: {
    title: "Pirámide",
    intro: "Diez jugadores para ordenar del 1 al 10 según la consigna del día, por ejemplo mayor valor de mercado.",
    steps: [
      "Arriba está la consigna del día.",
      "Ves los diez jugadores desde el principio. Tocá uno y después el lugar de la pirámide donde creés que va: arriba el número 1, abajo el 10.",
      "Podés moverlos e intercambiarlos las veces que quieras.",
      "Cuando estén los diez, tocá Confirmar orden. No hay pistas: con una cantidad mínima de aciertos exactos ganás el día.",
    ],
    tips: [
      "Ubicá primero a los extremos (el que seguro es 1 y el que seguro es 10) y después acomodá el medio.",
      "No hay penalidad por reordenar: probá hasta quedar conforme antes de confirmar.",
    ],
    faq: [
      { q: "¿Cuántos tienen que estar bien?", a: "El juego te indica en pantalla cuántos aciertos exactos necesitás para ganar el día." },
    ],
  },
  tateti: {
    title: "Tateti futbolero 1 vs 1",
    intro: "Un tateti donde cada casillero cruza dos condiciones de fútbol. Para marcarlo hay que nombrar a un jugador que las cumpla.",
    steps: [
      "Cada casillero cruza dos condiciones: un club y otro club, o un club y un país.",
      "En tu turno elegís un casillero y nombrás un jugador que cumpla las dos.",
      "Si acertás, el casillero es tuyo; si no, perdés el turno. El tiempo por turno es limitado.",
      "Gana el primero que hace tres en línea. Un jugador no puede repetirse.",
    ],
    tips: [
      "Empezá por las casillas donde sepas varios nombres posibles: dejá las difíciles para cuando el rival ya gastó los obvios.",
      "Bloquear la línea del rival vale tanto como armar la tuya.",
    ],
    faq: [
      { q: "¿Cómo juego con un amigo a distancia?", a: "Creás la partida, se genera un link y se lo mandás. También podés jugar contra la compu." },
      { q: "¿Necesito cuenta?", a: "Para jugar a distancia hace falta iniciar sesión. Contra la compu, no." },
    ],
  },
  mentiroso: {
    title: "Mentiroso futbolero 1 vs 1",
    intro: "Un juego de farol: apostás cuántos jugadores sabés nombrar y el otro decide si te cree.",
    steps: [
      "Sale una consigna, por ejemplo argentinos que jugaron en el Real Madrid.",
      "Por turnos apuestan cuántos jugadores pueden nombrar: 3, 5, 7…",
      "Si no le creés al otro, decí ¡Mentiroso!: tiene que nombrarlos uno por uno, con un tiempo límite por nombre, o rendirse.",
      "Si llega, gana la ronda; si no, la ganás vos. Gana el primero en llegar al puntaje objetivo.",
    ],
    tips: [
      "Apostar alto sirve para presionar al rival, pero si te cantan mentiroso tenés que cumplir.",
      "Desconfiá cuando el rival sube la apuesta rápido en consignas que vos conocés bien.",
    ],
    faq: [
      { q: "¿Se puede jugar solo?", a: "Sí, contra la compu, con tres niveles de dificultad." },
    ],
  },
  "mejor-11": {
    title: "¿Quién arma el mejor 11?",
    intro: "Girás una ruleta de clubes y elegís un jugador que haya pasado por ahí. Cuando los dos equipos están completos, se juega el partido.",
    steps: [
      "Por turnos, cada uno gira la ruleta y le toca un club.",
      "Elegís un jugador que haya jugado ahí y lo ponés en tu equipo, en un 4-3-3.",
      "El arquero va al arco. Un jugador fuera de su línea rinde menos y baja la química.",
      "Con los dos equipos completos se juega el partido. Gana el mejor 11.",
    ],
    tips: [
      "No gastes un crack en un puesto que no es el suyo: la química importa.",
      "Guardá tus mejores opciones para los clubes con más figuras: la ruleta puede dar clubes flojos.",
    ],
    faq: [
      { q: "¿También hay una versión diaria?", a: "Sí, podés armar el 11 del día, además de jugar contra un amigo o contra la compu." },
    ],
  },
  penales: {
    title: "Penales 1 vs 1",
    intro: "Una tanda de penales online donde el que patea y el que ataja eligen a la vez, sin ver lo que eligió el otro.",
    steps: [
      "Quien ataja elige hacia dónde tirarse: izquierda, centro o derecha. Esa elección queda oculta.",
      "Quien patea toca una zona del arco y frena la barra de potencia en la zona verde.",
      "Si el arquero adivina el lado, puede atajar. Si patea demasiado fuerte, la pelota puede irse afuera.",
      "Son cinco penales por jugador. Si empatan, sigue la muerte súbita.",
    ],
    tips: [
      "No te repitas: si siempre pateás al mismo rincón, el otro lo va a notar.",
      "Frená la barra en la zona verde. Pasarse de fuerza aumenta el riesgo de errar el arco, sobre todo en los ángulos.",
      "Contra la compu en dificultad alta, el arquero aprende a dónde pateás más seguido.",
    ],
    faq: [
      { q: "¿Qué pasa si no elijo a tiempo?", a: "Hay un reloj por turno. Si se acaba, el juego elige por vos." },
      { q: "¿Se puede jugar solo?", a: "Sí, contra la compu, con tres dificultades." },
    ],
  },
  carrera: {
    title: "Modo Carrera",
    intro: "Creás un jugador y vivís su carrera: clubes, títulos, decisiones y, con suerte, la Selección.",
    steps: [
      "Creá tu jugador en pocos pasos, con su perfil y su punto de partida.",
      "Jugás temporadas con partidos, ligas, copas y torneos internacionales.",
      "En el camino tomás decisiones: pases, ofertas y eventos que cambian tu historia.",
      "Al final de la carrera se arma un recorrido con tus títulos y logros.",
    ],
    tips: [
      "Hay un modo Express, más corto, y uno Completo, para jugar cada detalle.",
      "Los penales se patean con tu puntería: fijate en las pistas sobre el arquero, que son probabilidades y no certezas.",
    ],
    faq: [
      { q: "¿Se guarda mi carrera?", a: "Sí, se guarda en tu dispositivo. Si iniciás sesión, también se sincroniza con tu cuenta." },
    ],
  },
  "modo-dt": {
    title: "Modo DT",
    intro: "Dirigí un club con su plantel real: táctica, cambios, títulos y juveniles.",
    steps: [
      "Elegí un club y recibí su plantel.",
      "Armá la formación, definí la táctica y hacé los cambios durante los partidos.",
      "Gestioná el mercado, los contratos y a los juveniles.",
      "Peleá por títulos y por llegar a dirigir una selección.",
    ],
    tips: [
      "Hay un modo Express y uno Completo: elegí según cuánto tiempo tengas.",
    ],
    faq: [
      { q: "¿Se guarda mi progreso?", a: "Sí, se guarda en tu dispositivo, y se sincroniza si iniciás sesión." },
    ],
  },
};

export interface Article {
  slug: string;
  title: string;
  description: string;
  readMin: number;
  sections: { h: string; p: string[] }[];
}

export const ARTICLES: Article[] = [
  {
    slug: "como-jugar",
    title: "Cómo jugar a Fútbol de Primera: guía completa",
    description: "Todo lo que necesitás para empezar: los retos del día, los duelos 1 vs 1, el modo Carrera, el álbum y las ligas con amigos.",
    readMin: 4,
    sections: [
      {
        h: "Qué es Fútbol de Primera",
        p: [
          "Fútbol de Primera es un sitio de juegos de fútbol que funciona en el navegador, gratis y sin descargar nada. La idea es simple: todos los días hay retos nuevos, iguales para todos, y vos competís contra tu propia memoria y contra tus amigos.",
          "Es un proyecto independiente, hecho por y para hinchas. No tiene relación con ningún club, liga ni federación.",
        ],
      },
      {
        h: "Los retos del día",
        p: [
          "En la portada encontrás los retos diarios. Hay de adivinar al jugador o al técnico a partir de pistas, de reconocer una carrera por los clubes que pasó, de completar un once con consignas, de ordenar diez jugadores en una pirámide o de decidir si un dato vale más o menos que otro.",
          "Cada reto tiene su propia guía debajo del juego, con las reglas y consejos. Los retos cambian todos los días a la misma hora y en la portada ves la cuenta regresiva hasta el próximo.",
          "Si un día te lo perdés, podés recuperarlo en el Archivo. Esos retos suman media reputación y no cuentan para la liga semanal, pero sirven para practicar.",
        ],
      },
      {
        h: "Los duelos 1 vs 1",
        p: [
          "Hay cuatro juegos para dos personas: Tateti futbolero, ¿Quién arma el mejor 11?, Mentiroso y Penales. Podés desafiar a un amigo mandándole un link, y jugar cada uno desde su celular. Si no tenés con quién, podés jugar contra la compu en tres niveles de dificultad.",
        ],
      },
      {
        h: "Carrera, Modo DT y álbum",
        p: [
          "En el Modo Carrera creás un jugador y vivís su recorrido: clubes, títulos, decisiones y la posibilidad de llegar a la Selección. El Modo DT es lo mismo, pero desde el banco: táctica, cambios, mercado y juveniles.",
          "Jugando los retos del día ganás figuritas para el álbum. Tenés un perfil con tu nombre, tu club y tus logros, y podés armar ligas semanales con amigos para comparar quién suma más puntos.",
        ],
      },
      {
        h: "Instalarlo en el celular",
        p: [
          "Fútbol de Primera se puede instalar como aplicación desde el navegador, sin pasar por una tienda. En la portada hay un aviso con los pasos. Así se abre con un toque, desde la pantalla de inicio.",
        ],
      },
    ],
  },
  {
    slug: "trucos-adivinar-jugador",
    title: "Cómo adivinar al jugador del día en menos intentos",
    description: "Una estrategia práctica para el reto diario de Adiviná el jugador: qué probar primero, cómo leer las pistas y cuándo arriesgar.",
    readMin: 4,
    sections: [
      {
        h: "El primer intento es de exploración",
        p: [
          "El primer nombre que escribís no es para ganar, es para obtener información. Lo que conviene es elegir a un jugador muy conocido, de una liga grande y de una posición común. Con una sola jugada podés descartar o confirmar liga, país, posición, y tener una idea aproximada de la edad.",
          "Evitá empezar con alguien muy particular, como un arquero veterano de una liga chica: si acertás una casilla verde, te dice poco; si fallás, no descartás casi nada.",
        ],
      },
      {
        h: "Cómo leer los colores",
        p: [
          "El verde indica que el dato coincide. El amarillo significa que estás cerca (por ejemplo, un dato parecido o relacionado). El gris, que no coincide. En edad y dorsal también aparece una flecha: te dice si el jugador escondido tiene un número mayor o menor.",
          "Las flechas son una búsqueda binaria disfrazada: si probás con un dorsal 10 y la flecha apunta hacia arriba, el objetivo usa un número más alto. Con dos o tres intentos bien elegidos podés acotar mucho el rango.",
        ],
      },
      {
        h: "Armá el perfil, no adivines nombres",
        p: [
          "Después del primer o segundo intento, escribí en tu cabeza el perfil: 'delantero, de la Premier, mayor a 30 años, de Sudamérica'. Recién entonces buscá nombres que encajen. Esto es mucho más eficaz que tirar nombres al azar.",
          "Si dos jugadores que probaste comparten un mismo club en verde, concentrate ahí: pensá en quiénes más jugaron en ese equipo.",
        ],
      },
      {
        h: "Cuándo arriesgar",
        p: [
          "Si te quedan pocos intentos y tenés dos candidatos posibles, elegí el que cumpla más datos conocidos. Si todavía te queda margen, conviene usar un intento más para separar a los candidatos con un tercer jugador que sirva de 'filtro'.",
          "Y recordá que los niveles de dificultad cambian los intentos disponibles: a mayor dificultad, mayor premio en puntos.",
        ],
      },
    ],
  },
  {
    slug: "palabra-crack-estrategia",
    title: "Palabra Crack: cómo elegir tu primera palabra y ganar",
    description: "Consejos para el Wordle de fútbol: qué letras probar primero, cómo usar las grises y cuándo pedir la pista.",
    readMin: 3,
    sections: [
      {
        h: "La primera palabra",
        p: [
          "En Palabra Crack hay que adivinar un apellido de fútbol. Al igual que en otros juegos de palabras, la primera jugada sirve para descubrir letras. En castellano las vocales A, E y O, y consonantes como R, S, N y L, son muy frecuentes, así que un apellido con varias de ellas te da mucha información.",
          "Pensá en apellidos de la longitud que indican las casillas y que mezclen vocales y consonantes comunes. Evitá los que repiten letras al principio: desperdician casillas.",
        ],
      },
      {
        h: "Aprovechar las letras grises",
        p: [
          "Las letras grises no están en la palabra. Eso descarta muchos apellidos y es tan útil como un acierto. Anotá mentalmente las que ya probaste para no repetirlas en el siguiente intento.",
          "Las amarillas están, pero en otro lugar. Probá moverlas a una posición distinta en cada intento: así se llega más rápido a la solución.",
        ],
      },
      {
        h: "La pista",
        p: [
          "Después del tercer error se habilita una pista con país, puesto y época. Puede ser la diferencia entre ganar y perder: si tenés dos o tres letras y no se te ocurre nada, conviene pedirla antes de quedarte sin intentos.",
        ],
      },
    ],
  },
  {
    slug: "penales-como-ganar",
    title: "Penales 1 vs 1: cómo ganar la tanda",
    description: "Estrategia para el juego de penales online: cómo elegir el lado, cómo frenar la barra de potencia y cómo no volverte predecible.",
    readMin: 4,
    sections: [
      {
        h: "Cómo funciona",
        p: [
          "En Penales 1 vs 1 dos jugadores se turnan para patear y atajar. El que ataja elige un lado (izquierda, centro o derecha) sin que el otro lo vea. Luego el que patea toca una zona del arco y frena una barra de potencia. Si el arquero adivinó el lado, puede atajarla; si no, es gol, salvo que la pelota se vaya afuera.",
          "Son cinco penales por jugador y, si empatan, sigue la muerte súbita.",
        ],
      },
      {
        h: "Si pateás: potencia y ángulo",
        p: [
          "La barra de potencia tiene una zona verde. Frenarla ahí te da el mejor equilibrio entre fuerza y precisión. Si te pasás de fuerza, la pelota puede irse afuera, y el riesgo es mayor en los ángulos, que son justo los lugares más difíciles para el arquero.",
          "Los rincones son más difíciles de atajar, pero también exigen más precisión. Un tiro al medio con buena potencia puede ser sorpresivo cuando el rival espera un ángulo.",
        ],
      },
      {
        h: "Si atajás: pensá como el otro",
        p: [
          "Atajar es un juego de adivinar. Fijate cómo viene pateando el rival: si repitió dos veces el mismo lado, probablemente cambie. La mayoría de las personas tiene un rincón preferido, y se nota en la segunda o tercera patada.",
          "Quedarte en el centro rara vez es la mejor idea, pero sirve como sorpresa cuando el rival ya te vio tirarte a los costados varias veces.",
        ],
      },
      {
        h: "No seas predecible",
        p: [
          "El mayor error en cualquier tanda es repetir patrones. Alterná lados y alterná potencias. Contra la compu en dificultad alta, el arquero aprende hacia dónde pateás más seguido, así que repetirse tiene un costo.",
        ],
      },
    ],
  },
  {
    slug: "tateti-futbolero-estrategia",
    title: "Tateti futbolero: cómo ganar sin quedarte sin jugadores",
    description: "Estrategia para el tateti con jugadores de fútbol: cómo elegir casilleros, cuándo bloquear y cómo administrar tus nombres.",
    readMin: 3,
    sections: [
      {
        h: "El juego en una línea",
        p: [
          "Cada casillero del tablero cruza dos condiciones, por ejemplo un club y un país. Para marcarlo tenés que nombrar a un jugador que cumpla ambas. Si acertás, el casillero es tuyo; si fallás, perdés el turno. Gana quien hace tres en línea.",
        ],
      },
      {
        h: "Administrá tus nombres",
        p: [
          "Los jugadores no se pueden repetir, así que cada nombre que uses ya no está disponible para ninguno de los dos. Conviene guardar los jugadores más famosos y versátiles, que sirven para varios casilleros, para los casilleros difíciles.",
          "Si ves que un casillero es muy fácil para los dos, tomalo rápido: si no, el rival se lo lleva.",
        ],
      },
      {
        h: "Bloquear vale tanto como atacar",
        p: [
          "Como en el tateti de siempre, el centro y las esquinas valen más. Si el rival tiene dos en línea, tenés que ocupar el tercer casillero aunque tengas que usar un nombre que preferías reservar.",
          "Cuidado con el reloj: el tiempo por turno es limitado, así que es mejor tener una lista de candidatos pensada de antemano.",
        ],
      },
    ],
  },
  {
    slug: "mentiroso-futbolero-estrategia",
    title: "Mentiroso futbolero: cuándo apostar y cuándo desconfiar",
    description: "Cómo jugar al Mentiroso de fútbol: leer al rival, calcular tu apuesta y decidir cuándo cantar mentiroso.",
    readMin: 3,
    sections: [
      {
        h: "Las reglas básicas",
        p: [
          "Sale una consigna, por ejemplo 'argentinos que jugaron en el Real Madrid'. Por turnos, cada jugador apuesta cuántos nombres puede decir. Si el otro no te cree, canta 'mentiroso': tenés que nombrarlos de a uno, con un tiempo por nombre. Si llegás, ganás la ronda; si no, la gana él.",
        ],
      },
      {
        h: "Apostá según lo que realmente sabés",
        p: [
          "Antes de apostar, pensá en tu lista real. Si podés nombrar cinco sin esfuerzo, apostar cinco es seguro; apostar siete es un farol. Un farol tiene sentido cuando el rival conoce poco del tema, pero es riesgoso cuando sabe tanto como vos.",
        ],
      },
      {
        h: "Leé al rival",
        p: [
          "Si el rival sube la apuesta de a poco, probablemente tenga un respaldo. Si de pronto salta varios números, puede ser un farol, especialmente en consignas donde vos mismo sabés que hay pocos nombres posibles.",
          "Tené en cuenta el tiempo: nombrar bajo presión es más difícil que pensar tranquilo. Si una consigna es amplia pero con nombres poco obvios, desconfiá de las apuestas altas.",
        ],
      },
    ],
  },
  {
    slug: "mas-o-menos-piramide-anios",
    title: "Más o Menos, Pirámide y ¿En qué año?: cómo afinar tu intuición",
    description: "Consejos para los retos de estimación: comparar valores, ordenar rankings y ubicar momentos en el tiempo.",
    readMin: 4,
    sections: [
      {
        h: "Más o Menos: la regla de la diferencia",
        p: [
          "Cuando la diferencia entre los dos datos es grande, confiá en tu primera impresión: casi siempre es correcta. Cuando es chica, pensá en lo que influye en el dato: la época, la liga, la posición o la fama del jugador. Los valores de mercado, por ejemplo, subieron mucho con los años, y comparar un crack de hace veinte años con uno actual puede engañar.",
        ],
      },
      {
        h: "Pirámide: ubicá los extremos primero",
        p: [
          "Para ordenar diez jugadores del 1 al 10, empezá por los dos extremos: quién seguro es el primero y quién seguro es el último. El medio es lo que cuesta, y se acomoda mejor cuando ya tenés los extremos fijos. Como podés mover y cambiar las veces que quieras antes de confirmar, usá esa libertad para probar.",
        ],
      },
      {
        h: "¿En qué año?: pensá por eras",
        p: [
          "En lugar de intentar recordar el año exacto, ubicá el momento por referencias: un Mundial, la carrera de un jugador conocido o un cambio de formato en un torneo. Alcanza con acercarte: el puntaje premia la cercanía y no solo el acierto exacto.",
        ],
      },
    ],
  },
  {
    slug: "datos-y-fuentes",
    title: "De dónde sacamos los datos, las fotos y los escudos",
    description: "Cómo se arman las fichas de jugadores y clubes de Fútbol de Primera, de qué fuentes salen y cómo avisarnos de un error.",
    readMin: 3,
    sections: [
      {
        h: "Información pública, revisada",
        p: [
          "Las trayectorias, los planteles y las estadísticas de Fútbol de Primera salen de información pública. Verificamos los datos contra bases abiertas como Wikidata y los actualizamos de manera periódica. Aun así, puede haber errores o datos desactualizados, sobre todo en carreras largas o en cambios recientes de club.",
        ],
      },
      {
        h: "Las fotos",
        p: [
          "Las fotos de jugadores se toman de Wikimedia Commons, con licencias abiertas que exigen dar crédito a sus autores. Por eso, cuando mostramos una foto, también mostramos su autor y su licencia, y no los ocultamos.",
        ],
      },
      {
        h: "Escudos y trofeos",
        p: [
          "Los escudos pertenecen a sus clubes y se muestran solo para identificarlos. Los trofeos y premios son ilustraciones propias, dibujadas a partir de su forma real y sin logos oficiales. Si sos titular de una marca o una imagen y querés que la retiremos, escribinos desde la página de Contacto.",
        ],
      },
      {
        h: "Cómo avisar de un error",
        p: [
          "Si encontrás un dato equivocado, avisanos desde Contacto indicando el juego, el jugador o club y cuál es el dato correcto. Cuando lo confirmamos, lo corregimos.",
        ],
      },
    ],
  },
];

export const articleBySlug = (s: string) => ARTICLES.find((a) => a.slug === s);
