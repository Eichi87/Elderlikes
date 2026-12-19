# Elderlikes – Spielregeln (abstrakt)

Status: freigegeben am 2026-12-06 (Regelstand 1.0). Ergänzt mit App-Version 0.4.0: Spieloptionen (Abschnitt 18). Mit dem Regelheft abgeglichen am 2026-12-13 (App 0.12.1, Abschnitt 21).

Diese Datei beschreibt die Spielmechanik der Engine setting-neutral. Alle Namen in `code`-Schreibweise sind abstrakte IDs. Wie sie im Spiel heißen, legt das jeweilige Paket in `terms.json` fest. Die Mechanik ist inspiriert vom Spielprinzip kooperativer Würfelspiele. Texte, Karten und Grafiken stammen ausschließlich aus diesem Projekt.

Markierung „(ergänzt)“: Die Regel ist in der Grundlage nicht eindeutig geregelt und wurde nach einer veröffentlichten FAQ des Originalverlags festgelegt. Markierung „(Projektentscheidung)“: Auch dort nicht geregelt, Festlegung durch dieses Projekt.

## 1. Überblick

- Kooperativ: Alle Spieler gewinnen oder verlieren gemeinsam.
- Jeder Spieler führt eine **Figur** (`character`). Die Figuren erledigen **Abenteuer** (`adventure`), um **Siegel** (`res_key`) zu sammeln.
- Ein **Erzfeind** (`boss`) erwacht, wenn seine **Verhängnisleiste** (`res_doom`) voll ist.
- Eine **Uhr** treibt die Zeit voran. Zu jeder **Mitternacht** tritt ein neues **Ereignis** (`event`) in Kraft.
- Vorrang: Stehen diese Regeln und eine Karte (oder ein Monster) im Widerspruch, hat die Karte Vorrang.

## 2. Ressourcen pro Figur

| ID | Bedeutung |
|---|---|
| `res_health` | Körperliche Belastbarkeit. Startwert = Maximum laut Figur. |
| `res_sanity` | Seelische Belastbarkeit. Startwert = Maximum laut Figur. |
| `res_clue` | Hinweise. Jeder Hinweis erlaubt einen Neuwurf (siehe 6.4). |
| `res_victory` | Trophäen. Sie entstehen aus erledigten Abenteuern und besiegten Monstern und dienen als Währung. |

- Heilung kann das Maximum nie überschreiten.
- Effekte können auch das Maximum selbst senken.
- Verluste „nach Wahl“ (`res_health` oder `res_sanity`) wählt der betroffene Spieler. In der App nur mit der Option „Verlust selbst wählen“ (Standard an), sonst trifft es den höheren Wert (siehe 18).
- Fällt `res_health` oder `res_sanity` auf 0, ist die Figur **verloren** (siehe 10).

Gemeinsame Ressourcen: `res_key` (gesammelte Siegel) und `res_doom` (Marker auf der Verhängnisleiste).

## 3. Würfel

Drei Würfeltypen mit je 6 Seiten. Symbole:

| ID | Bedeutung |
|---|---|
| `sym_a` | Zählsymbol mit Wert 1 bis 4. Mehrere Würfel werden addiert. |
| `sym_b` | Typ B (neutrales Bildsymbol) |
| `sym_c` | Typ C (neutrales Bildsymbol) |
| `sym_d` | Typ D. Löst bei einem Fehlwurf Terroreffekte aus (siehe 6.3). |
| `sym_e` | Joker. Zählt nach Wahl als `sym_a` mit Wert 4 oder als `sym_b`, `sym_c` oder `sym_d`. |

| Würfel | Anzahl | Seiten |
|---|---|---|
| `die_base` | 6 | a1, a2, a3, b, c, d |
| `die_bonus_1` | 1 | a1, a2, a3, a4, b, c |
| `die_bonus_2` | 1 | a2, a3, a4, b, c, e |

- Die Zusatzwürfel kommen nur über Effekte ins Spiel, typischerweise durch Abgabe eines Gegenstands.
- Von jedem Zusatzwürfel gibt es nur ein Exemplar.
- Ist ein Zusatzwürfel in diesem Zug bereits verloren gegangen (abgelegt), kann er im selben Zug nicht erneut beschafft werden.

## 4. Aufbau

1. Uhr auf Mitternacht stellen (Position 0 von 4).
2. Erzfeind wählen oder zufällig bestimmen. Er legt fest:
   - Länge der Verhängnisleiste und welche Felder Monster auslösen
   - benötigte Siegel
   - Kampfaufgabe
   - Sonderregel für die ganze Partie
   - Angriff
3. Monsterpool bilden. Monster, die an einen bestimmten Erzfeind gebunden sind, kommen nur mit diesem hinein.
4. Abenteuerstapel mischen und **6** Abenteuer offen auslegen. Stapel für Portal-Abenteuer (`adventure_portal`) mischen.
5. Gegenstandsstapel getrennt mischen: einfache Gegenstände, besondere Gegenstände, Zauber, Verbündete.
6. Jeder Spieler erhält eine Figur (zufällig oder gewählt):
   - volle `res_health` und `res_sanity`
   - Startausrüstung laut Figur
   - Standort: Basis
7. Startspieler zufällig bestimmen.
8. Erstes Ereignis ziehen und sofort abhandeln. Dabei finden keine Mitternachtseffekte statt.

Beim Auslegen von Karten (Aufbau, Nachziehen, Ereignis) gilt: Trägt eine Karte ein Sperrsymbol, wird der passende Würfel sofort gesperrt (siehe 7).

## 5. Zugablauf

Die Spieler sind reihum am Zug. Ein Zug hat drei Phasen:

1. **Bewegung:** Die Figur zieht auf ein beliebiges offenes Abenteuer, ein Portal-Abenteuer oder die Basis. Sie darf auch stehen bleiben. Es gibt keine Entfernungen.
2. **Aktion:**
   - Auf einem Abenteuer: Abenteuerversuch (siehe 6).
   - Auf der Basis: eine Basisaktion (siehe 8).
3. **Uhr:** Die Uhr rückt um eine Position vor (entspricht 3 Stunden). Hat sie in diesem Zug Mitternacht erreicht oder überschritten, folgt nach dem Zug die Mitternachtsabwicklung (siehe 9).

## 6. Abenteuerversuch

### 6.1 Aufbau eines Abenteuers

Ein Abenteuer besteht aus:

- Trophäenwert
- einer oder mehreren **Aufgaben**
- optional einem **Reihenfolge-Flag**: Die Aufgaben müssen dann in Listenreihenfolge gelöst werden, sonst in beliebiger Reihenfolge
- Belohnungen, Strafen und optionalem Terroreffekt
- optionalen Sperrsymbolen und Monsterplätzen
- optionalen Mitternachtseffekten

Eine Aufgabe ist eine Liste von **Bedingungen**:

- `sym_a` mit Mindestsumme N. Erfüllt durch beliebig viele Würfel, deren Werte zusammen mindestens N ergeben. Überschuss verfällt.
- Je ein Würfel mit `sym_b`, `sym_c` oder `sym_d`.
- Ein Würfel, der eines von zwei genannten Symbolen zeigt („oder“-Bedingung).
- **Kosten**, die beim Lösen sofort fällig werden:
  - X `res_sanity`
  - X `res_health`
  - Uhr um eine Position vorstellen

Würden die Kosten `res_health` oder `res_sanity` auf 0 oder darunter senken, darf die Aufgabe nicht gelöst werden.

### 6.2 Würfeln und Lösen

1. Der Pool startet mit allen nicht gesperrten `die_base`, plus Zusatzwürfeln aus Effekten.
2. Alle Würfel im Pool werfen.
3. Höchstens **eine** Aufgabe pro Wurf lösen. Dafür werden Würfel aus dem Wurf und gesicherte Würfel (siehe 6.5) der Aufgabe zugeordnet. Zugeordnete Würfel scheiden für den Rest des Versuchs aus. Kosten der Aufgabe sofort zahlen.
4. Sind noch Aufgaben offen, mit den übrigen Würfeln erneut werfen.
5. Sind alle Aufgaben gelöst, ist das Abenteuer **erledigt** (siehe 6.6).

### 6.3 Fehlwurf

