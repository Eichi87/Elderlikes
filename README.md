# Elderlikes

Kooperatives Würfelspiel als installierbare Web-App (PWA) für Android und andere Browser. Funktioniert offline.

Elderlikes ist inspiriert vom Spielprinzip kooperativer Würfelspiele wie „Elder Sign“. Es ist kein offizielles Produkt und steht in keiner Verbindung zu dessen Verlag. Das Projekt enthält keine Texte, Karten oder Grafiken des Originals. Alle Inhalte sind neu geschrieben.

## Idee

- **Engine:** Die Spiellogik ist setting-neutral. Sie kennt nur abstrakte IDs für Würfelsymbole, Ressourcen und Effekte.
- **Setting-Pakete:** Welten sind austauschbare Datenpakete (JSON + CSS) und brauchen keinen Code.
- **Paket-Import:** Weitere Pakete lassen sich als ZIP-Datei in der App importieren.

## Dokumentation

- [Spielregeln](docs/RULES.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Paketformat](docs/PACKS.md)
- [Deployment, Installation und Paket-Import](docs/DEPLOYMENT.md)
- [Versionierung](docs/VERSIONING.md)

## Aufbau

| Verzeichnis | Inhalt |
|---|---|
| `engine/` | Spiellogik als Zustandsmaschine, ohne DOM |
| `ui/` | Darstellung, Eingaben, Sprachdateien für Menüs |
| `packs/<pack-id>/` | Eingebaute Setting-Pakete (`kingsport`, `sample-fantasy`, `sterne-sirenen`, `funken-fabelwesen`) |
| `schemas/` | JSON-Schemas für das Paketformat |
| `tools/` | Node-Werkzeuge, z. B. `build-pack` |
| `tests/` | Tests für Engine und Validator (`npm test`) |
| `docs/` | Regeln, Architektur, Versionierung, Deployment |

## Entwicklung

Es gibt keinen Build-Schritt und keine Abhängigkeiten. Für Tests und Werkzeuge wird Node.js ab Version 20 benötigt:

```sh
npm test            # Tests
npm run serve       # lokaler Server auf http://localhost:8080/
npm run simulate    # Balancing-Simulation
```

Die Versionierung ist in [docs/VERSIONING.md](docs/VERSIONING.md) beschrieben, die Änderungen stehen in [CHANGELOG.md](CHANGELOG.md).

## Stand

Version 0.3.1: spielbar, mit Animationen und Klängen; Pakete können Bilder, Symbole, Schriften und Musik mitbringen. Änderungen siehe [CHANGELOG.md](CHANGELOG.md).

## Lizenz

- **Code:** MIT, siehe [LICENSE](LICENSE).
- **Paketinhalte unter `packs/`:** CC BY 4.0, siehe [packs/LICENSE.md](packs/LICENSE.md).
- **Schrift unter `ui/fonts/`:** Alegreya, SIL Open Font License 1.1, siehe [ui/fonts/OFL.txt](ui/fonts/OFL.txt).
