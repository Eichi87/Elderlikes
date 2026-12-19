# Paketformat (Version 1)

Ein Paket ist ein Ordner (oder eine ZIP-Datei mit derselben Struktur) mit reinen Daten. Die Engine kennt nur abstrakte IDs; Namen, Texte und Aussehen liefert das Paket. Die verbindlichen Regeln stehen in den JSON-Schemas unter `/schemas`, die Bedeutung der Mechanik in [RULES.md](RULES.md).

```
<pack-id>/
  pack.json        Kopfdaten
  terms.json       Begriffe für alle abstrakten IDs
  dice.json        Würfel, Seiten, Symbol-Icons (SVG)
  characters.json  Figuren
  adventures.json  Abenteuer und Portal-Abenteuer
  monsters.json    Monster
  bosses.json      Erzfeinde
  events.json      Ereignisse (zu Mitternacht)
  items.json       Gegenstände, Artefakte, Zauber, Verbündete
  theme.css        nur CSS-Variablen (optional)
  sounds.json      eigene Klänge (ab App 0.2.0) und Musik (ab 0.3.0), optional
  sounds/, music/  Audiodateien, auf die sounds.json verweist (optional)
  visuals.json     Bilder, Symbole, Schriften (optional, ab App 0.3.0)
  images/          Bilddateien, auf die visuals.json verweist (optional)
  fonts/           Schriftdateien, auf die visuals.json verweist (optional)
  modules.json     Module aus den Erweiterungen (optional, ab App 0.15.0)
```

## Atmosphäre im Überblick

| Was | Wo | Hinweis |
|---|---|---|
| Farben, Schriftfamilien | `theme.css` | nur CSS-Variablen, siehe unten |
| Würfelsymbole | `dice.json` → `symbols` | SVG-Text, Farbe über `currentColor` |
| Ressourcen- und Uhrsymbole | `visuals.json` → `icons` | SVG-Text oder Bilddatei |
| Titelbild, Hintergrund, Kartenbilder | `visuals.json` | Dateien unter `images/` |
| Eigene Schriften | `visuals.json` → `fonts` | Dateien unter `fonts/` |
| Klänge | `sounds.json` → `cues` | Dateien unter `sounds/` |
| Hintergrundmusik | `sounds.json` → `music` | Dateien unter `music/` oder `sounds/` |
| Begriffe | `terms.json` | Pflicht |

Alles außer `terms.json` und `dice.json` ist optional. Fehlt etwas, gilt das Aussehen bzw. der Klang der App.

## Farben (`theme.css`, optional)

Nur CSS-Variablen in `:root`: `--bg`, `--bg-elev`, `--card`, `--card-edge`, `--text`, `--text-dim`, `--accent`, `--danger`, `--good`, `--font-head`, `--font-body`, `--font-flavor` (Stimmungstexte, Standard: wie `--font-head`), `--radius`, optional `--clock-face`, `--clock-rim`, `--clock-tick`, `--clock-hand` (Zifferblatt, ab 0.8.0), `--clock-sand`, `--clock-frame` (Sanduhr, ab 0.9.0). Ab 0.30.0 optional für die Darstellung „Brettspiel“: `--table` (Tischplatte), `--paper` und `--paper-edge` (Kartenkarton und Kante), `--wood` (Holzrand des Würfelbereichs), `--felt` (Filzboden der Würfelschale). Ohne Angabe werden sie aus den übrigen Farben gemischt. Externe Adressen (`url(https://…)`) sind nicht vorgesehen; Bilder und Schriften kommen über `visuals.json`.

## Abstrakte IDs

| Bereich | IDs |
|---|---|
| Ressourcen | `res_health`, `res_sanity`, `res_clue`, `res_victory` (Trophäen), `res_key` (Siegel), `res_doom` (Verhängnis) |
| Würfelsymbole | `sym_a` (Zählsymbol mit Wert), `sym_b`, `sym_c`, `sym_d` (Terror), `sym_e` (Joker) |
| Würfel | frei wählbar mit Präfix `die_`; `role` ist `standard` oder `bonus` |
| Stapel | `item_common`, `item_rare`, `spell`, `ally` |

