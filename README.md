# Elderlikes

Kooperatives Würfelspiel als installierbare Web-App (PWA) für Android und andere Browser. Funktioniert offline.

Elderlikes ist inspiriert vom Spielprinzip kooperativer Würfelspiele wie „Elder Sign“. Es ist kein offizielles Produkt und steht in keiner Verbindung zu dessen Verlag. Das Projekt enthält keine Texte, Karten oder Grafiken des Originals. Alle Inhalte sind neu geschrieben.

## Idee

- **Engine:** Die Spiellogik ist setting-neutral. Sie kennt nur abstrakte IDs für Würfelsymbole, Ressourcen und Effekte.
- **Setting-Pakete:** Welten sind austauschbare Datenpakete (JSON + CSS) und brauchen keinen Code.
- **Paket-Import:** Weitere Pakete lassen sich als ZIP-Datei in der App importieren.

Die Spielregeln stehen in [docs/RULES.md](docs/RULES.md).

## Aufbau

| Verzeichnis | Inhalt |
|---|---|
| `engine/` | Spiellogik als Zustandsmaschine, ohne DOM |
| `ui/` | Darstellung, Eingaben, Sprachdateien für Menüs |
| `packs/<pack-id>/` | Eingebaute Setting-Pakete (`arkham`, `sample-fantasy`) |
| `schemas/` | JSON-Schemas für das Paketformat |
| `tools/` | Node-Werkzeuge, z. B. `build-pack` |
| `tests/` | Tests für Engine und Validator (`npm test`) |
| `docs/` | Regeln, Architektur, Versionierung, Deployment |

## Entwicklung

Es gibt keinen Build-Schritt. Zum Ausführen der Tests wird Node.js ab Version 20 benötigt:

```sh
npm test
```

Die Versionierung ist in [docs/VERSIONING.md](docs/VERSIONING.md) beschrieben, die Änderungen stehen in [CHANGELOG.md](CHANGELOG.md).

## Stand

Frühe Entwicklung (0.x).

## Lizenz

- **Code:** MIT, siehe [LICENSE](LICENSE).
- **Paketinhalte unter `packs/`:** CC BY 4.0, siehe [packs/LICENSE.md](packs/LICENSE.md).
