# Architektur

```
Paketdaten (JSON/CSS) ──► Validator (schemas/) ──► Engine (engine/) ◄── Aktionen ── UI (ui/)
                                                         │                         ▲
                                                         └──── Zustand (JSON) ─────┘
```

- **Engine** (`engine/`): reine Zustandsmaschine ohne DOM. `createGame(pack, opts)` erzeugt einen Zustand, `apply(state, pack, action)` liefert einen neuen Zustand oder wirft `RuleError` mit einem Code. Der Zustand ist vollständig serialisierbar (Spielstände), der Zufall ist seedbar (`state.rng`), Partien sind reproduzierbar. Die Engine kennt nur abstrakte IDs (`sym_*`, `res_*`, `die_*`).
- **Aktionen:** `move`, `base` (heal/search/shop/rest), `roll`, `reroll`, `solve`, `fail` (mit optional `focus` oder `assist`), `giveUp`, `useItem`, `releaseHold`, `useAbility`. Uhr, Mitternacht, Verhängnis, Erwachen und Zugwechsel erledigt die Engine selbst.
- **Spiel-KI** (`engine/ai.js`): `chooseAction(state, pack)` für Simulationen und Tests.
- **Validator** (`schemas/validator.js`): prüft Pakete gegen die JSON-Schemas und auf Querverweise; läuft im Browser und in Node.
- **UI** (`ui/`): rendert aus Zustand + Paket. Spieltexte kommen aus `terms.json` und den Karten, Menütexte aus `ui/i18n/de.json`. Speicherung in IndexedDB (`ui/db.js`), ZIP-Import ohne Fremdbibliothek (`ui/zip.js`, nutzt `DecompressionStream`).
- **Rückmeldungen** (`ui/fx.js`, `ui/sound.js`): `fx.js` vergleicht den Zustand vor und nach einer Aktion (Wertänderungen, neu gelöste Aufgaben, neue Verlaufseinträge) und wählt daraus Animationen und Klänge. `sound.js` erzeugt alle Klänge mit der Web Audio API und lädt optionale Paket-Klänge aus `sounds.json`. Die Engine weiß davon nichts.
- **PWA:** `manifest.json`, `sw.js` (versionierter Cache, offline-first), Icons unter `icons/`.

## Vereinfachungen gegenüber dem Regeltext (V1)

- Entscheidungen innerhalb von Effekten trifft die Engine automatisch: Bei „Ausdauer oder Seele verlieren“ wird die Ressource mit dem höheren Wert gewählt; Monsterplätze werden zufällig belegt; die Ersatzfigur nach einem Verlust wird zufällig gezogen; Helfen gilt als angenommen; Trophäen werden mit möglichst wenig Überzahlung ausgegeben.
- Startausrüstung wird zufällig aus den Stapeln gezogen, nicht als feste Karten vergeben.