`terms.json` muss für jede ID und jeden Würfel einen Begriff enthalten, dazu Begriffe für die Spielelemente (`character`, `adventure`, `portal`, `monster`, `boss`, `event`, `base`, `base_heal`, `base_search`, `base_shop`, `clock`, `midnight`, `terror`, `focus`, `assist`, `trophy` und Mehrzahlformen). Der Validator nennt fehlende Einträge.

## Bedingungen (Aufgaben)

```json
{ "sym": "sym_a", "n": 4 }         Summe der Zählsymbole ≥ 4
{ "sym": "sym_c" }                 ein Würfel mit sym_c
{ "any": ["sym_b", "sym_d"] }      ein Würfel mit einem der beiden
{ "cost": "res_sanity", "n": 1 }   Kosten beim Lösen
{ "cost": "clock" }                Uhr um eine Position vorstellen
{ "cost": "doom", "n": 1 }         Verhängnis steigt (ab App 0.14.0)
```

## Effekte

| `type` | Felder | Wirkung |
|---|---|---|
| `gain` / `lose` | `res`, `amount`, optional `target: "all"` | Ressource ändern; `lose` mit `res: "choice"` = Ausdauer oder Seele (automatisch die höhere) |
| `loseMax` | `res` (`res_health`, `res_sanity`, `choice`), `amount` | Maximum senken |
| `healFull` | `res` (`res_health`, `res_sanity`, `both`) | voll auffüllen |
| `drawItem` | `deck`, optional `n` | Karten ziehen |
| `gainKey` | optional `n` | Siegel gewinnen |
| `openPortal` | optional `n` | Portal-Abenteuer auslegen |
| `spawnMonster` | optional `n` | Monster erscheint |
| `addDoom` / `removeDoom` | optional `n`, `noMonster` | Verhängnis ändern |
| `addDie` | `die` | Zusatzwürfel im laufenden Versuch |
| `failAdventure` | – | Versuch scheitert sofort |
| `discardDice` | `sym` | alle Würfel mit diesem Symbol ablegen |
| `advanceClock` | optional `n` | Uhr vorstellen |
| `loseItem` | optional `n`, ab 0.14.0 optional `deck` | zufällige Karten abgeben; mit `deck` wählt der Spieler eine Karte dieser Art |
| `choose` | `options` (2–3 Effektlisten) | ab 0.14.0: Spieler wählt eine Liste; nicht abhandelbare werden nicht angeboten |
| `skipClock` | – | ab 0.14.0: Uhr rückt am Ende dieses Zuges nicht vor |
| `returnMonster` | – | ab 0.14.0: ein Monster nach Wahl verschwindet (zurück in den Pool) |
| `loseKey` | – | ab 0.14.0: ein Siegel verlieren, ohne Siegel +1 Verhängnis |

`gain` mit `target: "any"` (ab 0.14.0): Eine Figur nach Wahl erhält den Gewinn. Ab 0.29.0 auch bei `lose`, `loseMax`, `healFull`, `drawItem`, `loseItem`, `bless`, `curse`, `gainFragment`, `loseFragment` (nicht bei Siegeln und Verhängnis).

## Figuren-Fähigkeiten (`ability.type`)

`rerollDice` (pro Tag, `n` Würfel), `freeReroll` (pro Wurf, `n`), `changeFace` (pro Wurf, `from` → `to`), `healStart` (pro Tag, `res`, `amount`, zu Zugbeginn), `extraDie` (pro Tag, `die`), `clueBonus` (dauerhaft, +`amount` pro Hinweisgewinn), `shopDiscount` (dauerhaft), `focusExtra` (zweimal fokussieren pro Zug). `name` und `text` beschreiben die Fähigkeit für die Anzeige.

## Gegenstände (`use.type`)

`addDie`, `heal`, `healFull`, `gainClues`, `changeFace`, `freeReroll`, `defeatMonster`, `hold` (nur Zauber, `slots`), `removeDoom`. Optional `cost` (Effektliste), bei Verbündeten `perDay: true` (bleibt liegen, einmal pro Tag nutzbar) oder `passive: { "type": "maxBonus", "res", "amount" }`.

## Abenteuer

