# Änderungsprotokoll

Alle nennenswerten Änderungen an diesem Projekt. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [Semantic Versioning](https://semver.org/lang/de/). Details zur Versionierung: [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unveröffentlicht]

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
