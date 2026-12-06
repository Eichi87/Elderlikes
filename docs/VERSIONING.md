# Versionierung

Elderlikes versioniert vier Dinge getrennt, damit App, Pakete und Spielstände unabhängig voneinander weiterentwickelt werden können.

| Was | Wo | Schema | Zweck |
|---|---|---|---|
| App/Engine | `package.json` → `version`, `engine/version.js` → `ENGINE_VERSION` | SemVer `MAJOR.MINOR.PATCH` | Stand der Software, Git-Tags, Changelog |
| Paketformat | `engine/version.js` → `PACK_FORMAT`, `pack.json` → `packFormat` | Ganzzahl | Kompatibilität zwischen Engine und Paketen |
| Paketinhalt | `pack.json` → `version` | SemVer | Stand eines einzelnen Pakets |
| Spielstand | `engine/version.js` → `SAVE_FORMAT` | Ganzzahl | Lesbarkeit gespeicherter Partien |
| Offline-Cache | `sw.js` → `CACHE_VERSION` | `elderlikes-<App-Version>` | Damit Updates auf dem Gerät ankommen |

## Regeln

- **App-Version (SemVer):**
  - PATCH: Fehlerbehebungen ohne Regel- oder Formatänderung.
  - MINOR: neue Funktionen, neue Effekt- oder Fähigkeitstypen, die alte Pakete nicht brechen.
  - MAJOR: Regeländerungen mit Auswirkungen auf bestehende Partien oder ein neues Paketformat.
  - Vor 1.0.0 gilt: MINOR darf brechen, wird aber im Changelog markiert.
- **Paketformat:** Wird erhöht, wenn ein altes Paket mit der neuen Engine nicht mehr korrekt funktioniert. Die Engine lädt nur Pakete mit passendem `packFormat`. `minEngine` in `pack.json` ist optional und nennt die kleinste App-Version, die das Paket braucht.
- **Paketversion:** Jedes Paket zählt selbst hoch (PATCH: Tippfehler, MINOR: neue Karten, MAJOR: geänderte Werte bestehender Karten). Spielstände merken sich die Paketversion; beim Fortsetzen mit einer anderen Paketversion erscheint ein Hinweis.
- **Spielstandformat:** Wird erhöht, wenn sich der gespeicherte Zustand inkompatibel ändert. Ältere Spielstände werden dann migriert oder mit Hinweis verworfen.
- **Cache-Version:** Wird automatisch aus der App-Version gebildet. `tools/check-version.mjs` (läuft in den Tests) prüft, dass `package.json`, `engine/version.js`, `sw.js` und `CHANGELOG.md` zusammenpassen.

## Ablauf für ein Release

1. Änderungen unter „Unveröffentlicht“ im `CHANGELOG.md` sammeln.
2. Version in `package.json`, `engine/version.js` und `sw.js` anheben, Changelog-Abschnitt mit Datum anlegen.
3. `npm test` ausführen (prüft auch die Versionskonsistenz).
4. Nach Freigabe auf `main` mergen. GitHub Pages wird automatisch aktualisiert.
5. Der Workflow `.github/workflows/release.yml` legt danach automatisch den Git-Tag `vX.Y.Z` und ein GitHub-Release mit dem Changelog-Abschnitt an. Der Tag zeigt auf den Commit auf `main`, der die Version eingeführt hat. Gibt es den Tag schon, passiert nichts. Manuell auslösbar unter „Actions → Release → Run workflow“.