Pflicht: `id`, `name`, `flavor`, `trophy`, `tasks`, `reward`, `penalty`. Optional: `portal`, `ordered`, `monsterSlots` (`extra`, `replace` mit `task`, `partial` mit `task` und `covers`), `terror`, `midnight`, `lock` (Würfel-ID), ab 0.14.0 `onEnter` (wirkt beim Hinziehen).

Monster optional ab 0.14.0: `midnight` (wirkt zu jeder Mitternacht, solange unbesiegt), `ordered` (die Karte muss in Reihenfolge gelöst werden). Erzfeinde optional ab 0.14.0: `midnight` (vor dem Erwachen zu jeder Mitternacht). Ereignisse: Wie im Regelheft hat jedes Ereignis einen Sofort-Teil (`immediate` oder `options`) und einen Dauer-Teil bis zur nächsten Mitternacht (`terror`, `lock`, `rules`, einmalig `nextMidnight`, oder `persistent`). Die App zeigt beide Teile getrennt an; die eingebauten Pakete halten das ab 0.35.0 durchgehend ein, der Validator verlangt es nicht. Ereignisse optional ab 0.14.0: `options` (Dilemma, 2–3 Effektlisten zur Wahl), `expert: true` (nur mit Spieloption „Expertenereignisse“).

## Erzfeinde und Verhängnisleiste

Pflicht: `id`, `name`, `title`, `flavor`, `doom` (Länge der Leiste, 4–20), `keys` (benötigte Siegel), `monsterSpaces` (Felder, auf denen ein Monster erscheint), `fight` (Kampfaufgabe), `setup`, `attack`.

Optional ab App 0.12.0: `doomSpaces`, Sonderfelder mit eigenen Effekten. Jedes Feld `{ "at": <Feld>, "effects": [ … ] }` wirkt, sobald das Verhängnis dieses Feld erreicht, auch erneut nach Entfernen und Wiederauffüllen. Im Endkampf wirken Sonderfelder nicht. `at` muss vor dem letzten Feld liegen (das gehört dem Erwachen) und darf nur einmal vorkommen; ein Feld darf gleichzeitig Monsterfeld sein (erst Monster, dann Effekt). Effekte ohne `target: "all"` treffen die Figur am Zug. Pakete mit `doomSpaces` sollten `"minEngine": "0.12.0"` setzen.

```json
"doomSpaces": [
  { "at": 6, "effects": [{ "type": "lose", "res": "res_sanity", "amount": 1, "target": "all" }] },
  { "at": 9, "effects": [{ "type": "openPortal" }] }
]
```

Die App zeigt die Leiste mit allen Feldern in der Kopfleiste; Antippen erklärt jedes Feld.

## Module (`modules.json`, optional, ab App 0.15.0)

Karten für Module aus den Erweiterungen. Jedes Modul ist eine Spieloption (Standard aus) und erscheint in der Vorbereitung nur, wenn das Paket Karten dafür hat. Regeln: RULES.md §23. Pakete mit `modules.json` sollten `"minEngine": "0.15.0"` setzen. Begriffe `phobia`, `phobias`, `epitaph`, `battle` lassen sich in `terms.json` umbenennen.

```json
{
  "phobias": [
    { "id": "…", "name": "…", "flavor": "…",
      "immediate": [ … ],
      "triggers": [{ "on": "midnight", "effects": [ … ] }],
      "rules": { "noFocus": true } }
  ],
  "epitaphs": [{ "id": "…", "name": "…", "flavor": "…", "effects": [ … ] }],
  "battles": [
    { "id": "…", "name": "…", "flavor": "…", "first": "boss", "start": [ … ], "onTurn": [ … ], "bossAttack": [ … ] }
  ]
}
```

- **Phobien:** `immediate` beim Ziehen, `triggers` mit `on` = `turnStart`, `midnight`, `move`, `terror`, `adventureWon`, `adventureFailed`, `rules` (wie bei Ereignissen, gelten im Zug der Figur). Mindestens eines davon.
- **Grabinschriften:** `effects` wirken für die Ersatzfigur, sonst für die Figur am Zug.
- **Kampfkarten:** `first` (`players` oder `boss`) bestimmt, wer in dieser Runde zuerst angreift. `start` wirkt beim Aufdecken, `onTurn` zu Beginn jedes Angriffs einer Figur, `bossAttack` zusätzlich zum Angriff des Erzfeindes. Eine Karte ohne `first` ist ein Kampfereignis: nur `start`, danach wird die nächste Karte aufgedeckt. Mindestens eine Karte braucht `first`.

