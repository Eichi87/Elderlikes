# Änderungsprotokoll

Alle nennenswerten Änderungen an diesem Projekt. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [Semantic Versioning](https://semver.org/lang/de/). Details zur Versionierung: [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unveröffentlicht]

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
