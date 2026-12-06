// Bereinigt SVG-Text aus Paketen, bevor er direkt ins Dokument eingefügt wird.
// Pakete können importiert werden; ein SVG darf daher keine Skripte, Ereignis-Attribute
// oder Verweise nach außen enthalten. Läuft im Browser und in Node (ohne DOM).

const cache = new Map();

export function safeSvg(svg) {
  if (typeof svg !== 'string' || !svg) return '';
  if (cache.has(svg)) return cache.get(svg);
  let s = svg;
  // Ganze Elemente, die Code oder fremde Inhalte tragen können.
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style)\b[\s\S]*?<\/\1\s*>/gi, '');
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style)\b[^>]*\/?>/gi, '');
  // Ereignis-Attribute (onload, onclick, …).
  s = s.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Verweise nur innerhalb des SVG (#id) erlaubt.
  s = s.replace(/\s+(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*'|(?![#"'])[^\s>]+)/gi, '');
  // url(...) nur auf interne IDs.
  s = s.replace(/url\(\s*(?!['"]?#)[^)]*\)/gi, 'none');
  s = s.replace(/javascript:/gi, '');
  cache.set(svg, s);
  return s;
}
