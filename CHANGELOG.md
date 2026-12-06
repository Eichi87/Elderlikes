# Änderungsprotokoll

Alle nennenswerten Änderungen an diesem Projekt. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [Semantic Versioning](https://semver.org/lang/de/). Details zur Versionierung: [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unveröffentlicht]

### Hinzugefügt
- GitHub-Action `release.yml`: legt bei jedem Push auf `main` automatisch Git-Tag und GitHub-Release zur Version in `package.json` an, falls noch nicht vorhanden (holt beim ersten Lauf `v0.2.0` nach).

## [0.2.0] – 2026-12-06

Spielgefühl der Oberfläche: besser lesbar, mit Animationen und Klängen. Alles setting-neutral, gilt für jedes Paket.

### Hinzugefügt
- Soundeffekte, selbst erzeugt mit der Web Audio API (keine Audiodateien nötig): Würfeln, Würfel wählen, Aufgabe gelöst, Abenteuer bestanden/gescheitert, Monster, Verhängnis, Siegel, Mitternacht, Ereignis, Gewinn/Verlust von Werten, Gefahr, Erwachen, Zugwechsel, Sieg, Niederlage.
- Ton-Schalter in der Kopfleiste und im Startbildschirm; die Einstellung wird auf dem Gerät gespeichert.
- Pakete können Klänge über die optionale Datei `sounds.json` ersetzen: eigene Audiodatei unter `sounds/`, ein anderer eingebauter Klang oder stumm. Neues Schema `schemas/sounds.schema.json`; Import-ZIPs übernehmen die genannten Audiodateien (max. 2 MB je Datei). Das Paketformat bleibt 1.
- Animationen: Würfel rollen gestaffelt ein und zeigen dabei wechselnde Seiten; gelöste Aufgaben leuchten auf; großes Zwischenbild „Geschafft!“/„Gescheitert“ nach einem Versuch; schwebende Änderungen (+1/−2) an Werten der Figuren, Verhängnis und Siegeln; kurzes Wackeln bei schweren Ereignissen; Fenster und Endbildschirm erscheinen weich. Bei „Bewegung reduzieren“ im System entfallen die Animationen.
- Testpaket 1.1.0: eigener Glockenklang für Siegel (selbst erzeugt), Mitternacht nutzt einen anderen eingebauten Klang, Tippgeräusch stumm.

### Geändert
- Lesbarkeit: größere Würfel mit deutlicher Auswahl (Haken, Rahmen), größere Symbole und Zahlen in Aufgaben, Aufgaben zeigen nach dem Wurf farbig, ob sie mit den aktuellen Würfeln lösbar sind; Belohnung/Strafe farblich getrennt; Kennzeichen für Portal und Reihenfolge.
- Figurenleiste mit Balken für Ausdauer und Seele, niedrige Werte blinken; Kopfleiste mit Balken für Verhängnis und Siegel, lange Begriffe werden nicht mehr abgeschnitten.
- Offline-Cache `elderlikes-0.2.0`; der Service Worker cacht auch `sounds.json` und Audiodateien eingebauter Pakete.

## [0.1.1] – 2026-12-06

Erstes Testfeedback umgesetzt.

### Hinzugefügt
- Rückmeldung bei wichtigen Ereignissen: Fenster „Was geschieht“ (neues Ereignis, Monster erscheint, Mitternacht, Figur verloren oder ausgeschieden, Erwachen, Portal, Schrecken) mit Stimmungstext und Folgen; kleinere Folgen (Belohnung, Verlust) als Leiste über dem Spielfeld. Verhängnis, Siegel und Uhr blinken bei Änderung; Vibration bei schweren Ereignissen (falls vom Gerät unterstützt).
- Endbildschirm für Sieg und Niederlage mit Auswertung (Runden, Siegel, Verhängnis, Abenteuer, Monster, verlorene Figuren, letzte Ereignisse) und „Nochmal spielen“ / „Neue Einstellungen“.
- Engine zählt Kennzahlen der Partie in `state.stats` (optional, alte Spielstände bleiben gültig).

### Geändert
- Automatische Würfelauswahl beim Lösen verwendet zuerst gesicherte Würfel (Fehlwurf-Sicherung, Zauber), dann frisch geworfene. Die Spiel-KI nutzt dieselbe Reihenfolge.

## [0.1.0] – 2026-12-06

Erste spielbare Version.

### Hinzugefügt
- Regelwerk in eigenen Worten (`docs/RULES.md`, Regelstand 1.0).
- Setting-neutrale Engine als Zustandsmaschine mit seedbarem Zufall, deklarativer Effekt-Sprache und einfacher Spiel-KI für Simulationen.
- Paketformat 1 mit JSON-Schemas, Validator, `tools/build-pack.mjs` und `tools/validate-pack.mjs`.
- Paket „Arkham“ (Lovecraft-Mythos, eigene Inhalte) und Testpaket „Die Feste am Nebelpass“.
- PWA-Oberfläche: Paketauswahl, 1 bis 4 Figuren im Hot-Seat, Würfelanimation, Speichern/Fortsetzen, Paket-Import als ZIP, Offline-Betrieb.
- Tests für Engine, Validator, ZIP-Import und Versionskonsistenz; Balancing-Simulation.
- GitHub-Actions: Tests bei jedem Push, Deployment auf GitHub Pages bei Push auf `main`.