- Ein Wurf, mit dem der Spieler keine Aufgabe löst, ist ein **Fehlwurf**. Das gilt auch, wenn er freiwillig nicht löst, etwa weil die Lösung zu viele Würfel kosten würde.
- **Terror:** Zeigt bei einem Fehlwurf mindestens ein Würfel `sym_d`, greifen sofort alle Terroreffekte des Abenteuers und des aktuellen Ereignisses. Das geschieht vor dem Ablegen.
- Danach legt der Spieler einen Würfel seiner Wahl ab. In der App geschieht das automatisch (ab 0.4.1): Da alle übrigen Würfel neu geworfen werden, zählt nur die Würfelart. Abgelegt wird ein Standardwürfel, ein Zusatzwürfel erst, wenn kein anderer übrig ist, und nie der Würfel, der gesichert werden soll (Projektentscheidung).
- Anschließend darf er genau eine der Optionen **Fokussieren** oder **Helfen lassen** nutzen (siehe 6.5).
- Muss der letzte Würfel abgelegt werden, ist das Abenteuer **gescheitert**.
- Ein Spieler darf jederzeit freiwillig scheitern.

### 6.4 Hinweise

- Nach einem Wurf, bevor er ausgewertet wird, darf der aktive Spieler 1 `res_clue` ausgeben und beliebig viele Würfel dieses Wurfs neu werfen.
- Das ist beliebig oft wiederholbar, solange Hinweise vorhanden sind.
- Ein Neuwurf ist kein neuer Wurf im Sinne von „einmal pro Wurf“-Fähigkeiten.

### 6.5 Würfel sichern

| Art | Wann | Regeln |
|---|---|---|
| **Fokussieren** | nach einem Fehlwurf, nach dem Ablegen | Einen Würfel mit seinem Ergebnis auf der eigenen Figur ablegen. Höchstens einmal pro Zug. Nicht im selben Wurf, in dem eine Aufgabe gelöst wird. |
| **Helfen lassen** | nach einem Fehlwurf, nach dem Ablegen | Eine andere Figur auf demselben Abenteuer stimmt zu, und ein Würfel wird mit seinem Ergebnis bei ihr abgelegt. Höchstens einmal pro Wurf. Jede Figur kann höchstens einmal pro Zug helfen. Scheitert der aktive Spieler an der unterstützten Aufgabe, verliert die Helferin nach Wahl 1 `res_health` oder 1 `res_sanity`. Technisch: Die Strafe fällt an, wenn das Abenteuer scheitert, ohne dass ihr Würfel zum Lösen einer Aufgabe verwendet wurde (ab 0.13.0; vorher bei jedem Scheitern). |
| **Zauber** | nach einem Wurf | Gesicherte Würfel bleiben über Züge hinweg liegen und dürfen von jedem Spieler in dessen Zug genutzt werden. |

Nach einem Fehlwurf ist nur Fokussieren **oder** Helfen lassen erlaubt. In späteren Würfen desselben Zugs ist die jeweils andere Option möglich.

Für alle gesicherten Würfel gilt:

- Sie zählen bei späteren Würfen zum Lösen einer Aufgabe mit.
- Sie werden selbst nicht neu geworfen.
- Gesicherte Würfel aus Fokussieren und Helfen verfallen am Ende der Aktionsphase.

Zusätzlich für Zauber:

- Ein Zauber kann seine Würfel auch freigeben, damit sie wieder mitgeworfen werden. Es dürfen einzelne Würfel oder alle zugleich freigegeben werden.
- Ein leerer Zauber wird abgeworfen und kann nicht nachgeladen werden.
- Wird ein gesicherter Würfel gesperrt, verlässt er den Zauber.

### 6.6 Ende des Versuchs

**Erledigt:**

1. Der Spieler erhält die Belohnungen.
2. Das Abenteuer geht als Trophäe in seinen Besitz.
3. Alle Figuren auf diesem Abenteuer kehren zur Basis zurück.
4. Ein normales Abenteuer wird sofort aus dem Stapel ersetzt. Ein Portal-Abenteuer wird nicht ersetzt.

**Gescheitert:**

1. Der Spieler erleidet die Strafen.
2. Die gelösten Aufgaben werden zurückgesetzt.
3. Die Figur bleibt auf dem Abenteuer stehen.

**In beiden Fällen:**

- Monster, deren Aufgabe gelöst wurde, gehen am Ende der Aktionsphase als Trophäe an den Spieler, und zwar vor den Strafen.
- Zusatzwürfel, die nicht gesperrt oder gesichert sind, kehren in den Vorrat zurück.

### 6.7 Belohnungen und Strafen

Belohnungen und Strafen sind Listen von Effekten. Effekttypen der Engine:

| Effekt | Wirkung |
|---|---|
| `gain` / `lose` | Ressource ändern, mit `res` und `amount` |
| `drawItem` | Karte ziehen, mit `deck`: `item_common`, `item_rare`, `spell` oder `ally` |
| `gainKey` | Siegel gewinnen |
| `openPortal` | Portal-Abenteuer ziehen und zusätzlich auslegen. Es gibt keine Obergrenze. |
| `spawnMonster` | Monster erscheint (siehe 11) |
| `addDoom` | Verhängnis hinzufügen (siehe 12) |
| `removeDoom` | Verhängnis entfernen |
| `addDie` | Zusatzwürfel erhalten |
| `failAdventure` | Abenteuer scheitert sofort |
| `discardDice` | Würfel bestimmter Symbole ablegen |
| `advanceClock` | Uhr vorstellen |
| `loseMax` | Maximum von `res_health` oder `res_sanity` senken |
| `healFull` | Ressource(n) voll auffüllen |
| `loseItem` | zufälligen Gegenstand verlieren |

Würfel sperren ist kein Effekt, sondern ein Feld `lock` an Abenteuer, Ereignis oder Monster (siehe 7).

Eine Belohnung, die ein Monster erscheinen lässt, darf es auch auf das gerade neu ausgelegte Abenteuer setzen.

## 7. Gesperrte Würfel

- Ein Sperrsymbol an Abenteuer, Ereignis oder Monster bindet sofort einen Würfel des genannten Typs. Das gilt auch dann, wenn der Würfel gerade gesichert ist.
- Welcher Würfel es trifft, wählt im Original der Spieler. Die App nimmt den günstigsten: einen im Versuch verbrauchten, dann einen unbenutzten, dann einen aus dem Wurf, zuletzt einen fokussierten oder per Zauber gesicherten (Projektentscheidung, ab 0.12.1).
- Gesperrte Würfel sind nicht verfügbar.
- Die Sperre endet, wenn ihre Quelle abgehandelt ist:
  - Abenteuer: wenn es erledigt ist
  - Ereignis: beim nächsten Ereigniswechsel
  - Monster: wenn es besiegt ist
- Ist ein Würfel mehrfach gesperrt, werden die Sperren in der Reihenfolge ihres Entstehens abgearbeitet. Frei ist er erst, wenn alle Sperren gelöst sind.
- Fähigkeiten, die Zusatzwürfel geben, umgehen keine Sperre. Ausnahme: Eine Karte erlaubt es ausdrücklich (Flag `ignoresLock`).

## 8. Basis (Aktionsort)

Pro Zug genau eine dieser Aktionen:

1. **Heilen:**
   - kostenlos 1 `res_health` oder 1 `res_sanity`
   - für 2 Trophäen eine der beiden Ressourcen voll auffüllen
   - für 4 Trophäen beide voll auffüllen
2. **Suchen:** 1 `die_base` werfen. Das Ergebnis lässt sich durch nichts verändern. Ergebnisse:

   | Wurf | Folge |
   |---|---|
   | `sym_a` (beliebiger Wert) | 1 `res_health` oder 1 `res_sanity` verlieren |
   | `sym_b` | 1 Hinweis |
   | `sym_c` | 1 einfacher Gegenstand |
   | `sym_d` | 1 Zauber |
3. **Kaufen:** genau ein Artikel. Preise in Trophäen:

   | Preis | Artikel |
   |---|---|
   | 1 | Hinweis |
   | 2 | einfacher Gegenstand |
   | 3 | besonderer Gegenstand |
   | 4 | Zauber |
   | 5 | Verbündeter |
   | 10 | Siegel |

