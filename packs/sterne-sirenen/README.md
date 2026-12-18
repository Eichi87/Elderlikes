# Sterne & Sirenen

Generisches Sci-Fi-Paket: Raumstation Nadir kreist hinter dem letzten Sprungtor um den Gasriesen Tessaron. Sieben Leute Crew, zu wenig Ersatzteile und ein Alarm, der nicht mehr aufhört. Ton zwischen Abenteuer und trockenem Humor. Alle Namen, Texte, Bilder, Klänge und Musik sind für dieses Paket neu erstellt (Bilder als SVG per Skript, Audio synthetisch). Keine Anlehnung an bestehende Filme, Serien, Spiele oder Bücher.

| Datei/Ordner | Inhalt |
|---|---|
| `*.json`, `theme.css` | Paketdaten (Paketformat 1, eingebaut ab App 0.34.0) |
| `visuals.json`, `images/` | Titelbild, Hintergrund, 47 Kartenbilder (Crew, Sektoren, Anomalien, Eindringlinge, Katastrophen, Funksprüche), Ressourcen- und Bordzeit-Symbole, Uhr als Segmentring |
| `sounds.json`, `music/`, `sounds/` | 5 Musikstücke (Kommandodeck, Bordzeit, Rotalarm, Entwarnung, Funkstille), 10 Klänge inkl. Relais-Ticken |
| `modules.json` | Stimmungstexte (Einleitung je Katastrophe, Runde, Schichtende, Erwachen, Endkampf, Sieg, Niederlage) |
| `fonts/` | „Oxanium“ (Überschriften) und „Exo 2“ (Text), SIL Open Font License 1.1, siehe `fonts/OFL.txt` |

Umfang 1.0.0: 7 Crewmitglieder, 12 Sektoren + 4 Anomalien, 9 Eindringlinge, 3 Katastrophen (MERIDIAN, Der Schlund, Die Graue Flotte) mit Sonderfeldern auf der Alarmleiste, 12 Funksprüche (eins davon ein Dilemma), 13 Gegenstände (4 Ausrüstung, je 3 Prototypen, Protokolle, Kontakte).

Begriffe: Vitalität und Nerven statt Ausdauer und Seele, Daten statt Hinweisen, Sperrcodes statt Siegeln, Alarmstufe statt Verhängnis, Bordzeit/Schichtende statt Uhr/Mitternacht, Sektor statt Abenteuer, Anomalie statt Portal. Würfelsymbole: Energie (zählt), Scan, Technik, Störung (Schrecken), Überbrückung (Joker). Würfel: Systemwürfel, Plasmawürfel (Cyan), Quantenwürfel (Violett).

Balancing (tools/simulate.mjs, 200 Partien je Konfiguration): MERIDIAN und Der Schlund rund 75 % Siege, Die Graue Flotte rund 80 %, also etwa auf dem Niveau von Kingsport.

Quellen der Inhalte: `tools/art/sterne-sirenen/` (content.py für die Spieldaten, art.py/artlib.py für die Bilder, visuals.py, audio.py für Musik und Klänge).
