# Funken & Fabelwesen

Zauberakademie-Paket: Die Akademie Hohenquell liegt im Wispertal zwischen Silbersee, Wisperwald und Irrlichtmoor und hält die größte Menagerie magischer Tierwesen diesseits der Berge. Im Herbst werden die Tiere unruhig, und hinter der Unruhe steht eine von drei Urgewalten. Ton zwischen Abenteuer und Augenzwinkern.

Die Tierwesen stammen aus Sage und Volksglauben (Wolpertinger, Tatzelwurm, Elwetritsch, Nachtkrapp, Nöck, Irrlicht, Kobold, Greif, Einhorn, Lindwurm, Wilde Jagd, Schrat) und sind gemeinfrei. Alle Figuren, Orte, Namen und Texte sind für dieses Paket neu geschrieben, ohne Anleihen bei bestehenden Büchern, Filmen oder Spielen. Bilder als SVG per Skript, Musik und Klänge synthetisch.

| Datei/Ordner | Inhalt |
|---|---|
| `*.json`, `theme.css` | Paketdaten (Paketformat 1, eingebaut ab App 0.36.0) |
| `visuals.json`, `images/` | Titelbild, Hintergrund, 54 Kartenbilder (Magier, Orte, Feenreiche, Tierwesen, Urgewalten, Aushänge, Akademiehof), Ressourcen- und Turmuhr-Symbole |
| `sounds.json`, `music/`, `sounds/` | 5 Musikstücke (Akademiehof, Wispertal bei Nacht, Urgewalt, Schneefall, Leere Gehege) mit Harfe, Glasharfe, Spieluhr und Streicherfläche, ruhig und mit Raumhall; 10 Klänge inkl. Turmglocke und Ticken der Turmuhr |
| `modules.json` | Stimmungstexte (Einleitung je Urgewalt, Runde, Geisterstunde, Erwachen, Endkampf, Sieg, Niederlage, Akademiehof) |
| `fonts/` | „Berkshire Swash“ (Überschriften) und „Alegreya“ (Text), SIL Open Font License 1.1, siehe `fonts/OFL.txt` |

Umfang 1.0.0: 8 Magier, 12 Orte + 4 Feenreiche, 12 Tierwesen, 3 Urgewalten (Die Wilde Jagd, Der Lindwurm vom Silbersee, Der Uralte Schrat) mit Sonderfeldern auf der Unruhe-Leiste, 14 Aushänge mit Sofort- und Dauer-Teil (eins davon ein Dilemma), 16 Gegenstände (je 4 Schulbedarf, Artefakte, Zaubersprüche, Gefährten). Die Gefährten sind selbst Tierwesen (Greifin, Salamander, Moosweiblein, Einhornfohlen).

Begriffe: Lebenskraft und Fassung statt Ausdauer und Verstand, Merkzettel statt Hinweisen, Mondsiegel statt Siegeln, Unruhe statt Verhängnis, Turmuhr/Geisterstunde statt Uhr/Mitternacht, Feenreich statt Portal, Sternchen als Trophäen. Würfelsymbole: Funken (zählen), Wissen, Gespür, Unheil (Schrecken), Glück (Joker). Würfel: Zauberwürfel, Mondsteinwürfel (Silberblau), Drachenglaswürfel (Rot).

Balancing (tools/simulate.mjs, 150 Partien je Konfiguration): alle drei Urgewalten rund 73–81 % Siege, etwa auf dem Niveau von Sterne & Sirenen.

Quellen der Inhalte: `tools/art/funken-fabelwesen/` (content.py für die Spieldaten, art.py/magilib.py für die Bilder, visuals.py, audio.py für Musik und Klänge).