**Bezahlen mit Trophäen:**

- Trophäen werden in ganzen Stücken mit ihrem Wert eingesetzt und beliebig kombiniert.
- Überzahltes geht verloren, Wechselgeld gibt es nicht.
- Ausgegebene Abenteuer kommen unter ihren Stapel, ausgegebene Monster zurück in den Pool.

## 9. Uhr und Mitternacht

- Die Uhr hat 4 Positionen. Jede Uhrphase und jede Aufgabe mit Zeitkosten rückt sie um eine Position vor.
- Die Mitternachtsabwicklung findet **nach** dem Zug statt, in dem die Uhr Mitternacht erreicht oder überschritten hat, und zwar höchstens einmal pro Zug (ergänzt).
- Beispiel: Uhr auf IX, die letzte Aufgabe kostet Zeit → Uhr XII; Uhrphase → III. Mitternacht wird einmal abgehandelt, danach sind es noch 3 Züge bis Mitternacht. Ebenso, wenn das neue Ereignis die Uhr sofort vorstellt.
- Ablauf der Mitternacht:
  1. Alle „zu Mitternacht“-Effekte offener Karten abhandeln, auch wenn niemand auf dem Abenteuer steht. Dazu gehören auch einmalige „nächste Mitternacht“-Effekte des aktuellen Ereignisses.
  2. Altes Ereignis unter den Stapel legen. Seine Sperren enden. Neues Ereignis ziehen und den Sofort-Effekt ausführen. Ein Ereignis kann als `persistent` markiert sein und bleibt dann über den Wechsel hinaus aktiv.
  3. „Einmal pro Tag“-Fähigkeiten werden wieder verfügbar.
- Tritt ein „zu Mitternacht“-Effekt genau beim Mitternachtsschlag ins Spiel, greift er sofort (ergänzt).

## 10. Figur verloren

Fällt `res_health` oder `res_sanity` auf 0:

1. +1 Verhängnis.
2. Die Habe der Figur geht zurück in die Stapel bzw. den Pool: Gegenstände, Verbündete, Abenteuer-Trophäen, Monster-Trophäen und Hinweise.
3. Der Spieler wählt eine neue Figur aus den unbenutzten. Sie startet mit vollen Werten und Startausrüstung und spielt ab der nächsten Runde. In der App nur mit der Option „Ersatzfigur selbst wählen“ (Standard an), sonst zufällig (siehe 18).
4. Gibt es keine unbenutzte Figur mehr, scheidet der Spieler aus.
5. Geschieht der Verlust im eigenen Zug, geht der Spieler direkt in die Uhrphase. Monster, die die Figur in diesem Zug besiegt hat, gehen zurück in den Pool.
6. Löst der Verlust das Erwachen aus, scheidet der Spieler aus, ohne Ersatz.

## 11. Monster

- **Erscheinen:** Ein zufälliges Monster aus dem Pool kommt auf einen freien **Monsterplatz** eines offenen Abenteuers. Bei mehreren freien Plätzen wählt der Spieler. In der App nur mit der Option „Monsterplatz selbst wählen“ (Standard an), sonst zufällig (siehe 18). Gibt es keinen freien Platz, wählt der Spieler ebenso unter den Abenteuern mit den wenigsten angehängten Monstern. Ein Monster bringt eine eigene Aufgabe, einen Trophäenwert und gegebenenfalls ein Sperrsymbol sowie einen Effekt beim Besiegen mit.
- **Monsterplätze** gibt es in drei Arten:
  - `extra`: Die Monsteraufgabe kommt als zusätzliche Aufgabe hinzu.
  - `replace`: Die Monsteraufgabe ersetzt die gedruckte Aufgabe vollständig.
  - `partial`: Die Monsteraufgabe ersetzt nur einen markierten Teil der Bedingungen. Gelöst ist sie erst, wenn Monster- und Restbedingungen im selben Wurf erfüllt sind.
- **Kein freier Platz:** Das Monster kommt als zusätzliche letzte Aufgabe an ein beliebiges Abenteuer. Dabei wird gleichmäßig verteilt: Kein Abenteuer erhält ein zweites angehängtes Monster, bevor alle eines haben. Bei Abenteuern mit Reihenfolge-Flag wird es zur letzten Aufgabe.
- **Besiegen:** Die Monsteraufgabe wird gelöst. Auch wenn das Abenteuer danach scheitert, gilt das Monster als besiegt. Es geht als Trophäe an den Spieler, seine Sperren lösen sich, und sein Effekt beim Besiegen tritt ein.
- **Effekte mit Besiegen:** Effekte wie `defeatMonster` besiegen ein beliebiges Monster ohne seine Aufgabe. Bei `partial` bleiben die übrigen Bedingungen bestehen.
- **Leerer Pool:** Ist der Pool leer, erscheint kein Monster (Projektentscheidung).

## 12. Verhängnis und Erwachen

- Jedes Verhängnis belegt das nächste freie Feld der Leiste. Auf Monsterfeldern erscheint zusätzlich ein Monster.
- **Sonderfelder (Erweiterung, ab 0.12.0):** Ein Erzfeind kann Felder mit eigenen Effekten haben. Sie wirken, sobald das Verhängnis das Feld erreicht (auch erneut), nach einem Monster auf demselben Feld und nicht mehr im Endkampf.
- **Leiste voll:**
  - Haben die Spieler im selben Moment die nötigen Siegel erreicht, gewinnen sie.
  - Sonst erwacht der Erzfeind.
  - Lag der Auslöser in Belohnungen oder Strafen, werden diese erst vollständig abgehandelt.
- **Vorzeitiges Erwachen:** Erwacht der Erzfeind durch einen Effekt vorzeitig, wird die Leiste aufgefüllt.

**Beim Erwachen:**

1. Das aktuelle Ereignis endet und gibt seine Sperren frei.
2. Würfel, die durch Abenteuer oder Monster gesperrt sind, gehen für den Rest der Partie verloren.
3. Alle Abenteuer und Monster verlassen das Spiel.
4. Alle Figuren stehen beim Erzfeind und bleiben dort.
5. Wer gerade am Zug ist, geht direkt in die Uhrphase.

## 13. Endkampf

Ablauf jedes Zugs:

1. **Angriff:** Der Spieler würfelt auf die Kampfaufgabe des Erzfeinds. Jede Lösung entfernt 1 Verhängnis. Die verwendeten Würfel sind verbraucht, mit dem Rest wird weitergewürfelt. Bei einem Fehlwurf wird 1 Würfel abgelegt, bis keiner mehr übrig ist.
   - Nicht erlaubt: Fokussieren und Helfen.
   - Erlaubt: Hinweise, Gegenstände, Zauber, Verbündete und Fähigkeiten.
2. **Uhr:** Die Uhr rückt wie gewohnt vor. Statt eines Ereignisses folgt zu Mitternacht der **Angriff des Erzfeinds**. Mitternachtseffekte gibt es nicht mehr.

Weitere Regeln im Endkampf:

- Durch Angriffe hinzukommendes Verhängnis lässt keine Monster mehr erscheinen.
- Eine Figur, die im Endkampf verloren geht, fügt 1 Verhängnis hinzu und wird nicht ersetzt. Ihr Spieler führt danach nur noch die Uhrphase aus.
- Fallen Erwachen und Mitternacht zusammen, greift der Erzfeind sofort an.

## 14. Sieg und Niederlage

- **Sieg:**
  - Die gesammelten Siegel erreichen den geforderten Wert des Erzfeinds, oder
  - im Endkampf wird das letzte Verhängnis entfernt.
- **Niederlage:** Alle Figuren sind verloren und es gibt keinen Ersatz mehr.

## 15. Fähigkeiten, Gegenstände, Verbündete

- Jede Figur hat eine Sonderfähigkeit. Mögliche Taktungen:
  - einmal pro Wurf (ein Neuwurf zählt nicht als neuer Wurf)
  - einmal pro Tag (frei ab Mitternacht)
  - dauerhaft
