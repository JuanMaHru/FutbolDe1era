import countriesExtra from "../../data/countries-extra.json" with { type: "json" };
export type Confederation = "CONMEBOL" | "UEFA" | "CONCACAF" | "CAF" | "AFC";

export const COUNTRIES: Record<string, { name: string; flag: string; confed: Confederation }> = {
  ARG: { name: "Argentina", flag: "🇦🇷", confed: "CONMEBOL" },
  URU: { name: "Uruguay", flag: "🇺🇾", confed: "CONMEBOL" },
  BRA: { name: "Brasil", flag: "🇧🇷", confed: "CONMEBOL" },
  COL: { name: "Colombia", flag: "🇨🇴", confed: "CONMEBOL" },
  CHI: { name: "Chile", flag: "🇨🇱", confed: "CONMEBOL" },
  PAR: { name: "Paraguay", flag: "🇵🇾", confed: "CONMEBOL" },
  ECU: { name: "Ecuador", flag: "🇪🇨", confed: "CONMEBOL" },
  FRA: { name: "Francia", flag: "🇫🇷", confed: "UEFA" },
  ESP: { name: "España", flag: "🇪🇸", confed: "UEFA" },
  ITA: { name: "Italia", flag: "🇮🇹", confed: "UEFA" },
  GER: { name: "Alemania", flag: "🇩🇪", confed: "UEFA" },
  POR: { name: "Portugal", flag: "🇵🇹", confed: "UEFA" },
  NED: { name: "Países Bajos", flag: "🇳🇱", confed: "UEFA" },
  BEL: { name: "Bélgica", flag: "🇧🇪", confed: "UEFA" },
  NOR: { name: "Noruega", flag: "🇳🇴", confed: "UEFA" },
  EGY: { name: "Egipto", flag: "🇪🇬", confed: "CAF" },
  CRO: { name: "Croacia", flag: "🇭🇷", confed: "UEFA" },
  ALG: { name: "Argelia", flag: "🇩🇿", confed: "CAF" },
  AUT: { name: "Austria", flag: "🇦🇹", confed: "UEFA" },
  BIH: { name: "Bosnia", flag: "🇧🇦", confed: "UEFA" },
  CAN: { name: "Canadá", flag: "🇨🇦", confed: "CONCACAF" },
  CIV: { name: "Costa de Marfil", flag: "🇨🇮", confed: "CAF" },
  CMR: { name: "Camerún", flag: "🇨🇲", confed: "CAF" },
  CZE: { name: "Chequia", flag: "🇨🇿", confed: "UEFA" },
  DEN: { name: "Dinamarca", flag: "🇩🇰", confed: "UEFA" },
  ENG: { name: "Inglaterra", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", confed: "UEFA" },
  GAB: { name: "Gabón", flag: "🇬🇦", confed: "CAF" },
  GEO: { name: "Georgia", flag: "🇬🇪", confed: "UEFA" },
  GHA: { name: "Ghana", flag: "🇬🇭", confed: "CAF" },
  GRE: { name: "Grecia", flag: "🇬🇷", confed: "UEFA" },
  GUI: { name: "Guinea", flag: "🇬🇳", confed: "CAF" },
  HUN: { name: "Hungría", flag: "🇭🇺", confed: "UEFA" },
  JPN: { name: "Japón", flag: "🇯🇵", confed: "AFC" },
  KOR: { name: "Corea del Sur", flag: "🇰🇷", confed: "AFC" },
  MAR: { name: "Marruecos", flag: "🇲🇦", confed: "CAF" },
  MEX: { name: "México", flag: "🇲🇽", confed: "CONCACAF" },
  NGA: { name: "Nigeria", flag: "🇳🇬", confed: "CAF" },
  NZL: { name: "Nueva Zelanda", flag: "🇳🇿", confed: "AFC" },
  PER: { name: "Perú", flag: "🇵🇪", confed: "CONMEBOL" },
  BOL: { name: "Bolivia", flag: "🇧🇴", confed: "CONMEBOL" },
  VEN: { name: "Venezuela", flag: "🇻🇪", confed: "CONMEBOL" },
  POL: { name: "Polonia", flag: "🇵🇱", confed: "UEFA" },
  ROU: { name: "Rumania", flag: "🇷🇴", confed: "UEFA" },
  SCO: { name: "Escocia", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", confed: "UEFA" },
  SEN: { name: "Senegal", flag: "🇸🇳", confed: "CAF" },
  SRB: { name: "Serbia", flag: "🇷🇸", confed: "UEFA" },
  SUI: { name: "Suiza", flag: "🇨🇭", confed: "UEFA" },
  SVN: { name: "Eslovenia", flag: "🇸🇮", confed: "UEFA" },
  SWE: { name: "Suecia", flag: "🇸🇪", confed: "UEFA" },
  TUR: { name: "Turquía", flag: "🇹🇷", confed: "UEFA" },
  UKR: { name: "Ucrania", flag: "🇺🇦", confed: "UEFA" },
  USA: { name: "Estados Unidos", flag: "🇺🇸", confed: "CONCACAF" },
};

// Países de la base ampliada (generados por tools/expand_build.py).
for (const [code, c] of Object.entries(countriesExtra as Record<string, { name: string; flag: string; confed: Confederation }>)) {
  if (!COUNTRIES[code]) COUNTRIES[code] = c;
}

export type Region = "Sudamérica" | "Europa" | "Norteamérica" | "Asia" | "Selecciones";

export const LEAGUES: Record<string, { region: Region; short: string }> = {
  "Liga Profesional": { region: "Sudamérica", short: "LPF" },
  "Brasileirão": { region: "Sudamérica", short: "Brasileirão" },
  "Primera Chile": { region: "Sudamérica", short: "Chile" },
  "Liga Colombiana": { region: "Sudamérica", short: "Colombia" },
  "Eredivisie": { region: "Europa", short: "Eredivisie" },
  "Süper Lig": { region: "Europa", short: "Turquía" },
  "Premier League": { region: "Europa", short: "Premier" },
  "LaLiga": { region: "Europa", short: "LaLiga" },
  "Serie A": { region: "Europa", short: "Serie A" },
  "Bundesliga": { region: "Europa", short: "Bundesliga" },
  "Ligue 1": { region: "Europa", short: "Ligue 1" },
  "Primeira Liga": { region: "Europa", short: "Portugal" },
  "MLS": { region: "Norteamérica", short: "MLS" },
  "Liga MX": { region: "Norteamérica", short: "Liga MX" },
  "Saudi Pro League": { region: "Asia", short: "Arabia" },
  "Liga de Catar": { region: "Asia", short: "Catar" },
  "Liga Uruguaya": { region: "Sudamérica", short: "Uruguay" },
  "Liga Belga": { region: "Europa", short: "Bélgica" },
  "Liga Rusa": { region: "Europa", short: "Rusia" },
  "Selecciones": { region: "Selecciones", short: "Nacional" },
};

export type Line = "ARQ" | "DEF" | "MED" | "DEL" | "NJ";

export const LINE_LABEL: Record<Line, string> = { ARQ: "Arquero", DEF: "Defensa", MED: "Medio", DEL: "Ataque", NJ: "No jugó" };

export const POSITIONS: Record<string, { label: string; line: Line }> = {
  ARQ: { label: "Arquero", line: "ARQ" },
  DFC: { label: "Central", line: "DEF" },
  LAT: { label: "Lateral", line: "DEF" },
  MC: { label: "Volante", line: "MED" },
  MCO: { label: "Enganche", line: "MED" },
  EXT: { label: "Extremo", line: "DEL" },
  DC: { label: "Centrodelantero", line: "DEL" },
  NJ: { label: "No jugó", line: "NJ" },
};