### Bausteine: Eingänge, Leisten, Stapel und Mechaniken (ab App 0.16.0, frei kombinierbar ab 0.24.0)

```json
{
  "entrances": [
    { "id": "tor", "name": "…", "flavor": "…", "base": true, "mandatory": false,
      "actions": [{ "label": "…", "cost": { "trophies": 2, "clues": 1 }, "effects": [ … ] }],
      "back": { "name": "…", "flavor": "…", "actions": [ … ] } }
  ],
  "tracks": [
    { "id": "leiste", "name": "…", "length": 5, "start": 0,
      "spaces": [{ "at": 3, "label": "…", "effects": [ … ] }, { "at": 5, "push": true, "effects": [ … ] }] }
  ],
  "decks": [
    { "id": "stadt", "name": "…", "text": "Kurzbeschreibung für die Vorbereitung",
      "adventures": "stadt", "eventDeck": "…", "faceUp": 3, "specials": ["…"], "setup": [ … ] }
  ],
  "presets": [
    { "id": "winter", "name": "…", "text": "…", "entrances": ["…"], "tracks": ["…"], "deck": "…", "hidden": true,
      "mech": { "storms": true, "supplies": true } }
  ],
  "mechanics": {
    "gates": { "n": 2, "setup": [{ "type": "openGate" }] },
    "extraMidnightDoom": {},
    "storms": { "max": 4, "setup": [{ "type": "placeStorms", "n": 2 }] },
    "supplies": { "start": 5, "noSupply": [ … ] },
    "fragments": { "setup": [{ "type": "gainFragment" }] },
    "expedition": { "n": 6, "setup": [{ "type": "gainExpedition" }] },
    "allBossMonsters": {}
  }
}
```

Es gibt keine festen Spielformate mehr (`formats` entfällt ab 0.24.0). In der Vorbereitung wählt man Eingänge, Leisten, einen Stapel, „verdeckt auslegen“ und Mechanik-Schalter frei. Eingänge, Leisten und Stapel dürfen `setup`, `midnight`, `specials` und `poolThresholds` mitbringen; Leisten zusätzlich `midnightFirst`. Eine Leiste ohne `midnight` rückt zu jeder Mitternacht vor. Mechaniken erscheinen nur, wenn sie unter `mechanics` stehen. Vorlagen (`presets`, ab 0.25.0) bündeln Bausteine zu sinnvollen Kombinationen; daneben gibt es immer „Grundspiel“ und „Benutzerdefiniert“. Monster können mit `requires` (`entrance`, `track`, `deck`, `mechanic`) an einen Baustein gebunden werden. Wo unten bei älteren Abschnitten „Formate optional“ steht, gehört das Feld ab 0.24.0 an den passenden Baustein bzw. unter `mechanics`.

Der zuerst gewählte Eingang ist der Startort. Neue Effekte: `closeEntrance`, `openEntrance`, `flipEntrance` (optional `entrance`), `advanceTrack`, `retreatTrack` (`track`, optional `n`). Regeln: RULES.md §24.

### Fertigkeiten und Relikte (ab App 0.16.0)

In `items.json` gibt es die Kartenarten `skill` und `relic` (Begriffe `skill`, `relic` in `terms.json` umbenennbar). Fertigkeiten dürfen `perDay` haben. Neuer Gebrauch `restoreDice` mit `die` und optional `n`. Jeder Gegenstand darf `after` (Effekte nach der Benutzung) haben.

### Segen und Fluch (ab App 0.17.0)

In `dice.json` je ein Würfel mit `"role": "blessing"` und `"role": "curse"` (`count` 1, meist dieselben Seiten wie der Standardwürfel). Dann gibt es die Effekte `bless` und `curse` (auch mit `target: "all"`) und die Aufgabenkosten `{ "cost": "curse" }`. Regeln: RULES.md §25.

### Verdeckte Abenteuer, Etappen, Spezialabenteuer (ab App 0.18.0)