- „Einmal pro Wurf“-Fähigkeiten wirken nur im eigenen Zug. Ausgelöste Fähigkeiten können auch in fremden Zügen wirken, wenn die Karte es sagt (ergänzt).
- Eigene Gegenstände, Hinweise, Zauber und Verbündete werden nur im eigenen Zug eingesetzt, sofern die Karte nichts anderes sagt.
- Gegenstände werden nach Gebrauch unter ihren Stapel gelegt.
- Verbündete bleiben beim Besitzer, bis ihr Effekt endet.
- Heil-Gegenstände dürfen auch Kosten in `res_health` oder `res_sanity` bezahlen (ergänzt).

## 16. Spielerzahl

- Die Grundlage erlaubt 1 bis 8 Spieler. Einzelspieler-Regeln nennt sie nicht.
- Dieses Projekt unterstützt 1 bis 4 Figuren, von einer Person oder reihum am selben Gerät gesteuert (Projektentscheidung).

## 17. Leere Stapel (Projektentscheidung)

- Ist ein Gegenstandsstapel leer, wird nichts gezogen.
- Ist der Abenteuer- oder Portalstapel aufgebraucht, werden alle Karten dieser Art, die gerade nicht ausliegen, neu gemischt, auch bereits bestandene (die Trophäen der Figuren bleiben davon unberührt). So bleiben immer 6 Abenteuer ausgelegt, auch bei kleinen Paketen (ab Version 0.3.1).
- Dasselbe Abenteuer liegt nie zweimal gleichzeitig aus. Ein Abenteuerplatz bleibt nur leer, wenn es keine Karte gibt, die nicht schon ausliegt.

## 18. Spieloptionen (Projektentscheidung, ab Version 0.4.0)

Vor jeder Partie einstellbar. Die App merkt sich die Auswahl für die nächste Partie.

| Option | Standard | Wirkung |
|---|---|---|
| Monsterplatz selbst wählen | an | Abschnitt 11: Bei mehreren möglichen Plätzen wählt der Spieler. Aus: Zufall. |
| Ersatzfigur selbst wählen | an | Abschnitt 10.3: Der Spieler wählt die neue Figur aus den unbenutzten. Aus: Zufall. |
| Verlust selbst wählen | an | Abschnitt 2: Bei Verlusten nach Wahl entscheidet der Spieler. Aus: Es trifft den höheren Wert (ab 0.13.0). |
| Sturmmarken selbst verteilen | an | Abschnitt 28.1: Jede Sturmmarke legen die Spieler selbst. Aus: aufs Abenteuer mit den wenigsten Marken (ab 0.23.0). Nur bei Paketen mit Sturmmarken. |
| Ellenbogen-Modus | aus | Nur ab 2 Figuren. Regeln siehe unten. |

Technisch: Entsteht eine solche Entscheidung mitten in einer Effektkette, setzt die Engine das Monster bzw. die Figur zunächst vorläufig (zufällig) ein und fragt danach. Bis die Entscheidung getroffen ist, ist keine andere Aktion möglich. Eine gewählte Ersatzfigur ersetzt die vorläufige vollständig (volle Werte, eigene Startausrüstung).

### Ellenbogen-Modus

Das Spiel bleibt kooperativ: Sieg und Niederlage gelten weiterhin für alle. Zusätzlich sammelt jeder Spieler **Ruhm**. Ruhm ist keine Ressource und kann nicht ausgegeben werden.

- **Ruhm:** Wer ein Abenteuer besteht, erhält dessen Trophäenwert als Ruhm. Wer ein Monster besiegt, erhält dessen Trophäenwert. Jedes Siegel bringt dem Spieler, der es gewinnt oder kauft, 3 Ruhm. Ausgegebene Trophäen kosten keinen Ruhm. Ruhm gehört dem Spieler und bleibt bei einer Ersatzfigur erhalten.
- **Hilfe gegen Anteil:** Wer beim Helfen (6.5) einen Würfel gesichert hat, erhält bei Erfolg des Abenteuers die Hälfte des Ruhms für das Abenteuer, aufgerundet. Bei mehreren Helfern nimmt jeder die Hälfte des Rests. Der Rest geht an den aktiven Spieler. Monster-Ruhm geht immer an den aktiven Spieler.
- **Beute klauen:** Einmal pro Tag (frei ab Mitternacht), zu Beginn des eigenen Zugs vor der Bewegung: Der Spieler nimmt einen zufälligen Gegenstand (auch Zauber oder Verbündeten) einer anderen Figur. Ein dauerhafter Bonus auf ein Maximum wechselt mit. Nicht im Endkampf.
- **Plündern:** Geht eine Figur verloren, verteilen sich ihre Gegenstände reihum auf die anderen Figuren, beginnend mit der nächsten in Zugreihenfolge, statt in die Stapel zurückzukehren. Trophäen und Hinweise gehen wie gewohnt zurück.
- **Wertung:** Am Ende zeigt die App eine Rangliste nach Ruhm. Wer vorn liegt, ist die ruhmreichste Figur der Partie, auch wenn die Gruppe verloren hat.

## 19. Schritt zurück (App-Funktion, ab Version 0.5.0)

Kein Teil der Spielregeln, sondern eine Hilfe gegen Fehlgriffe.

- Zurücknehmen lassen sich nur Schritte des laufenden Zugs. Endet der Zug oder die Partie, wird der Verlauf geleert.
- Der Zufall wird mit zurückgesetzt. Ein erneuter Wurf in derselben Lage zeigt dieselben Augen, ein Zurücknehmen bringt also keinen neuen Wurf.
- Wer einen Wurf zurücknimmt und dann woanders würfelt, kennt die nächsten Augen schon. Das lässt sich nicht ganz verhindern. Deshalb zählt die Statistik jedes Zurücknehmen offen mit.
- Der Verlauf lebt nur im Speicher. Nach dem Neuladen der App ist er leer.

## 20. Mit echten Würfeln spielen (Spieloption, ab Version 0.5.0)

Vor Spielbeginn wählbar, Standard: aus. Nur möglich, wenn jede Würfelart des Pakets genau sechs Seiten hat.

- Gewürfelt wird am Tisch mit normalen W6. Die App fragt bei jedem Wurf die Augen der Reihe nach ab, Würfel für Würfel, und nennt dabei die Würfelart (z. B. Zusatzwürfel).
- Die gewürfelte Zahl N bedeutet die N-te Seite dieser Würfelart in der Paketdefinition. Die Eingabetasten zeigen zu jeder Zahl das Symbol, die Würfel im Spiel zeigen die Zahl groß und das Symbol klein.
- Das gilt für alle Würfe: Versuche, Weiterwürfeln, Neuwürfeln durch Fähigkeiten oder Gegenstände und das Suchen in der Basis.
- Für einzelne Würfe kann man stattdessen die App würfeln lassen.
- Technisch: Die Aktion trägt die Augen (`faces`). Ohne Augen würfelt die Engine wie gewohnt per Zufall, so bleibt die KI unverändert.

## 21. Abgleich mit dem Regelheft (2026-12-13, App 0.12.1)

Die Engine wurde Abschnitt für Abschnitt mit dem Regelheft der Grundlage (deutsche Neuauflage) verglichen.

**Behoben in 0.12.1:**

- Erwachen während der Mitternachtsabwicklung: Der Erzfeind greift sofort an (§13).
- Wahl des gesperrten Würfels (§7).
- Monster einer im eigenen Zug verlorenen Figur gehen nicht an die Ersatzfigur (§10).
- `ignoresLock` umgesetzt (§7).

**Bewusste Abweichungen und Automatiken (unverändert):**

- Entscheidungen innerhalb von Effekten trifft die App selbst: welche Trophäen beim Bezahlen abgegeben werden (möglichst wenig Überzahlung), welcher Würfel nach einem Fehlwurf abgelegt wird (§6.3).
- 1 bis 4 Figuren statt 1 bis 8 (§16), leere Stapel (§17), Spieloptionen und Ellenbogen-Modus (§18), Schritt zurück (§19), echte Würfel (§20), Sonderfelder der Verhängnisleiste (§12).
- Seit 0.13.0 auf Daniels Wunsch wie im Regelheft: Hilfe-Strafe nur, wenn die unterstützte Aufgabe nicht gelöst wurde; Verlust nach Wahl entscheidet der Spieler (Option, Standard an).
- Fähigkeiten, die im Original auch im Zug anderer Spieler wirken, nutzt die App nur im eigenen Zug.

