/**
 * Historias de fútbol para los videos con escenas 3D (/historia?s=<id>). Cada "beat" es una frase de la voz con su escena.
 * Solo hechos comprobables; lo que no se puede asegurar se dice como "se cuenta" o se deja afuera.
 */
export type SceneKind = "trophy" | "ship" | "stadium" | "penalty" | "pitch" | "dog" | "bed" | "city" | "ball";
export interface Beat { say: string; big?: string; sub?: string; k: SceneKind; v?: string }
export interface Story { id: string; title: string; hook: string; tags: string; beats: Beat[]; ask: string }

export const STORIES: Story[] = [
  {
    id: "pickles", title: "El perro que encontró la Copa del Mundo", hook: "Robaron la Copa del Mundo",
    tags: "#historiasdefutbol #mundial1966 #curiosidadesdefutbol #futbol #sabiasque",
    ask: "¿Conocías esta historia?",
    beats: [
      { say: "Inglaterra, 1966. Faltaban cuatro meses para el Mundial.", big: "1966", k: "trophy", v: "spin" },
      { say: "Y alguien robó la Copa del Mundo mientras estaba exhibida en Londres.", big: "¡Robada!", k: "trophy", v: "vanish" },
      { say: "Los ladrones pidieron plata de rescate y la policía no tenía ni una pista.", big: "Sin pistas", k: "trophy", v: "empty" },
      { say: "Una semana después, un perro llamado Pickles empezó a olfatear algo debajo de un arbusto.", big: "Pickles", k: "dog", v: "sniff" },
      { say: "Era la copa, envuelta en papel de diario. Pickles se hizo famoso en todo el país.", big: "¡La encontró!", k: "dog", v: "found" },
      { say: "Esa copa se la quedó Brasil en 1970. La robaron en 1983 y nunca más apareció.", big: "Nunca más", k: "trophy", v: "vanish" },
    ],
  },
  {
    id: "dospelotas", title: "La final del Mundial con dos pelotas", hook: "Dos pelotas en una final",
    tags: "#historiasdefutbol #mundial1930 #curiosidadesdefutbol #futbol #sabiasque",
    ask: "¿Lo sabías?",
    beats: [
      { say: "1930, final del primer Mundial de la historia. Uruguay contra Argentina.", big: "1930", k: "stadium" },
      { say: "Había un problema: los dos equipos querían jugar con su propia pelota.", big: "¿Cuál usamos?", k: "pitch", v: "balls" },
      { say: "Se resolvió así: el primer tiempo con la pelota argentina, y el segundo con la uruguaya.", big: "Una por tiempo", k: "pitch", v: "balls" },
      { say: "Con la argentina, Argentina ganaba 2 a 1 al descanso.", big: "ARG 2 - 1 URU", sub: "Primer tiempo", k: "ball", v: "light" },
      { say: "Con la uruguaya, Uruguay hizo tres goles y dio vuelta el partido.", big: "URU 4 - 2 ARG", sub: "Final", k: "ball", v: "dark" },
    ],
  },
  {
    id: "debajocama", title: "La Copa del Mundo escondida debajo de una cama", hook: "La copa debajo de la cama",
    tags: "#historiasdefutbol #mundial #curiosidadesdefutbol #futbol #sabiasque",
    ask: "¿La conocías?",
    beats: [
      { say: "1943. Italia está en plena guerra mundial.", big: "1943", k: "city" },
      { say: "Ottorino Barassi, dirigente del fútbol italiano, guardaba en Roma la Copa del Mundo.", big: "Roma", k: "trophy", v: "spin" },
      { say: "Se cuenta que tenía miedo de que se la llevaran durante la guerra.", big: "¿Y ahora?", k: "city" },
      { say: "Entonces la escondió en una caja de zapatos, debajo de su cama.", big: "Debajo de la cama", k: "bed" },
      { say: "La copa sobrevivió a la guerra, y en 1950 volvió a jugarse un Mundial.", big: "Salvada", k: "trophy", v: "spin" },
    ],
  },
  {
    id: "palermo", title: "Los tres penales de Palermo", hook: "Tres penales, ningún gol",
    tags: "#historiasdefutbol #palermo #copaamerica1999 #boca #futbolargentino #curiosidadesdefutbol",
    ask: "¿Te acordabas?",
    beats: [
      { say: "Copa América 1999. Argentina contra Colombia.", big: "1999", k: "stadium" },
      { say: "Argentina tuvo un penal. Lo pateó Martín Palermo y se lo atajaron.", big: "Penal 1", k: "penalty", v: "1" },
      { say: "Tuvo otro penal. Palermo lo pateó y se le fue por arriba del travesaño.", big: "Penal 2", k: "penalty", v: "2" },
      { say: "Y un tercer penal. Esta vez, la pelota pegó en el palo.", big: "Penal 3", k: "penalty", v: "3" },
      { say: "Tres penales en el mismo partido y ningún gol. Argentina perdió 3 a 0.", big: "0 de 3", k: "penalty", v: "3" },
      { say: "Pero Palermo no se rindió: años después fue el máximo goleador de la historia de Boca.", big: "Ídolo de Boca", k: "ball", v: "gold" },
    ],
  },
];
