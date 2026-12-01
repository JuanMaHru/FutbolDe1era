/**
 * Lee tablas de posiciones de un artículo de Wikipedia que usa {{#invoke:Sports table|main|...}}.
 * Devuelve cada tabla con su título (sección) y las filas ordenadas como en el artículo.
 */
export type WikiRow = { code: string; name: string; pj: number; g: number; e: number; p: number; gf: number; gc: number; pts: number; note?: string };
export type WikiTable = { title: string; rows: WikiRow[]; complete: boolean };

const num = (s?: string) => Number((s ?? "").replace(/[^\d-]/g, "")) || 0;

function displayName(raw: string): string {
  const m = raw.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  const n = m ? (m[2] ?? m[1]) : raw;
  return n.replace(/<[^>]+>/g, "").replace(/\{\{[^}]*\}\}/g, "").trim();
}

/** Cuerpo del invoke (cerrando llaves anidadas). */
function blocks(txt: string): { body: string; at: number }[] {
  const out: { body: string; at: number }[] = [];
  const re = /\{\{\s*#invoke:\s*Sports table\s*\|/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(txt))) {
    let depth = 0, i = m.index;
    for (; i < txt.length - 1; i++) {
      if (txt[i] === "{" && txt[i + 1] === "{") { depth++; i++; }
      else if (txt[i] === "}" && txt[i + 1] === "}") { depth--; i++; if (depth === 0) break; }
    }
    out.push({ body: txt.slice(m.index, i + 1), at: m.index });
  }
  return out;
}

export function parseSportsTables(raw: string): WikiTable[] {
  const txt = raw.replace(/<!--[\s\S]*?-->/g, "");
  const heads = [...txt.matchAll(/^(=+)\s*([^=\n]+?)\s*\1\s*$/gm)].map((h) => ({ at: h.index ?? 0, level: h[1].length, title: h[2].trim() }));
  return blocks(txt).flatMap(({ body, at }) => {
    const p: Record<string, string> = {};
    for (const [, k, v] of body.matchAll(/\|\s*([\w]+)\s*=\s*((?:\[\[[^\]]*\]\]|\{\{[^}]*\}\}|[^|}])*)/g)) p[k.trim()] = v.trim();
    const order = Object.keys(p).filter((k) => /^team\d+$/.test(k)).sort((a, b) => num(a) - num(b)).map((k) => p[k]).filter(Boolean);
    if (!order.length) return [];
    // Título: el parámetro section, si no, los encabezados que tiene arriba (ej. "Torneo Clausura · Zone A").
    let title = p.section ?? "";
    if (!title) {
      const above = heads.filter((h) => h.at < at);
      const chain: string[] = [];
      let lvl = 99;
      for (let i = above.length - 1; i >= 0 && chain.length < 3; i--) if (above[i].level < lvl) { chain.unshift(above[i].title); lvl = above[i].level; }
      title = chain.filter((t) => !/^(standings|group stage|table)$/i.test(t)).slice(-2).join(" · ");
    }
    const rows = order.map((code) => {
      const g = num(p[`win_${code}`]), e = num(p[`draw_${code}`]), l = num(p[`loss_${code}`]);
      return { code, name: displayName(p[`name_${code}`] ?? code), pj: g + e + l, g, e, p: l, gf: num(p[`gf_${code}`]), gc: num(p[`ga_${code}`]),
        pts: g * 3 + e + num(p[`adjust_points_${code}`]), ...(p[`adjust_points_${code}`] ? { note: `${num(p[`adjust_points_${code}`])} pts de sanción` } : {}) };
    });
    return [{ title, rows, complete: p.update === "complete" }];
  });
}