## 22. Bausteine aus den Erweiterungen (ab App 0.14.0)

Die Erweiterungen bringen viele kleine Regeln mit, die mehrere von ihnen teilen. Die Engine kennt sie als Bausteine, die jedes Paket nutzen kann. Alte Pakete ändern sich dadurch nicht.

### 22.1 Auswahl während eines Effekts

- `{"type": "choose", "options": [[…], […]]}`: zwei oder drei Effektlisten, der Spieler wählt eine. Möglichkeiten, die gerade nicht abzuhandeln sind (z. B. einen Gegenstand abgeben ohne Gegenstand), sind nicht wählbar. Bleibt nur eine, gilt sie sofort. Geteilte Belohnungen und Strafen („A oder B“) werden so geschrieben.
- `gain` mit `"target": "any"`: Eine Figur nach Wahl erhält den Gewinn. Vorgeschlagen ist die mit dem niedrigsten Wert. Ab 0.29.0 geht `target: "any"` auch bei `lose`, `loseMax`, `healFull`, `drawItem`, `loseItem`, `bless`, `curse`, `gainFragment` und `loseFragment` (nicht bei Siegeln und Verhängnis), etwa für Eingänge, an denen man „eine Figur wählt, die den Effekt ausführt“. Bei Verlusten ist die Figur mit dem höchsten Wert vorgeschlagen.
- `loseItem` mit `deck`: Der Spieler gibt einen Gegenstand dieser Art ab und wählt, welchen.
- `returnMonster`: Ein Monster nach Wahl verschwindet vom Tisch und geht zurück in den Pool (keine Trophäe).
- Das Auswahlfenster markiert die erste Möglichkeit als Vorschlag; die KI nimmt sie.

### 22.2 Neue Effekte

- `skipClock`: Die Uhr rückt am Ende dieses Zuges nicht vor.
- `loseKey`: Die Gruppe verliert ein Siegel. Hat sie keines, steigt stattdessen das Verhängnis um 1.

### 22.3 Abenteuer, Monster, Erzfeind

- `onEnter` an einem Abenteuer: wirkt, wenn eine Figur dorthin zieht. Wer stehen bleibt, ist nicht betroffen.
- Aufgabenkosten `{"cost": "doom", "n": 1}`: Die Aufgabe ist erfüllt, das Verhängnis steigt dafür.
- `midnight` an einem Monster: wirkt zu jeder Mitternacht, solange das Monster unbesiegt ausliegt.
- `ordered` an einem Monster: Die Karte, auf der es lauert, muss in Reihenfolge gelöst werden.
- `midnight` am Erzfeind: wirkt zu jeder Mitternacht, solange er noch schläft.
- Reihenfolge zu Mitternacht: Erzfeind, Spielformat (§24), Monster, Abenteuer, die Mitternachtsfolgen des alten Ereignisses, zuletzt ausgelöste Effekte der Figuren (z. B. Phobien, §23); danach wird das neue Ereignis gezogen.

### 22.4 Ereignisse

- `options` an einem Ereignis (Dilemma): Beim Ziehen wählt der Spieler am Zug eine der Effektlisten für die Gruppe.
- Zwei Teile (Regelheft S. 15, ab App 0.35.0): Jedes Ereignis hat einen **Sofort-Teil** (`immediate` oder `options`), der beim Ziehen ausgeführt wird, und einen **Dauer-Teil**, der gilt, solange das Ereignis offen liegt, also bis zur nächsten Mitternacht: Terror (`terror`), Würfelsperre (`lock`), Regeln (`rules`) oder ein einmaliger Effekt zur nächsten Mitternacht (`nextMidnight`). Mit `persistent` bleibt der Dauer-Teil auch danach.
- `expert: true`: Expertenereignis. Es kommt nur in den Stapel, wenn die Spieloption „Expertenereignisse“ an ist (Standard aus). Die Option erscheint nur bei Paketen, die solche Ereignisse haben.

## 23. Module aus „Grave Consequences“ (ab App 0.15.0)

Drei unabhängige Module, jedes als Spieloption (Standard aus). Die Karten kommen aus `modules.json` des Pakets; ohne Karten erscheint die Option nicht.

### 23.1 Phobien

- Sinkt der Verstand einer Figur vor dem Erwachen auf 0 oder darunter, geht sie nicht verloren. Sie zieht eine Phobie, ihr Verstand wird voll aufgefüllt und das Verhängnis steigt um 1. Die Phobie bleibt, solange die Figur lebt, und lässt sich nicht entfernen.
- Müsste sie eine vierte Phobie ziehen, geht sie stattdessen verloren. Ihre Phobien kommen zurück in den Stapel.
- Ausdauer 0 bleibt tödlich, auch wenn gleichzeitig der Verstand auf 0 fällt.
- Nach dem Erwachen gibt es keine neuen Phobien mehr; vorhandene wirken weiter. Verstand 0 im Endkampf kostet die Figur.
- Wirkung: sofort beim Ziehen (`immediate`), ausgelöst (`triggers`: Zugbeginn, Mitternacht, Ortswechsel, Terror, bestandenes oder gescheitertes Abenteuer) oder als Regel (`rules`, z. B. kein Fokussieren), die im Zug dieser Figur gilt.
- Ist der Phobie-Stapel leer, gibt es keine Phobie: Die Figur geht verloren.

### 23.2 Grabinschriften

Geht eine Figur verloren (auch im Endkampf), wird eine Grabinschrift gezogen, abgehandelt und offen beiseitegelegt. Ihre Effekte treffen die Ersatzfigur, sonst die Figur am Zug. Ist der Stapel leer, gibt es keine mehr.

### 23.3 Epischer Endkampf

- Beim Erwachen (auch zu Mitternacht) wird statt des sofortigen Angriffs die erste Kampfkarte aufgedeckt. Sie sagt, wer in dieser Runde zuerst angreift.
- **Figuren zuerst:** Die Figuren greifen nacheinander an, die Uhr läuft wie gewohnt. Zu Mitternacht greift der Erzfeind an, dann wird die nächste Kampfkarte aufgedeckt.
- **Erzfeind zuerst:** Der Erzfeind greift beim Aufdecken sofort an. Danach greifen die Figuren bis Mitternacht an; zu Mitternacht greift er nicht noch einmal an, sondern die nächste Karte wird aufgedeckt.
- Zusatzeffekte der Karte: beim Aufdecken (`start`), zu Beginn jedes Angriffs einer Figur (`onTurn`), bei jedem Angriff des Erzfeindes (`bossAttack`).
- Kampfereignisse (Karten ohne Reihenfolge) wirken beim Aufdecken; danach wird sofort die nächste Karte aufgedeckt.
- Ist der Stapel aufgebraucht, werden alle Karten außer der aktuellen neu gemischt.

## 24. Aufbau aus Bausteinen, Eingänge, Leisten, Fertigkeiten und Relikte (ab App 0.16.0, Bausteine ab 0.24.0)

### 24.0 Aufbau aus Bausteinen (ab 0.24.0)

Feste Spielformate gibt es nicht mehr (Projektentscheidung, Daniel 2026-12-13). In der Vorbereitung kombiniert man frei, was das Paket in `modules.json` anbietet:

