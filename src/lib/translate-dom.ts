"use client";
/**
 * Traductor de la interfaz: el sitio se escribe en español y, si elegís inglés o portugués,
 * los textos que se ven se reemplazan con el diccionario (src/i18n/dict.json) y los patrones
 * para frases con números o nombres (src/i18n/patterns.json). No toca datos ni partidas guardadas.
 */
type Lang = "es" | "en" | "pt";
type Dict = Record<string, [string, string]>;
type Pattern = [string, string, string];

let lang: Lang = "es";
let dict: Dict | null = null;
let patterns: { re: RegExp; en: string; pt: string }[] = [];
const original = new WeakMap<Node, string>();
const originalAttr = new WeakMap<Element, Record<string, string>>();
const ATTRS = ["placeholder", "title", "aria-label"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "NOSCRIPT"]);
let observer: MutationObserver | null = null;
let busy = false;

async function loadDict() {
  if (dict) return;
  const [d, p] = await Promise.all([import("@/i18n/dict.json"), import("@/i18n/patterns.json")]);
  dict = (d.default ?? d) as unknown as Dict;
  patterns = ((p.default ?? p) as unknown as Pattern[]).map(([re, en, pt]) => ({ re: new RegExp(`^${re}$`), en, pt }));
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
/** Traduce una frase (sin espacios de borde). Devuelve null si no hay traducción. */
export function translatePhrase(s: string, to: Lang = lang): string | null {
  if (to === "es" || !dict) return null;
  const k = norm(s);
  if (!k) return null;
  const hit = dict[k];
  if (hit) return hit[to === "en" ? 0 : 1] || null;
  for (const p of patterns) {
    const m = k.match(p.re);
    if (m) {
      // Los grupos también se traducen si son frases conocidas (p. ej. "fecha", "Arquero").
      return (to === "en" ? p.en : p.pt).replace(/\$(\d)/g, (_, i) => {
        const g = m[Number(i)] ?? "";
        return translatePhrase(g, to) ?? g;
      });
    }
  }
  return null;
}

function translateText(node: Text) {
  const cur = node.nodeValue ?? "";
  const prevOrig = original.get(node);
  // Si React cambió el texto, el nuevo original es el actual.
  const src = prevOrig !== undefined && node.nodeValue === (node as unknown as { _tr?: string })._tr ? prevOrig : cur;
  original.set(node, src);
  if (lang === "es") { if (cur !== src) node.nodeValue = src; return; }
  const t = translatePhrase(src);
  if (t === null) return;
  const lead = src.match(/^\s*/)![0], trail = src.match(/\s*$/)![0];
  const out = lead + t + trail;
  if (out !== cur) { node.nodeValue = out; (node as unknown as { _tr?: string })._tr = out; }
}

function translateAttrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v === null) continue;
    const store = originalAttr.get(el) ?? {};
    const tr = (el as unknown as { _trA?: Record<string, string> })._trA ?? {};
    const src = store[a] !== undefined && tr[a] === v ? store[a] : v;
    store[a] = src; originalAttr.set(el, store);
    const t = lang === "es" ? src : translatePhrase(src) ?? src;
    if (t !== v) { el.setAttribute(a, t); tr[a] = t; (el as unknown as { _trA?: Record<string, string> })._trA = tr; }
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) { translateText(root as Text); return; }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP.has(el.tagName) || el.closest("[data-notranslate]")) return;
  translateAttrs(el);
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && (SKIP.has((n as Element).tagName) || (n as Element).hasAttribute("data-notranslate")) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n: Node | null = tw.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n as Text); else translateAttrs(n as Element);
    n = tw.nextNode();
  }
}

let titleOrig = "";
let titleSet = "";
function translateTitle() {
  const cur = document.title;
  // Si el título cambió por la página (no por nosotros), ese es el nuevo original.
  if (cur !== titleSet) titleOrig = cur;
  const want = lang === "es" ? titleOrig : translatePhrase(titleOrig) ?? titleOrig;
  titleSet = want;
  if (want !== cur) document.title = want;
}

export async function applyLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l === "es" ? "es-AR" : l === "pt" ? "pt-BR" : "en";
  if (l !== "es") await loadDict();
  busy = true;
  walk(document.body);
  translateTitle();
  busy = false;
  if (!observer) {
    observer = new MutationObserver((muts) => {
      if (busy) return;
      busy = true;
      for (const m of muts) {
        if (m.type === "characterData") translateText(m.target as Text);
        else if (m.type === "attributes") translateAttrs(m.target as Element);
        else m.addedNodes.forEach((n) => walk(n));
      }
      busy = false;
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    new MutationObserver(() => { if (!busy) { busy = true; translateTitle(); busy = false; } }).observe(document.querySelector("title") ?? document.head, { childList: true, subtree: true, characterData: true });
  }
}
