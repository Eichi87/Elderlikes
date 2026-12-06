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
  sounds.json      eigene Klänge (optional, ab App 0.2.0)
  sounds/          Audiodateien, auf die sounds.json verweist (optional)
  images/          eigene oder freie Bilder (optional, noch ungenutzt)
```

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
| `loseItem` | optional `n` | zufällige Karten abgeben |

## Figuren-Fähigkeiten (`ability.type`)

`rerollDice` (pro Tag, `n` Würfel), `freeReroll` (pro Wurf, `n`), `changeFace` (pro Wurf, `from` → `to`), `healStart` (pro Tag, `res`, `amount`, zu Zugbeginn), `extraDie` (pro Tag, `die`), `clueBonus` (dauerhaft, +`amount` pro Hinweisgewinn), `shopDiscount` (dauerhaft), `focusExtra` (zweimal fokussieren pro Zug). `name` und `text` beschreiben die Fähigkeit für die Anzeige.

## Gegenstände (`use.type`)

`addDie`, `heal`, `healFull`, `gainClues`, `changeFace`, `freeReroll`, `defeatMonster`, `hold` (nur Zauber, `slots`), `removeDoom`. Optional `cost` (Effektliste), bei Verbündeten `perDay: true` (bleibt liegen, einmal pro Tag nutzbar) oder `passive: { "type": "maxBonus", "res", "amount" }`.

## Abenteuer

Pflicht: `id`, `name`, `flavor`, `trophy`, `tasks`, `reward`, `penalty`. Optional: `portal`, `ordered`, `monsterSlots` (`extra`, `replace` mit `task`, `partial` mit `task` und `covers`), `terror`, `midnight`, `lock` (Würfel-ID).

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
- Anlässe: `tap` (Würfel abwählen), `select` (Würfel wählen), `roll`, `solve` (Aufgabe gelöst), `success` (Abenteuer bestanden, Monster besiegt), `failure` (Abenteuer gescheitert), `monster`, `doom` (Verhängnis steigt), `key` (Siegel), `midnight`, `event`, `gain`, `hurt`, `danger` (Figur verloren, Schrecken, Angriff), `boss` (Erwachen), `turn` (Zugwechsel), `victory`, `defeat`.
- Eine Datei, die sich nicht laden lässt, fällt auf den eingebauten Klang zurück. Beim ZIP-Import werden nur Dateien übernommen, auf die `sounds.json` verweist (max. 2 MB je Datei). `validate-pack` und der Import melden fehlende Dateien.
- Nur eigene oder frei lizenzierte Klänge verwenden und die Lizenz im Paket angeben.

## Prüfen und Bauen

```sh
node tools/validate-pack.mjs packs/<id>
node tools/build-pack.mjs packs/<id> dist
```

Kompatibilität: `packFormat` muss zur Engine passen (derzeit 1), siehe [VERSIONING.md](VERSIONING.md).