- **Eingänge** (`entrances`): keiner (normale Basis), einer oder mehrere. Der zuerst gewählte ist der Startort und ersetzt die Basis.
- **Leisten** (`tracks`): keine, eine oder mehrere. Eine Leiste ohne eigenes `midnight` rückt zu jeder Mitternacht um 1 vor.
- **Abenteuerstapel** (`decks`): der Grundstapel oder ein Stapel des Pakets. Ein Stapel nennt mit `adventures` die Abenteuer (Feld `deck` an den Karten, ohne Angabe die eigene ID), optional `eventDeck` und `faceUp`.
- **Verdeckt auslegen** (§26): ein Schalter; offen bleiben `faceUp` Abenteuer (Standard 3).
- **Mechaniken** (`mechanics`): je ein Schalter für Tore, mehrfache Mitternacht, Sturmmarken, Vorrat, Amulett-Splitter, Expedition und alle Erzfeind-Monster. Ein Schalter erscheint nur, wenn das Paket die Mechanik in `mechanics` aufführt und die nötigen Inhalte hat (z. B. Portal-Abenteuer für Tore). Die Mechanik bringt ihre Werte mit (`n`, `max`, `start`, `noSupply`) und optional Aufbaueffekte (`setup`).
- Eingänge, Leisten und Stapel können jeweils `setup`, `midnight`, `specials` und `poolThresholds` mitbringen. Gewählt wirken sie alle zusammen. Mitternachtseffekte wirken nach dem Erzfeind; hat eine gewählte Leiste `midnightFirst`, wirken sie davor (§28.3).
- Monster mit `requires` (`entrance`, `track`, `deck` und/oder `mechanic`) kommen nur ins Spiel, wenn das Genannte gewählt ist.
- Wo in §24–30 noch von „Format“ die Rede ist, ist dieser zusammengesetzte Aufbau gemeint: „im Format `storms: true`“ heißt „Schalter Sturmmarken an“ und so weiter.
- **Vorlagen** (`presets`, ab 0.25.0): Ein Paket kann Kombinationen anbieten, die gut zusammenpassen. In der Vorbereitung wählt man „Grundspiel“, eine Vorlage oder „Benutzerdefiniert“; nur dann erscheinen die einzelnen Bausteine. Wechselt man von einer Vorlage zu „Benutzerdefiniert“, sind deren Bausteine vorausgewählt. Aufbau und Optionen sind einklappbar.
- Nicht alle Kombinationen sind ausbalanciert. Effekte, die einen nicht gewählten Baustein betreffen (etwa eine Leiste, die nicht im Spiel ist), bleiben wirkungslos.

### 24.1 Eingänge

- Mit gewählten Eingängen ersetzen diese die Basis. Der erste Eingang ist der Startort: Dort beginnen alle Figuren, und dorthin kehren sie nach einem bestandenen Abenteuer zurück. „Der Eingang“ in Effekten meint diesen ersten Eingang.
- In der Bewegungsphase darf man auf jeden Eingang ziehen. Wer am Ende der Bewegung an einem Eingang steht, würfelt nicht, sondern darf genau eine Aktion dieses Eingangs ausführen (Kosten in Trophäen und/oder Hinweisen bezahlen, dann die Effekte) oder nichts tun.
- Eingänge mit `base` bieten zusätzlich Heilen, Suchen und Laden wie die Basis. Bei einem Pflicht-Eingang (`mandatory`) muss man eine Aktion ausführen, wenn eine bezahlbar ist.
- Geschlossene Eingänge (`closeEntrance`) darf man betreten, ihre Aktionen und Basisfunktionen aber nicht nutzen. `openEntrance` öffnet wieder. Ohne Angabe eines Eingangs trifft es einen zufälligen offenen bzw. geschlossenen.
- `flipEntrance` dreht einen Eingang mit Rückseite um (ohne Angabe den ersten). Die Rückseite hat eigenen Namen, eigene Aktionen und eigene Basisfunktionen.

### 24.2 Szenarioleisten

- Eine Leiste hat Felder 0 bis `length` und einen Startwert. `advanceTrack` rückt den Marker vor, `retreatTrack` zurück.
- Felder mit Effekten wirken, wenn der Marker sie betritt. Felder mit `push` wirken stattdessen, wenn der Marker am Ende steht und noch weiter geschoben wird (wie die Dunkle-Gewässer-Leiste).

### 24.3 Fertigkeiten und Relikte

- Zwei neue Kartenarten: `skill` (Fertigkeit) und `relic` (Relikt). Sie kommen über Effekte ins Spiel (`drawItem`), nicht über den Laden.
- Fertigkeiten mit `perDay` bleiben nach Benutzung liegen und sind einmal pro Tag nutzbar; ohne `perDay` werden sie abgelegt. `loseItem` mit `deck: "skill"` entfernt eine Fertigkeit nach Wahl.
- Relikte nutzen `restoreDice`: vor dem Wurf bis zu `n` Würfel einer Art zurück in den Wurf, auch solche, die nach einem misslungenen Wurf abgelegt wurden, aber nie mehr als vorhanden. Danach wird das Relikt abgelegt.
- Jeder Gegenstand kann `after` haben: Effekte, die nach der Benutzung wirken.

## 25. Segen und Fluch (ab App 0.17.0)

Verfügbar, wenn das Paket je einen Würfel mit `role: "blessing"` und `role: "curse"` hat (Anzahl 1). Ausgelöst durch die Effekte `bless` und `curse` oder die Aufgabenkosten `{"cost": "curse"}`.

- **Gesegnet:** Zu Beginn jedes Abenteuers (nicht im Endkampf) kommt der Segenswürfel dazu. Er ist ein ganz normaler Würfel des Versuchs und geht wie jeder andere verloren (Lösen, Ablegen, Zugende).
- Wer gesegnet ist und erneut gesegnet wird, wählt stattdessen 1 Hinweis oder eine Karte (einfacher Gegenstand, besonderer Gegenstand, Zauber).
- Der Segen verfällt, wenn die Figur an einem Abenteuer scheitert oder der Erzfeind erwacht. Wird eine gesegnete Figur verflucht, verliert sie nur den Segen.
- **Verflucht:** Zu Beginn jedes Abenteuers kommt der Fluchwürfel dazu. Er wird mitgewürfelt, zählt aber für keine Aufgabe, kann nicht abgelegt, fokussiert, neu gewürfelt oder verändert werden und löst keinen Terror aus.
- Nach jedem Wurf und Neuwurf: Zeigt der Fluchwürfel dasselbe Ergebnis (Symbol und Zahl) wie ein anderer Würfel, werden beide abgelegt. Passen mehrere, wählt im Original der Spieler; da die Ergebnisse gleich sind, zählt nur die Würfelart, und die App legt wie beim Fehlwurf zuerst einen Standardwürfel ab, einen Zusatzwürfel zuletzt (ab 0.29.0). Bleibt danach kein Würfel übrig, scheitert der Versuch.
- Der Fluch verfällt, wenn die Figur ein Abenteuer besteht oder der Erzfeind erwacht. Wird eine verfluchte Figur gesegnet, verliert sie nur den Fluch.
- Ein zweiter Fluch kostet die Figur (sie geht verloren).

## 26. Verdeckte Abenteuer, Etappen und Spezialabenteuer (ab App 0.18.0)

- **Stapel:** Abenteuer und Ereignisse können einem Stapel (`deck`) angehören; ohne Angabe gehören sie zum Hauptstapel. Ohne Spielformat spielt man nur mit dem Hauptstapel. Ein Format kann einen anderen Abenteuer- (`deck`) und Ereignisstapel (`eventDeck`) wählen.
- **Verdeckt:** Mit `hidden` im Format liegen zu Beginn nur die ersten `faceUp` Abenteuer offen, alle anderen und alle später nachgelegten verdeckt (sofern sie eine Rückseite `back` haben). Von einer verdeckten Karte sieht man Name und Schwierigkeit der Rückseite, ihre Mitternachtseffekte und ihre Monster.
- Wer auf eine verdeckte Karte zieht, handelt zuerst die Rückseite ab (`onReveal`), dann wird sie aufgedeckt, dann folgen „Beim Betreten“-Effekte, danach der Versuch wie gewohnt. Die Würfelsperre der Vorderseite gilt erst ab dem Aufdecken.
- Zu Mitternacht wirkt eine verdeckte Karte mit der Rückseite (`back.midnight`), nicht mit der Vorderseite.
- Portal-Abenteuer liegen auch bei verdeckten Abenteuern offen. Nur Tore (§27.1) bringen sie verdeckt ins Spiel (ab 0.29.0, vorher kamen alle Portale mit Rückseite verdeckt).
- **Oberste Stapelkarte (ab 0.26.0):** Laut Regelheft ist die Rückseite der obersten Karte des Abenteuerstapels immer bekannt. Die Ortsübersicht zeigt daher Name und Schwierigkeit dieser Rückseite. Ist der Stapel leer, steht dort, dass er neu gemischt wird (die nächste Karte ist dann noch unbekannt).
- Monster dürfen auf verdeckte Karten, aber nur angehängt. Beim Aufdecken kommen sie auf freie Monsterplätze.
- **Etappen:** `nextStage` mit `advDeck` (und/oder `eventDeck`) wechselt den Stapel, aus dem nachgelegt wird. Ausliegende Karten und Trophäen bleiben; Trophäen aus einer anderen Etappe kommen nicht zurück in den Stapel.
- **Spezialabenteuer** (`special`) liegen nie in einem Stapel. Sie kommen durch das Format (`specials`) oder den Effekt `placeAdventure` ins Spiel, werden nicht abgelegt, bekommen keine Monster und verschwinden, wenn sie bestanden sind.
- Weitere Effekte: `revealAdventure` (zufällige verdeckte Karte ohne Rückseiteneffekt aufdecken), `discardAdventure` (ein offenes normales Abenteuer ohne Monster, Figuren und Sperre ablegen und ersetzen).

