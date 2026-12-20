# Deployment, Installation und Paket-Import

## GitHub Pages einrichten (einmalig)

1. Im Repository auf GitHub: **Settings → Pages**.
2. Unter „Build and deployment“ bei **Source** die Option **GitHub Actions** wählen.
3. Fertig. Jeder Push auf `main` startet den Workflow `.github/workflows/pages.yml`: Er führt die Tests aus, stellt die Seite zusammen und veröffentlicht sie.
4. Die Adresse lautet `https://<github-benutzer>.github.io/Elderlikes/` und steht nach dem ersten Lauf auch unter Settings → Pages.

Auf allen anderen Branches laufen nur die Tests (`.github/workflows/tests.yml`).

## Installation auf Android

1. Die Seite in **Chrome** öffnen.
2. Kurz warten, bis die Seite vollständig geladen ist (beim ersten Besuch werden alle Dateien für den Offline-Betrieb gespeichert).
3. Menü **⋮ → App installieren** (bzw. **Zum Startbildschirm hinzufügen**).
4. Die App startet danach vom Startbildschirm im Vollbild und funktioniert ohne Internet.

**Updates:** Nach einem neuen Deployment lädt die App die neue Version im Hintergrund. Die installierte App sucht beim Start, bei jeder Rückkehr aus dem Hintergrund und alle 30 Minuten nach einer neuen Version. Sobald sie geladen ist, erscheint oben im Hauptmenü „Update verfügbar – tippen zum Neuladen“. Spielstände bleiben erhalten.

## Paket importieren

1. Paket als ZIP bauen (siehe unten) und die Datei aufs Handy bringen (z. B. per Cloud-Speicher oder USB).
2. In der App: **Pakete verwalten → Paket importieren (ZIP)** und die Datei wählen.
3. Die App prüft das Paket gegen die Schemas. Bei Fehlern erscheint eine Liste mit Datei, Eintrag und Problem.
4. Gültige Pakete werden auf dem Gerät gespeichert (IndexedDB), erscheinen in der Paketauswahl und funktionieren offline. Unter „Pakete verwalten“ lassen sie sich wieder löschen.

Eingebaute Paket-IDs (`kingsport`, `sample-fantasy`, `sterne-sirenen`, `funken-fabelwesen`) können nicht überschrieben werden.

## Pakete als ZIP bauen

```sh
# im öffentlichen Repository
node tools/build-pack.mjs packs/sample-fantasy dist

# aus dem privaten Paket-Repository (beide Repositories nebeneinander ausgecheckt)
node ../Elderlikes/tools/build-pack.mjs packs/<paket-id> dist
```

Das Skript validiert zuerst und schreibt nur bei gültigem Paket `dist/<id>-<version>.zip`. Das Paketformat ist in [PACKS.md](PACKS.md) beschrieben.

## Lokal entwickeln und testen

```sh
npm test                 # Engine-, Validator-, ZIP- und Projekttests
npm run validate         # beide eingebauten Pakete prüfen
npm run simulate         # Balancing-Simulation (Kingsport, 200 Partien je Konfiguration)
npm run serve            # lokaler Server auf http://localhost:8080/
```

Node.js ab Version 20 genügt, es gibt keine Abhängigkeiten.
