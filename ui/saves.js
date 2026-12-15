// Mehrere Spielstände (ab 0.27.0). DOM-frei, damit es sich ohne Browser testen lässt.
// Jeder Spielstand liegt in IndexedDB („saves“, Schlüssel slot). Der frühere einzelne
// Spielstand hieß slot 'current' und wird unverändert als einer von vielen weitergeführt.

/** Neue, eindeutige Kennung für einen Spielstand. */
export function newSlotId(now = Date.now(), rnd = Math.random) {
  return `g${now.toString(36)}${Math.floor(rnd() * 1296).toString(36).padStart(2, '0')}`;
}

/** Datum kurz auf Deutsch: „15.12. 18:05“. */
export function shortDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}. ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Vorschlag für den Namen einer neuen Partie: Erzfeind und Startzeit. */
export function defaultName(bossName, iso = new Date().toISOString()) {
  return [bossName, shortDate(iso)].filter(Boolean).join(' · ');
}

/** Name zum Anzeigen; alte Spielstände ohne Namen bekommen einen aus Erzfeind und Datum. */
export function displayName(rec, bossName) {
  const n = (rec.name || '').trim();
  return n || defaultName(bossName, rec.startedAt || rec.savedAt);
}

/** Bereinigt einen eingegebenen Namen (leer → null = Vorschlag verwenden). */
export function cleanName(raw) {
  const n = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return n || null;
}

/** Spielstände, zuletzt gespeicherter zuerst. */
export function sortSaves(list) {
  return [...(list || [])].filter((r) => r && r.state).sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
}