## 27. Tore, Begegnungen, Gruppen und mehrfache Mitternacht (ab App 0.19.0)

Verfügbar über ein Spielformat (`modules.json` → `formats`). Ohne Format bleibt alles wie im Grundspiel.

### 27.1 Tore

- Ein Format mit `gates: n` erlaubt höchstens `n` offene Tore gleichzeitig. In diesem Format öffnet jeder Effekt `openPortal` (und `openGate`) ein **Tor**: Ein Portal-Abenteuer kommt ins Spiel (bei verdeckten Abenteuern verdeckt, wenn es eine Rückseite hat) und wird mit einem normalen Abenteuer verbunden, das weder versiegelt noch schon gesperrt ist. Welches, wählen die Spieler (ab 0.29.0): Das Tor liegt vorläufig auf einem zufälligen Abenteuer und lässt sich in der Auswahl versetzen; dabei vertriebene Figuren kehren zurück.
- Das verbundene Abenteuer ist **gesperrt**: Niemand kann es betreten. Wer dort stand, geht zur Basis (zum ersten Eingang). Es wird nicht abgelegt und von Effekten wie `discardAdventure` übergangen.
- Wird das Portal-Abenteuer bestanden, schließt das Tor: Die Sperre fällt, das verbundene Abenteuer wird **versiegelt** (dort öffnet sich kein Tor mehr).
- Der Effekt `closeGate` schließt ein zufälliges offenes Tor sofort; das Portal-Abenteuer wird dabei ohne Effekt abgelegt.
- Sind schon `n` Tore offen, erscheint stattdessen ein Monster.
- Gibt es kein freies Abenteuer mehr, brechen alle Siegel und das Verhängnis steigt um 1; danach öffnet sich das Tor.
- Das Paket braucht mindestens so viele Portal-Abenteuer wie `gates`.

### 27.2 Begegnungen

- Abenteuer mit `encounter: true` haben ein Begegnungssymbol. Wer dort hinzieht oder stehen bleibt, zieht vor dem Versuch eine Begegnungskarte (`modules.json` → `encounters`). Ihre `effects` wirken sofort; mit `options` wählt die Figur eine von 2–3 Möglichkeiten.
- Der Begegnungsstapel wird gemischt; ist er leer, wird er neu gemischt. Der Effekt `drawEncounter` zieht ebenfalls eine Karte.

### 27.3 Gruppen

- Gruppen stehen in `modules.json` → `groups`. Eine Figur ist in höchstens einer Gruppe: `joinGroup` lässt sie beitreten. Ist sie schon Mitglied einer anderen, wählt sie, ob sie bleibt oder wechselt. `leaveGroup` beendet die Mitgliedschaft.
- Eine Aufgabe mit `group` gilt für Mitglieder dieser Gruppe als erfüllt, sobald sie das Abenteuer betreten. Liegt auf dieser Aufgabe ein Monster, kommt es beim Bestehen in den Vorrat zurück (keine Trophäe).
- `groupReward` (`group`, `effects`) bekommen nur Mitglieder dieser Gruppe zusätzlich zur Belohnung, wenn sie das Abenteuer bestehen.

### 27.4 Mehrfache Mitternacht

- Mit `extraMidnightDoom` im Format gilt: Schlägt die Uhr in einem Zug mehrmals Mitternacht (etwa durch Uhr-Effekte), wirken die Mitternachtseffekte nur einmal, jede weitere Mitternacht kostet 1 Verhängnis.

## 28. Stürme, Vorrat und Tagesleiste (ab App 0.20.0)

Verfügbar über ein Spielformat. Die Tagesleiste ist eine Szenarioleiste (§24) mit Feldeffekten; neu sind Sturmmarken, ein gemeinsamer Vorrat und die Niederlage per Effekt.

### 28.1 Sturmmarken

- Ein Format mit `storms: true` nutzt die Sturmmarken aus `modules.json` → `storms` (je Marke `effects`, leer = ruhig, und `count`). Sie liegen gemischt und verdeckt bereit; der Vorrat ist begrenzt. Ist er leer, kommen keine Marken mehr dazu.
- `placeStorms` legt n Marken verdeckt auf Abenteuer: nur auf normale ausliegende Abenteuer (auch verdeckte), nie auf Portal- oder Spezialabenteuer, höchstens `stormMax` (Standard 4) je Abenteuer. In der eigenen Abenteuerphase nicht auf das eigene Abenteuer, außer alle anderen sind voll. Wie im Regelheft legen die Spieler jede Marke einzeln selbst (Option „Sturmmarken selbst verteilen“, in der App Standard an, ab 0.23.0); vorgeschlagen wird ein Abenteuer mit den wenigsten Marken. Ist die Option aus oder gibt es nur einen erlaubten Platz, kommt die Marke ohne Rückfrage dorthin (bei Gleichstand zufällig).
- Zu Beginn der Abenteuerphase (nach dem Ziehen, nach „Beim Betreten“ und Begegnung) deckt die Figur alle Marken an ihrem Abenteuer auf und handelt ihre Effekte ab. Danach kommen sie zurück in den Vorrat, der neu gemischt wird.
- `removeStorms` entfernt bis zu n Marken, zuerst von den Abenteuern mit den meisten. Wird ein Abenteuer ersetzt, gehen seine Marken zurück.
- Zu Mitternacht kostet jedes Abenteuer mit vollen Sturmmarken 1 Verhängnis.

### 28.2 Gemeinsamer Vorrat

- Ein Format mit `supplies: n` beginnt mit einem gemeinsamen Vorrat von n. `gainSupply` erhöht ihn. `loseSupply` senkt ihn; jede fehlende Einheit kostet stattdessen 1 Leben. Ohne Vorrat im Spiel bleiben beide Effekte wirkungslos.
- `noSupply`: Effekte, die zu Mitternacht wirken, wenn der Vorrat 0 ist (z. B. jede Figur verliert 1 Leben).

### 28.3 Reihenfolge zu Mitternacht und Tagesleiste

- Mit `midnightFirst` im Format wirken die Mitternachtseffekte des Formats (z. B. Tagesleiste +1) zuerst, dann zählen volle Sturmfelder, danach Erzfeind, Monster, Abenteuer und Ereignis wie in §22. Ohne `midnightFirst` gilt die Reihenfolge aus §24, die Sturmfelder zählen direkt nach dem Format.
- Eine Tagesleiste ist eine Leiste mit Feldeffekten (z. B. `placeStorms`). Das letzte Feld kann „Sommer“ sein (+2 Verhängnis und `retreatTrack`, das vorletzte Feld wirkt dabei erneut) oder „Winter“ (`loseGame`).
- `loseGame` beendet die Partie sofort als Niederlage.

## 29. Omenleiste, eigene Monstervorräte, Splitter und Aufträge (ab App 0.21.0)

### 29.1 Leisten mit Rückseite und Schieben an beiden Enden

- Ein Feld mit `push` wirkt, wenn die Marke über das Ende hinaus geschoben würde: am letzten Feld beim Vorrücken, an Feld 0 beim Zurücksetzen. So entsteht eine Omenleiste mit zwei Auslösern.
- Eine Leiste kann eine Rückseite haben (`back`: Name, Felder). `flipTrack` dreht sie um; die Position bleibt.

### 29.2 Eigene Monstervorräte