Abenteuer optional: `deck` (Stapel-ID, ohne Angabe Hauptstapel), `special: true` (Spezialabenteuer, nicht im Stapel), `back` (Rückseite: `name`, `difficulty` = `easy`/`normal`/`hard`, `onReveal`, `midnight`). Ereignisse optional: `deck`. Formate optional: `deck`, `eventDeck`, `hidden`, `faceUp` (0–6), `specials` (IDs). Effekte: `placeAdventure` (`adventure`), `nextStage` (`advDeck` und/oder `eventDeck`), `revealAdventure`, `discardAdventure`. Der Hauptstapel braucht weiter mindestens 6 Abenteuer, jeder Formatstapel ebenso. Regeln: RULES.md §26.

### Tore, Begegnungen, Gruppen (ab App 0.19.0)

Formate optional: `gates` (1–6, höchstens so viele offene Tore; dann wird aus `openPortal` ein Tor) und `extraMidnightDoom` (jede weitere Mitternacht im selben Zug +1 Verhängnis). `modules.json` optional: `encounters` (`id`, `name`, `flavor`, `effects` und/oder `options` mit 2–3 Effektlisten) und `groups` (`id`, `name`, `flavor`). Abenteuer optional: `encounter: true`, `group` an einer Aufgabe, `groupReward` (`group`, `effects`). Effekte: `openGate`, `closeGate`, `joinGroup` (`group`), `leaveGroup`, `drawEncounter`. Die Prüfung verlangt genug Portal-Abenteuer für `gates`, Begegnungskarten, wenn ein Abenteuer `encounter` hat, und bekannte Gruppen. Regeln: RULES.md §27.

### Stürme, Vorrat, Tagesleiste (ab App 0.20.0)

`modules.json` optional: `storms` (`id`, `name`, `effects` – leer erlaubt –, `count` 1–20). Formate optional: `storms` (true), `stormMax` (Standard 4), `supplies` (Startvorrat), `noSupply` (Effekte zu Mitternacht bei Vorrat 0), `midnightFirst` (Formateffekte vor dem Erzfeind). Effekte: `placeStorms` (`n`), `removeStorms` (`n`), `gainSupply` (`n`), `loseSupply` (`n`), `loseGame`. Eine Tagesleiste baut man als Leiste mit Feldeffekten und `advanceTrack` in `midnight` des Formats. Regeln: RULES.md §28.

### Omenleiste, eigene Monstervorräte, Splitter, Aufträge (ab App 0.21.0)

Leisten optional: `back` (`name`, `flavor`, `spaces`); `push`-Felder auf Feld 0 wirken beim Zurücksetzen über den Anfang. Monster optional: `pool` (eigener Vorrat), `ransom` (Effekte, nur mit `pool`), `requires` (nur mit diesem Baustein, ab 0.24.0; früher `formats`), `contract` (`cost` Trophäenwert, `reward`). `modules.json` optional: `fragments` (`id`, `name`, `die`). Formate optional: `poolThresholds` (`pool`, `n`, `effects`), `fragments` (true: Splitter im Spiel). Effekte: `spawnMonster` mit `pool`, `gainFragment`, `loseFragment`, `activateAmulet`, `flipTrack` (`track`). Regeln: RULES.md §29.

### Expedition, Spezialabenteuer-Gruppen, Kammern, Ausstellung (ab App 0.22.0)

`modules.json` optional: `expeditions` (`id`, `name`, `effects`, `keep`, `when`: `any`/`move`) und `exhibit` (`name`, `text`, `actions` wie bei Eingängen). Formate optional: `expedition` (Anzahl Marken), `allBossMonsters`. Eingangsseiten optional: `advDeck`. Abenteuer optional: `specialGroup` (nur Spezialabenteuer), `noTrophy`, `chamber` (`conds`, `effects`; nur normale Abenteuer mit Rückseite). Effekte: `placeSpecial` (`specialGroup`), `gainExpedition`, `loseExpedition`. Regeln: RULES.md §30.

### Stimmungstexte (ab App 0.26.0)

