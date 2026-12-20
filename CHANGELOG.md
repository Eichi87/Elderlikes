# Änderungsprotokoll

Alle nennenswerten Änderungen an diesem Projekt. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [Semantic Versioning](https://semver.org/lang/de/). Details zur Versionierung: [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unveröffentlicht]

## [0.36.3] – 2026-12-20

Daniels Rückmeldung: Die Uhr zwischen den Zügen verschwindet zu schnell, um den Text zu lesen; Namen sollen als Figur (Spieler) erscheinen.

### Geändert
- **Uhr-Einblendung bleibt länger stehen:** Die Dauer richtet sich jetzt nach der Textlänge (Lesezeit ab dem Moment, in dem der Text erscheint), mindestens 4 s statt 2,7 s, um Mitternacht mindestens 6,6 s statt 5,6 s, mit Stimmungstext entsprechend länger, höchstens 16 s. Antippen beendet die Einblendung weiterhin sofort.
- **Namen:** Überall steht jetzt der Figurenname vorne und der Spielername in Klammern dahinter („Ilsa Brandt (Daniel)“), auch in den Auswahlfenstern und der Statistik.
- Offline-Cache `elderlikes-0.36.3`.

## [0.36.2] – 2026-12-20

Daniels Rückmeldung zu „Funken & Fabelwesen“: Die Geisterstunde klingt nicht richtig, der Übergang der Hintergrundmusik ist hart, die Musik soll ruhiger und magischer sein.

### Geändert
- **Funken & Fabelwesen 1.0.1, Geisterstunde:** neue Turmglocke mit klarem Grundton in einer Lage, die auch Handylautsprecher wiedergeben (vorher eine tiefe, dumpfe Glocke, deren Grundton auf dem Handy kaum hörbar war), dazu ein leiser Glasschimmer.
- **Hintergrundmusik ruhiger und magischer:** Statt Pizzicato und Trommel im Spiel jetzt langsame Harfenwellen, weiche Streicherfläche, Glasharfe und eine leise Holzflöte (F-lydisch im Akademiehof, d-Moll im Spiel), ohne Schlagwerk. Alle Stücke haben Raumhall.
- **Nahtlose Schleifen:** Der Hall läuft über das Ende ins Stück hinein, sodass beim Neustart kein harter Schnitt entsteht. Die Lautstärke bleibt über das ganze Stück gleichmäßig.
- Der Endkampf ist weicher abgemischt (Streicher statt Sägezahn-Brummen, Hall), Sieg und Niederlage klingen mit Hall aus.
- Offline-Cache `elderlikes-0.36.2`.

## [0.36.1] – 2026-12-20

### Behoben
- **Lange Belohnungen liefen über den Kartenrand:** Marken wie „Wähle: +2 Lebenskraft oder +2 Fassung“ waren auf der Ortskarte abgeschnitten (gemeldet von Daniel am Handy, Funken & Fabelwesen). Marken sind jetzt nie breiter als die Karte, lange Texte brechen um.
- Offline-Cache `elderlikes-0.36.1`.

## [0.36.0] – 2026-12-19

Daniels Wunsch: ein fest eingebautes Paket in einer Zauberschul-Welt, stark geprägt von magischen Tierwesen, aber gemeinfrei und ohne Anleihen bei bekannten Büchern oder Filmen.

### Hinzugefügt
- **Viertes eingebautes Paket „Funken & Fabelwesen“ 1.0.0:** Die Zauberakademie Hohenquell im Wispertal mit ihrer Menagerie. 8 Magier (Lehrkräfte, Schülerin, Wildhüter, ein angestellter Kobold, eine Botenreiterin mit Greif), 12 Orte von der Menagerie über den Greifenhorst bis zum Irrlichtmoor, 4 Feenreiche, 12 Tierwesen aus Sage und Volksglauben (Wolpertinger, Tatzelwurm, Elwetritsch, Nachtkrapp, Nöck, Funkenfalter …), 3 Urgewalten (Die Wilde Jagd, Der Lindwurm vom Silbersee, Der Uralte Schrat), 14 Aushänge mit Sofort- und Dauer-Teil, 16 Gegenstände, darunter vier Tierwesen als Gefährten.
- Eigene Bilder für alle Karten, Titelbild, Symbole, Würfel (Zauber-, Mondstein- und Drachenglaswürfel), Spieluhr- und Harfenmusik, Klänge, Schriften „Berkshire Swash“ und „Alegreya“ (OFL), Stimmungstexte.
- Offline-Cache `elderlikes-0.36.0` enthält das neue Paket.

## [0.35.6] – 2026-12-19

Daniels Rückmeldung: Unten auf der Startseite stehen zu viele Test- und Einstellungsknöpfe.

### Geändert
- **Startseite aufgeräumt:** Ton an/aus, „Ton testen“, Klangausgabe, Vibration, „Vibration testen“ und die Darstellung stehen nicht mehr offen unten, sondern hinter einem unauffälligen Link „⚙ Einstellungen“ neben der Versionsnummer am Seitenende. Ein Tipp klappt sie auf, ein zweiter wieder zu. Im Spielmenü bleibt alles wie bisher.
- Offline-Cache `elderlikes-0.35.6`.

## [0.35.5] – 2026-12-19

Daniels Rückmeldung: Das Durchblättern der Karten wirkt nicht flüssig.

### Geändert
- **Flüssiges Blättern zwischen Orten:** Die alte Karte gleitet zur Seite hinaus, die neue schiebt sich direkt dahinter herein, in der Richtung von ‹ › bzw. dem Wisch (vorher sprang die alte Karte weg und die neue klappte immer von derselben Seite auf). Gilt auch für die Ortsleiste und im schlichten Look; im Brettspiel-Look mit leichter Neigung.
- **Wischen folgt dem Finger:** Die Karte wandert beim Wischen mit, ein kurzer schneller Wisch reicht, ein zu kurzer federt zurück. Senkrechtes Scrollen bleibt unberührt.
- Aus der Übersicht in eine Karte: sanftes Einblenden statt Drehung.
- Offline-Cache `elderlikes-0.35.5`.

## [0.35.4] – 2026-12-19

Daniels Rückmeldung: In der installierten App erscheint die Update-Meldung nicht zuverlässig, oft erst nach einem Aufruf in Chrome oder nach langem Warten.

### Behoben
- **Update-Meldung in der installierten App:** Die App wird auf Android meist nur aus dem Hintergrund zurückgeholt, dabei sucht der Browser nicht nach einer neuen Version. Die App fragt jetzt selbst nach: beim Start, bei jeder Rückkehr in die App (höchstens einmal pro Minute), wenn das Netz wiederkommt und alle 30 Minuten. Die Datei `sw.js` wird dabei nie aus dem Browser-Zwischenspeicher genommen.
- Der neue Offline-Cache lädt alle Dateien frisch vom Server. Vorher konnte er noch bis zu 10 Minuten alte Dateien der Vorversion übernehmen.
- Der Knopf „Update verfügbar“ steht jetzt oben im Hauptmenü statt ganz unten unter den Schaltern.
- Offline-Cache `elderlikes-0.35.4`.

## [0.35.3] – 2026-12-19

### Behoben
- **Schichtende-Anzeige (Segmentring)** (Daniels Rückmeldung aus Sterne & Sirenen): Der Ring füllte sich mit den schon gespielten Zügen, bei „2 bis Schichtende“ waren also drei von vier Segmenten hell und das vierte rot, was wie „fast vorbei“ aussah. Jetzt leuchten genau so viele Segmente, wie Züge bis Mitternacht übrig sind: die gespielten Züge seit 12 Uhr werden dunkel, das letzte Segment vor 12 Uhr ist immer rot (der Zug, an dessen Ende es schlägt).
- **Text im Ring**: „bis Schichtende“ ragte über den Innenkreis hinaus. Die Schriftgröße richtet sich jetzt nach dem längsten Wort, die Zahl ist etwas kleiner, und der Text bricht nach „bis“ um, sodass er im Kreis bleibt.

### Geändert
- Offline-Cache `elderlikes-0.35.3`.

## [0.35.2] – 2026-12-19

### Behoben
- **Grüner Kreis neben der Uhr** (Daniels Rückmeldung): Wurde die Uhr über Mitternacht hinaus vorgestellt (z. B. „Die Uhr wurde zusätzlich vorgestellt“), lag der Zeigerwinkel über 360°. Der getönte Bogen für die vergangene Zeit wurde dann als Großbogen um einen falschen Mittelpunkt gezeichnet und ragte als halbtransparenter Kreis oben rechts aus der Uhr. Der Bogen rechnet jetzt mit dem Winkel auf dem Zifferblatt; `arcPath` liegt in ui/news.js und hat einen Test.

### Geändert
- Offline-Cache `elderlikes-0.35.2`.

## [0.35.1] – 2026-12-19

### Behoben
- **Meeresrauschen übertönte die Musik** (Daniels Rückmeldung): In allen fünf Kingsport-Stücken lag die Brandung rund 4 dB über der Musik, und weil Rauschen breitbandig ist, wirkte sie noch lauter. Jetzt liegt sie etwa 10 dB darunter und ist dunkler gefiltert, also ein leiser Hintergrund. Die Melodie im Spielstück ist etwas lauter. Gesamtlautstärke der Stücke bleibt ungefähr gleich. Kingsport 1.6.1.

### Geändert
- Offline-Cache `elderlikes-0.35.1`.

## [0.35.0] – 2026-12-19

Daniels Rückmeldung: Flut-Leiste im Erklärfenster unleserlich, Seemannsheim beim Handeln nicht im neuen Stil, und zu Mitternacht sollte es einen Sofort- und einen Dauer-Teil bis zur nächsten Mitternacht geben.

### Neu
- **Ereignisse in zwei Teilen** (Regelheft S. 15): Jedes Ereignis wirkt sofort und gilt dann bis zur nächsten Mitternacht. Die Meldung zu Mitternacht zeigt „⚡ Sofort“ (mit den Folgen je Figur) und darunter „⏳ Bis Mitternacht“ (Schrecken bei Fehlwurf, Würfelsperre, Regeln) bzw. „🔔 Bei Mitternacht“ als beschriftete Marken. Die Kopfleiste zeigt den Dauer-Teil kurz, aufgeklappt beide Teile.
- Inhalte: Alle Ereignisse ohne Dauer- oder Sofort-Teil haben einen bekommen. Kingsport 1.6.0 (7 Ereignisse), Nebelpass 2.1.0 (15), Sterne & Sirenen 1.1.0 (7); privat Kerker & Krempel 1.4.0 und Schuppen & Schwingen 1.3.0 (je 7). Neuer Test prüft das für die eingebauten Pakete.

### Geändert
- **Seemannsheim beim Handeln** als Karte im Brettspiel-Look: Bild, Titel mit Schild, Stimmungstext, die drei Stationen als Felder. Knöpfe mit Symbol und Preis als Trophäenmarke („frei“ beim kostenlosen Heilen), Würfeltabelle beim Treibgut mit Würfelsymbolen, eigener Trophäenstand beim Trödler.

### Behoben
- **Flut-Leiste im Erklärfenster:** Der Brettspiel-Look drückte die großen Felder auf 13 px Höhe, Nummern und Marken liefen übereinander. Jetzt 44 px hohe Felder mit Nummer oben und Marke darunter.
- Offline-Cache `elderlikes-0.35.0`.
## [0.34.1] – 2026-12-18

### Behoben
- **Keine Klänge auf Android:** Daniels Test mit „Ton testen“ (0.31.4) ergab: Der Doppelton über Web Audio bleibt stumm, der Akkord über das Audio-Element ist hörbar. Auf Android ist die Klangausgabe deshalb jetzt standardmäßig „Kompatibel“. Wer sie bewusst auf „Standard“ gestellt hat, behält das.
- „Ton testen“ sagt jetzt dazu, dass der Test immer beide Töne spielt, egal was eingestellt ist.

### Geändert
- Offline-Cache `elderlikes-0.34.1`.

## [0.34.0] – 2026-12-18

Daniels Wunsch: drei Settings fest in der App, Cthulhu, Fantasy und Sci-Fi, unabhängig vom Paketimport.

### Neu
- **Sterne & Sirenen ist eingebaut** (Sci-Fi, Paket `sterne-sirenen` 1.0.0): Raumstation Nadir am Gasriesen Tessaron. 7 Crewmitglieder, 12 Sektoren und 4 Anomalien, 9 Eindringlinge, 3 Katastrophen (MERIDIAN, Der Schlund, Die Graue Flotte), 12 Funksprüche, 13 Ausrüstungsteile, eigene Bilder, Musik, Klänge und Schriften. Neu dazu: Bild und Stimmungstexte für das Kommandodeck (Basis). Die Generatoren liegen unter `tools/art/sterne-sirenen/`.
- **Die Feste am Nebelpass 2.0.0** ist jetzt ein vollwertiges Fantasy-Setting statt Testpaket: 8 Helden, 24 Aufträge und 4 Anderswelten (alle mit Rückseite), 20 Ungeheuer, 3 Schattenfürsten (Morvhal, die Knochenkönigin, Vargrim der Glutwurm) mit Sonderfeldern, 20 Omen, 26 Gegenstände inkl. Fertigkeiten und Relikte, Phobien, Epitaphe, Epische Schlachten, Stimmungstexte. Alle Bilder neu gezeichnet, Musik und Klänge neu, Schrift Cinzel, Materialfarben für den Brettspiel-Look, Bild des Burghofs. Generatoren unter `tools/art/nebelpass/`. Paket-ID bleibt `sample-fantasy`, Spielstände und Statistik bleiben gültig.
- Paketliste in der App: Kingsport (Cthulhu), Nebelpass (Fantasy), Sterne & Sirenen (Sci-Fi). Eigene Pakete lassen sich weiter importieren.

### Geändert
- Das alte kleine Testpaket liegt eingefroren unter `tests/fixtures/sample-fantasy/`; die Tests hängen nicht mehr am ausgelieferten Fantasy-Paket.
- Offline-Cache `elderlikes-0.34.0`, alle drei eingebauten Pakete werden vorgeladen.

## [0.33.0] – 2026-12-18

Daniels Rückmeldung: Reihenfolge in der Übersicht nicht erkennbar, Sperrhinweis zu früh, Seemannsheim zu karg.

### Neu
- **Aufgaben der Reihe nach:** Muss ein Abenteuer in Reihenfolge gelöst werden (auch durch ein Monster mit Reihenfolge), zeigen die Kacheln der Übersicht nummerierte Schritte 1, 2, 3 mit gepunkteter Linie und das Schild „⇣ Reihenfolge einhalten“. Auf der großen Karte sind die Aufgaben ebenfalls nummeriert, darüber steht kurz „Der Reihe nach lösen: immer nur die oberste noch offene Aufgabe.“ Gelöste Schritte werden grün.
- **Seemannsheim mit Leben:** Die Basis hat ein eigenes Bild (Seemannsheim am Kai bei Nacht), einen wechselnden Stimmungstext und statt der nackten Liste drei Stationen mit Symbol und Erklärung: was der Hafenarzt heilt, was beim Treibgut welches Würfelsymbol bringt, was der Trödler gegen Trophäen anbietet (mit eigenem Trophäenstand). Dazu das Schild „Sicherer Hafen“, ein Satz zur Regel und die Figuren vor Ort mit Bild. Die Aktionsseite der Basis zeigt Bild, Stimmungstext, Stationssymbole und die aktuellen Werte beim Hafenarzt.
- Für Pakete: `visuals.json` → `cards.base` (Bild der Basis) und `modules.json` → `flavor.base` (Stimmungstexte der Basis, wechseln mit jedem Zug).
- Kingsport 1.5.0: Bild und sechs Stimmungstexte fürs Seemannsheim (braucht App 0.33.0).

### Behoben
- **Würfelsperre einer neuen Karte kam zu früh:** Wurde nach einem bestandenen Abenteuer eine Karte mit Sperrsymbol nachgezogen, stand „Ein … wird gesperrt“ schon im Ergebnisfenster des alten Abenteuers, noch vor der Belohnung. Jetzt gilt die Reihenfolge aus den Regeln (§6.6): erst Belohnung, dann wird die Karte ersetzt. Die Sperre erscheint danach in einer eigenen Meldung „Neue Karte: …“.

### Geändert
- Offline-Cache `elderlikes-0.33.0`.

## [0.32.0] – 2026-12-18

Mehr Haptik im Spiel (Daniels Wahl aus den Vorschlägen).

### Neu
- **Karten drehen sich um:** Wird an einem Platz eine neue Karte aufgedeckt (neues Abenteuer, verdeckte Karte wird offen), hebt sie sich, zeigt kurz die dunkle Rückseite und klappt herum, mit Kartengeräusch. Auch die Kacheln der Übersicht drehen sich. Beim Blättern zur nächsten Karte schlägt sie leise wie eine Seite um.
- **Würfel auf Holz:** Der Wurfklang ist neu: kurzes Schütteln, dann schlägt jeder Würfel auf der Tischplatte auf, springt zwei-, dreimal nach, stößt an andere und rollt aus, passend zur Landung der Würfel. Die Würfel stauchen sich beim Aufschlag und wackeln kurz aus. Antippen und Würfel wählen klingen nach Holz statt nach Piepton.
- **Marken fallen:** Steigt die Verhängnisleiste, fällt die neue Marke von oben auf ihr Feld und federt nach.
- Neuer Klang-Anlass `flip` für Pakete (`sounds.json`).
- Die Bewegungen gibt es nur in der Darstellung „Brettspiel“ und nicht bei „Bewegung reduzieren“. Die Klänge gelten in beiden Darstellungen, das leise Umblättern nur im Brettspiel-Look.

### Geändert
- Offline-Cache `elderlikes-0.32.0`.

## [0.31.5] – 2026-12-18

Daniels Rückmeldung: „In der Ausrüstung muss ich oben meine Stats sehen“ und „beim Auswählen der Würfel darf das Panel nicht so rumjerken“.

### Geändert
- **Ausrüstungsblatt:** Oben steht ein fester Kopf mit Figur und allen Werten (Ausdauer, Verstand, Hinweise, Trophäen, ggf. Ruhm). Er bleibt beim Scrollen durch Ausrüstung und Verlauf stehen.
- **Würfelpanel bleibt ruhig:** Würfel antippen ändert nur Texte, nie die Höhe. Der Hinweistext oben tauscht seinen Inhalt (z. B. „Behalten geht in diesem Zug nicht mehr.“) statt eine Zeile einzuschieben; die beiden Knöpfe stehen immer nebeneinander in fester Höhe. Mit einem markierten Würfel wird aus „Weiterwürfeln“ „Behalten & würfeln“. Ohne Behalten weiterwürfeln: Würfel wieder abwählen (der eigene Knopf dafür entfällt). Hilfe-Knöpfe anderer Figuren am selben Ort stehen nach dem Wurf immer da und sind ohne genau einen markierten Würfel gesperrt.
- Hinweis-Knopf kürzer: „Alle neu werfen“ / „Auswahl neu werfen“, darunter „Hinweis · noch n“.

## [0.31.4] – 2026-12-17

Klänge: Daniel hört am Android-Handy (Chrome) nur die Musik, keine Klänge. Die Klänge selbst wurden seit 0.11 nicht verändert; die Musik läuft über ein Audio-Element, die Klänge über Web Audio.

### Neu
- **Klangausgabe „Kompatibel“:** Die Klänge werden einmal offline berechnet und wie die Musik über ein Audio-Element abgespielt. Schalter im Haupt- und Spielmenü. Lässt sich Web Audio nicht starten, weicht die App von selbst darauf aus.
- **„Ton testen“** im Haupt- und Spielmenü: spielt erst über Web Audio, dann über ein Audio-Element und zeigt, ob der Ton an ist, ob die Klangausgabe des Browsers läuft, welche Ausgabe gewählt ist und wie viele Paket-Klänge geladen sind.

### Behoben
- Die Klangausgabe wird jetzt schon bei der ersten Berührung irgendwo (nicht nur auf Knöpfen) und beim Zurückkehren in die App freigeschaltet.
- Paket-Klänge werden dekodiert, ohne vor der ersten Berührung eine Klangausgabe anzulegen (die Browser sonst angehalten lassen können).

### Geändert
- Offline-Cache `elderlikes-0.31.4`.

## [0.31.3] – 2026-12-17

### Behoben
- **Illustration beim Würfeln:** Seit 0.26.0 verschwand das Kartenbild, sobald gewürfelt wurde, damit die Karte ganz sichtbar bleibt. Jetzt steht das Bild über der Karte und nimmt genau den freien Platz ein (höchstens 200 px). Wird es eng, wird nur das Bild kleiner, die Karte selbst bleibt vollständig; unter etwa 44 px entfällt das Bild ganz statt als schmaler Streifen. Gilt in beiden Darstellungen. (Daniels Rückmeldung: „keine Illustration mehr“.)
- Zahlen in der Buchschrift stehen überall als Versalziffern.

### Geändert
- Offline-Cache `elderlikes-0.31.3`.

## [0.31.2] – 2026-12-17

Vibration bildet die Ereignisse nach (Daniels Wunsch: „einfach nur ein kurzes Ticken ist Unfug“, beim Tippen soll nichts vibrieren).

### Geändert
- **Würfelwurf:** Ein Rattern, das wie die Animation langsamer wird, dann ein kurzes Klacken für jeden landenden Würfel (die Zahl der Würfel zählt). Folgt direkt ein Fehlwurf oder eine Belohnung, schließt dessen Muster nahtlos an, statt das Rattern abzubrechen.
- **Ereignisse:** Lösen kratzt wie eine Feder mit Haken am Ende, eine Karte geschafft schreibt die letzte Zeile und schließt kräftig ab, Siegel/Schlüssel wird zweimal angesetzt und fest aufgedrückt, Fehlwurf ist ein dumpfer schwerer Schlag, Schaden ein Schlag mit Nachhall, steigendes Verhängnis ein schwächer werdendes Sinken, ein Monster ein Herzschlag, der Erzfeind ein anschwellendes Grollen, Mitternacht drei schwere Glockenschläge, Sieg und Niederlage eigene lange Muster.
- **Kein Vibrieren beim Antippen** von Würfeln und bei der Schnellinfo mehr.
- Der Diagnose-Hinweis nennt jetzt den Android-Schalter „Haptisches Feedback“, den Chrome für Vibration braucht.
- Offline-Cache `elderlikes-0.31.2`.

## [0.31.1] – 2026-12-17

### Behoben
- Vibrations-Diagnose: Kennt der Browser keine Vibration (z. B. Firefox für Android), erscheint nur noch dieser Hinweis und nicht zusätzlich der widersprüchliche Firefox-Hinweis „nimmt sie an“.

### Geändert
- Offline-Cache `elderlikes-0.31.1`.

## [0.31.0] – 2026-12-17

Brettspiel-Look konsequent durchgezogen (Daniels Rückmeldung zu 0.30.0: „sieht gut aus, ist aber noch nicht konsequent“).

### Neu
- **Buchschrift:** In der Darstellung „Brettspiel“ steht aller Text in einer mitgelieferten Buchschrift (Alegreya, SIL Open Font License, `ui/fonts/`) statt in der Systemschrift. Leistennamen und Rundenzähler in Kapitälchen, Hinweise kursiv. Pakete mit eigener Textschrift (`visuals.json` → `fonts.body`) behalten ihre.
- **Uhr:** Rahmen aus Holz/Messing mit Papierzifferblatt und Schlagschatten, auch in der großen Uhr-Einblendung.
- **Leisten:** Die Verhängnisleiste besteht aus eingelassenen Spielfeldern, belegte Felder tragen eine rote Marke. Fortschrittsleisten sind eingelassene Rillen.
- **Ortsleiste** als kleine Ortskarten, die gewählte hebt sich ab. **Rund-Knöpfe** (Menü, Ton, Musik, Übersicht) als Holzmarken. **Zugphasen** als Papierschilder, die aktuelle ist schräg gestempelt.

### Geändert
- Offline-Cache `elderlikes-0.31.0` (enthält die Schrift).

## [0.30.1] – 2026-12-17

Vibration: Diagnose, weil es auf Daniels Android-Handy auch nach 0.28.1 nicht vibriert.

### Neu
- **„Vibration testen“** im Hauptmenü und im Spielmenü: vibriert deutlich (400 ms, Pause, 400 ms) direkt beim Tippen und zeigt, was der Browser meldet: Browser, als App installiert, Vibration bekannt, Schalter an, ob der Browser den Testaufruf und die letzte Vibration im Spiel angenommen hat. Darunter steht passend, woran es liegt. Wichtigster Fall: Chrome für Android gibt Vibration nicht weiter, solange das Handy auf Lautlos steht; außerdem Vibrations-Einstellungen von Android und „Nicht stören“. Firefox für Android und iOS werden eigens erklärt.

### Geändert
- Der Testknopf erscheint auch, wenn der Browser keine Vibration kennt (dann ohne Schalter).
- Offline-Cache `elderlikes-0.30.1`.

## [0.30.0] – 2026-12-17

Brettspiel-Look und mehr Atmosphäre (Daniels Wunsch: „nicht mehr so clean und modern, sondern mehr Brettspiel“).

### Neu
- **Darstellung „Brettspiel“ (Standard):** Die App liegt jetzt wie ein Spiel auf dem Tisch. Der Hintergrund ist eine Tischplatte mit Maserung und warmem Lampenlicht, Karten und Fenster sind aus Karton mit Papierstruktur, Innenrahmen und Schatten, die große Ortskarte liegt sichtbar auf ihrem Stapel. Aufgabenfelder sind eingeprägt, Belohnungen, Bedingungen und Trophäen sehen aus wie Pappmarken, Knöpfe haben eine Kante und senken sich beim Drücken. Die Würfel sind schwerer mit Glanzlicht und Schlagschatten und liegen leicht verdreht wie geworfen. Der Würfelbereich ist ein Holzkasten mit Filzboden, die aktive Figur ein Karteireiter aus Papier.
- **Schalter „Darstellung“** im Hauptmenü und im Spielmenü: „Brettspiel“ oder „schlicht“ (die glatten Flächen wie bis 0.29.0).
- **Pakete:** Alle Materialien sind Tönungen der Paketfarben und damit setting-neutral. Optional lassen sie sich in `theme.css` mit `--table`, `--paper`, `--paper-edge`, `--wood` und `--felt` nachstellen.

### Geändert
- Offline-Cache `elderlikes-0.30.0`.

## [0.29.0] – 2026-12-17

Regelprüfung: Grund- und Erweiterungsregelhefte erneut mit der Engine verglichen (docs/RULES.md §32).

### Behoben
- **Aufträge:** Der Knopf zum Erfüllen eines Auftrags hatte keine Wirkung. Aufträge lassen sich jetzt wie im Regelheft auch zu Beginn der Uhrphase erfüllen: Reichen die Trophäen, hält der Zug vor der Uhr an („Weiter zur Uhr“).
- **Tore:** Die Spieler wählen, welches Abenteuer ein Tor sperrt (vorgeschlagen ist der zufällige Platz). Portal-Abenteuer durch Tore kommen bei verdeckten Abenteuern verdeckt.
- **Portal-Abenteuer** liegen ohne Tore auch bei verdeckten Abenteuern offen, wie in allen Regelheften.
- **Fluchwürfel:** Passen mehrere Würfel zum Fluchwürfel, geht ein Standardwürfel verloren statt des erstbesten (ein Zusatzwürfel zuletzt).

### Neu
- `target: "any"` (Figur nach Wahl) geht jetzt bei allen Effekten, die eine Figur betreffen, etwa Heilen, Karten ziehen oder Segen. So lassen sich Eingänge bauen, an denen man „eine Figur wählt, die den Effekt ausführt“.

### Geändert
- Offline-Cache `elderlikes-0.29.0`.

## [0.28.1] – 2026-12-17

Fehlerbehebungen nach Daniels Test am Handy.

### Behoben
- **Warum „Lösen“ grau bleibt:** Eine gerade nicht lösbare Aufgabe zeigt jetzt darunter, was fehlt (z. B. „Fehlt: 📖“ beim Leuchtturm, wenn nur Füße und Anker liegen), den Fehlbetrag bei Zählsymbolen, oder dass die Würfel nicht für alles zugleich reichen. Die Regeln waren richtig, nur war der Grund nicht zu sehen.
- **Mehrere Würfel markiert:** Der Hinweis erklärt jetzt, dass Behalten nur mit genau 1 Würfel geht, mehrere markierte Würfel der Hinweis neu wirft und zum Lösen nichts markiert werden muss.
- **Vibration kaum spürbar:** Alle Impulse dauern jetzt mindestens 35 ms (vorher Wurf 12 ms, Lösen 25 ms, die viele Android-Geräte gar nicht ausführen). Das Antippen eines Würfels vibriert jetzt auch. Unter dem Schalter steht, welche Handy-Einstellungen Vibration im Browser abschalten (Lautlos, Nicht stören, Energiesparmodus, Vibration bei Berührung).

### Geändert
- Offline-Cache `elderlikes-0.28.1`.

## [0.28.0] – 2026-12-15

Querformat/Tablet und Schnellinfo (Daniels Wahl aus den Komfort-Vorschlägen).

### Neu
- **Querformat und Tablet:** Im Querformat steht der Spielbildschirm in zwei Spalten: links die Karte bzw. die Kachelübersicht (mehrspaltig) mit Ortsleiste, rechts Uhr, Leisten, Figuren und Würfelbereich mit den Knöpfen unten. Auf Tablets quer bleiben Kopfleiste und Karte auch beim Würfeln vollständig, die Figuren stehen untereinander mit allen Werten, und die Würfel sind größer. Telefone quer bekommen eine kompaktere Kopfleiste. Tablets hoch nutzen die Breite (Übersicht in drei Spalten). Beim Drehen passt sich alles an.
- **Schnellinfo:** Langes Drücken (am Computer Rechtsklick, Zeigen mit der Maus zeigt weiter den Namen) auf Würfel, Würfelseiten, Werte der Figuren, Uhr, Leisten, Trophäenwert, Sturmmarken, Vorrat und Splitter zeigt eine kurze Erklärung. Texte setting-neutral in `de.json` (`tip.*`, sonst `help.*`). Die Kurzanleitung hat dazu eine eigene Seite.

### Geändert
- Offline-Cache `elderlikes-0.28.0`.

## [0.27.0] – 2026-12-15

Mehrere Spielstände und Vibration (Daniels Wahl aus den Komfort-Vorschlägen).

### Neu
- **Mehrere Spielstände:** Jede neue Partie bekommt einen eigenen Spielstand und speichert sich weiterhin nach jedem Schritt selbst. Im Hauptmenü setzt „Fortsetzen“ die zuletzt gespielte Partie fort; „Alle Spielstände“ listet alle mit Paket, Runde, Figuren und Datum. Dort lassen sie sich umbenennen, fortsetzen und (mit Rückfrage) löschen. Im Spielmenü kann man die laufende Partie benennen. Ohne Namen heißt sie nach Erzfeind und Startzeit. Der bisherige einzelne Spielstand bleibt erhalten.
- **Vibration:** Kurze Vibrationen bei Erfolg, Fehlschlag, Monster, Gefahr, Mitternacht, Erwachen, Sieg und Niederlage (abgeleitet aus denselben Anlässen wie die Klänge). Abschaltbar im Hauptmenü und im Spielmenü. Wo der Browser keine Vibration kennt (iOS), fehlt der Schalter und es passiert nichts.

### Geändert
- Offline-Cache `elderlikes-0.27.0`.

## [0.26.0] – 2026-12-14

Erklärungen, eine gut sichtbare Abenteuerkarte und Stimmungstexte (Daniels Rückmeldung zu 0.25.0).

### Neu
- **Erklärungen in der Vorbereitung:** Aufbau und Optionen haben eine kurze Einleitung. Bei einer Vorlage steht unter der Auswahl, was jeder Baustein tut (Startort, Aktionen, Leistenfelder, Sturmmarken, Vorrat …); bei „Benutzerdefiniert“ als aufklappbare Erklärung.
- **„Regeln dieser Partie“ im Spiel:** Im Menü, über die Sturmmarke auf einer Karte und über Vorrat, Splitter und Leisten in der Kopfleiste. Erklärt alle aktiven Bausteine, Mechaniken und Optionen.
- **Stimmungstexte (RULES.md §31):** `modules.json` → `flavor` mit Texten für Spielbeginn, Rundenstart, Mitternacht, Erwachen, Endkampf, Sieg und Niederlage, wahlweise je Erzfeind. Eingänge, Leisten und Stapel können ein `intro` haben. Die Einleitung kommt als eigenes Fenster, der Rundentext erscheint mit der Uhr.
- **Verdeckte Abenteuer:** Die Ortsübersicht zeigt die Rückseite der obersten Stapelkarte (Name und Schwierigkeit), wie im Regelheft.
- Kingsport 1.4.0 und Testpaket 1.15.0 mit Stimmungstexten.

### Geändert
- **Abenteuerkarte beim Würfeln:** Während eines Versuchs wird die Kopfleiste zu einer Zeile (antippen klappt sie auf), Bild und Flavourtext der Karte weichen, Würfel und Knöpfe sind kompakter. Die ganze Karte bleibt vor und nach dem Wurf sichtbar und ist hervorgehoben.
- Offline-Cache `elderlikes-0.26.0`.

## [0.25.0] – 2026-12-14

Vorlagen, einklappbare Vorbereitung und Erweiterungsbausteine für Kingsport (Daniels Rückmeldung zu 0.24.0).

### Neu
- **Vorlagen:** `modules.json` → `presets` bündelt Eingänge, Leisten, Stapel, „verdeckt“ und Mechaniken. In der Vorbereitung: Grundspiel, Vorlage oder Benutzerdefiniert (dann die einzelnen Bausteine, vorbelegt mit der zuletzt gewählten Vorlage).
- **Einklappbar:** Aufbau und Optionen sind zugeklappt und zeigen nur die aktuelle Wahl bzw. wie viele Optionen an sind.
- **Kingsport 1.3.0:** 4 Eingänge (Hafenamt, Leuchtfeuer am Kap, Seemannsmission, Anleger mit Überfahrt zum Riff), 3 Leisten (Flut, Winterwochen, Gezeiten), Stapel „Devil Reef“ (6 neue Abenteuer mit verborgener Grotte) und „Kingsport bei Nacht“ (mit der Prozession der Ertrunkenen), Sturmmarken, Scherben, Expeditionsfelder, alle Mechaniken und 4 Vorlagen. Alle Abenteuer haben eine Rückseite, damit „verdeckt auslegen“ wirkt.
- Testpaket 1.14.0: die früheren Formate als Vorlagen.

### Behoben
- Beschreibung von „Abenteuer verdeckt auslegen“ klarer formuliert.

### Geändert
- Offline-Cache `elderlikes-0.25.0`.

## [0.24.0] – 2026-12-13

Aufbau aus frei kombinierbaren Bausteinen statt fester Spielformate (Daniels Wunsch, docs/RULES.md §24.0).

### Neu
- **Vorbereitung „Aufbau“:** Eingänge (keiner, einer oder mehrere; der erste ersetzt die Basis), Leisten (beliebig viele), Abenteuerstapel, „verdeckt auslegen“ und je ein Schalter pro Mechanik (Tore, mehrfache Mitternacht, Sturmmarken, Vorrat, Amulett-Splitter, Expedition, alle Erzfeind-Monster). Die Auswahl wird je Paket gemerkt.
- `modules.json`: `decks` (Stapel mit `adventures`, `eventDeck`, `faceUp`) und `mechanics` (Werte und Aufbau je Mechanik). Eingänge, Leisten und Stapel können `setup`, `midnight`, `specials` und `poolThresholds` mitbringen; Leisten `midnightFirst`. Leisten ohne `midnight` rücken zu jeder Mitternacht vor.
- Monster: `requires` (`entrance`, `track`, `deck`, `mechanic`) bindet sie an einen Baustein.
- Testpaket 1.13.0: alle bisherigen Formate in Bausteine zerlegt (Stapel „Über den Pass“ und „Die Nebelstadt“, Mechaniken mit Aufbau).

### Entfernt
- `modules.json` → `formats` und das Monsterfeld `formats` (ersetzt durch die Bausteine bzw. `requires`). Pakete mit `formats` müssen umgestellt werden.

### Geändert
- Offline-Cache `elderlikes-0.24.0`.

## [0.23.0] – 2026-12-13

Zwei Vereinfachungen aus 0.20.0 und 0.22.0 sind jetzt regeltreu (docs/RULES.md §28.1, §30.3).

### Geändert
- **Sturmmarken selbst verteilen:** Neue Option (Standard an). Jede Sturmmarke wird einzeln gelegt; das Spiel schlägt das Abenteuer mit den wenigsten Marken vor. Die Grenzen (höchstens 4, nicht auf Portal-/Spezialabenteuer, nicht aufs eigene) prüft die App. Aus: wie bisher automatisch.
- **Verborgene Kammern:** Das Aufschließen ist ein eigener Wurf mit bis zu 6 Würfeln, in dem Hinweise, Gegenstände und Fähigkeiten wie bei Abenteuern erlaubt sind. Kein Weiterwürfeln, kein Fokus, keine Hilfe, keine Segen-/Fluchwürfel; Zusatzwürfel sind danach für den Zug verbraucht. Hinweise werden nicht mehr automatisch ausgegeben.
- Offline-Cache `elderlikes-0.23.0`.

## [0.22.0] – 2026-12-13

Neunte und letzte Stufe des Erweiterungsplans: Expedition, Spezialabenteuer-Gruppen, verborgene Kammern, Eingang mit Stapelwechsel und Ausstellung (docs/RULES.md §30). Damit sind die Regeln aller sechs Erweiterungen im Framework abgebildet.

### Neu
- **Expedition:** Marken auf Feldern eines Szenarioblatts; Felder geben Effekte gegen Abgabe der Marke oder einmal pro Tag.
- **Spezialabenteuer-Gruppen:** `placeSpecial` bringt verdeckte Spezialabenteuer ins Spiel; sind alle schon da, erwacht der Erzfeind. `noTrophy` für Karten ohne Trophäe.
- **Verborgene Kammern:** erst mit einem eigenen Wurf aufschließen, dann betreten; Kammerbonus für die aufschließende Figur.
- **Eingang mit Stapelwechsel:** Jede Eingangsseite kann ihren eigenen Abenteuerstapel haben.
- **Ausstellung:** optionales Modul mit zusätzlichen Basis-Aktionen in jedem Spiel; `allBossMonsters` im Format.
- Formate brauchen für Splitter jetzt `fragments: true`.
- Anzeige: Expeditionsfeld in der Bewegungsphase, Knopf „Kammer aufschließen“, Kammeraufgabe auf der Rückseite.
- Testpaket 1.12.0 mit dem Format „Die Gruft des Schattenkönigs“ (Oase/Totental, 6 Gruft-Abenteuer mit 2 Kammern, 3 Schattenkönig-Abenteuer, 6 Expeditionsfelder) und dem Modul „Die Ausstellung“.

### Geändert
- Offline-Cache `elderlikes-0.22.0`.

## [0.21.0] – 2026-12-13

Achte Stufe des Erweiterungsplans: Omenleiste, eigene Monstervorräte mit Lösegeld, Splitter und Amulett, Aufträge (docs/RULES.md §29).

### Neu
- **Omenleiste:** Leisten lösen an beiden Enden aus und können umgedreht werden (`flipTrack`, Rückseite `back`).
- **Eigene Monstervorräte:** `pool` an Monstern, `spawnMonster` mit `pool`, Lösegeld oder Wiedererscheinen beim Besiegen, Schwellen im Format (z. B. ab 4 ausliegenden dreht sich der Eingang um).
- **Splitter und Amulett:** gemeinsame Splitter; mit dem Amulett sperrt jeder fehlende Splitter einen Würfel.
- **Aufträge:** Monster mit `contract` werden nicht zur Trophäe, sondern gegen Trophäen zu Beginn der Bewegung erfüllt.
- Monster mit `formats` nur in bestimmten Spielformaten.
- Anzeige: Splitter in der Kopfleiste, Auftragsfeld in der Bewegungsphase, Lösegeld-Auswahl.
- Testpaket 1.11.0 mit dem Format „Die Flussfahrt“ (Fähre mit Wrack-Rückseite, Leiste „Dunkles Wasser“, 5 Flussvolk-Gegner, 3 Splitter, 2 Aufträge, 2 Spezialabenteuer).

### Geändert
- Offline-Cache `elderlikes-0.21.0`.

## [0.20.0] – 2026-12-13

Siebte Stufe des Erweiterungsplans: Stürme, gemeinsamer Vorrat und Tagesleiste (docs/RULES.md §28).

### Neu
- **Sturmmarken:** verdeckt, begrenzter Vorrat, höchstens 4 je Abenteuer; wer ein Abenteuer beginnt, deckt die Marken dort auf. Volle Abenteuer kosten zu Mitternacht Verhängnis.
- **Gemeinsamer Vorrat:** gewinnen und verlieren; fehlender Vorrat kostet Leben; optional Mitternachtsfolgen bei Vorrat 0.
- **Tagesleiste und Jahreszeit** über Leisten mit Feldeffekten; Formateffekte zu Mitternacht optional zuerst (`midnightFirst`).
- Effekte `placeStorms`, `removeStorms`, `gainSupply`, `loseSupply`, `loseGame`.
- Anzeige: 🌨-Marke mit Anzahl auf Karten und Kacheln, Vorrat in der Kopfleiste, Sturmmeldungen.
- Testpaket 1.10.0 mit den Formaten „Schneesturm (Sommer)“ und „Schneesturm (Winter)“, Eingang „Das Winterlager“ und 18 Sturmmarken.

### Geändert
- KI meidet Abenteuer mit vielen Sturmmarken leicht.
- Offline-Cache `elderlikes-0.20.0`.

## [0.19.0] – 2026-12-13

Sechste Stufe des Erweiterungsplans: Tore, Begegnungen, Gruppen und mehrfache Mitternacht (docs/RULES.md §27).

### Neu
- **Tore:** Ein Format kann Tore erlauben (`gates`). Ein Portal öffnet dann ein Tor, das ein Abenteuer sperrt; besteht man das Portal-Abenteuer, wird das gesperrte Abenteuer versiegelt. Zu viele Tore → Monster; keine freien Abenteuer → Siegel brechen, +1 Verhängnis.
- **Begegnungen:** Abenteuer mit Begegnungssymbol ziehen beim Betreten eine Begegnungskarte, auch mit Auswahl.
- **Gruppen:** Mitgliedschaft (höchstens eine), Gruppenaufgaben, die für Mitglieder sofort erfüllt sind, und Gruppenbonus beim Bestehen.
- **Mehrfache Mitternacht:** optional kostet jede weitere Mitternacht im selben Zug 1 Verhängnis.
- Effekte `openGate`, `closeGate`, `joinGroup`, `leaveGroup`, `drawEncounter`.
- Anzeige: Tor- und Siegelmarken auf Karten und Kacheln, gesperrter Ort nicht wählbar, ⚑ im Reiter für Mitglieder, Begegnungen als Auswahlfenster.
- Testpaket 1.9.0 mit dem Format „Die Nebelstadt“ (6 Stadt-Abenteuer, zweites Portal, 6 Begegnungen, 2 Gruppen).

### Geändert
- Offline-Cache `elderlikes-0.19.0`.

## [0.18.0] – 2026-12-13

Fünfte Stufe des Erweiterungsplans: verdeckte Abenteuer, Etappen und Spezialabenteuer (docs/RULES.md §26).

### Neu
- **Verdeckte Abenteuer:** Ein Format kann Abenteuer verdeckt auslegen. Sichtbar sind Name und Schwierigkeit der Rückseite; wer hinzieht, deckt auf (erst Rückseiteneffekt, dann „Beim Betreten“). Verdeckte Karten wirken zu Mitternacht mit der Rückseite.
- **Etappen:** eigene Abenteuer- und Ereignisstapel je Format, Wechsel per Effekt `nextStage`.
- **Spezialabenteuer:** liegen außerhalb der Stapel, kommen über das Format oder `placeAdventure` ins Spiel, bekommen keine Monster und verschwinden, wenn sie bestanden sind.
- Effekte `revealAdventure`, `discardAdventure`.
- Testpaket 1.8.0 mit dem Format „Über den Pass“ (Rückseiten für alle Aufträge, Etappe 2 mit 6 Aufträgen, Spezialaufträge „Der Aufbruch“ und „Die Passhöhe“).

### Geändert
- Paketprüfung zählt Abenteuer des Hauptstapels; weitere Stapel und Spezialabenteuer werden extra gezählt.
- Offline-Cache `elderlikes-0.18.0`.

## [0.17.0] – 2026-12-13

Vierte Stufe des Erweiterungsplans: Segen und Fluch (docs/RULES.md §25).

### Neu
- **Segen:** zusätzlicher Würfel zu Beginn jedes Abenteuers; verfällt beim Scheitern oder Erwachen; doppelter Segen → Hinweis oder Karte nach Wahl.
- **Fluch:** Fluchwürfel wird mitgewürfelt und nimmt bei gleichem Ergebnis sich und einen anderen Würfel weg; verfällt beim Bestehen oder Erwachen; ein zweiter Fluch kostet die Figur. Segen und Fluch heben sich gegenseitig auf.
- Effekte `bless`, `curse`, Aufgabenkosten `cost: "curse"`, Würfelrollen `blessing` und `curse` in `dice.json`.
- Anzeige: ☀/☾ im Reiter, Fluchwürfel mit Erklärung unter dem Wurf.
- Testpaket 1.7.0: Segens- und Fluchwürfel, „Segen erbitten“ in der Wachkapelle, Expertenereignis „Der Fluch der Nebelhexe“.

### Geändert
- Die KI meidet Aufgaben mit Fluch als Kosten, wenn sie schon verflucht ist.
- Offline-Cache `elderlikes-0.17.0`.

## [0.16.1] – 2026-12-13

### Behoben
- **Uhr über Mitternacht hinaus:** Kostet die letzte Aufgabe eines Abenteuers Zeit oder stellt ein Ereignis zu Mitternacht die Uhr vor, rückt die Uhr regelgerecht zweimal vor (Aufgabe bzw. Ereignis plus Uhrphase, Mitternacht genau einmal, Regelheft: „XII oder später“). Die Einblendung lässt den Zeiger jetzt erst bis 12 laufen, dort schlägt es Mitternacht, dann rückt er weiter; der Text sagt „Die Uhr wurde zusätzlich vorgestellt: noch 3 Züge bis Mitternacht“. Vorher sprang der Zeiger kommentarlos auf III.
- Erreicht die Uhr mitten im Zug 12 (Aufgabe mit Zeitkosten), zeigt die Kopfleiste „Mitternacht am Zugende“ statt „noch 4 bis Mitternacht“, die Einblendung heißt „Die Zeit verrinnt“ statt „Der Zug ist vorbei“.
- Offline-Cache `elderlikes-0.16.1`.

## [0.16.0] – 2026-12-13

Dritte Stufe des Erweiterungsplans: Spielformate mit Eingängen und Szenarioleisten, Fertigkeiten und Relikte (docs/RULES.md §24).

### Neu
- **Spielformat** in der Vorbereitung wählbar, wenn das Paket welche hat. Ein Format bringt Eingänge statt der Basis, Szenarioleisten, Aufbau- und Mitternachtseffekte mit.
- **Eingänge:** mehrere Orte mit eigenen Aktionen (Kosten in Trophäen/Hinweisen), optional mit Basisfunktionen, Pflicht-Eingänge, schließen/öffnen und umdrehen (Rückseite). In der Ortsleiste, der Übersicht und als eigener Aktionsbildschirm.
- **Szenarioleisten** in der Kopfleiste mit Feldern, die beim Betreten oder beim Schieben über das Ende wirken.
- **Fertigkeiten und Relikte** als neue Kartenarten. Relikte holen vor dem Wurf Würfel zurück, auch abgelegte. Gegenstände können Effekte nach der Benutzung haben (`after`).
- Neue Effekte `closeEntrance`, `openEntrance`, `flipEntrance`, `advanceTrack`, `retreatTrack`.
- Testpaket „Die Feste am Nebelpass“ 1.6.0 mit dem Format „Die Belagerung“ (3 Eingänge, Belagerungsleiste), einer Fertigkeit und einem Relikt.

### Geändert
- Die KI nutzt Eingänge und zieht zum Heilen an einen Eingang mit Basisfunktionen.
- Offline-Cache `elderlikes-0.16.0`.

## [0.15.1] – 2026-12-13

### Geändert
- **Würfelsperren in der Übersicht:** Sperrt ein Abenteuer einen Würfel, zeigt seine Kachel in der Ortsübersicht jetzt neben dem Trophäenwert einen kleinen Würfel in dessen Farbe mit Schloss 🔒 (Tippen/Hovern: „Sperrt: Seeglaswürfel“).
- Offline-Cache `elderlikes-0.15.1`.

## [0.15.0] – 2026-12-13

Zweite Stufe des Erweiterungsplans: die drei Module aus „Grave Consequences“ (docs/RULES.md §23). Jedes ist eine eigene Spieloption, Standard aus.

### Neu
- **Phobien:** Verstand 0 vor dem Erwachen kostet nicht mehr die Figur. Sie zieht eine Phobie, Verstand wieder voll, +1 Verhängnis. Die vierte Phobie kostet die Figur. Phobien wirken sofort, über Auslöser (Zugbeginn, Mitternacht, Ortswechsel, Terror, Abenteuer bestanden/gescheitert) oder als Regel im eigenen Zug. Anzeige im Reiter (😱) und im Rucksack.
- **Grabinschriften:** Geht eine Figur verloren, wird eine gezogen und abgehandelt.
- **Epischer Endkampf:** Kampfkarten bestimmen, wer in jeder Runde zuerst angreift, und bringen Zusatzeffekte; Kampfereignisse dazwischen. Die aktuelle Karte steht in der Endkampf-Anzeige.
- Neue optionale Paketdatei `modules.json` mit Schema (docs/PACKS.md). Das Testpaket „Die Feste am Nebelpass“ 1.5.0 und „Die Flut von Kingsport“ 1.2.0 (8 Phobien, 6 Grabinschriften, 8 Kampfkarten) bringen Karten mit.
- docs/PACKS.md beschreibt jetzt auch die Bausteine aus 0.14.0.

### Geändert
- Ereignis-Regeln (`rules`) liegen jetzt als gemeinsame Definition im Schema und gelten auch für Phobien.
- Offline-Cache `elderlikes-0.15.0`.

## [0.14.0] – 2026-12-13

Erste Stufe des Erweiterungsplans: gemeinsame Bausteine, die mehrere Erweiterungen brauchen (docs/RULES.md §22).

### Neu
- **Auswahl während eines Effekts:** Effekt `choose` (eine von zwei oder drei Effektlisten), `gain` an eine Figur nach Wahl (`target: "any"`), Gegenstand einer Art abgeben (`loseItem` mit `deck`), Monster verschwindet nach Wahl (`returnMonster`). Ein neues Auswahlfenster zeigt die Möglichkeiten mit Vorschlag; nicht abhandelbare Möglichkeiten werden nicht angeboten.
- **Neue Effekte:** `skipClock` (Uhr rückt nicht vor), `loseKey` (Siegel verlieren, sonst +1 Verhängnis).
- **Beim Betreten** (`onEnter`) an Abenteuern, **Aufgabenkosten Verhängnis** (`cost: "doom"`).
- **Monster mit Mitternachtseffekt** (`midnight`) und **Reihenfolgepfeil** (`ordered`), **Erzfeind mit Mitternachtseffekt**. Feste Reihenfolge zu Mitternacht: Erzfeind, Monster, Abenteuer, Ereignis.
- **Dilemma-Ereignisse** (`options`) und **Expertenereignisse** (`expert`) mit neuer Spieloption „Expertenereignisse“ (Standard aus, nur bei Paketen mit solchen Ereignissen sichtbar).
- Testpaket „Die Feste am Nebelpass“ 1.4.0 zeigt die Bausteine: Beim Betreten des Stalls, Irrlicht zu Mitternacht, Expertenereignis „Verrat am Tor“.
- Test: Jede Meldung der Engine und jeder Effekttyp hat einen Text in der Sprachdatei.

### Behoben
- Meldung „verliert stattdessen …“ beim selbst gewählten Verlust (0.13.0) hatte keinen Text.

### Geändert
- Offline-Cache `elderlikes-0.14.0`.

## [0.13.0] – 2026-12-13

### Neu
- **Verlust selbst wählen:** Heißt es „1 Ausdauer oder 1 Verstand“ (auch beim Senken des Maximums, z. B. beim Angriff eines Großen Alten), fragt die App jetzt, was sinken soll. Vorgeschlagen ist der höhere Wert, die Vorschau zeigt die Werte danach und warnt, wenn die Figur dabei verloren ginge. Neue Spieloption „Verlust selbst wählen“, Standard an. Aus: Es trifft wie bisher automatisch den höheren Wert.

### Geändert
- **Helfen wie im Regelheft:** Die Helferin verliert 1 Ausdauer oder Verstand nur noch, wenn die unterstützte Aufgabe scheitert. Wurde ihr Würfel zum Lösen einer Aufgabe verwendet, bleibt sie verschont, auch wenn das Abenteuer danach scheitert.
- Offline-Cache `elderlikes-0.13.0`.

## [0.12.1] – 2026-12-13

Abgleich der Engine mit dem Regelheft der Grundlage, Abschnitt für Abschnitt.

### Behoben
- **Erwachen zu Mitternacht:** Erwacht der Erzfeind während der Mitternachtsabwicklung (durch einen Mitternachtseffekt oder das Verhängnis des neuen Ereignisses), greift er jetzt sofort an. Bisher kam sein erster Angriff erst eine Mitternacht später.
- **Welcher Würfel gesperrt wird:** Eine neue Sperre nimmt jetzt den Würfel, der den Spieler am wenigsten kostet: zuerst einen im Versuch schon verbrauchten, dann einen unbenutzten, erst danach einen aus dem aktuellen Wurf und ganz zuletzt fokussierte oder per Zauber gesicherte Würfel. Bisher traf es stur den ersten freien, auch einen gesicherten Würfel, obwohl andere frei waren.
- **Figur geht mitten im Zug verloren:** Monster, die sie in diesem Zug schon besiegt hatte, gehen zurück in den Pool, statt als Trophäe an die Ersatzfigur zu fallen.
- `ignoresLock` an einer Fähigkeit (Zusatzwürfel trotz Sperre, RULES.md §7) war beschrieben, aber nicht umgesetzt. Jetzt wirkt es und ist im Paketschema erlaubt. Die eingebauten Pakete nutzen es nicht.

### Geändert
- docs/RULES.md: Liste der Effekttypen korrigiert (`lockDie` gibt es nicht als Effekt, Sperren laufen über das Feld `lock`; ergänzt um `loseMax`, `healFull`, `removeDoom`, `loseItem`). Neuer Abschnitt 21 mit dem Ergebnis des Abgleichs.
- Offline-Cache `elderlikes-0.12.1`.

## [0.12.0] – 2026-12-13

### Neu
- **Die Verhängnisleiste ist sichtbar:** Statt Zahl und Balken zeigt die Kopfleiste jetzt die einzelnen Felder der Leiste. Belegte Felder sind rot, Monsterfelder haben einen Punkt, Sonderfelder eine Raute, das letzte Feld (Erwachen) ist abgerundet. Ein neues Verhängnis springt sichtbar auf sein Feld; kurz vor dem Ende pulsieren die belegten Felder.
- **Leiste antippen erklärt sie:** Ein Fenster zeigt alle Felder groß mit Nummer und Symbol, darunter, was auf welchem Feld geschieht (Monster erscheint, Effekt des Sonderfelds, Erwachen), wie viele Felder bis zum Erwachen bleiben und wann das nächste Monster- oder Sonderfeld kommt. Im Endkampf zeigt es, wie viel Verhängnis noch abzutragen ist.
- **Sonderfelder für Pakete:** Erzfeinde können in `bosses.json` → `doomSpaces` Felder mit eigenen Effekten haben (`{ "at": 6, "effects": [...] }`). Sie wirken jedes Mal, wenn das Verhängnis das Feld erreicht, aber nicht mehr im Endkampf. Das letzte Feld ist dem Erwachen vorbehalten. Der Validator prüft Lage und doppelte Felder. Erreichte Sonderfelder erscheinen als eigene Meldung.
- Die Erzfeinde der eingebauten Pakete haben je ein bis zwei Sonderfelder (Kingsport 1.1.0, Nebelpass 1.3.0), z. B. verlieren alle 1 Verstand oder ein zusätzliches Monster erscheint. Vater Dagon wird dadurch etwas schwerer.

### Geändert
- Pakete mit `doomSpaces` brauchen App 0.12.0 (`minEngine`).
- Offline-Cache `elderlikes-0.12.0`.

## [0.11.1] – 2026-12-13

### Neu
- **Vorschläge beim Würfeln (💡):** Im Würfelbereich erscheinen Gegenstände oder die Fähigkeit der Figur, die gerade helfen. Ein Tipp setzt sie ein, die passenden Würfel wählt die App selbst.
  - Vor dem Wurf: Zusatzwürfel holen (Verbündete und Fähigkeit immer, Einweg-Gegenstände nur bei schweren Orten und beim Großen Alten).
  - Nach dem Wurf, wenn noch nichts passt: Seite ändern, aber nur, wenn danach wirklich eine Aufgabe lösbar ist (mit Anzeige „👁 wird zu 📖“). Kostenloser Neuwurf genau der Würfel, die zu keiner Aufgabe passen (gestrichelt markiert).
  - Kreatur am Ort sofort besiegen, wenn ein Gegenstand das kann; heilen, wenn Gesundheit oder Verstand auf 1 steht.
  - Einweg-Gegenstände tragen den Zusatz „wird verbraucht“. Jeder Vorschlag wird vorher per Probelauf geprüft; nichts geschieht ohne Tipp.
- Engine: `suggestUses(state, pack)` liefert die Vorschläge als fertige Aktionen.

### Geändert
- **Hinweis ohne Auswahl wirft alle Würfel neu:** Ist nach einem Wurf kein Würfel angetippt, heißt der Knopf „Hinweis: alle neu werfen“ und wirft für einen Hinweis den ganzen Wurf neu. Mit Auswahl bleibt es wie bisher („Hinweis: Auswahl neu werfen“). Regelkonform nach §6.4 („beliebig viele Würfel“).
- Engine: Aktion `reroll` kennt `all: true` (alle Würfel des Wurfs). Funktioniert auch mit echten Würfeln am Tisch.
- Offline-Cache `elderlikes-0.11.1`.

## [0.11.0] – 2026-12-13

### Neu
- **Die Zeit läuft sichtbar:** Am Ende jedes Zugs zoomt die Uhr aus der Kopfleiste groß in die Mitte, der Zeiger tickt hörbar ein Viertel weiter, darunter steht, wie viele Züge bis Mitternacht bleiben (bzw. dass eine neue Runde beginnt). Antippen überspringt. Sanduhr und Segmentring machen das genauso mit.
- **Mitternacht schlägt:** Der Bildschirm wird dunkelrot, die Uhr schlägt dreimal (bei jedem Schlag eine Welle und ein Zucken), groß erscheint „Mitternacht“. Erst danach kommt das neue Ereignis.
- **Ticken im letzten Zug:** Steht die Uhr kurz vor Mitternacht, tickt sie leise im Sekundentakt.
- Neue Klänge `tick` und `tock` (Uhrwerk), Pakete können sie in `sounds.json` ersetzen.

### Geändert
- **Belohnung als Fenster:** Nach einem geschafften (oder gescheiterten) Abenteuer und nach einem besiegten Monster erscheint ein Fenster mit großem ✓ bzw. ✗ und darunter der Belohnung bzw. Strafe als Marken (Symbol + Zahl, je Figur). „Weiter“ schließt es. Der Streifen, der oben stehen blieb, bis man ihn wegtippte, ist weg.
- **Reihenfolge nach dem Zug:** erst Ergebnis, dann die Uhr, dann Mitternacht/Ereignis, dann Gerät weitergeben.
- **„Was geschieht“ lesbarer:** Meldungen sind nach Ursache gegliedert (z. B. „Mitternacht“, „Neues Ereignis“, „Schrecken!“), die Folgen stehen darunter als Marken je Figur statt als einzelne Textzeilen. Siegel und Verhängnis zeigen den neuen Stand („→ 2/4“).
- **Verlauf nach Zügen:** Im Rucksack ist der Verlauf jetzt in Züge gegliedert („Runde 3 · Name“), neuester Zug oben, mit denselben Marken. Würfelwürfe und ähnliche Kleinigkeiten fehlen dort, damit das Wichtige auffällt.
- Kleine Meldungen ohne Fenster schweben kurz oben ein und verschwinden nach 4,5 Sekunden von selbst.
- Verlaufseinträge merken sich Zug, Runde und Spieler am Zug (für die Gliederung; ältere Spielstände funktionieren weiter).
- Offline-Cache `elderlikes-0.11.0`.

## [0.10.0] – 2026-12-12

### Geändert
- **Belohnung und Strafe auf einen Blick:** Statt Fließtext zeigen Orte ihre Folgen jetzt als Marken mit Symbol und Zahl, z. B. „🔎 +2“ oder „Verstand −1“. Gutes ist grün, Schlechtes rot, unabhängig davon, wo es steht (auch beim Schrecken und um Mitternacht).
  - **Übersicht (⊞):** Jede Kachel hat zwei Zeilen: ✓ was es beim Schaffen gibt, ✗ was beim Scheitern droht.
  - **Ortskarte:** Belohnung, Strafe, Schrecken und Mitternacht stehen als Marken mit Namen direkt unter den Aufgaben, der Stimmungstext rückt darunter.
  - Symbole kommen aus dem Paket (`visuals.json` → `icons`), sonst nimmt die App Ersatzsymbole. Der volle Text bleibt als Beschriftung für Vorlesehilfen erhalten.
- Offline-Cache `elderlikes-0.10.0`.

## [0.9.0] – 2026-12-07

### Neu
- **Sanduhr als Uhr-Darstellung** (`visuals.json` → `clockFace.style: "hourglass"`): Oben liegt der Sand für die Züge bis Mitternacht, unten der verronnene. Pro Zug rinnt ein Viertel durch, ein feiner Sandstrahl läuft, im letzten Zug wird der Rest rot. Rückt die Uhr vor, wackelt die Sanduhr kurz. Farben über `--clock-sand` und `--clock-frame` in `theme.css`. Pakete mit Sanduhr sollten `minEngine` 0.9.0 setzen.
- Offline-Cache `elderlikes-0.9.0`.

## [0.8.0] – 2026-12-07

### Geändert
- **Uhr als Zifferblatt:** Oben links steht jetzt eine richtige Uhr mit Zeiger statt des Segmentrings. Pro Zug springt der Zeiger ein Viertel weiter, oben bei 12 (rote Marke) schlägt es Mitternacht. Die vergangene Zeit ist hell getönt, das letzte Viertel vor Mitternacht rot, im letzten Zug wird es kräftiger und der Zeiger rot. Rückt die Uhr vor, dreht sich der Zeiger sichtbar weiter. Daneben steht „noch N bis …“ in Worten.

### Neu
- **Pakete können die Uhr anpassen** (`visuals.json` → `clockFace`): `style: "ring"` schaltet für Settings, in denen eine Uhr nicht passt, auf den bisherigen Segmentring zurück; `image` setzt ein eigenes Zifferblatt-Bild (der Zeiger kommt von der App). Farben über `--clock-face`, `--clock-rim`, `--clock-tick` und `--clock-hand` in `theme.css`. Beschrieben in docs/PACKS.md, geprüft vom Validator.
- Offline-Cache `elderlikes-0.8.0`.

## [0.7.0] – 2026-12-07

### Neu
- **Neues Standardpaket „Die Flut von Kingsport“** (Cthulhu-Setting, Paket-ID `kingsport`, 1.0.0): Hafenstadt in Neuengland im Herbst 1926. Seit dem großen Sturm träumt die Stadt von einer versunkenen Stadt, und die Flut steigt.
  - Eigene Begriffe: Flut (statt Verhängnis), Bannsiegel, Orte, Anderswelten, Kreaturen, Nachrichten der Nacht, Hafenglocke, Seemannsheim mit Hafenarzt und Trödler am Kai.
  - Eigene Würfel (Knochen-, Seeglas- und Tiefseewürfel) mit neuen Symbolen: Spur, Wissen, Wagnis, Schrecken, Fügung.
  - 24 Orte, 4 Anderswelten (Traumlande, Yuggoth, R’lyeh, Plateau von Leng), 12 Kreaturen, 3 Große Alte (Cthulhu, Vater Dagon, Yog-Sothoth), 20 Nachrichten der Nacht, 24 Gegenstände, 8 Ermittler.
  - Atmosphäre: Titelbild, Hintergrund, 71 Kartenbilder (Orte, Ermittler, Kreaturen, Große Alte, Nachrichten), eigene Symbole, Farben „Seeglas und Grünspan“, Überschriften in IM FELL English (OFL).
  - Musik für alle Szenen (Hafen bei Nacht, steigende Flut, Erwachen, Morgengrauen, Versunken) und 8 eigene Klänge (u. a. Schiffsglocke um Mitternacht, Bannsiegel, Kreatur, Nebelhorn beim Erwachen).
  - Bilder und Klänge sind selbst erzeugt; die Generatoren liegen unter `tools/art/`.

### Entfernt
- Paket „Arkham“ (Museum). Ermittler, Verbündete und die Spielwerte sind ins neue Paket umgezogen. Ein laufender Spielstand mit dem alten Paket lässt sich nicht fortsetzen.

### Geändert
- Offline-Cache `elderlikes-0.7.0`.

## [0.6.0] – 2026-12-07

### Geändert
- **Neues Spiel-Layout „Spieltisch“**: Der Spielbildschirm passt auf eine Handyseite, die Seite selbst scrollt nicht mehr. Nur die Kartenfläche in der Mitte scrollt bei Bedarf.
- **Kopfleiste mit Uhr-Ring:** Ein Ring zeigt, wie viele Züge es noch bis Mitternacht sind (Zahl in der Mitte, das letzte Stück steht für Mitternacht und wird im letzten Zug rot). Daneben die Leisten für Verderben und Schlüssel, darunter das aktuelle Ereignis (antippen zeigt Details).
- **Reiter für alle Figuren:** Die aktive Figur steht als breiter Reiter mit allen Werten oben. Ein Tipp öffnet Fähigkeit, Ausrüstung und Verlauf als Blatt von unten. Die anderen Figuren zeigen kompakt Ausdauer und geistige Gesundheit.
- **Ortswahl:** Statt einer langen Liste zeigt die Mitte einen Ort groß. Die Ortsleiste darunter springt zu jedem Ort (☠ markiert Monster, ● Figuren dort), ‹ › und Wischen blättern. ⊞ öffnet eine Kachelübersicht aller Orte mit Aufgaben, Monstern, freien Monsterplätzen und Figuren. „Hierhin gehen“ sitzt immer unten am Daumen.
- **Zug- und Würfelbereich unten:** Runde, Schritt des Zugs, Zurück (↶) und Aufgeben (⚑) stehen in einer Zeile über den Würfeln und Knöpfen. Im letzten Zug vor Mitternacht erscheint dort der Hinweis in Rot.
- Alles setting-neutral: Farben, Schriften, Symbole und Begriffe kommen weiter nur aus dem Paket (theme.css, visuals.json, terms.json).
- Kurzanleitung an das neue Layout angepasst.
- Offline-Cache `elderlikes-0.6.0`.

## [0.5.1] – 2026-12-07

### Geändert
- **Monsterplätze sichtbar:** Jede Abenteuerkarte zeigt ihre freien Monsterplätze direkt an der Aufgabe. Eine gestrichelte rote Linie markiert, welche Aufgabe (oder welcher Teil davon) ersetzt würde, mit dem Hinweis „Platz für …“. Ein zusätzlicher Platz erscheint als eigene gestrichelte Zeile unter den Aufgaben.
- **Monster platzieren:** Jede Wahl nennt den Platz (z. B. „ersetzt Aufgabe 1“) und zeigt die betroffene Aufgabe durchgestrichen mit der Monsteraufgabe daneben („→“) bzw. „+“ bei einer zusätzlichen Aufgabe. Bei zufälliger Platzierung nennt die Meldung den Platz ebenfalls.
- **Nach der Ortswahl** scrollt die Ansicht zum Anfang der gewählten Karte (unter der Kopfleiste), nicht mehr zum Seitenanfang.
- **Eigene Werte immer sichtbar:** Die Kopfleiste zeigt jetzt die aktive Figur mit Ausdauer, geistiger Gesundheit, Hinweisen und Trophäen. Der Knopf 🎒 öffnet Fähigkeit und Ausrüstung als Blatt von unten, mit „Benutzen“-Knöpfen. Die große Figurenkarte zeigt nur noch die anderen Figuren.
- Offline-Cache `elderlikes-0.5.1`.

## [0.5.0] – 2026-12-07

### Neu
- **Schritt zurück:** In der Zugleiste nimmt „↶ Zurück“ den letzten Schritt des laufenden Zugs zurück, auch mehrmals hintereinander (bis zu 30 Schritte). Gedacht für Fehlgriffe, etwa einen versehentlichen Wurf.
- Fair bleibt es, weil der Zufall mit zurückgesetzt wird: Wer nach dem Zurücknehmen noch einmal würfelt, bekommt dieselben Augen. Über das Ende des eigenen Zugs hinaus geht es nicht zurück, und nach Spielende gar nicht mehr.
- Die Statistik zählt die zurückgenommenen Schritte („Schritte zurück“).
- **Mit echten Würfeln spielen** (Spieloption, Standard aus): Ihr würfelt am Tisch mit normalen W6 und tippt die Augen ein, Würfel für Würfel. Die Zahlentasten zeigen, welches Symbol jede Zahl bei dieser Würfelart bedeutet. Im Spiel zeigen die Würfel die Zahl groß und das Symbol klein. Einzelne Würfe kann man trotzdem die App würfeln lassen.
- Engine: `diceNeeded()` nennt die Würfel, für die eine Aktion Augen braucht; `faceOfPip()` übersetzt eine Zahl in die Würfelseite.

### Geändert
- Offline-Cache `elderlikes-0.5.0`.

## [0.4.3] – 2026-12-07

### Geändert
- „Aufgeben“ liegt nicht mehr zwischen den Würfelknöpfen, sondern oben in der Zugleiste (⚑ Aufgeben…). Vor dem Aufgeben fragt die App nach und nennt die Strafe; „Weiterspielen“ ist die hervorgehobene Wahl.
- Nach der Wahl eines Abenteuers (oder der Basis) springt die Ansicht nach oben, sodass Zugleiste und Karte sichtbar sind.

### Behoben
- Die Meldung „Terror! Effekte treffen …“ erscheint nur noch, wenn auf der Karte oder einem aktiven Ereignis wirklich ein Terror-Effekt steht. Vorher kam sie bei jedem Terror-Würfel, auch ohne Wirkung.
- Offline-Cache `elderlikes-0.4.3`.

## [0.4.2] – 2026-12-07

Klarere Darstellung von Monstern auf Abenteuern (Rückfrage von Daniel). Die Regeln waren schon richtig umgesetzt (RULES.md §11), waren aber schlecht zu erkennen.

### Geändert
- Jede Monsteraufgabe zeigt jetzt, wie sie zur Karte steht: „statt“ mit der durchgestrichenen gedruckten Aufgabe (bzw. dem ersetzten Teil) oder „zusätzlich zu den Aufgaben der Karte“.
- Die Monsterzeile unter einer Karte zeigt nur noch Name, Trophäen und Sperre, nicht noch einmal die Aufgabe. Vorher sah das wie eine weitere Aufgabe aus.
- Offline-Cache `elderlikes-0.4.2`.

## [0.4.1] – 2026-12-07

Verbesserungen aus Daniels Test von 0.4.0: weniger Klicks beim Würfeln, Uhr und Zugende deutlicher, Ergebnisse an der Basis nachvollziehbar.

### Geändert
- **Weiterwürfeln statt „Fehlwurf“:** Passt keine Aufgabe, tippst du höchstens einen Würfel an, den du behalten willst, und dann „Behalten und weiterwürfeln“ (oder eine Figur am selben Ort hält ihn). Der abzulegende Würfel wird automatisch gewählt und es wird sofort weitergewürfelt: ein Klick statt bisher vier. Abgelegt wird immer ein Standardwürfel, Zusatzwürfel zuletzt, nie der behaltene. Da alle übrigen Würfel ohnehin neu geworfen werden, ist das regelkonform (RULES.md §6.3 ergänzt).
- Hinweis-Neuwurf heißt jetzt „Hinweis: Auswahl neu werfen“ und zeigt, wie viele Hinweise übrig sind.
- **Uhr deutlicher:** Kopfleiste zeigt „noch N bis Mitternacht“, die Zugleiste einen Satz dazu (rot, wenn nach diesem Zug Mitternacht ist), die Gerätübergabe zeigt Runde und Uhr. Nach jedem Zug meldet die App „Zug vorbei“ mit dem Stand der Uhr, bei neuer Runde „Runde N beginnt“.
- **Ergebnisse an der Basis:** Suchen zeigt ein Fenster mit dem geworfenen Würfel, der Tabelle der Ergebnisse und dem, was du bekommen oder verloren hast. Kaufen und Bezahlen erscheinen ebenfalls in den Meldungen.
- Kurzanleitung und Kurzregeln an den neuen Ablauf angepasst; das Wort „Fehlwurf“ kommt in der Oberfläche nicht mehr vor.
- Offline-Cache `elderlikes-0.4.1`.

## [0.4.0] – 2026-12-07

Mehr Entscheidungen für die Spieler, ein optionaler Ellenbogen-Modus, Statistik über Partien, eine Kurzanleitung und eine aufgeräumte Spielansicht. Balancing ist bewusst unverändert. Spielstände aus 0.3.x laufen weiter (Spielstandformat bleibt 1, neue Optionen gelten dort als aus).

### Hinzugefügt
- **Monsterplatz selbst wählen** (Option, Standard an): Erscheint ein Monster und gibt es mehr als einen möglichen Platz, fragt die App, an welches Abenteuer es kommt. Angezeigt werden Art des Platzes (zusätzliche Aufgabe, ersetzt Aufgabe N, ersetzt einen Teil, angehängt), die Aufgaben des Abenteuers und wer dort steht. So steht es in `docs/RULES.md` §11; bisher entschied der Zufall.
- **Ersatzfigur selbst wählen** (Option, Standard an): Geht eine Figur verloren, wählt der Spieler die neue aus den unbenutzten Figuren (mit Werten und Fähigkeit). Entspricht §10.3; bisher Zufall. Die Startfiguren waren schon vorher wählbar.
- **Ellenbogen-Modus** (Option ab 2 Figuren, Standard aus, neuer Regelabschnitt §18): Ihr gewinnt oder verliert weiter gemeinsam, aber jeder sammelt **Ruhm** (Trophäenwert bestandener Abenteuer und besiegter Monster, 3 je gewonnenem Siegel). Einmal pro Tag zu Zugbeginn **Beute klauen** (zufälliger Gegenstand einer anderen Figur), **Hilfe gegen Anteil** (wer hilft, bekommt bei Erfolg die Hälfte des Ruhms, aufgerundet), **Plündern** (die Habe verlorener Figuren geht reihum an die anderen statt zurück in die Stapel). Rangliste auf dem Endbildschirm.
- **Statistik** (Hauptmenü, Spielmenü, Endbildschirm): Partien, Siege, Niederlagen, Siegquote, Ø Runden, schnellster Sieg, Serien, Auswertung nach Gegner und nach Figur, Summen und die letzten 10 Partien. Gespeichert nur auf dem Gerät (localStorage), jede Partie genau einmal, löschbar.
- **Kurzanleitung** in 8 kurzen Seiten mit den Begriffen des gewählten Pakets. Erscheint beim ersten Spiel automatisch, danach über Hauptmenü und Spielmenü.
- Engine: Aktionen `choose` und `steal`, `pendingChoice()`, `monsterOptions()`, `fameRanking()`, Spieloptionen über `createGame(pack, { options })`. Solange eine Entscheidung offen ist, lehnt die Engine andere Aktionen ab (`pendingChoice`). Die Simulations-Strategie trifft offene Entscheidungen automatisch.

### Geändert
- Spielansicht: Neue Zugleiste zeigt, wer dran ist und welcher Schritt läuft (1. Ort wählen, 2. Handeln, 3. Uhr), mit einem Satz, was jetzt zu tun ist. Würfel und Knöpfe eines Versuchs bleiben beim Scrollen unten sichtbar. „Neu würfeln“ zeigt die vorhandenen Hinweise. Das Ereignis zeigt an, dass es sich aufklappen lässt.
- Das Menü ☰ beendet die Partie nicht mehr sofort, sondern öffnet ein Menü: Weiterspielen, Kurzanleitung, Statistik, Zum Hauptmenü.
- Spielvorbereitung: Bereich „Optionen“ mit Schaltern; die Auswahl wird für die nächste Partie gemerkt.
- Offline-Cache `elderlikes-0.4.0`.

## [0.3.1] – 2026-12-07

Fehlerbehebung aus Daniels Test mit einem kleinen Paket.

### Behoben
- Abenteuer wurden nicht mehr nachgezogen, sobald der Stapel aufgebraucht war: Plätze blieben leer, bis jemand Trophäen ausgab und dadurch ein schon gespieltes Abenteuer zurück in den Stapel kam. Jetzt wird der Abenteuer- bzw. Portalstapel neu gemischt, sobald er leer ist (alle Karten, die gerade nicht ausliegen, auch bereits bestandene). Es liegen immer 6 verschiedene Abenteuer aus, und das eben bestandene kommt nicht sofort wieder, wenn es andere gibt. Regel angepasst in `docs/RULES.md`, Abschnitt 17.
- Leere Abenteuerplätze in gespeicherten Partien werden zu Beginn des nächsten Zugs aufgefüllt.
- Ausgegebene Abenteuer-Trophäen landen nicht doppelt im Stapel.

### Geändert
- Offline-Cache `elderlikes-0.3.1`.

## [0.3.0] – 2026-12-07

Atmosphäre-Rahmen für Pakete: Bilder, Symbole, Schriften und Hintergrundmusik. Alles optional und setting-neutral; das Paketformat bleibt 1, ältere Pakete laufen unverändert.

### Hinzugefügt
- Neue optionale Paketdatei `visuals.json` (Schema `schemas/visuals.schema.json`): Titelbild (`cover`), Hintergrundbild (`background`, Deckkraft `backgroundOpacity`), Bilder je Karte (`cards`: Figuren, Abenteuer, Monster, Erzfeinde, Ereignisse, Gegenstände), Symbole für Ressourcen und Uhr (`icons`, als SVG-Text oder Bilddatei) und eigene Schriften für Überschriften und Text (`fonts`). Die App zeigt die Bilder in Spielvorbereitung, Kartenköpfen, Figurenleiste, Monstern, Gegenständen, Ereignis, Endkampf und Endbildschirm.
- Hintergrundmusik: `sounds.json` kennt jetzt `music` mit je einem Stück für `setup` (Spielvorbereitung), `game`, `boss` (Erwachen/Endkampf), `victory` und `defeat`. Stücke laufen in Schleife (Sieg/Niederlage einmal), werden beim Wechsel überblendet und pausieren, wenn die App im Hintergrund ist. Eigener Musik-Schalter (♫), getrennt vom Ton-Schalter; erscheint nur, wenn das Paket Musik hat.
- `minEngine` in `pack.json` wird jetzt geprüft: Ein Paket, das eine neuere App braucht, wird mit verständlicher Meldung abgelehnt.
- GitHub-Action `release.yml`: legt bei jedem Push auf `main` automatisch Git-Tag und GitHub-Release zur Version in `package.json` an, falls noch nicht vorhanden.
- Neue Theme-Variable `--font-flavor` für Stimmungstexte (Standard: Überschriftenschrift), damit eine verspielte Überschriftenschrift lange Texte nicht unlesbar macht.
- Testpaket 1.2.0: Titelbild und Ressourcen-Symbole als Beispiel für `visuals.json`.

### Geändert
- Größenbegrenzung beim Import je Dateiart: Klänge 2 MB, Musik 8 MB, Bilder 2 MB, Schriften 1 MB, alles zusammen 40 MB. `validate-pack`/`build-pack` prüfen fehlende Dateien und Größen für alle Arten. `build-pack` packt zusätzlich die Ordner `music/` und `fonts/` ein.
- SVG aus Paketen (Würfelsymbole, Ressourcen-Symbole) wird vor dem Einfügen bereinigt (keine Skripte, Ereignis-Attribute oder externen Verweise), da Pakete importiert werden können.
- Offline-Cache `elderlikes-0.3.0`; der Service Worker cacht auch `visuals.json`, Bilder, Schriften und Musik eingebauter Pakete.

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