- Monster mit `pool` liegen nicht im allgemeinen Vorrat, sondern in einem eigenen. `spawnMonster` mit `pool` zieht von dort; ist er leer, passiert nichts.
- Wird ein solches Monster besiegt, gibt es keine Trophäe. Hat es `ransom`, wählt die Figur: Lösegeld zahlen (dann zurück in den Vorrat) oder es erscheint sofort auf einem anderen Abenteuer wieder. Ohne `ransom` geht es zurück in den Vorrat.
- `poolThresholds` im Format: Sobald mindestens n Monster eines Vorrats ausliegen, wirken einmalig Effekte (z. B. `flipEntrance`).
- Monster mit `requires` gibt es nur mit dem genannten Baustein bzw. der Mechanik (§24.0, ersetzt `formats` ab 0.24.0).

### 29.3 Splitter und Amulett

- `modules.json` → `fragments` (je Splitter ein Würfel). In einem Format mit `fragments: true` liegen sie gemischt bereit; die Gruppe besitzt sie gemeinsam. `gainFragment` zieht einen, `loseFragment` legt einen zufälligen zurück.
- `activateAmulet` (meist beim Etappenwechsel): Jeder fehlende Splitter sperrt einen Würfel seiner Art. Ein gefundener Splitter gibt ihn frei, ein verlorener sperrt ihn wieder. Erwacht der Erzfeind, sind gesperrte Würfel wie immer aus dem Spiel.

### 29.4 Aufträge

- Monster mit `contract` (`cost`, `reward`) sind Aufträge. Sie liegen im Monstervorrat und werden wie Monster gelöst, lassen sich aber nicht durch Gegenstände oder Effekte besiegen oder wegschicken.
- Ein gelöster Auftrag ist keine Trophäe; die Figur behält ihn. Zu Beginn ihrer Bewegungs- oder Uhrphase kann sie Trophäen im Wert von `cost` ausgeben und erhält `reward`. Kann sie am Ende ihrer Aktionsphase einen Auftrag bezahlen, hält der Zug vor der Uhr an, bis sie einen erfüllt oder „Weiter zur Uhr“ wählt (ab 0.29.0).
- Geht die Figur verloren, kommen ihre Aufträge zurück in den Vorrat.

## 30. Expedition, Spezialabenteuer-Gruppen, verborgene Kammern und Ausstellung (ab App 0.22.0)

### 30.1 Expedition

- Ein Format mit `expedition: n` bringt n Expeditionsmarken und die Felder aus `modules.json` → `expeditions` ins Spiel. `gainExpedition` legt eine Marke auf ein freies Feld (bei mehreren freien wählt die Figur). Jedes Feld trägt höchstens eine Marke.
- Ein Feld mit Marke kann die aktive Figur in ihrem Zug nutzen: Die Marke wird abgegeben und die Effekte wirken. Felder mit `keep` behalten die Marke und sind einmal pro Tag nutzbar; Felder mit `when: "move"` nur in der Bewegungsphase.
- `loseExpedition`: Die Figur gibt eine Marke ihrer Wahl ab, ohne dass deren Feld wirkt. Liegt keine Marke, steigt das Verhängnis um 1.

### 30.2 Spezialabenteuer-Gruppen

- Spezialabenteuer mit `specialGroup` bilden eine Gruppe. `placeSpecial` bringt ein zufälliges noch nicht ausliegendes Abenteuer dieser Gruppe ins Spiel, verdeckt, wenn es eine Rückseite hat. Liegen schon alle aus, füllt sich die Verhängnisleiste und der Erzfeind erwacht.
- `noTrophy`: Das bestandene Abenteuer wird keine Trophäe; es geht zurück zu seiner Gruppe und kann später wieder kommen.
- Kommt ein solches Abenteuer zu Mitternacht durch den Erzfeind ins Spiel, wirkt sein Mitternachtseffekt in dieser Nacht noch nicht.

### 30.3 Verborgene Kammern

- Ein Abenteuer mit `chamber` (Aufgabe `conds`, optional `effects`) liegt verdeckt und lässt sich nur betreten, wenn es vorher aufgeschlossen wurde. Effekte wie `revealAdventure` decken Kammern nicht auf.
- Aufschließen: einmal pro Zug vor dem Ziehen ein einzelner Wurf mit bis zu 6 Standardwürfeln gegen die Aufgabe der Kammer (ab 0.23.0 regeltreu). Wie bei Abenteuern dürfen Hinweise (Neuwurf), Gegenstände und Fähigkeiten den Wurf verändern oder Würfel hinzufügen. Es gibt aber kein Ablegen und Weiterwürfeln, keinen Fokus, keine Hilfe und keine Segen- oder Fluchwürfel. Zusatzwürfel sind danach für diesen Zug verbraucht, egal wie der Wurf ausgeht. Aufgeben oder „Kammer bleibt zu“ beendet den Wurf ohne Folgen.
- Gelingt der Wurf, zieht die Figur sofort hin; beim Aufdecken wirken zuerst die Rückseite, dann der Kammereffekt (nur für diese Figur), dann „Beim Betreten“. Misslingt er, zieht sie woanders hin oder bleibt.
- Eine bestandene Kammer wird keine Trophäe und kommt aus dem Spiel.

### 30.4 Eingang mit Stapelwechsel

- Eine Seite eines Eingangs kann einen Abenteuerstapel (`advDeck`) nennen. Wird der Eingang auf diese Seite gedreht, wird ab dann von diesem Stapel nachgelegt; der vorige Stapel behält seine Reihenfolge für später.

### 30.5 Ausstellung und Monster aller Erzfeinde

- `modules.json` → `exhibit` (Name, Aktionen wie bei Eingängen). Mit der Option „Ausstellung“ kommen diese Aktionen in jedem Spiel an die Basis bzw. an den ersten Eingang.
- `allBossMonsters` im Format: Auch Monster, die sonst nur zu einem bestimmten Erzfeind gehören (`boss`), kommen in den Vorrat.

## 31. Stimmungstexte (ab App 0.26.0)

- Ein Paket kann in `modules.json` → `flavor` reine Erzähltexte ohne Spielwirkung mitbringen: `intro` (Spielbeginn), `round` (Rundenstart), `midnight` (Mitternacht vor dem Erwachen), `awaken` (Erwachen), `battle` (Rundenstart im Endkampf), `victory` und `defeat` (Endbildschirm).
- Ein Eintrag ist ein Text oder `{ text, boss }`; mit `boss` gilt er nur gegen diesen Erzfeind.
- Die Texte laufen reihum (erster, zweiter, …) und nutzen nicht den Zufallsgenerator. Eine Partie mit demselben Startwert verläuft deshalb mit und ohne Stimmungstexte gleich.
- Eingänge, Leisten und Stapel können ein `intro` haben. Es erscheint zu Spielbeginn nach der Einleitung, wenn der Baustein gewählt ist.
- Anzeige: Die Einleitung kommt als erstes Fenster, der Rundentext mit der Uhr, Mitternacht und Erwachen in deren Meldung, Sieg und Niederlage auf dem Endbildschirm. Alles bleibt im Verlauf nachlesbar.

## 32. Regelprüfung (2026-12-17, App 0.29.0)

Grundregeln und Erweiterungsregelhefte erneut mit der Engine verglichen. Die Grundregeln stimmen (siehe §21). Behoben:

- **Aufträge** (§29.4): auch zu Beginn der Uhrphase erfüllbar. Außerdem ließ sich ein Auftrag in der App nicht einlösen (Knopf ohne Wirkung).
- **Tore** (§27.1): Die Spieler wählen das Abenteuer, das ein Tor sperrt; Portal-Abenteuer durch Tore kommen bei verdeckten Abenteuern verdeckt.
- **Portal-Abenteuer** (§26): ohne Tore immer offen, auch bei verdeckten Abenteuern.
- **Fluchwürfel** (§25): Passen mehrere Würfel, wird ein Standardwürfel abgelegt statt des ersten passenden.
- **Figur nach Wahl** (§22): `target: "any"` für alle Effekte, die eine Figur betreffen.

Unverändert bewusst vereinfacht: automatische Wahl des abgelegten Würfels und der bezahlten Trophäen, Fähigkeiten nur im eigenen Zug, Eingangsaktionen in der Aktionsphase statt zu Beginn der Uhrphase (gleiche Wirkung, da am Eingang nicht gewürfelt wird).