`modules.json` optional: `flavor` mit den Listen `intro`, `round`, `midnight`, `awaken`, `battle`, `victory`, `defeat` und ab App 0.33.0 `base` (Stimmungstext auf der Basis-Seite, wechselt mit jedem Zug) (je höchstens 40 Einträge). Ein Eintrag ist ein Text (bis 600 Zeichen) oder `{ "text": "…", "boss": "<erzfeind-id>" }`. Eingänge, Leisten und Stapel optional: `intro` (ein Satz zu Spielbeginn). Keine Spielwirkung. Regeln: RULES.md §31.

```json
"flavor": {
  "intro": [{ "text": "Die Glocken schlagen dreizehn.", "boss": "yog-sothoth" }, "Nebel kriecht vom Hafen herauf."],
  "round": ["Die Möwen sind verstummt."],
  "victory": ["Am Morgen liegt der Hafen still da."]
}
```

## Klänge (`sounds.json`, optional)

Die App bringt für jeden Anlass einen selbst erzeugten Klang mit. Ein Paket kann einzelne davon ersetzen. Fehlt die Datei, gelten die eingebauten Klänge.

```json
{
  "volume": 0.9,
  "cues": {
    "key":      { "file": "sounds/glocke.ogg", "volume": 0.8 },
    "midnight": { "synth": "key" },
    "tap":      { "off": true }
  }
}
```

- `volume` (0 bis 1): Lautstärke aller Klänge des Pakets.
- Je Anlass genau eines: `file` (Audiodatei unter `sounds/`, Endung `ogg`, `mp3`, `wav`, `m4a`, `opus` oder `webm`), `synth` (ein anderer eingebauter Klang) oder `off: true` (stumm). Optional `volume` je Anlass.
- Anlässe: `tap` (Würfel abwählen), `select` (Würfel wählen), `roll`, `solve` (Aufgabe gelöst), `success` (Abenteuer bestanden, Monster besiegt), `failure` (Abenteuer gescheitert), `monster`, `doom` (Verhängnis steigt), `key` (Siegel), `midnight`, `event`, `gain`, `hurt`, `danger` (Figur verloren, Schrecken, Angriff), `boss` (Erwachen), `turn` (Zugwechsel), `victory`, `defeat`, `tick` und `tock` (Uhrwerk: wenn die Uhr vorrückt und im letzten Zug vor Mitternacht, ab App 0.11.0), `flip` (eine Karte wird aufgedeckt, ab App 0.32.0). `midnight` schlägt ab 0.11.0 dreimal hintereinander; eine eigene Datei sollte daher ein einzelner Schlag sein.
- Eine Datei, die sich nicht laden lässt, fällt auf den eingebauten Klang zurück. Beim ZIP-Import werden nur Dateien übernommen, auf die `sounds.json` verweist (max. 2 MB je Datei). `validate-pack` und der Import melden fehlende Dateien.
- Nur eigene oder frei lizenzierte Klänge verwenden und die Lizenz im Paket angeben.

## Musik (`sounds.json` → `music`, optional, ab App 0.3.0)

```json
{
  "music": {
    "volume": 0.5,
    "tracks": {
      "setup":   { "file": "music/vorspiel.mp3" },
      "game":    { "file": "music/schleife.mp3" },
      "boss":    { "file": "music/endkampf.mp3", "volume": 0.8 },
      "victory": { "file": "music/sieg.mp3" },
      "defeat":  { "file": "music/niederlage.mp3", "loop": false }
    }
  }
}
```

- Szenen: `setup` (Spielvorbereitung), `game` (Partie), `boss` (Erzfeind erwacht, Endkampf), `victory`, `defeat`. Alle optional. Fehlt `boss`, läuft `game` weiter; ohne passendes Stück ist es still.
- `loop` (Standard: `true`, bei `victory`/`defeat` `false`), `volume` je Stück und für die ganze Musik.
- Formate wie bei Klängen; für Android und iOS ist `mp3` am sichersten. Höchstens 8 MB je Stück. Musik wird überblendet und pausiert im Hintergrund. Spielerinnen und Spieler können Musik separat vom Ton ausschalten.

## Bilder, Symbole und Schriften (`visuals.json`, optional, ab App 0.3.0)

```json
{
  "cover": "images/titel.webp",
  "background": "images/hintergrund.webp",
  "backgroundOpacity": 0.25,
  "cards": {
    "<figur-id>": "images/figuren/heldin.webp",
    "<abenteuer-id>": "images/orte/keller.webp"
  },
  "icons": {
    "res_health": { "svg": "<svg …>…</svg>" },
    "res_doom":   { "file": "images/symbole/verhaengnis.png" }
  },
  "clockFace": { "style": "dial", "image": "images/zifferblatt.svg" },
  "fonts": { "head": "fonts/titel.woff2", "body": "fonts/text.woff2" }
}
```

- `cover`: Titelbild in der Spielvorbereitung. `background`: Bild hinter der ganzen Oberfläche, `backgroundOpacity` 0 bis 1 (Standard 0,22).
- `cards`: Bild je Karten-ID aus `characters`, `adventures`, `monsters`, `bosses`, `events`, `items`, ab App 0.33.0 zusätzlich `base` (Kopfbild der Basis, Format wie Abenteuer). Unbekannte IDs meldet der Validator. Die App zeigt sie als Porträt (Figuren), Kopfbild (Abenteuer), Rundbild (Monster, Gegenstände, Figurenleiste) und Breitbild (Erzfeind, Ereignis, Endbildschirm).
- `icons`: Symbole für `res_health`, `res_sanity`, `res_clue`, `res_victory`, `res_key`, `res_doom` und `clock`, je genau eines von `svg` (wie in `dice.json`, `currentColor` übernimmt die Textfarbe) oder `file`.
- `clockFace` (ab App 0.8.0): Darstellung der Uhr oben links. `style` ist `dial` (Standard: Zifferblatt, der Zeiger springt pro Zug ein Viertel weiter und erreicht oben Mitternacht) `ring` (Segmentring mit der Zahl der Züge bis Mitternacht; ab App 0.35.3 leuchten genau so viele Segmente, das letzte vor 12 Uhr rot, für Settings, in denen eine Uhr nicht passt) oder ab App 0.9.0 `hourglass` (Sanduhr: oben der Sand für die Züge bis Mitternacht, pro Zug rinnt ein Viertel durch; Sandfarbe `--clock-sand`, Gestell `--clock-frame`). Pakete mit `hourglass` sollten `minEngine` 0.9.0 setzen. `image` ersetzt das gezeichnete Zifferblatt durch ein eigenes Bild (quadratisch, wird rund beschnitten), der Zeiger kommt weiter von der App. Farben des gezeichneten Zifferblatts lassen sich in `theme.css` mit `--clock-face`, `--clock-rim`, `--clock-tick` und `--clock-hand` anpassen.
- `fonts`: `head` für Überschriften, `body` für Text (`woff2`, `woff`, `ttf`, `otf`). Sie werden vor die Schriftliste aus `theme.css` gesetzt.
- Bildformate: `webp`, `png`, `jpg`, `svg`, `avif`, `gif`; höchstens 2 MB je Bild, Schriften 1 MB.
- SVG aus Paketen wird bereinigt: keine Skripte, Ereignis-Attribute oder externen Verweise.

## Größen beim Import

| Art | je Datei |
|---|---|
| Klang | 2 MB |
| Musik | 8 MB |
| Bild | 2 MB |
| Schrift | 1 MB |

Alle Dateien eines Pakets zusammen höchstens 40 MB. Beim ZIP-Import werden nur Dateien übernommen, auf die `sounds.json` oder `visuals.json` verweisen. Nur eigene oder frei lizenzierte Bilder, Klänge, Musik und Schriften verwenden und die Lizenz im Paket angeben.

## Prüfen und Bauen

```sh
node tools/validate-pack.mjs packs/<id>
node tools/build-pack.mjs packs/<id> dist
```

`build-pack` übernimmt die Pflicht- und optionalen JSON-Dateien, `theme.css` sowie die Ordner `images/`, `sounds/`, `music/` und `fonts/`.

Kompatibilität: `packFormat` muss zur Engine passen (derzeit 1), siehe [VERSIONING.md](VERSIONING.md). Nutzt ein Paket `visuals.json` oder Musik, sollte `minEngine` mindestens `0.3.0` sein; ältere Apps lehnen `music` in `sounds.json` ab.
