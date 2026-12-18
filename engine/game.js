// Spiellogik als reine Zustandsmaschine. Keine DOM-Abhängigkeit, kein setting-spezifischer Code.
// Regelgrundlage: docs/RULES.md. Abschnittsverweise (§) beziehen sich auf diese Datei.
//
// Nutzung:
//   let state = createGame(pack, { seed, bossId, characters: [id|null, ...], options: { placeMonsters, chooseCharacter, mean, tableDice } });
//   state = apply(state, pack, { type: 'move', to: 'base' });
// `apply` verändert den übergebenen Zustand nicht, sondern liefert einen neuen.

import { ENGINE_VERSION, SAVE_FORMAT } from './version.js';
import { randInt, pick, shuffle } from './rng.js';
import { SYM, satisfies, costConds, countNeeded, countValue, diceConds, matchesSym } from './dice.js';

export const ITEM_DECKS = Object.freeze(['item_common', 'item_rare', 'spell', 'ally', 'skill', 'relic']);
export const BOARD_SIZE = 6;
export const CLOCK_STEPS = 4;
export const MAX_PLAYERS = 4;
export const SHOP_PRICES = Object.freeze({
  clue: 1,
  item_common: 2,
  item_rare: 3,
  spell: 4,
  ally: 5,
  key: 10,
});
export const HEAL_FULL_ONE = 2;
export const HEAL_FULL_BOTH = 4;

export class RuleError extends Error {
  constructor(code, detail) {
    super(detail ? `${code}: ${detail}` : code);
    this.code = code;
  }
}
const fail = (code, detail) => {
  throw new RuleError(code, detail);
};

// ---------------------------------------------------------------- Paketindex

const indexCache = new WeakMap();
export function indexPack(pack) {
  let ix = indexCache.get(pack);
  if (ix) return ix;
  const by = (arr) => Object.fromEntries((arr || []).map((x) => [x.id, x]));
  ix = {
    characters: by(pack.characters),
    adventures: by(pack.adventures),
    monsters: by(pack.monsters),
    bosses: by(pack.bosses),
    events: by(pack.events),
    items: by(pack.items),
    dice: pack.dice.dice,
    // Module aus modules.json (ab 0.15.0), alle optional.
    phobias: by(pack.modules && pack.modules.phobias),
    encounters: by(pack.modules && pack.modules.encounters),
    groups: by(pack.modules && pack.modules.groups),
    storms: by(pack.modules && pack.modules.storms),
    fragments: by(pack.modules && pack.modules.fragments),
    expeditions: by(pack.modules && pack.modules.expeditions),
    exhibit: (pack.modules && pack.modules.exhibit) || null,
    epitaphs: by(pack.modules && pack.modules.epitaphs),
    battles: by(pack.modules && pack.modules.battles),
    entrances: by(pack.modules && pack.modules.entrances),
    tracks: by(pack.modules && pack.modules.tracks),
    decks: by(pack.modules && pack.modules.decks),
    mechanics: (pack.modules && pack.modules.mechanics) || {},
    presets: by(pack.modules && pack.modules.presets),
    flavor: (pack.modules && pack.modules.flavor) || {},
  };
  indexCache.set(pack, ix);
  return ix;
}

// ---------------------------------------------------------------- Hilfen

// Für die Auswertung am Partieende mitgezählte Ereignisse (unabhängig von der Verlaufslänge).
const STAT_KEYS = ['adventureWon', 'adventureFailed', 'monsterDefeated', 'monsterSpawned', 'devoured', 'midnight', 'event', 'stole', 'looted'];

/** Spieloptionen (alle optional, Standard: aus). Siehe RULES.md, Abschnitt 18. */
export const DEFAULT_OPTIONS = Object.freeze({
  placeMonsters: false, // Spieler wählt den Monsterplatz (§11), sonst Zufall
  chooseCharacter: false, // Spieler wählt die Ersatzfigur (§10), sonst Zufall
  mean: false, // Ellenbogen-Modus: Ruhm, Beute klauen, Hilfe gegen Anteil, Plündern
  tableDice: false, // Mit echten W6 am Tisch würfeln: Augen kommen mit der Aktion (action.faces), §19
  chooseLoss: false, // „Ausdauer oder Verstand“-Verluste wählt der Spieler selbst, sonst trifft es den höheren Wert (§2, ab 0.13.0)
  expertEvents: false, // Expertenereignisse (`expert: true`) kommen in den Stapel (§22, ab 0.14.0)
  phobias: false, // Modul Phobien (§23.1, ab 0.15.0): Verstand 0 vor dem Erwachen → Phobie statt Verlust der Figur
  epitaphs: false, // Modul Grabinschriften (§23.2): Geht eine Figur verloren, wird eine gezogen und abgehandelt
  epicBattle: false, // Modul Epischer Endkampf (§23.3): Kampfkarten bestimmen Angriffsreihenfolge und Zusatzeffekte
  placeStorms: false, // Sturmmarken selbst verteilen (§28.1, ab 0.23.0), sonst auf das Abenteuer mit den wenigsten
  exhibit: false, // Modul Ausstellung (§30.5, ab 0.22.0): zusätzliche Aktionen an der Basis bzw. am ersten Eingang
  // Aufbau aus Bausteinen (§24, ab 0.24.0): frei kombinierbar, alles aus modules.json.
  entrances: [], // Eingänge statt der Basis (der erste ersetzt die Basis); leer = Basis
  tracks: [], // Szenarioleisten
  deck: null, // Abenteuerstapel aus modules.decks; null = Hauptstapel
  hidden: false, // Abenteuer verdeckt auslegen (§26)
  mech: {}, // Mechanik-Schalter aus modules.mechanics, z. B. { gates: true, storms: true }
});

/** Ob ein Modul in dieser Partie aktiv ist: Option an und das Paket hat Karten dafür. */
function moduleOn(s, ix, key) {
  if (key === 'exhibit') return opt(s, key) && !!ix.exhibit;
  const map = { phobias: 'phobias', epitaphs: 'epitaphs', epicBattle: 'battles' };
  return opt(s, key) && Object.keys(ix[map[key]] || {}).length > 0;
}
export const MEAN_KEY_FAME = 3;
const opt = (s, key) => !!(s.options && s.options[key]);
const pendingList = (s) => (s.pending ||= []);

function log(s, key, params = {}) {
  // t/r/by: Zugnummer, Runde und Spieler am Zug, damit die App den Verlauf nach Zügen gliedern kann (ab 0.11.0).
  const where = s.turn ? { t: s.turn.number, r: s.round, by: s.players[s.turn.index]?.id } : {};
  s.log.push({ n: ++s.logCount, key, ...where, ...params });
  if (STAT_KEYS.includes(key)) {
    s.stats = s.stats || {};
    s.stats[key] = (s.stats[key] || 0) + 1;
  }
  if (s.log.length > 200) s.log.splice(0, s.log.length - 200);
}
const newUid = (s) => 'u' + s.nextUid++;

/**
 * Stimmungstexte aus modules.flavor (§31): reine Erzählung ohne Spielwirkung. Einträge sind Texte oder
 * { text, boss }; mit `boss` gilt der Eintrag nur gegen diesen Erzfeind. Die Auswahl läuft reihum statt
 * über den Zufallsgenerator, damit Stimmungstexte den Spielverlauf nicht verändern.
 */
export function flavorList(ix, s, kind) {
  const list = (ix.flavor && ix.flavor[kind]) || [];
  return list
    .map((e) => (typeof e === 'string' ? { text: e } : e))
    .filter((e) => e && e.text && (!e.boss || (s.boss && e.boss === s.boss.id)));
}
function flavor(s, ix, kind) {
  const list = flavorList(ix, s, kind);
  if (!list.length) return;
  const n = (s.flavorN ||= {});
  const i = n[kind] || 0;
  n[kind] = i + 1;
  log(s, 'flavor', { kind, text: list[i % list.length].text });
}
export const activePlayer = (s) => s.players[s.turn.index];
export const playerById = (s, pid) => s.players.find((p) => p.id === pid);
const living = (s) => s.players.filter((p) => !p.eliminated);

export function findSlot(s, uid) {
  const index = s.board.findIndex((x) => x && x.uid === uid);
  return index < 0 ? null : { slot: s.board[index], index };
}

export function trophyTotal(p) {
  return p.trophies.reduce((sum, t) => sum + t.value, 0);
}

// Echte Würfel (Option tableDice): Während einer Aktion liefert `manual` die gewürfelten Augen (1–6)
// der Reihe nach. Im Zählmodus (diceNeeded) wird nur mitgeschrieben, welche Würfel geworfen würden.
let manual = null;

function rollFace(s, ix, dieId) {
  const faces = ix.dice[dieId].faces;
  if (manual && manual.count) manual.need.push(dieId);
  else if (manual) {
    const n = manual.faces[manual.next++];
    if (!Number.isInteger(n) || n < 1 || n > faces.length) fail('facesMissing');
    const f = faces[n - 1];
    return { sym: f.sym, value: f.value || (f.sym === SYM.COUNT ? 1 : undefined), pip: n };
  }
  const f = faces[randInt(s, faces.length)];
  return { sym: f.sym, value: f.value || (f.sym === SYM.COUNT ? 1 : undefined) };
}

/** Echte Würfel: die Seite, die eine gewürfelte Zahl (1–6) bei dieser Würfelart bedeutet. */
export function faceOfPip(pack, dieId, pip) {
  const f = pack.dice.dice[dieId].faces[pip - 1];
  return { sym: f.sym, value: f.value || (f.sym === SYM.COUNT ? 1 : undefined) };
}

/** Echte Würfel: Würfelarten (in Wurfreihenfolge), für die die Aktion Augen braucht. Leer, wenn keine oder ungültig. */
export function diceNeeded(state, pack, action) {
  if (!opt(state, 'tableDice') || action.faces) return [];
  const ctx = { count: true, need: [] };
  try {
    apply(state, pack, action, ctx);
  } catch (e) {
    if (!(e instanceof RuleError)) throw e;
  }
  return ctx.need;
}

function rules(s, ix) {
  const out = {};
  const ids = [...s.persistent];
  if (s.event) ids.push(s.event.id);
  for (const id of ids) Object.assign(out, ix.events[id]?.rules || {});
  // Phobien der Figur am Zug gelten in ihrem Zug (§23.1).
  const p = s.turn && s.players[s.turn.index];
  for (const id of (p && p.phobias) || []) Object.assign(out, ix.phobias[id]?.rules || {});
  return out;
}

function abilityOf(ix, p) {
  return ix.characters[p.characterId]?.ability || {};
}

// ---------------------------------------------------------------- Würfelsperren (§7)

function isHeld(s, inst) {
  return s.holds.some((h) => h.dice.some((d) => d.inst === inst));
}

export function isDieAvailable(s, inst) {
  return !(s.locks[inst] && s.locks[inst].length) && !s.removedDice.includes(inst) && !isHeld(s, inst);
}

function returnSpellIfEmpty(s, hold) {
  if (hold.dice.length) return;
  s.holds = s.holds.filter((h) => h !== hold);
  s.decks.spell.push(hold.spellId);
}

function pullDie(s, inst) {
  for (const h of [...s.holds]) {
    if (h.dice.some((d) => d.inst === inst)) {
      h.dice = h.dice.filter((d) => d.inst !== inst);
      returnSpellIfEmpty(s, h);
    }
  }
  const at = s.turn && s.turn.attempt;
  if (at) {
    for (const d of at.dice) if (d.inst === inst && d.st === 'pool') d.st = 'locked';
    at.kept = at.kept.filter((k) => k.inst !== inst);
  }
}

// Welchen Würfel der Spieler für eine Sperre hergibt (Regelheft: er legt „einen Würfel der Farbe“ darauf,
// notfalls auch einen gesicherten). Automatisch der für ihn günstigste: zuerst einer, der im laufenden
// Versuch ohnehin verbraucht ist, dann ein unbenutzter, dann einer im Wurf, zuletzt fokussierte und
// per Zauber gesicherte Würfel (ab 0.12.1; vorher wurde stur der erste freie genommen).
function lockCost(s, inst) {
  if (isHeld(s, inst)) return 4;
  const at = s.turn && s.turn.attempt;
  const d = at && at.dice.find((x) => x.inst === inst);
  if (!d) return 1;
  if (d.st === 'used' || d.st === 'gone') return 0;
  if (d.st === 'kept') return 3;
  return 2;
}

function lockDie(s, dieId, src) {
  const insts = s.diceSet.filter((d) => d.die === dieId && !s.removedDice.includes(d.inst));
  if (!insts.length) return;
  const free = insts.filter((d) => !(s.locks[d.inst] && s.locks[d.inst].length));
  const target = free.sort((a, b) => lockCost(s, a.inst) - lockCost(s, b.inst))[0] || insts[0];
  (s.locks[target.inst] ||= []).push(src);
  pullDie(s, target.inst);
  log(s, 'dieLocked', { die: dieId });
}

function releaseLocks(s, src) {
  for (const inst of Object.keys(s.locks)) {
    const before = s.locks[inst].length;
    s.locks[inst] = s.locks[inst].filter((x) => x !== src);
    if (!s.locks[inst].length) {
      delete s.locks[inst];
      if (before) log(s, 'dieUnlocked', { die: inst.split('#')[0] });
    }
  }
}

// ---------------------------------------------------------------- Aufbau (§4)

function newPlayer(ix, cid, id, name) {
  const c = ix.characters[cid];
  return {
    id,
    name: name || null,
    characterId: cid,
    health: c.health,
    sanity: c.sanity,
    maxHealth: c.health,
    maxSanity: c.sanity,
    clues: 0,
    items: [],
    trophies: [],
    location: 'base',
    eliminated: false,
    perDay: {},
    fame: 0,
    contracts: [],
  };
}

function giveStart(s, ix, p) {
  for (const e of ix.characters[p.characterId].start || []) {
    if (e.deck) drawItems(s, ix, p, e.deck, e.n || 1);
    else if (e.res === 'res_clue') p.clues += e.amount || 1;
  }
}

function newTurn(index) {
  return {
    index,
    phase: 'move',
    crossed: false,
    attempt: null,
    usedBonus: [],
    focusCount: 0,
    assisters: [],
    defeated: [],
    baseDone: false,
    mustEnd: false,
    number: 0,
  };
}

export function createGame(pack, opts = {}) {
  const ix = indexPack(pack);
  const seed = (opts.seed ?? Math.floor(Math.random() * 2 ** 32)) >>> 0;
  const s = {
    format: SAVE_FORMAT,
    engine: ENGINE_VERSION,
    packId: pack.meta.id,
    packVersion: pack.meta.version,
    seed,
    rng: seed,
    nextUid: 1,
    logCount: 0,
    log: [],
    result: null,
    doom: 0,
    keys: 0,
    clock: 0,
    round: 1,
    locks: {},
    removedDice: [],
    holds: [],
    persistent: [],
    event: null,
    board: [],
    decks: {},
    monsterPool: [],
    players: [],
    diceSet: [],
    turn: null,
    options: { ...DEFAULT_OPTIONS, ...(opts.options || {}) },
    pending: [],
  };
  const boss = (opts.bossId && ix.bosses[opts.bossId]) || pick(s, pack.bosses);
  s.boss = {
    id: boss.id,
    doomMax: boss.doom,
    keysNeeded: boss.keys,
    monsterSpaces: boss.monsterSpaces || [],
    awake: false,
  };
  // Aufbau aus Bausteinen (§24): Eingänge, Leisten, Stapel und Mechaniken. Ohne Auswahl: Grundspiel.
  const format = composeLayout(ix, s.options);
  s.layout = format;
  s.advDeck = (format && format.deck) || 'main';
  s.decks.adventure = shuffle(s, advDeckIds(ix, s.advDeck));
  s.decks.portal = shuffle(s, pack.adventures.filter((a) => a.portal).map((a) => a.id));
  s.decks.event = shuffle(s, eventDeckIds(s, ix, (format && format.eventDeck) || 'main'));
  for (const d of ITEM_DECKS) s.decks[d] = shuffle(s, pack.items.filter((i) => i.deck === d).map((i) => i.id));
  // Modulstapel (§23): nur, wenn das Modul an ist; sonst bleiben Spielstände wie bisher.
  if (moduleOn(s, ix, 'phobias')) s.decks.phobia = shuffle(s, Object.keys(ix.phobias));
  if (moduleOn(s, ix, 'epitaphs')) {
    s.decks.epitaph = shuffle(s, Object.keys(ix.epitaphs));
    s.graveyard = [];
  }
  if (moduleOn(s, ix, 'epicBattle')) {
    s.decks.battle = shuffle(s, Object.keys(ix.battles));
    s.battle = null;
  }
  // Spielformat (§24): Eingänge statt Basis, Szenarioleisten.
  if (format) {
    s.entrances = (format.entrances || []).filter((id) => ix.entrances[id]).map((id) => ({ id, closed: false, flipped: false }));
    s.tracks = Object.fromEntries((format.tracks || []).filter((id) => ix.tracks[id]).map((id) => [id, ix.tracks[id].start || 0]));
    // Stürme und Vorrat (§28).
    if (format.storms) s.stormPool = shuffle(s, Object.values(ix.storms).flatMap((st) => Array(st.count || 1).fill(st.id)));
    if (typeof format.supplies === 'number') s.supply = format.supplies;
    // Expedition (§30.1): Marken auf einem Szenarioblatt.
    if (format.expedition && Object.keys(ix.expeditions).length) s.expedition = { supply: format.expedition, spaces: [] };
    // Amulett-Fragmente (§29.3).
    if (format.fragments && Object.keys(ix.fragments).length) {
      s.fragPool = shuffle(s, Object.keys(ix.fragments));
      s.fragments = [];
      s.amulet = false;
    }
  }
  // Monster mit `requires` (§29) gibt es nur mit diesem Baustein bzw. dieser Mechanik.
  const inGame = (m) => (!m.boss || m.boss === boss.id || (format && format.allBossMonsters)) && requiresMet(format, m.requires);
  s.monsterPool = pack.monsters.filter((m) => inGame(m) && !m.pool).map((m) => m.id);
  // Eigene Monstervorräte (§29.2), z. B. eine Legion, getrennt vom allgemeinen Vorrat.
  const pools = pack.monsters.filter((m) => m.pool && inGame(m));
  if (pools.length) {
    s.pools = {};
    for (const m of pools) (s.pools[m.pool] ||= []).push(m.id);
  }
  for (const [id, d] of Object.entries(pack.dice.dice)) {
    for (let k = 0; k < d.count; k++) s.diceSet.push({ inst: `${id}#${k}`, die: id, role: d.role });
  }

  const wanted = (opts.characters && opts.characters.length ? opts.characters : [null]).slice(0, MAX_PLAYERS);
  const chosen = wanted.filter((c) => c && ix.characters[c]);
  const free = shuffle(s, pack.characters.map((c) => c.id).filter((id) => !chosen.includes(id)));
  const chars = wanted.map((c) => (c && ix.characters[c] ? c : free.shift()));
  if (chars.some((c) => !c)) fail('notEnoughCharacters');
  s.unusedCharacters = free;
  chars.forEach((cid, i) => s.players.push(newPlayer(ix, cid, `p${i + 1}`, opts.names && opts.names[i])));
  s.turn = newTurn(randInt(s, s.players.length));
  for (const p of s.players) giveStart(s, ix, p);
  // Verdeckte Abenteuer (§26): Mit `hidden` liegen nur die ersten `faceUp` Karten offen.
  s.hiddenNew = !!(format && format.hidden);
  for (let i = 0; i < BOARD_SIZE; i++) {
    s.board.push(null);
    fillSlot(s, ix, i, s.hiddenNew && i >= (format.faceUp || 0));
  }
  for (const id of (format && format.specials) || []) placeAdventure(s, ix, id);
  log(s, 'setup', { boss: boss.id });
  flavor(s, ix, 'intro');
  if (format) {
    const blocks = [...format.entrances.map((id) => ix.entrances[id]), ...format.tracks.map((id) => ix.tracks[id]), format.deckId && ix.decks[format.deckId]];
    for (const b of blocks) if (b && b.intro) log(s, 'flavor', { kind: 'block', text: b.intro });
  }
  if (format) applyEffects(s, ix, format.setup || [], { pid: activePlayer(s).id });
  applyEffects(s, ix, boss.setup || [], { pid: activePlayer(s).id });
  drawEvent(s, ix);
  settle(s, ix);
  startTurn(s, ix);
  return s;
}

/**
 * Zieht die nächste Abenteuerkarte (deck: 'adventure' oder 'portal'), die nicht schon ausliegt.
 * Ist der Stapel aufgebraucht, werden alle Karten dieser Art, die nicht ausliegen, neu gemischt
 * (auch bereits bestandene). Siehe RULES.md, Abschnitt 17.
 */
/** Abenteuer eines Stapels (§26): ohne `deck` gehören sie zum Hauptstapel 'main'; Spezialabenteuer nie. */
function advDeckIds(ix, deck) {
  return Object.values(ix.adventures)
    .filter((a) => !a.portal && !a.special && (a.deck || 'main') === deck)
    .map((a) => a.id);
}

function eventDeckIds(s, ix, deck) {
  return Object.values(ix.events)
    .filter((e) => (!e.expert || s.options.expertEvents) && (e.deck || 'main') === deck)
    .map((e) => e.id);
}

function drawAdventure(s, ix, deck, avoid = null) {
  const onBoard = new Set(s.board.filter(Boolean).map((sl) => sl.id));
  let i = s.decks[deck].findIndex((id) => !onBoard.has(id));
  if (i < 0) {
    const portal = deck === 'portal';
    const fresh = (portal ? Object.values(ix.adventures).filter((a) => a.portal).map((a) => a.id) : advDeckIds(ix, s.advDeck || 'main')).filter((id) => !onBoard.has(id) && !(s.boxed || []).includes(id));
    if (!fresh.length) return null;
    s.decks[deck] = shuffle(s, fresh);
    // Das eben bestandene Abenteuer nicht sofort wieder auslegen, wenn es andere gibt.
    const d = s.decks[deck];
    if (d.length > 1 && d[0] === avoid) d.push(d.shift());
    log(s, 'deckReshuffled', { deck });
    i = 0;
  }
  return s.decks[deck].splice(i, 1)[0];
}

/**
 * Oberste Karte des Abenteuerstapels (ohne bereits ausliegende), oder null, wenn er erst neu gemischt
 * werden muss. Bei verdeckten Abenteuern ist ihre Rückseite immer bekannt (§26).
 */
export function nextAdventure(s) {
  const onBoard = new Set(s.board.filter(Boolean).map((sl) => sl.id));
  return ((s.decks && s.decks.adventure) || []).find((id) => !onBoard.has(id)) || null;
}

function fillSlot(s, ix, i, hidden = !!s.hiddenNew) {
  drawIntoSlot(s, ix, i, vacateSlot(s, i), hidden);
}

/** Platz räumen (Sturmmarken zurück in den Vorrat, §28.1); liefert die Karte, die nicht sofort wiederkommen soll. */
function vacateSlot(s, i) {
  const avoid = s.board[i] ? s.board[i].id : null;
  if (s.board[i] && (s.board[i].storms || []).length && s.stormPool) s.stormPool = shuffle(s, [...s.stormPool, ...s.board[i].storms]);
  s.board[i] = null;
  return avoid;
}

/** Leeren Platz mit der nächsten Stapelkarte füllen; trägt sie ein Sperrsymbol, wird der Würfel jetzt gesperrt (§3). */
function drawIntoSlot(s, ix, i, avoid, hidden = !!s.hiddenNew) {
  const id = drawAdventure(s, ix, 'adventure', avoid);
  if (!id) {
    s.board[i] = null;
    return;
  }
  const slot = { uid: newUid(s), id, portal: false, monsters: [] };
  // Verdeckt (§26): Rückseite sichtbar; die Sperre der Vorderseite gilt erst nach dem Aufdecken.
  if (hidden && ix.adventures[id].back) slot.hidden = true;
  s.board[i] = slot;
  const card = ix.adventures[id];
  if (card.lock && !slot.hidden) {
    // Eigener Verlaufseintrag, damit die Sperre als Folge der neuen Karte erscheint, nicht des alten Abenteuers.
    log(s, 'adventureDrawn', { adventure: id });
    lockDie(s, card.lock, slot.uid);
  }
}

// ---------------------------------------------------------------- Verdeckte Abenteuer, Etappen, Spezialabenteuer (§26, ab 0.18.0)

/** Spezialabenteuer (oder ein bestimmtes Abenteuer) zusätzlich auslegen. */
function placeAdventure(s, ix, id) {
  const card = ix.adventures[id];
  if (!card || s.board.some((sl) => sl && sl.id === id)) return;
  for (const d of Object.keys(s.decks)) if (Array.isArray(s.decks[d])) s.decks[d] = s.decks[d].filter((x) => x !== id);
  const slot = { uid: newUid(s), id, portal: !!card.portal, special: !!card.special, monsters: [] };
  s.board.push(slot);
  log(s, 'adventurePlaced', { adventure: id });
  if (card.lock) lockDie(s, card.lock, slot.uid);
}

/** Verdeckte Karte aufdecken; beim Hinziehen wirkt zuerst die Rückseite (`onReveal`). */
function revealSlot(s, ix, slot, p) {
  if (!slot || !slot.hidden) return;
  const card = ix.adventures[slot.id];
  if (p && card.back && card.back.onReveal) applyEffects(s, ix, card.back.onReveal, { pid: p.id });
  slot.hidden = false;
  log(s, 'revealed', { adventure: slot.id });
  // Kammereffekt (§30.3): nur für die Figur, die aufgeschlossen hat, beim ersten Aufdecken.
  if (p && card.chamber && slot.unlockedBy === p.id && card.chamber.effects) {
    log(s, 'chamberOpened', { pid: p.id, adventure: slot.id });
    applyEffects(s, ix, card.chamber.effects, { pid: p.id });
  }
  if (card.lock) lockDie(s, card.lock, slot.uid);
  // Monster, die auf der Rückseite lagen, kommen auf freie Monsterplätze, sonst hängen sie unten an.
  (card.monsterSlots || []).forEach((def, i) => {
    if (slot.monsters.some((m) => m.slot === i)) return;
    const m = slot.monsters.find((x) => x.slot === null);
    if (m) m.slot = i;
  });
}

function nextStage(s, ix, e) {
  if (e.advDeck && advDeckIds(ix, e.advDeck).length) {
    const onBoard = new Set(s.board.filter(Boolean).map((sl) => sl.id));
    s.advDeck = e.advDeck;
    s.decks.adventure = shuffle(s, advDeckIds(ix, e.advDeck).filter((id) => !onBoard.has(id)));
  }
  if (e.eventDeck && eventDeckIds(s, ix, e.eventDeck).length) s.decks.event = shuffle(s, eventDeckIds(s, ix, e.eventDeck));
  log(s, 'stageChanged', { stage: e.advDeck || e.eventDeck });
}

/** Stapel umschalten, ohne die Reihenfolge des alten zu verlieren (§30.4). */
function switchAdvDeck(s, ix, deck) {
  const cur = s.advDeck || 'main';
  if (cur === deck || !advDeckIds(ix, deck).length) return;
  (s.deckStash ||= {})[cur] = s.decks.adventure;
  const onBoard = new Set(s.board.filter(Boolean).map((sl) => sl.id));
  s.advDeck = deck;
  s.decks.adventure = (s.deckStash[deck] || shuffle(s, advDeckIds(ix, deck))).filter((id) => !onBoard.has(id) && !(s.boxed || []).includes(id));
  delete s.deckStash[deck];
  log(s, 'deckSwitched', { stage: deck });
}

/**
 * Spezialabenteuer einer Gruppe verdeckt ins Spiel bringen (§30.2). Liegen schon alle aus, füllt sich die
 * Verhängnisleiste und der Erzfeind erwacht.
 */
function placeSpecial(s, ix, group) {
  const all = Object.values(ix.adventures).filter((a) => a.special && a.specialGroup === group);
  const free = all.filter((a) => !s.board.some((sl) => sl && sl.id === a.id));
  if (!all.length) return;
  if (!free.length) {
    log(s, 'specialsExhausted');
    s.doom = s.boss.doomMax;
    return;
  }
  const card = free[randInt(s, free.length)];
  placeAdventure(s, ix, card.id);
  const slot = s.board.find((sl) => sl && sl.id === card.id);
  if (card.back) {
    slot.hidden = true;
    releaseLocks(s, slot.uid);
  }
  slot.fresh = true;
}

/** Expeditionsmarke auf ein freies Feld legen (§30.1); mehrere freie Felder → Wahl. */
function gainExpedition(s, ix, pid) {
  if (!s.expedition || s.expedition.supply <= 0) return;
  const free = Object.keys(ix.expeditions).filter((id) => !s.expedition.spaces.includes(id));
  if (!free.length) return;
  if (free.length === 1) return placeExpedition(s, free[0]);
  pushPick(s, { pid, kind: 'expedition', options: free.map((id) => ({ effects: [{ type: 'placeExpedition', space: id }] })) });
}

function placeExpedition(s, id) {
  if (!s.expedition || s.expedition.spaces.includes(id) || s.expedition.supply <= 0) return;
  s.expedition.supply--;
  s.expedition.spaces.push(id);
  log(s, 'expeditionPlaced', { space: id });
}

function removeExpedition(s, id) {
  if (!s.expedition || !s.expedition.spaces.includes(id)) return;
  s.expedition.spaces = s.expedition.spaces.filter((x) => x !== id);
  s.expedition.supply++;
  log(s, 'expeditionRemoved', { space: id });
}

/** Ein Expeditionsfeld abgeben (Strafe, ohne Feldeffekt); ohne Marken +1 Verhängnis. */
function loseExpedition(s, ix, pid) {
  if (!s.expedition) return;
  const on = s.expedition.spaces;
  if (!on.length) return addDoom(s, ix, 1);
  if (on.length === 1) return removeExpedition(s, on[0]);
  pushPick(s, { pid, kind: 'expedition', options: on.map((id) => ({ effects: [{ type: 'removeExpedition', space: id }] })) });
}

/**
 * Verborgene Kammer aufschließen (§30.3): ein eigener, einzelner Wurf mit bis zu 6 Standardwürfeln gegen die
 * Aufgabe der Rückseite. Wie bei Abenteuern dürfen Hinweise (Neuwurf), Gegenstände und Fähigkeiten den Wurf
 * verändern oder Würfel hinzufügen; es gibt aber kein Ablegen und Weiterwürfeln, keine Segen-/Fluchwürfel,
 * Fokus oder Helfen. Hinzugefügte Würfel sind danach für diesen Zug verbraucht, egal wie der Wurf ausgeht.
 */
function startUnlock(s, ix, uid) {
  const dice = s.diceSet
    .filter((d) => d.role === 'standard' && isDieAvailable(s, d.inst))
    .slice(0, 6)
    .map((d) => ({ inst: d.inst, die: d.die, face: null, st: 'pool' }));
  s.turn.attempt = { target: uid, unlock: true, dice, kept: [], solved: [], rolled: false, roll: 0, perRoll: {}, assistedRoll: false, assisters: [], forceFail: false, done: null };
  s.turn.phase = 'action';
  log(s, 'unlockStart', { pid: activePlayer(s).id });
}

/** Kammerwurf beenden: Zusatzwürfel verbraucht, zurück in die Bewegungsphase; bei Erfolg hineinziehen. */
function endUnlock(s, ix, ok, faces) {
  const at = s.turn.attempt;
  const p = activePlayer(s);
  for (const d of at.dice) if (ix.dice[d.die].role === 'bonus' && !s.turn.usedBonus.includes(d.inst)) s.turn.usedBonus.push(d.inst);
  log(s, 'unlockRoll', { pid: p.id, faces, ok });
  s.turn.attempt = null;
  s.turn.phase = 'move';
  if (!ok) return;
  const f = findSlot(s, at.target);
  if (!f) return;
  f.slot.unlocked = true;
  f.slot.unlockedBy = p.id;
  HANDLERS.move(s, ix, { type: 'move', to: at.target });
}

/** Ein normales Abenteuer ohne Monster, Figuren und Sperre ablegen und ersetzen (z. B. Eingangsaktion). */
function discardAdventure(s, ix) {
  const cand = s.board
    .map((sl, i) => ({ sl, i }))
    .filter(({ sl, i }) => sl && i < BOARD_SIZE && !sl.portal && !sl.special && !sl.gate && !sl.monsters.length && !s.players.some((p) => p.location === sl.uid) && !ix.adventures[sl.id].lock);
  if (!cand.length) return;
  const { sl, i } = cand[randInt(s, cand.length)];
  releaseLocks(s, sl.uid);
  log(s, 'adventureDiscarded', { adventure: sl.id });
  fillSlot(s, ix, i);
}

/** Aktiver Aufbau (aus Bausteinen zusammengesetzt) oder null im Grundspiel. */
function formatOf(s) {
  return s.layout || null;
}

/** Mechaniken (§24.4): nur mit Eintrag in modules.mechanics und den nötigen Inhalten. */
export function mechanicAvailable(ix, key) {
  if (!ix.mechanics[key]) return false;
  if (key === 'gates') return Object.values(ix.adventures).some((a) => a.portal);
  if (key === 'storms') return Object.keys(ix.storms).length > 0;
  if (key === 'fragments') return Object.keys(ix.fragments).length > 0;
  if (key === 'expedition') return Object.keys(ix.expeditions).length > 0;
  return MECHANICS.includes(key);
}
export const MECHANICS = Object.freeze(['gates', 'extraMidnightDoom', 'storms', 'supplies', 'fragments', 'expedition', 'allBossMonsters']);

/**
 * Setzt den Aufbau aus den gewählten Bausteinen zusammen (§24): Eingänge, Leisten, ein Abenteuerstapel,
 * verdeckt oder offen, dazu Mechanik-Schalter. Jeder Baustein kann `setup`, `midnight`, `specials` und
 * `poolThresholds` mitbringen; eine Leiste rückt ohne eigenes `midnight` zu jeder Mitternacht vor.
 * Rückgabe null, wenn nichts gewählt ist (Grundspiel).
 */
export function composeLayout(ix, o = {}) {
  const uniq = (a) => [...new Set(Array.isArray(a) ? a : [])];
  const ents = uniq(o.entrances).filter((id) => ix.entrances[id]);
  const trs = uniq(o.tracks).filter((id) => ix.tracks[id]);
  const dk = (o.deck && ix.decks[o.deck]) || null;
  const mech = MECHANICS.filter((k) => o.mech && o.mech[k] && mechanicAvailable(ix, k));
  if (!ents.length && !trs.length && !dk && !o.hidden && !mech.length) return null;
  const L = {
    entrances: ents,
    tracks: trs,
    deckId: dk ? dk.id : null,
    deck: dk ? dk.adventures || dk.id : 'main',
    eventDeck: (dk && dk.eventDeck) || null,
    hidden: !!o.hidden,
    faceUp: dk && typeof dk.faceUp === 'number' ? dk.faceUp : 3,
    specials: [],
    setup: [],
    midnight: [],
    poolThresholds: [],
    mech,
  };
  const M = ix.mechanics;
  for (const k of mech) {
    const def = M[k] || {};
    L.setup.push(...(def.setup || []));
    if (k === 'gates') L.gates = def.n || 2;
    else if (k === 'storms') {
      L.storms = true;
      if (def.max) L.stormMax = def.max;
    } else if (k === 'supplies') {
      L.supplies = typeof def.start === 'number' ? def.start : 5;
      L.noSupply = def.noSupply || [];
    } else if (k === 'expedition') L.expedition = def.n || 6;
    else L[k] = true;
  }
  const blocks = [...ents.map((id) => ix.entrances[id]), ...trs.map((id) => ix.tracks[id]), ...(dk ? [dk] : [])];
  for (const b of blocks) {
    L.specials.push(...(b.specials || []).filter((id) => !L.specials.includes(id)));
    L.setup.push(...(b.setup || []));
    L.poolThresholds.push(...(b.poolThresholds || []));
  }
  for (const id of trs) {
    const tr = ix.tracks[id];
    if (tr.midnightFirst) L.midnightFirst = true;
    L.midnight.push(...(tr.midnight || [{ type: 'advanceTrack', track: id }]));
  }
  for (const b of [...ents.map((id) => ix.entrances[id]), ...(dk ? [dk] : [])]) L.midnight.push(...(b.midnight || []));
  return L;
}

/** Optionen einer Vorlage aus modules.presets (§24.0) oder null. */
export function presetOptions(ix, id) {
  const p = ix.presets[id];
  if (!p) return null;
  return { entrances: [...(p.entrances || [])], tracks: [...(p.tracks || [])], deck: p.deck || null, hidden: !!p.hidden, mech: { ...(p.mech || {}) } };
}

/** Bedingung `requires` (§29) an Monstern: alle genannten Bausteine bzw. Mechaniken müssen gewählt sein. */
function requiresMet(L, req) {
  if (!req) return true;
  if (!L) return false;
  if (req.entrance && !L.entrances.includes(req.entrance)) return false;
  if (req.track && !L.tracks.includes(req.track)) return false;
  if (req.deck && L.deckId !== req.deck) return false;
  if (req.mechanic && !L.mech.includes(req.mechanic)) return false;
  return true;
}

// ---------------------------------------------------------------- Tore, Begegnungen, Gruppen (§27, ab 0.19.0)

/** Tor öffnen (§27.1): Portal-Abenteuer auslegen und mit einem offenen normalen Abenteuer verbinden. */
function openGate(s, ix) {
  const fm = formatOf(s);
  const open = s.board.filter((sl) => sl && sl.gateFor).length;
  if (open >= fm.gates) {
    log(s, 'gatesExhausted');
    spawnMonster(s, ix);
    return;
  }
  const free = () => s.board.slice(0, BOARD_SIZE).filter((sl) => sl && !sl.gate && !sl.sealed && !sl.special);
  if (!free().length) {
    for (const sl of s.board) if (sl) delete sl.sealed;
    log(s, 'sealsBroken');
    addDoom(s, ix, 1);
    if (!free().length) return;
  }
  const portalUid = openPortal(s, ix, true);
  if (!portalUid) return;
  const list = free();
  const target = list[randInt(s, list.length)];
  const portal = findSlot(s, portalUid).slot;
  const moved = connectGate(s, portal, target);
  // Welches Abenteuer das Tor bekommt, entscheiden die Spieler (§27.1, ab 0.29.0). Wie bei Monstern liegt es
  // vorläufig auf einem zufälligen Platz; die Wahl kann es auf ein anderes freies Abenteuer legen.
  if (list.length > 1 && s.turn) {
    const options = [target, ...list.filter((x) => x !== target)].map((sl) => ({ slot: sl.uid }));
    pushPick(s, { kind: 'gate', pid: activePlayer(s).id, portal: portalUid, options, moved });
  }
}

/** Tor zwischen Portal und Abenteuer; wer dort stand, geht zum Eingang. Liefert die versetzten Figuren. */
function connectGate(s, portal, target) {
  target.gate = portal.uid;
  portal.gateFor = target.uid;
  const moved = s.players.filter((p) => p.location === target.uid).map((p) => p.id);
  for (const p of s.players) if (p.location === target.uid) p.location = 'base';
  log(s, 'gateOpened', { adventure: target.id, portal: portal.id });
  return moved;
}

/** Vorläufig gelegtes Tor auf ein anderes Abenteuer versetzen; versetzte Figuren kehren zurück. */
function moveGate(s, c, to) {
  const portal = findSlot(s, c.portal);
  const target = findSlot(s, to);
  if (!portal || !target) return;
  const old = portal.slot.gateFor && findSlot(s, portal.slot.gateFor);
  if (old && old.slot.uid === to) return;
  if (old) {
    delete old.slot.gate;
    for (const pid of c.moved || []) {
      const p = playerById(s, pid);
      if (p && !p.eliminated && isEntranceLoc(p.location)) p.location = old.slot.uid;
    }
  }
  connectGate(s, portal.slot, target.slot);
}

/** Tor schließen: Siegel auf das verbundene Abenteuer; `discard` legt das Portal-Abenteuer ohne Effekt ab. */
function sealGate(s, ix, portalSlot, discard) {
  const target = s.board.find((sl) => sl && sl.uid === portalSlot.gateFor);
  if (target) {
    delete target.gate;
    target.sealed = true;
    log(s, 'gateSealed', { adventure: target.id });
  }
  delete portalSlot.gateFor;
  if (discard) {
    const i = s.board.indexOf(portalSlot);
    releaseLocks(s, portalSlot.uid);
    for (const p of s.players) if (p.location === portalSlot.uid) p.location = 'base';
    s.board.splice(i, 1);
    s.decks.portal.push(portalSlot.id);
  }
}

/** Begegnungskarte ziehen und abhandeln (§27.2). */
function drawEncounter(s, ix, p) {
  const all = Object.keys(ix.encounters);
  if (!all.length) return;
  if (!s.decks.encounter || !s.decks.encounter.length) s.decks.encounter = shuffle(s, all);
  const id = s.decks.encounter.shift();
  const card = ix.encounters[id];
  log(s, 'encounter', { pid: p.id, encounter: id });
  applyEffects(s, ix, card.effects || [], { pid: p.id });
  if (card.options) offerEffects(s, ix, card.options, p.id, { kind: 'encounter', encounter: id });
}

function joinGroup(s, ix, p, group, force) {
  if (!ix.groups[group] || p.group === group) return;
  if (p.group && !force) {
    // Nur eine Mitgliedschaft: behalten oder wechseln.
    offerEffects(s, ix, [[{ type: 'joinGroup', group: p.group, force: true }], [{ type: 'joinGroup', group, force: true }]], p.id, { kind: 'effects' });
    return;
  }
  p.group = group;
  log(s, 'joinedGroup', { pid: p.id, group });
}

// ---------------------------------------------------------------- Stürme, Vorrat, Niederlage per Effekt (§28, ab 0.20.0)

const stormMax = (s, ix) => (formatOf(s) && formatOf(s).stormMax) || 4;
/** Höchstzahl Sturmmarken je Abenteuer (für die Anzeige). */
export const stormLimit = (s, ix) => stormMax(s, ix);

/** Erlaubte Abenteuer für eine Sturmmarke: nicht voll, in der eigenen Abenteuerphase nicht das eigene (außer alle anderen sind voll). */
function stormCandidates(s, ix, own, current = null) {
  let cand = s.board
    .slice(0, BOARD_SIZE)
    .filter((sl) => sl && !sl.portal && !sl.special && ((sl.storms || []).length < stormMax(s, ix) || sl.uid === current));
  if (cand.some((sl) => sl.uid !== own)) cand = cand.filter((sl) => sl.uid !== own);
  return cand;
}

/**
 * Sturmmarken verdeckt verteilen (§28.1). Jede Marke kommt zunächst auf das Abenteuer mit den wenigsten Marken
 * (Gleichstand: Zufall). Mit der Option `placeStorms` ist das nur ein Vorschlag: Die Spieler legen jede Marke
 * selbst (offene Entscheidung `placeStorm`). Ist der Vorrat leer, passiert nichts.
 */
function placeStorms(s, ix, n) {
  if (!s.stormPool) return;
  const own = s.turn && s.turn.attempt && s.turn.attempt.target !== 'boss' && !s.turn.attempt.unlock ? s.turn.attempt.target : null;
  let placed = 0;
  for (let k = 0; k < n; k++) {
    if (!s.stormPool.length) break;
    const cand = stormCandidates(s, ix, own);
    if (!cand.length) break;
    const min = Math.min(...cand.map((sl) => (sl.storms || []).length));
    const best = cand.filter((sl) => (sl.storms || []).length === min);
    const sl = best[randInt(s, best.length)];
    const id = s.stormPool.shift();
    (sl.storms = sl.storms || []).push(id);
    placed++;
    if (opt(s, 'placeStorms') && cand.length > 1) pendingList(s).push({ type: 'placeStorm', id: 'st' + newUid(s), slot: sl.uid, storm: id, own });
  }
  log(s, 'stormsPlaced', { n: placed });
}

/** Bis zu n Sturmmarken entfernen, zuerst von den Abenteuern mit den meisten. */
function removeStorms(s, ix, n) {
  let removed = 0;
  for (let k = 0; k < n; k++) {
    const withStorms = s.board.filter((sl) => sl && (sl.storms || []).length);
    if (!withStorms.length) break;
    const sl = withStorms.reduce((a, b) => (b.storms.length > a.storms.length ? b : a));
    s.stormPool.push(sl.storms.pop());
    removed++;
  }
  if (removed) {
    s.stormPool = shuffle(s, s.stormPool);
    log(s, 'stormsRemoved', { n: removed });
  }
}

/** Zu Beginn der Abenteuerphase (§28.1): alle Sturmmarken am Ort aufdecken, abhandeln, zurück in den Vorrat. */
function resolveStorms(s, ix, p, slot) {
  if (!slot || !(slot.storms || []).length) return;
  const list = slot.storms;
  slot.storms = [];
  for (const id of list) {
    const st = ix.storms[id];
    log(s, st && st.effects && st.effects.length ? 'storm' : 'stormCalm', { pid: p.id, storm: id });
    applyEffects(s, ix, (st && st.effects) || [], { pid: p.id });
  }
  s.stormPool = shuffle(s, [...s.stormPool, ...list]);
}

/** Mitternacht (§28.1): je Abenteuer mit vollen Sturmmarken 1 Verhängnis. */
function stormDoom(s, ix) {
  if (!s.stormPool) return;
  const full = s.board.filter((sl) => sl && (sl.storms || []).length >= stormMax(s, ix)).length;
  if (full) {
    log(s, 'stormDoom', { n: full });
    addDoom(s, ix, full);
  }
}

// ---------------------------------------------------------------- Amulett-Fragmente (§29.3, ab 0.21.0)

const amuletSrc = (id) => 'amulet:' + id;

function gainFragment(s, ix) {
  if (!s.fragPool || !s.fragPool.length) return;
  const id = s.fragPool.shift();
  s.fragments.push(id);
  log(s, 'fragmentGained', { fragment: id });
  if (s.amulet) releaseLocks(s, amuletSrc(id));
}

function loseFragment(s, ix) {
  if (!s.fragments || !s.fragments.length) return;
  const id = s.fragments.splice(randInt(s, s.fragments.length), 1)[0];
  s.fragPool = shuffle(s, [...s.fragPool, id]);
  log(s, 'fragmentLost', { fragment: id });
  if (s.amulet) lockDie(s, ix.fragments[id].die, amuletSrc(id));
}

/** Amulett anlegen: jedes fehlende Fragment sperrt einen Würfel seiner Art. */
function activateAmulet(s, ix) {
  if (!s.fragPool || s.amulet) return;
  s.amulet = true;
  log(s, 'amuletActive', { n: s.fragments.length });
  for (const id of Object.keys(ix.fragments)) if (!s.fragments.includes(id)) lockDie(s, ix.fragments[id].die, amuletSrc(id));
}

function openPortal(s, ix, asGate = false) {
  // Mit Toren im Format öffnet ein Portal-Effekt ein Tor (§27.1).
  if (!asGate && formatOf(s) && formatOf(s).gates) return openGate(s, ix);
  const id = drawAdventure(s, ix, 'portal');
  if (!id) {
    log(s, 'deckEmpty', { deck: 'portal' });
    return null;
  }
  const slot = { uid: newUid(s), id, portal: true, monsters: [] };
  // Portal-Abenteuer liegen auch bei verdeckten Abenteuern offen. Nur mit der Mechanik Tore kommen sie
  // verdeckt ins Spiel, wenn sie eine Rückseite haben (§26/§27.1, ab 0.29.0).
  if (s.hiddenNew && asGate && ix.adventures[id].back) slot.hidden = true;
  s.board.push(slot);
  log(s, 'portalOpened', { adventure: id });
  const card = ix.adventures[id];
  if (card.lock && !slot.hidden) lockDie(s, card.lock, slot.uid);
  return slot.uid;
}

function drawEvent(s, ix) {
  const id = s.decks.event.shift();
  if (!id) return;
  const ev = ix.events[id];
  s.event = { uid: newUid(s), id };
  log(s, 'event', { event: id });
  applyEffects(s, ix, ev.immediate || [], { pid: activePlayer(s).id });
  // Ereignis mit zwei Optionen (§22): Die Gruppe wählt, der Spieler am Zug entscheidet.
  if (ev.options) offerEffects(s, ix, ev.options, activePlayer(s).id, { kind: 'event', event: id });
  if (ev.lock) lockDie(s, ev.lock, s.event.uid);
  if (ev.persistent && !s.persistent.includes(id)) s.persistent.push(id);
}

// ---------------------------------------------------------------- Aufgaben einer Karte (§6.1, §11)

/**
 * Liefert die aktuell gültigen Aufgaben eines Abenteuers inklusive Monster.
 * Jede Aufgabe: { key, conds, monster (uid|null) }.
 */
export function tasksOf(s, pack, slot) {
  const ix = indexPack(pack);
  const card = ix.adventures[slot.id];
  const tasks = card.tasks.map((t, i) => ({ key: 't' + i, conds: t.conds, monster: null }));
  const extra = [];
  for (const m of slot.monsters) {
    const mon = ix.monsters[m.id];
    const def = m.slot === null ? null : card.monsterSlots[m.slot];
    if (!def || def.type === 'extra') {
      if (!m.defeated) extra.push({ key: 'm' + m.uid, conds: mon.task, monster: m.uid });
    } else if (def.type === 'replace') {
      tasks[def.task] = m.defeated ? null : { key: 't' + def.task, conds: mon.task, monster: m.uid };
    } else if (def.type === 'partial') {
      const rest = card.tasks[def.task].conds.filter((_, ci) => !def.covers.includes(ci));
      tasks[def.task] = {
        key: 't' + def.task,
        conds: m.defeated ? rest : [...rest, ...mon.task],
        monster: m.defeated ? null : m.uid,
      };
    }
  }
  // Angehängte Monster ohne Platz zuletzt, Monster auf "extra"-Plätzen davor.
  extra.sort((a, b) => {
    const ma = slot.monsters.find((m) => 'm' + m.uid === a.key);
    const mb = slot.monsters.find((m) => 'm' + m.uid === b.key);
    return (ma.slot === null) - (mb.slot === null);
  });
  return [...tasks.filter(Boolean).filter((t) => t.conds.length), ...extra];
}

/** Aufgaben, die im laufenden Versuch noch offen bzw. jetzt lösbar sind. */
export function openTasks(s, pack) {
  const at = s.turn.attempt;
  if (!at) return [];
  if (at.target === 'boss') {
    const boss = indexPack(pack).bosses[s.boss.id];
    return [{ key: 'boss', conds: boss.fight, monster: null }];
  }
  const found = findSlot(s, at.target);
  if (!found) return [];
  if (at.unlock) return [{ key: 'unlock', conds: indexPack(pack).adventures[found.slot.id].chamber.conds, monster: null }];
  const card = indexPack(pack).adventures[found.slot.id];
  const remaining = tasksOf(s, pack, found.slot).filter((t) => !at.solved.includes(t.key));
  return isOrdered(indexPack(pack), found.slot) ? remaining.slice(0, 1) : remaining;
}

/** Reihenfolge-Pflicht: von der Karte selbst oder von einem Monster mit Reihenfolgepfeil (§22). */
export function isOrdered(ix, slot) {
  if (ix.adventures[slot.id].ordered) return true;
  return slot.monsters.some((m) => !m.defeated && ix.monsters[m.id] && ix.monsters[m.id].ordered);
}

export function remainingTasks(s, pack) {
  const at = s.turn.attempt;
  if (!at || at.target === 'boss' || at.unlock) return openTasks(s, pack);
  const found = findSlot(s, at.target);
  if (!found) return [];
  return tasksOf(s, pack, found.slot).filter((t) => !at.solved.includes(t.key));
}

// ---------------------------------------------------------------- Effekte (§6.7)

function heal(p, res, amount) {
  if (res === 'res_health') p.health = Math.min(p.maxHealth, p.health + amount);
  if (res === 'res_sanity') p.sanity = Math.min(p.maxSanity, p.sanity + amount);
}

/** Automatische Wahl zwischen Ausdauer und Seele: die Ressource mit mehr Rest. */
function choiceRes(p) {
  return p.health >= p.sanity ? 'res_health' : 'res_sanity';
}

function loseRes(s, p, res, amount) {
  if (res === 'choice') {
    res = choiceRes(p);
    askLoss(s, p, { res, amount, max: false });
  }
  if (res === 'res_health') p.health -= amount;
  else if (res === 'res_sanity') p.sanity -= amount;
  else if (res === 'res_clue') p.clues = Math.max(0, p.clues - amount);
  else if (res === 'res_victory') return payTrophies(s, p, amount, true);
  log(s, 'lose', { pid: p.id, res, amount });
}

function lowerMax(p, res, n) {
  if (res === 'res_health') {
    p.maxHealth -= n;
    p.health = Math.min(p.health, p.maxHealth);
  } else {
    p.maxSanity -= n;
    p.sanity = Math.min(p.sanity, p.maxSanity);
  }
}

/**
 * Option chooseLoss (§2): Die App zieht vorläufig vom höheren Wert ab und fragt danach. Würde schon der
 * höhere Wert auf 0 fallen, gilt das auch für den anderen, dann gibt es nichts zu wählen.
 */
function askLoss(s, p, c) {
  if (!opt(s, 'chooseLoss') || p.eliminated) return;
  const left = c.max ? (c.res === 'res_health' ? p.maxHealth : p.maxSanity) : c.res === 'res_health' ? p.health : p.sanity;
  if (left - c.amount <= 0) return;
  pendingList(s).push({ type: 'loss', id: s.nextUid++, pid: p.id, ...c });
}

function gainClues(s, ix, p, amount) {
  const bonus = abilityOf(ix, p).type === 'clueBonus' ? abilityOf(ix, p).amount || 1 : 0;
  p.clues += amount + bonus;
  log(s, 'gain', { pid: p.id, res: 'res_clue', amount: amount + bonus });
}

function drawItems(s, ix, p, deck, n) {
  for (let k = 0; k < n; k++) {
    const id = s.decks[deck].shift();
    if (!id) {
      log(s, 'deckEmpty', { deck });
      return;
    }
    const inst = { uid: newUid(s), id };
    p.items.push(inst);
    const def = ix.items[id];
    if (def.passive && def.passive.type === 'maxBonus') {
      const key = def.passive.res === 'res_health' ? 'Health' : 'Sanity';
      p['max' + key] += def.passive.amount;
      p[key.toLowerCase()] += def.passive.amount;
    }
    log(s, 'itemGained', { pid: p.id, item: id });
  }
}

function returnItem(s, ix, p, uid) {
  const inst = p.items.find((i) => i.uid === uid);
  if (!inst) return;
  p.items = p.items.filter((i) => i.uid !== uid);
  const def = ix.items[inst.id];
  s.decks[def.deck].push(inst.id);
  if (def.passive && def.passive.type === 'maxBonus') {
    const key = def.passive.res === 'res_health' ? 'Health' : 'Sanity';
    p['max' + key] -= def.passive.amount;
    p[key.toLowerCase()] = Math.min(p[key.toLowerCase()], p['max' + key]);
  }
}

/**
 * Bezahlt `amount` Trophäen mit möglichst wenig Überzahlung (§8).
 * partial=true: bei zu wenig Trophäen alle abgeben (Verlust-Effekt).
 */
function payTrophies(s, p, amount, partial = false) {
  if (amount <= 0) return true;
  const total = trophyTotal(p);
  let chosen;
  if (total < amount) {
    if (!partial) return false;
    chosen = p.trophies.map((_, i) => i);
  } else if (p.trophies.length <= 16) {
    let best = null;
    let bestSum = Infinity;
    let bestCount = Infinity;
    for (let m = 1; m < 1 << p.trophies.length; m++) {
      let sum = 0;
      let count = 0;
      for (let k = 0; k < p.trophies.length; k++) {
        if (m & (1 << k)) {
          sum += p.trophies[k].value;
          count++;
        }
      }
      if (sum >= amount && (sum < bestSum || (sum === bestSum && count < bestCount))) {
        best = m;
        bestSum = sum;
        bestCount = count;
      }
    }
    chosen = p.trophies.map((_, i) => i).filter((k) => best & (1 << k));
  } else {
    const order = p.trophies.map((t, i) => [t.value, i]).sort((a, b) => b[0] - a[0]);
    chosen = [];
    let sum = 0;
    for (const [v, i] of order) {
      if (sum >= amount) break;
      chosen.push(i);
      sum += v;
    }
  }
  const spent = chosen.map((i) => p.trophies[i]);
  p.trophies = p.trophies.filter((_, i) => !chosen.includes(i));
  for (const t of spent) returnTrophy(s, t);
  log(s, 'trophiesSpent', { pid: p.id, amount: spent.reduce((a, t) => a + t.value, 0) });
  return true;
}

function returnTrophy(s, t) {
  if (t.kind === 'adventure') {
    // Spezialabenteuer und Karten einer anderen Etappe kommen nicht zurück in den Stapel (§26).
    if (t.special || (!t.portal && (t.deck || 'main') !== (s.advDeck || 'main'))) return;
    const deck = s.decks[t.portal ? 'portal' : 'adventure'];
    if (!deck.includes(t.id)) deck.push(t.id);
  }
  else s.monsterPool.push(t.id);
}

function addDoom(s, ix, n, noMonster = false) {
  for (let k = 0; k < n; k++) {
    if (s.doom >= s.boss.doomMax) break;
    s.doom++;
    log(s, 'doom', { doom: s.doom });
    if (!s.boss.awake && !noMonster && s.boss.monsterSpaces.includes(s.doom)) spawnMonster(s, ix);
    if (!s.boss.awake) doomSpace(s, ix, s.doom);
  }
}

/** Felder der Leiste mit eigenem Effekt (ab 0.12.0, `doomSpaces` im Erzfeind). Greifen bei jedem Betreten. */
export function doomSpacesOf(ix, bossId) {
  return (ix.bosses[bossId] && ix.bosses[bossId].doomSpaces) || [];
}

function doomSpace(s, ix, at) {
  const f = doomSpacesOf(ix, s.boss.id).find((x) => x.at === at);
  if (!f) return;
  log(s, 'doomSpace', { at, effects: f.effects });
  const pid = s.turn ? activePlayer(s).id : null;
  applyEffects(s, ix, f.effects, { pid, src: 'doom' });
}

/** Monster zurück in seinen Vorrat: eigener Vorrat (`pool`) oder der allgemeine. */
function toPool(s, ix, id) {
  const pool = ix.monsters[id] && ix.monsters[id].pool;
  if (pool && s.pools) (s.pools[pool] ||= []).push(id);
  else s.monsterPool.push(id);
}

/**
 * Monster erscheint (§11). `pool`: aus einem eigenen Vorrat (§29.2); `id`: genau dieses Monster (schon aus dem Vorrat
 * genommen); `exclude`: dieses Abenteuer nicht (Wiedererscheinen einer Legion).
 */
function spawnMonster(s, ix, { pool = null, id = null, exclude = null } = {}) {
  if (s.boss.awake) return;
  const src = pool ? (s.pools && s.pools[pool]) || [] : s.monsterPool;
  if (!id && !src.length) {
    log(s, 'monsterPoolEmpty');
    return;
  }
  const slots = s.board.filter((sl) => sl && !sl.special && sl.uid !== exclude);
  if (!slots.length) {
    if (id) toPool(s, ix, id);
    return;
  }
  const mid = id || src.splice(randInt(s, src.length), 1)[0];
  let options = monsterOptions(s, ix, null);
  if (exclude) {
    options = options.filter((o) => o.slot !== exclude);
    if (!options.length) options = slots.map((sl) => ({ slot: sl.uid, i: null }));
  }
  // Zufall wie bisher; bei der Option "placeMonsters" ist das nur ein vorläufiger Platz (§11).
  const chosen = pick(s, options);
  const target = findSlot(s, chosen.slot).slot;
  const m = { uid: newUid(s), id: mid, slot: chosen.i, defeated: false };
  target.monsters.push(m);
  const choose = opt(s, 'placeMonsters') && options.length > 1;
  log(s, 'monsterSpawned', { monster: mid, adventure: target.id, slot: chosen.i ?? null, choose });
  if (choose) pendingList(s).push({ type: 'placeMonster', muid: m.uid, monster: mid });
  const mon = ix.monsters[mid];
  if (mon.lock) lockDie(s, mon.lock, m.uid);
  checkThresholds(s, ix);
}

/** Schwellen des Formats (§29.2): sobald n Monster eines Vorrats ausliegen, einmalig Effekte (z. B. Eingang umdrehen). */
function checkThresholds(s, ix) {
  const fm = formatOf(s);
  if (!fm || !fm.poolThresholds) return;
  s.thresholds ||= [];
  fm.poolThresholds.forEach((th, i) => {
    if (s.thresholds.includes(i)) return;
    const n = s.board.filter(Boolean).reduce((k, sl) => k + sl.monsters.filter((m) => !m.defeated && ix.monsters[m.id].pool === th.pool).length, 0);
    if (n < th.n) return;
    s.thresholds.push(i);
    log(s, 'poolThreshold', { n });
    applyEffects(s, ix, th.effects, { pid: s.turn ? activePlayer(s).id : s.players[0].id });
  });
}

/**
 * Mögliche Plätze für ein neues Monster (§11): freie Monsterplätze; gibt es keine,
 * die Abenteuer mit den wenigsten angehängten Monstern. `self` (uid) wird als nicht vorhanden behandelt.
 * Liefert [{ slot: uid, i: Platzindex|null }].
 */
export function monsterOptions(s, ix, self) {
  // Nicht auf Spezialabenteuer; auf verdeckten Karten nur angehängt (§26).
  const slots = s.board.filter((sl) => sl && !sl.special);
  const at = s.turn && s.turn.attempt;
  const others = (slot) => slot.monsters.filter((m) => m.uid !== self);
  const free = [];
  for (const slot of slots) {
    const card = ix.adventures[slot.id];
    (slot.hidden ? [] : card.monsterSlots || []).forEach((def, i) => {
      if (others(slot).some((m) => m.slot === i)) return;
      // Bereits gelöste Aufgabe im laufenden Versuch nicht überdecken.
      if (at && at.target === slot.uid && def.task !== undefined && at.solved.includes('t' + def.task)) return;
      free.push({ slot: slot.uid, i });
    });
  }
  if (free.length) return free;
  const attached = (sl) => others(sl).filter((m) => m.slot === null).length;
  const min = Math.min(...slots.map(attached));
  return slots.filter((sl) => attached(sl) === min).map((sl) => ({ slot: sl.uid, i: null }));
}

/** Sucht ein Monster auf dem Spielfeld. */
function findMonster(s, muid) {
  for (const slot of s.board.filter(Boolean)) {
    const m = slot.monsters.find((x) => x.uid === muid);
    if (m) return { slot, m };
  }
  return null;
}

/** Offene Entscheidung, die vor jeder anderen Aktion getroffen werden muss (oder null). */
export function pendingChoice(s, pack) {
  const ix = indexPack(pack);
  for (const c of s.pending || []) {
    const valid = validChoice(s, ix, c);
    if (valid) return valid;
  }
  return null;
}

function validChoice(s, ix, c) {
  {
    if (c.type === 'placeMonster') {
      const f = findMonster(s, c.muid);
      if (f && !f.m.defeated && !s.boss.awake && !s.result) {
        const options = monsterOptions(s, ix, c.muid);
        if (options.length > 1) return { ...c, options, current: { slot: f.slot.uid, i: f.m.slot } };
      }
    } else if (c.type === 'placeStorm') {
      // Sturmmarke selbst legen (§28.1): Sie liegt vorläufig auf `slot`; Auswahl unter allen erlaubten Abenteuern.
      const at = findSlot(s, c.slot);
      if (at && (at.slot.storms || []).includes(c.storm) && !s.result) {
        const options = stormCandidates(s, ix, c.own, c.slot).map((sl) => sl.uid);
        if (options.length > 1) return { ...c, options, current: c.slot };
      }
    } else if (c.type === 'loss') {
      const p = playerById(s, c.pid);
      if (p && !p.eliminated && !s.result) return { ...c, options: ['res_health', 'res_sanity'] };
    } else if (c.type === 'pick') {
      if (s.result) return null;
      const p = c.pid && playerById(s, c.pid);
      if (c.kind !== 'event' && c.kind !== 'player' && (!p || p.eliminated)) return null;
      const options = pickOptions(s, ix, c);
      if (options.length) return { ...c, options };
    } else if (c.type === 'character') {
      const p = playerById(s, c.pid);
      if (p && !p.eliminated && p.characterId === c.current && !s.result && s.unusedCharacters.length)
        return { ...c, options: [c.current, ...s.unusedCharacters] };
    }
  }
  return null;
}

/** Entfernt erledigte oder hinfällige Entscheidungen. */
function prunePending(s, ix) {
  if (s.pending) s.pending = s.pending.filter((c) => validChoice(s, ix, c));
}

function advanceClock(s, n = 1) {
  for (let k = 0; k < n; k++) {
    s.clock = (s.clock + 1) % CLOCK_STEPS;
    if (s.clock === 0) {
      s.turn.crossed = true;
      s.turn.crossings = (s.turn.crossings || 0) + 1;
    }
  }
}

function addBonusDie(s, dieId, ignoresLock = false) {
  const at = s.turn.attempt;
  if (!at) fail('noAttempt');
  // ignoresLock (§7): Nur eine Fähigkeit, die es ausdrücklich erlaubt, nutzt auch einen gesperrten Würfel.
  const usable = (inst) => (ignoresLock ? !s.removedDice.includes(inst) && !isHeld(s, inst) : isDieAvailable(s, inst));
  const inst = s.diceSet.find(
    (d) =>
      d.die === dieId &&
      usable(d.inst) &&
      !s.turn.usedBonus.includes(d.inst) &&
      !at.dice.some((x) => x.inst === d.inst && x.st !== 'used'),
  );
  if (!inst) fail('dieUnavailable', dieId);
  at.dice.push({ inst: inst.inst, die: dieId, face: null, st: 'pool' });
  log(s, 'dieAdded', { die: dieId });
}

/** Holt bis zu n Würfel einer Art in den Wurf zurück (Relikte, §24.3). Nie mehr als vorhanden. Rückgabe: Anzahl. */
function restoreDice(s, ix, dieId, n) {
  const at = s.turn.attempt;
  let got = 0;
  for (let k = 0; k < n; k++) {
    const gone = at.dice.find((d) => d.die === dieId && d.st === 'gone');
    if (gone) {
      gone.st = 'pool';
      gone.face = null;
      s.turn.usedBonus = s.turn.usedBonus.filter((x) => x !== gone.inst);
      got++;
      continue;
    }
    if (ix.dice[dieId] && ix.dice[dieId].role === 'bonus') {
      const back = s.turn.usedBonus.find((inst) => inst.startsWith(dieId + '#') && !at.dice.some((x) => x.inst === inst && x.st !== 'used'));
      if (back) s.turn.usedBonus = s.turn.usedBonus.filter((x) => x !== back);
      try {
        addBonusDie(s, dieId);
        got++;
      } catch (err) {
        if (!(err instanceof RuleError)) throw err;
      }
    }
  }
  if (got) log(s, 'diceRestored', { die: dieId, n: got });
  return got;
}

// Effekte, die eine Figur betreffen und mit `target: "any"` einer Figur nach Wahl gelten (§22, erweitert ab 0.29.0):
// Erweiterungs-Eingänge lassen eine Figur wählen, die den Effekt ausführt.
const ANY_TARGET = new Set(['gain', 'lose', 'loseMax', 'healFull', 'drawItem', 'loseItem', 'bless', 'curse', 'gainFragment', 'loseFragment']);
export const anyTargetAllowed = (e) => ANY_TARGET.has(e.type) && !['res_key', 'res_doom'].includes(e.res);

export function applyEffects(s, ix, effects, ctx) {
  for (const e of effects || []) {
    if (s.result) return;
    if (e.target === 'any' && anyTargetAllowed(e)) {
      offerPlayer(s, ix, { ...e, target: undefined }, ctx.pid);
      continue;
    }
    const targets =
      e.target === 'all' ? living(s) : [playerById(s, ctx.pid)].filter((p) => p && !p.eliminated);
    switch (e.type) {
      case 'gain':
        if (e.res === 'res_key') gainKeys(s, e.amount, ctx.pid);
        else if (e.res === 'res_doom') addDoom(s, ix, e.amount, e.noMonster);
        else
          for (const p of targets) {
            if (e.res === 'res_clue') gainClues(s, ix, p, e.amount);
            else {
              heal(p, e.res, e.amount);
              log(s, 'gain', { pid: p.id, res: e.res, amount: e.amount });
            }
          }
        break;
      case 'lose':
        if (e.res === 'res_doom') s.doom = Math.max(0, s.doom - e.amount);
        else for (const p of targets) loseRes(s, p, e.res, e.amount);
        break;
      case 'loseMax':
        for (const p of targets) {
          const res = e.res === 'choice' ? (p.maxHealth >= p.maxSanity ? 'res_health' : 'res_sanity') : e.res;
          const cur = res === 'res_health' ? 'health' : 'sanity';
          const before = p[cur];
          lowerMax(p, res, e.amount);
          if (e.res === 'choice') askLoss(s, p, { res, amount: e.amount, max: true, curLost: before - p[cur] });
          log(s, 'loseMax', { pid: p.id, res, amount: e.amount });
        }
        break;
      case 'healFull':
        for (const p of targets) {
          if (e.res !== 'res_sanity') p.health = p.maxHealth;
          if (e.res !== 'res_health') p.sanity = p.maxSanity;
          log(s, 'healFull', { pid: p.id, res: e.res });
        }
        break;
      case 'drawItem':
        for (const p of targets) drawItems(s, ix, p, e.deck, e.n || 1);
        break;
      case 'gainKey':
        gainKeys(s, e.n || 1, ctx.pid);
        break;
      case 'openPortal':
        for (let k = 0; k < (e.n || 1); k++) openPortal(s, ix);
        break;
      case 'spawnMonster':
        for (let k = 0; k < (e.n || 1); k++) spawnMonster(s, ix, { pool: e.pool || null });
        break;
      case 'addDoom':
        addDoom(s, ix, e.n || 1, e.noMonster);
        break;
      case 'removeDoom':
        s.doom = Math.max(0, s.doom - (e.n || 1));
        log(s, 'doomRemoved', { doom: s.doom });
        break;
      case 'addDie':
        if (s.turn.attempt) {
          try {
            addBonusDie(s, e.die);
          } catch (err) {
            if (!(err instanceof RuleError)) throw err;
          }
        }
        break;
      case 'failAdventure':
        if (s.turn.attempt && s.turn.attempt.target !== 'boss') s.turn.attempt.forceFail = true;
        break;
      case 'discardDice': {
        const at = s.turn.attempt;
        if (at)
          for (const d of at.dice)
            if (d.st === 'pool' && d.face && d.face.sym === e.sym) {
              d.st = 'gone';
              if (ix.dice[d.die].role === 'bonus') s.turn.usedBonus.push(d.inst);
            }
        log(s, 'diceDiscarded', { sym: e.sym });
        break;
      }
      case 'advanceClock':
        advanceClock(s, e.n || 1);
        log(s, 'clockAdvanced', { clock: s.clock });
        break;
      case 'loseItem':
        for (const p of targets) {
          if (e.deck) {
            // Gegenstand einer bestimmten Art (§22): Der Spieler wählt, welchen.
            for (let k = 0; k < (e.n || 1); k++) offerItem(s, ix, p, e.deck);
            continue;
          }
          for (let k = 0; k < (e.n || 1) && p.items.length; k++) {
            const inst = p.items[randInt(s, p.items.length)];
            returnItem(s, ix, p, inst.uid);
            log(s, 'itemLost', { pid: p.id, item: inst.id });
          }
        }
        break;
      case 'choose':
        offerEffects(s, ix, e.options, ctx.pid, { kind: 'effects' });
        break;
      case 'bless':
        for (const p of targets) blessPlayer(s, ix, p);
        break;
      case 'curse':
        for (const p of targets) cursePlayer(s, ix, p);
        break;
      case 'openGate':
        if (formatOf(s) && formatOf(s).gates) for (let k = 0; k < (e.n || 1); k++) openGate(s, ix);
        else for (let k = 0; k < (e.n || 1); k++) openPortal(s, ix);
        break;
      case 'closeGate': {
        const gates = s.board.filter((sl) => sl && sl.gateFor);
        if (gates.length) sealGate(s, ix, gates[randInt(s, gates.length)], true);
        break;
      }
      case 'joinGroup':
        for (const p of targets) joinGroup(s, ix, p, e.group, e.force);
        break;
      case 'leaveGroup':
        for (const p of targets)
          if (p.group) {
            log(s, 'leftGroup', { pid: p.id, group: p.group });
            delete p.group;
          }
        break;
      case 'drawEncounter':
        for (const p of targets) drawEncounter(s, ix, p);
        break;
      case 'placeStorms':
        placeStorms(s, ix, e.n || 1);
        break;
      case 'removeStorms':
        if (s.stormPool) removeStorms(s, ix, e.n || 1);
        break;
      case 'gainSupply':
        if (typeof s.supply === 'number') {
          s.supply += e.n || 1;
          log(s, 'supplyGained', { n: e.n || 1, supply: s.supply });
        }
        break;
      case 'loseSupply':
        // Ohne Vorrat im Spiel entfällt der Effekt; fehlt Vorrat, kostet jede fehlende Einheit 1 Leben (§28.2).
        if (typeof s.supply === 'number') {
          for (const p of targets) {
            for (let k = 0; k < (e.n || 1); k++) {
              if (s.supply > 0) {
                s.supply--;
                log(s, 'supplyLost', { supply: s.supply });
              } else loseRes(s, p, 'res_health', 1);
            }
          }
        }
        break;
      case 'respawnMonster':
        log(s, 'monsterRespawns', { monster: e.monster });
        spawnMonster(s, ix, { id: e.monster, exclude: e.exclude });
        break;
      case 'gainFragment':
        for (let k = 0; k < (e.n || 1); k++) gainFragment(s, ix);
        break;
      case 'loseFragment':
        for (let k = 0; k < (e.n || 1); k++) loseFragment(s, ix);
        break;
      case 'activateAmulet':
        activateAmulet(s, ix);
        break;
      case 'flipTrack':
        if (s.tracks && e.track in s.tracks && ix.tracks[e.track].back) {
          (s.trackFlipped ||= {})[e.track] = !s.trackFlipped[e.track];
          log(s, 'trackFlipped', { track: e.track });
        }
        break;
      case 'placeSpecial':
        for (let k = 0; k < (e.n || 1); k++) placeSpecial(s, ix, e.specialGroup);
        break;
      case 'gainExpedition':
        for (let k = 0; k < (e.n || 1); k++) gainExpedition(s, ix, ctx.pid);
        break;
      case 'loseExpedition':
        for (let k = 0; k < (e.n || 1); k++) loseExpedition(s, ix, ctx.pid);
        break;
      case 'placeExpedition':
        placeExpedition(s, e.space);
        break;
      case 'removeExpedition':
        removeExpedition(s, e.space);
        break;
      case 'loseGame':
        if (!s.result) {
          s.result = 'lost';
          log(s, 'lost', { how: 'effect' });
        }
        break;
      case 'placeAdventure':
        placeAdventure(s, ix, e.adventure);
        break;
      case 'nextStage':
        nextStage(s, ix, e);
        break;
      case 'revealAdventure': {
        // Kammern lassen sich nur aufschließen, nicht aufdecken (§30.3).
        const hidden = s.board.filter((sl) => sl && sl.hidden && !ix.adventures[sl.id].chamber);
        if (hidden.length) revealSlot(s, ix, hidden[randInt(s, hidden.length)], null);
        break;
      }
      case 'discardAdventure':
        discardAdventure(s, ix);
        break;
      case 'closeEntrance':
        setEntrance(s, ix, e, 'close');
        break;
      case 'openEntrance':
        setEntrance(s, ix, e, 'open');
        break;
      case 'flipEntrance':
        setEntrance(s, ix, e, 'flip');
        break;
      case 'advanceTrack':
        moveTrack(s, ix, e.track, 1, e.n || 1, ctx.pid);
        break;
      case 'retreatTrack':
        moveTrack(s, ix, e.track, -1, e.n || 1, ctx.pid);
        break;
      case 'skipClock':
        if (s.turn) s.turn.skipClock = true;
        log(s, 'skipClock');
        break;
      case 'returnMonster':
        for (let k = 0; k < (e.n || 1); k++) offerMonster(s, ix, ctx.pid);
        break;
      case 'loseKey':
        for (let k = 0; k < (e.n || 1); k++) {
          if (s.keys > 0) {
            s.keys--;
            log(s, 'keyLost', { keys: s.keys });
          } else addDoom(s, ix, 1);
        }
        break;
      default:
        fail('unknownEffect', e.type);
    }
  }
}

// ---------------------------------------------------------------- Auswahl während Effekten (§22, ab 0.14.0)

/** Ob ein Spieler eine Effektliste vollständig abhandeln kann (geteilte Strafen, Optionen von Ereignissen). */
export function effectsFeasible(s, ix, effects, pid) {
  const p = playerById(s, pid);
  for (const e of effects || []) {
    if (e.type === 'loseItem' && e.deck && p && !p.items.some((i) => ix.items[i.id] && ix.items[i.id].deck === e.deck)) return false;
    if (e.type === 'drawItem' && !Object.values(ix.items).some((i) => i.deck === e.deck)) return false;
    if (e.type === 'returnMonster' && !s.board.some((sl) => sl && sl.monsters.some((m) => !m.defeated))) return false;
    if (e.type === 'choose' && !e.options.some((o) => effectsFeasible(s, ix, o, pid))) return false;
  }
  return true;
}

function pushPick(s, pick) {
  pendingList(s).push({ type: 'pick', id: s.nextUid++, ...pick });
}

/** Zwei (oder mehr) Effektlisten zur Wahl. Ist nur eine abhandelbar, gilt sie sofort. */
function offerEffects(s, ix, options, pid, extra) {
  const ok = options.map((o, i) => ({ i, effects: o })).filter((o) => effectsFeasible(s, ix, o.effects, pid));
  if (!ok.length) return;
  if (ok.length === 1) {
    log(s, 'picked', { pid, kind: extra.kind, index: ok[0].i, event: extra.event });
    applyEffects(s, ix, ok[0].effects, { pid });
    return;
  }
  pushPick(s, { pid, options: ok, ...extra });
}

function offerPlayer(s, ix, effect, pid) {
  const alive = living(s);
  if (!alive.length) return;
  if (alive.length === 1) return applyEffects(s, ix, [effect], { pid: alive[0].id });
  // Vorschlag: Gewinn an die Figur mit dem wenigsten, Verlust an die mit dem meisten davon.
  const key = effect.res === 'res_sanity' ? 'sanity' : effect.res === 'res_health' ? 'health' : effect.res === 'res_clue' ? 'clues' : null;
  const bad = ['lose', 'loseMax', 'loseItem', 'curse', 'loseFragment'].includes(effect.type);
  const sorted = key ? [...alive].sort((a, b) => (bad ? b[key] - a[key] : a[key] - b[key])) : [...alive];
  pushPick(s, { kind: 'player', pid, effect, options: sorted.map((q) => ({ target: q.id })) });
}

function offerMonster(s, ix, pid) {
  const mons = [];
  // Aufträge (§29.4) lassen sich nicht wegschicken.
  for (const slot of s.board.filter(Boolean)) for (const m of slot.monsters) if (!m.defeated && !ix.monsters[m.id].contract) mons.push({ muid: m.uid });
  if (!mons.length) return;
  if (mons.length === 1) return returnMonster(s, ix, mons[0].muid);
  pushPick(s, { kind: 'monster', pid, options: mons });
}

function returnMonster(s, ix, muid) {
  const f = findMonster(s, muid);
  if (!f) return;
  f.slot.monsters = f.slot.monsters.filter((m) => m !== f.m);
  releaseLocks(s, muid);
  toPool(s, ix, f.m.id);
  log(s, 'monsterReturned', { monster: f.m.id, adventure: f.slot.id });
}

function offerItem(s, ix, p, deck) {
  const items = p.items.filter((i) => ix.items[i.id] && ix.items[i.id].deck === deck);
  if (!items.length) return;
  if (items.length === 1) return loseItemInst(s, ix, p, items[0].uid);
  pushPick(s, { kind: 'item', pid: p.id, options: items.map((i) => ({ uid: i.uid })) });
}

function loseItemInst(s, ix, p, uid) {
  const inst = p.items.find((i) => i.uid === uid);
  if (!inst) return;
  returnItem(s, ix, p, uid);
  log(s, 'itemLost', { pid: p.id, item: inst.id });
}

/** Optionen einer Auswahl, die noch gültig sind. */
function pickOptions(s, ix, c) {
  if (c.kind === 'monster') return c.options.filter((o) => { const f = findMonster(s, o.muid); return f && !f.m.defeated; });
  if (c.kind === 'item') {
    const p = playerById(s, c.pid);
    return p ? c.options.filter((o) => p.items.some((i) => i.uid === o.uid)) : [];
  }
  if (c.kind === 'player') return c.options.filter((o) => { const q = playerById(s, o.target); return q && !q.eliminated; });
  if (c.kind === 'gate') {
    const portal = findSlot(s, c.portal);
    if (!portal || !portal.slot.gateFor || s.boss.awake) return [];
    const ok = c.options.filter((o) => { const f = findSlot(s, o.slot); return f && !f.slot.sealed && (!f.slot.gate || f.slot.gate === c.portal); });
    return ok.length > 1 ? ok : [];
  }
  return c.options.filter((o) => effectsFeasible(s, ix, o.effects, c.pid));
}

function resolvePick(s, ix, c, index) {
  const o = c.options[index];
  if (!o) fail('badTarget');
  log(s, 'picked', { pid: c.pid, kind: c.kind, index: o.i ?? index, event: c.event });
  if (c.kind === 'monster') returnMonster(s, ix, o.muid);
  else if (c.kind === 'item') loseItemInst(s, ix, playerById(s, c.pid), o.uid);
  else if (c.kind === 'player') applyEffects(s, ix, [c.effect], { pid: o.target });
  else if (c.kind === 'gate') moveGate(s, c, o.slot);
  else applyEffects(s, ix, o.effects, { pid: c.pid });
}

// ---------------------------------------------------------------- Eingänge und Leisten (§24, ab 0.16.0)

export const isEntranceLoc = (loc) => loc === 'base' || (typeof loc === 'string' && loc.startsWith('e:'));

/** Eingang hinter einem Ort: 'base' ist der erste Eingang des Formats, 'e:<id>' ein weiterer. */
function entranceAt(s, loc) {
  if (!s.entrances || !s.entrances.length) return null;
  if (loc === 'base') return s.entrances[0];
  return s.entrances.find((e) => 'e:' + e.id === loc && e !== s.entrances[0]) || null;
}

/** Sichtbare Seite eines Eingangs mit Zustand; ohne Format null (klassische Basis). */
export function entranceView(s, ix, loc) {
  // Ausstellung (§30.5): zusätzliche Aktionen an der Basis bzw. am ersten Eingang.
  const extra = loc === 'base' && moduleOn(s, ix, 'exhibit') ? ix.exhibit.actions.map((x) => ({ ...x, exhibit: true })) : [];
  const st = entranceAt(s, loc);
  if (!st) return extra.length ? { id: null, loc: 'base', name: null, flavor: '', base: true, mandatory: false, actions: extra, closed: false, flipped: false, exhibit: true } : null;
  const def = ix.entrances[st.id];
  const side = st.flipped && def.back ? def.back : def;
  return {
    id: st.id,
    loc: st === s.entrances[0] ? 'base' : 'e:' + st.id,
    name: side.name,
    flavor: side.flavor,
    base: !!side.base,
    mandatory: !!side.mandatory,
    actions: st.closed ? [] : [...(side.actions || []), ...extra],
    closed: st.closed,
    flipped: st.flipped,
  };
}

export function entranceLocs(s) {
  return (s.entrances || []).map((e, i) => (i === 0 ? 'base' : 'e:' + e.id));
}

function entranceAffordable(s, ix, p, ent, i) {
  const act = ent && ent.actions[i];
  if (!act) return false;
  const c = act.cost || {};
  if (c.trophies && trophyTotal(p) < c.trophies) return false;
  if (c.clues && p.clues < c.clues) return false;
  return effectsFeasible(s, ix, act.effects || [], p.id);
}

function useEntrance(s, ix, p, ent, index) {
  if (!ent) fail('badOption');
  const act = ent.actions[index];
  if (!act || !entranceAffordable(s, ix, p, ent, index)) fail('badOption');
  const c = act.cost || {};
  if (c.trophies && !payTrophies(s, p, c.trophies)) fail('notEnoughTrophies');
  if (c.clues) p.clues -= c.clues;
  if (act.exhibit) log(s, 'exhibitUsed', { pid: p.id, label: act.label || '' });
  else log(s, 'entranceUsed', { pid: p.id, entrance: ent.id, index });
  applyEffects(s, ix, act.effects || [], { pid: p.id });
}

function setEntrance(s, ix, e, change) {
  const list = s.entrances || [];
  if (!list.length) return;
  let st;
  if (e.entrance) st = list.find((x) => x.id === e.entrance);
  else if (change === 'flip') st = list[0];
  else {
    const cand = list.filter((x) => (change === 'close' ? !x.closed : x.closed));
    st = cand.length ? cand[randInt(s, cand.length)] : null;
  }
  if (!st) return;
  if (change === 'close' && !st.closed) st.closed = true;
  else if (change === 'open' && st.closed) st.closed = false;
  else if (change === 'flip' && ix.entrances[st.id].back) st.flipped = !st.flipped;
  else return;
  log(s, 'entrance' + change[0].toUpperCase() + change.slice(1), { entrance: st.id });
  // Seite mit eigenem Abenteuerstapel (§30.4): ab jetzt wird von dort nachgelegt.
  const side = st.flipped ? ix.entrances[st.id].back : ix.entrances[st.id];
  if (change === 'flip' && side.advDeck) switchAdvDeck(s, ix, side.advDeck);
}

/** Szenarioleiste bewegen (§24.2). Felder wirken beim Betreten; `push`-Felder erst, wenn über das Ende hinaus geschoben wird. */
/** Aktive Seite einer Leiste (§29.1): Rückseite nach `flipTrack`. */
export function trackDef(s, ix, id) {
  const def = ix.tracks[id];
  if (!def || !def.back || !(s.trackFlipped && s.trackFlipped[id])) return def;
  return { ...def, name: def.back.name || def.name, flavor: def.back.flavor || def.flavor, spaces: def.back.spaces || [] };
}

function moveTrack(s, ix, id, dir, n, pid) {
  if (!s.tracks || !(id in s.tracks)) return;
  const def = trackDef(s, ix, id);
  for (let k = 0; k < n && !s.result; k++) {
    const from = s.tracks[id];
    const to = Math.max(0, Math.min(def.length, from + dir));
    if (to === from) {
      const f = (def.spaces || []).find((x) => x.at === from && x.push);
      log(s, 'trackPushed', { track: id, pos: from });
      if (f) applyEffects(s, ix, f.effects, { pid });
      continue;
    }
    s.tracks[id] = to;
    log(s, 'trackMoved', { track: id, pos: to, dir });
    const f = (def.spaces || []).find((x) => x.at === to && !x.push);
    if (f) applyEffects(s, ix, f.effects, { pid });
  }
}

function gainKeys(s, n, pid) {
  s.keys += n;
  log(s, 'keyGained', { keys: s.keys });
  if (pid) addFame(s, playerById(s, pid), MEAN_KEY_FAME * n);
}

// ---------------------------------------------------------------- Ablauf und Abschluss (§9, §10, §12)

function settle(s, ix) {
  for (let guard = 0; guard < 20 && !s.result; guard++) {
    if (!s.boss.awake && s.keys >= s.boss.keysNeeded) {
      s.result = 'won';
      log(s, 'won', { how: 'keys' });
      return;
    }
    let changed = false;
    for (const p of s.players) {
      if (!p.eliminated && p.health > 0 && p.sanity <= 0 && phobiaInstead(s, ix, p)) {
        changed = true;
        continue;
      }
      if (!p.eliminated && (p.health <= 0 || p.sanity <= 0)) {
        devour(s, ix, p);
        changed = true;
      }
    }
    if (!s.boss.awake && s.doom >= s.boss.doomMax) {
      if (s.keys >= s.boss.keysNeeded) continue;
      awaken(s, ix);
      changed = true;
    }
    if (s.boss.awake && s.doom <= 0) {
      s.result = 'won';
      log(s, 'won', { how: 'fight' });
      return;
    }
    if (living(s).length === 0) {
      s.result = 'lost';
      log(s, 'lost');
      return;
    }
    if (!changed) return;
  }
}

function devour(s, ix, p) {
  log(s, 'devoured', { pid: p.id, character: p.characterId });
  if (s.decks.phobia) s.decks.phobia.push(...(p.phobias || []));
  const lostCharacter = p.characterId;
  if (opt(s, 'mean')) lootItems(s, ix, p);
  for (const inst of [...p.items]) returnItem(s, ix, p, inst.uid);
  for (const t of p.trophies) returnTrophy(s, t);
  p.trophies = [];
  p.clues = 0;
  for (const c of p.contracts || []) toPool(s, ix, c.id);
  p.contracts = [];
  const isActive = s.turn && activePlayer(s).id === p.id;
  // In diesem Zug besiegte Monster hätte die Figur erst am Ende der Aktionsphase bekommen. Als Trophäen einer
  // verlorenen Figur gehen sie zurück in den Pool, statt der Ersatzfigur zuzufallen (ab 0.12.1).
  if (isActive && s.turn.defeated.length) {
    for (const slot of s.board.filter(Boolean)) {
      for (const m of slot.monsters.filter((x) => s.turn.defeated.includes(x.uid))) {
        slot.monsters = slot.monsters.filter((x) => x !== m);
        releaseLocks(s, m.uid);
        toPool(s, ix, m.id);
      }
    }
    s.turn.defeated = [];
  }
  if (s.boss.awake) {
    p.eliminated = true;
    s.doom = Math.min(s.boss.doomMax, s.doom + 1);
  } else {
    addDoom(s, ix, 1);
    const causesAwakening = s.doom >= s.boss.doomMax && s.keys < s.boss.keysNeeded;
    if (causesAwakening || !s.unusedCharacters.length) {
      p.eliminated = true;
    } else {
      const choose = opt(s, 'chooseCharacter') && s.unusedCharacters.length > 1;
      replaceCharacter(s, ix, p, s.unusedCharacters.shift());
      log(s, 'newCharacter', { pid: p.id, character: p.characterId, choose });
      if (choose) pendingList(s).push({ type: 'character', pid: p.id, current: p.characterId });
    }
  }
  if (p.eliminated) {
    p.health = Math.max(0, p.health);
    p.sanity = Math.max(0, p.sanity);
    log(s, 'eliminated', { pid: p.id });
  }
  if (isActive) {
    s.turn.mustEnd = true;
    if (s.turn.attempt) s.turn.attempt.done = 'aborted';
  }
  drawEpitaph(s, ix, p, lostCharacter);
}

// ---------------------------------------------------------------- Module (§23, ab 0.15.0)

/** Phobie statt Verlust der Figur (§23.1). Rückgabe true, wenn eine Phobie gezogen wurde. */
function phobiaInstead(s, ix, p) {
  if (!moduleOn(s, ix, 'phobias') || s.boss.awake) return false;
  p.phobias = p.phobias || [];
  // Die vierte Phobie gibt es nicht: Dann geht die Figur verloren.
  if (p.phobias.length >= 3) return false;
  if (!s.decks.phobia.length) return false;
  const id = s.decks.phobia.shift();
  p.phobias.push(id);
  p.sanity = p.maxSanity;
  log(s, 'phobiaDrawn', { pid: p.id, phobia: id, n: p.phobias.length });
  addDoom(s, ix, 1);
  applyEffects(s, ix, ix.phobias[id].immediate || [], { pid: p.id });
  return true;
}

/** Ausgelöste Effekte einer Figur (Phobien; später weitere Quellen). `on`: turnStart, midnight, move, terror, adventureWon, adventureFailed. */
function fireTriggers(s, ix, p, on) {
  if (!p || p.eliminated) return;
  for (const id of [...(p.phobias || [])]) {
    for (const tr of (ix.phobias[id] && ix.phobias[id].triggers) || []) {
      if (tr.on !== on) continue;
      log(s, 'phobiaTrigger', { pid: p.id, phobia: id, on });
      applyEffects(s, ix, tr.effects, { pid: p.id });
    }
  }
}

/** Grabinschrift ziehen und abhandeln (§23.2). */
function drawEpitaph(s, ix, p, character) {
  if (!moduleOn(s, ix, 'epitaphs') || !s.decks.epitaph || !s.decks.epitaph.length) return;
  const id = s.decks.epitaph.shift();
  s.graveyard = s.graveyard || [];
  s.graveyard.push({ epitaph: id, character });
  log(s, 'epitaph', { pid: p.id, epitaph: id, character });
  const target = !p.eliminated ? p : s.turn && !activePlayer(s).eliminated ? activePlayer(s) : living(s)[0];
  if (target) applyEffects(s, ix, ix.epitaphs[id].effects || [], { pid: target.id });
}

/** Angriff des Erzfeindes, im epischen Endkampf mit den Zusatzeffekten der Kampfkarte. */
function bossAttack(s, ix, pid) {
  log(s, 'bossAttack', { boss: s.boss.id });
  applyEffects(s, ix, ix.bosses[s.boss.id].attack, { pid });
  const card = s.battle && ix.battles[s.battle];
  if (card && card.bossAttack) applyEffects(s, ix, card.bossAttack, { pid });
}

/** Nächste Kampfkarte (§23.3). Kampfereignisse wirken sofort, dann folgt die nächste Karte. */
function drawBattle(s, ix, pid) {
  for (let guard = 0; guard < 20 && !s.result; guard++) {
    if (!s.decks.battle.length) {
      // Aufgebraucht: alle Karten außer der aktuellen neu mischen.
      s.decks.battle = shuffle(s, Object.keys(ix.battles).filter((id) => id !== s.battle));
      if (!s.decks.battle.length) return;
      log(s, 'deckReshuffled', { deck: 'battle' });
    }
    const id = s.decks.battle.shift();
    const card = ix.battles[id];
    log(s, 'battleCard', { battle: id, first: card.first || null });
    applyEffects(s, ix, card.start || [], { pid });
    if (!card.first) continue;
    s.battle = id;
    if (card.first === 'boss') bossAttack(s, ix, pid);
    return;
  }
}

/** Neue Figur für einen Spieler (§10.3). Ruhm gehört dem Spieler und bleibt erhalten. */
function replaceCharacter(s, ix, p, cid) {
  const fresh = newPlayer(ix, cid, p.id, p.name);
  fresh.fame = p.fame || 0;
  fresh.perDay = p.perDay && p.perDay.steal ? { steal: true } : {};
  Object.assign(p, fresh);
  giveStart(s, ix, p);
}

/** Ellenbogen-Modus: Die Habe einer verlorenen Figur wird reihum an die anderen verteilt. */
function lootItems(s, ix, p) {
  const others = [];
  const n = s.players.length;
  const start = s.players.indexOf(p);
  for (let k = 1; k < n; k++) {
    const q = s.players[(start + k) % n];
    if (!q.eliminated) others.push(q);
  }
  if (!others.length) return;
  p.items.slice().forEach((inst, k) => {
    const q = others[k % others.length];
    transferItem(ix, p, q, inst.uid);
    log(s, 'looted', { pid: q.id, victim: p.id, item: inst.id });
  });
}

function passiveMax(ix, p, inst, sign) {
  const def = ix.items[inst.id];
  if (!def.passive || def.passive.type !== 'maxBonus') return;
  const key = def.passive.res === 'res_health' ? 'Health' : 'Sanity';
  p['max' + key] += sign * def.passive.amount;
  if (sign > 0) p[key.toLowerCase()] += def.passive.amount;
  else p[key.toLowerCase()] = Math.min(p[key.toLowerCase()], p['max' + key]);
}

/** Gegenstand wechselt den Besitzer (Ellenbogen-Modus). */
function transferItem(ix, from, to, uid) {
  const inst = from.items.find((i) => i.uid === uid);
  if (!inst) return null;
  from.items = from.items.filter((i) => i.uid !== uid);
  passiveMax(ix, from, inst, -1);
  to.items.push(inst);
  passiveMax(ix, to, inst, +1);
  return inst;
}

/** Ellenbogen-Modus: Ruhm gutschreiben. */
function addFame(s, p, n) {
  if (!opt(s, 'mean') || !p || n <= 0) return;
  p.fame = (p.fame || 0) + n;
}

function awaken(s, ix) {
  s.boss.awake = true;
  // Segen und Flüche verfallen beim Erwachen (§25).
  for (const p of s.players) {
    p.blessed = false;
    p.cursed = false;
  }
  s.doom = s.boss.doomMax;
  log(s, 'awakened', { boss: s.boss.id });
  flavor(s, ix, 'awaken');
  if (s.event) {
    releaseLocks(s, s.event.uid);
    s.decks.event.push(s.event.id);
    s.event = null;
  }
  s.persistent = [];
  for (const [inst, srcs] of Object.entries(s.locks)) if (srcs.length) s.removedDice.push(inst);
  s.locks = {};
  for (const h of s.holds) h.dice = h.dice.filter((d) => !s.removedDice.includes(d.inst));
  s.holds = s.holds.filter((h) => h.dice.length);
  s.board = [];
  for (const p of s.players) p.location = 'boss';
  if (moduleOn(s, ix, 'epicBattle')) drawBattle(s, ix, s.turn ? activePlayer(s).id : s.players[0].id);
  if (s.turn && s.turn.attempt) {
    s.turn.attempt.done = 'aborted';
    s.turn.mustEnd = true;
  } else if (s.turn && s.turn.phase !== 'move') {
    s.turn.mustEnd = true;
  }
}

function collectDefeated(s, ix) {
  const p = activePlayer(s);
  for (const muid of s.turn.defeated) {
    for (const slot of s.board.filter(Boolean)) {
      const m = slot.monsters.find((x) => x.uid === muid);
      if (!m) continue;
      slot.monsters = slot.monsters.filter((x) => x.uid !== muid);
      releaseLocks(s, muid);
      const mon = ix.monsters[m.id];
      // Auftrag (§29.4): kein Trophäe, sondern ein Auftrag vor der Figur.
      if (mon.contract) {
        p.contracts.push({ uid: m.uid, id: m.id });
        log(s, 'contractTaken', { pid: p.id, monster: m.id });
        continue;
      }
      // Monster aus eigenem Vorrat (§29.2): Lösegeld zahlen oder es erscheint anderswo wieder.
      if (mon.pool) {
        log(s, 'monsterDefeated', { pid: p.id, monster: m.id });
        if (mon.ransom && mon.ransom.length)
          offerEffects(s, ix, [mon.ransom, [{ type: 'respawnMonster', monster: m.id, exclude: slot.uid }]], p.id, { kind: 'ransom', monster: m.id });
        else toPool(s, ix, m.id);
        continue;
      }
      p.trophies.push({ kind: 'monster', id: m.id, value: mon.trophy });
      addFame(s, p, mon.trophy);
      log(s, 'monsterDefeated', { pid: p.id, monster: m.id });
      applyEffects(s, ix, mon.onDefeat || [], { pid: p.id });
    }
  }
  s.turn.defeated = [];
}

function attemptSucceeded(s, ix) {
  const at = s.turn.attempt;
  const p = activePlayer(s);
  const { slot, index } = findSlot(s, at.target);
  const card = ix.adventures[slot.id];
  // Monster auf Gruppenaufgaben eines Mitglieds gehen zurück in den Pool statt als Trophäe (§27.3).
  if (p.group) {
    for (const m of [...slot.monsters]) {
      const def = m.slot === null || m.slot === undefined ? null : (card.monsterSlots || [])[m.slot];
      if (def && def.task !== undefined && card.tasks[def.task] && card.tasks[def.task].group === p.group && !s.turn.defeated.includes(m.uid)) {
        slot.monsters = slot.monsters.filter((x) => x !== m);
        releaseLocks(s, m.uid);
        toPool(s, ix, m.id);
      }
    }
  }
  for (const m of slot.monsters) if (!s.turn.defeated.includes(m.uid)) s.turn.defeated.push(m.uid);
  collectDefeated(s, ix);
  releaseLocks(s, slot.uid);
  // Ohne Trophäe (§30.2/30.3): Karte geht aus dem Spiel bzw. zurück zu ihrer Gruppe.
  if (card.noTrophy || card.chamber) {
    if (card.chamber) (s.boxed ||= []).push(slot.id);
  } else p.trophies.push({ kind: 'adventure', id: slot.id, value: card.trophy, portal: !!slot.portal, ...(card.deck ? { deck: card.deck } : {}), ...(card.special ? { special: true } : {}) });
  shareFame(s, p, at.assisters, card.trophy);
  for (const q of s.players) if (q.location === slot.uid) q.location = 'base';
  // §6.6: erst die Belohnung, dann wird ein normales Abenteuer ersetzt. Der Platz bleibt bis dahin leer.
  const replace = !(slot.portal || slot.special);
  const avoid = replace ? vacateSlot(s, index) : null;
  if (!replace) s.board.splice(index, 1);
  log(s, 'adventureWon', { pid: p.id, adventure: slot.id });
  at.done = 'success';
  if (slot.gateFor) sealGate(s, ix, slot, false);
  if (card.groupReward && p.group === card.groupReward.group) {
    log(s, 'groupReward', { pid: p.id, group: p.group });
    applyEffects(s, ix, card.groupReward.effects, { pid: p.id });
  }
  if (p.cursed) {
    p.cursed = false;
    log(s, 'curseLifted', { pid: p.id });
  }
  applyEffects(s, ix, card.reward, { pid: p.id });
  fireTriggers(s, ix, p, 'adventureWon');
  if (replace && !s.board[index]) drawIntoSlot(s, ix, index, avoid);
}

/** Ellenbogen-Modus: Wer geholfen hat, erhält die Hälfte des Ruhms (aufgerundet), der Rest geht an den Spieler. */
function shareFame(s, p, helpers, value) {
  if (!opt(s, 'mean')) return;
  let rest = value;
  for (const hid of helpers) {
    const h = playerById(s, hid);
    if (!h || h.eliminated) continue;
    const share = Math.ceil(rest / 2);
    rest -= share;
    addFame(s, h, share);
    if (share) log(s, 'fameShare', { pid: h.id, amount: share });
  }
  addFame(s, p, rest);
}

function attemptFailed(s, ix) {
  const at = s.turn.attempt;
  const p = activePlayer(s);
  at.done = 'failed';
  if (at.target === 'boss') return;
  const found = findSlot(s, at.target);
  collectDefeated(s, ix);
  if (!found) return;
  const card = ix.adventures[found.slot.id];
  log(s, 'adventureFailed', { pid: p.id, adventure: found.slot.id });
  if (p.blessed) {
    p.blessed = false;
    log(s, 'blessingLost', { pid: p.id });
  }
  for (const hid of at.assisters) {
    if ((at.assistDone || []).includes(hid)) continue;
    const h = playerById(s, hid);
    if (h && !h.eliminated) loseRes(s, h, 'choice', 1);
  }
  applyEffects(s, ix, card.penalty, { pid: p.id });
  fireTriggers(s, ix, p, 'adventureFailed');
}

function midnight(s, ix) {
  const pid = activePlayer(s).id;
  log(s, 'midnight');
  if (!s.boss.awake) flavor(s, ix, 'midnight');
  if (s.boss.awake) {
    if (moduleOn(s, ix, 'epicBattle')) {
      // Epischer Endkampf (§23.3): Wer zuerst angreift, steht auf der Kampfkarte. Hat der Erzfeind schon
      // zu Beginn der Runde angegriffen, greift er zu Mitternacht nicht noch einmal an. Dann die nächste Karte.
      const card = s.battle && ix.battles[s.battle];
      if (!card || card.first !== 'boss') bossAttack(s, ix, pid);
      for (const p of s.players) fireTriggers(s, ix, p, 'midnight');
      settle(s, ix);
      if (!s.result) drawBattle(s, ix, pid);
    } else {
      bossAttack(s, ix, pid);
      for (const p of s.players) fireTriggers(s, ix, p, 'midnight');
    }
  } else {
    // Reihenfolge (§22): Erzfeind, Monster, Abenteuer, dann Ereignis.
    // Mit `midnightFirst` (§28.3) wirkt das Spielformat vor dem Erzfeind, danach zählen volle Sturmfelder.
    const fm = formatOf(s);
    if (fm && fm.midnightFirst) {
      applyEffects(s, ix, fm.midnight || [], { pid });
      stormDoom(s, ix);
    }
    for (const sl of s.board) if (sl) delete sl.fresh;
    if (!s.result) applyEffects(s, ix, ix.bosses[s.boss.id].midnight || [], { pid });
    // Spielformat (§24): eigene Mitternachtseffekte, z. B. eine Leiste vorrücken.
    if (fm && !fm.midnightFirst) {
      applyEffects(s, ix, fm.midnight || [], { pid });
      stormDoom(s, ix);
    }
    // Ohne Vorrat (§28.2): Mitternachtsfolgen des Formats.
    if (fm && typeof s.supply === 'number' && s.supply <= 0 && !s.result) applyEffects(s, ix, fm.noSupply || [], { pid });
    for (const slot of s.board.filter(Boolean))
      for (const m of slot.monsters.filter((x) => !x.defeated)) applyEffects(s, ix, (ix.monsters[m.id] && ix.monsters[m.id].midnight) || [], { pid });
    // Verdeckte Karten wirken mit ihrer Rückseite (§26).
    for (const slot of s.board.filter(Boolean)) {
      // Erst eben (beim Erzfeind) ins Spiel gekommene Spezialabenteuer wirken diesmal nicht (§30.2).
      if (slot.fresh) continue;
      const card = ix.adventures[slot.id];
      applyEffects(s, ix, (slot.hidden ? card.back && card.back.midnight : card.midnight) || [], { pid });
    }
    if (s.event) applyEffects(s, ix, ix.events[s.event.id].nextMidnight || [], { pid });
    for (const p of s.players) fireTriggers(s, ix, p, 'midnight');
    settle(s, ix);
    if (!s.boss.awake && !s.result) {
      if (s.event) {
        releaseLocks(s, s.event.uid);
        s.decks.event.push(s.event.id);
        s.event = null;
      }
      drawEvent(s, ix);
      settle(s, ix);
    }
    // Erwacht der Erzfeind mitten in der Mitternachtsabwicklung (Mitternachtseffekt oder neues Ereignis),
    // greift er sofort an (§13, Regelheft „Schlacht gegen den Großen Alten“, ab 0.12.1).
    // Im epischen Endkampf hat die erste Kampfkarte das schon geregelt (§23.3).
    if (s.boss.awake && !s.result && !moduleOn(s, ix, 'epicBattle')) {
      log(s, 'bossAttack', { boss: s.boss.id });
      applyEffects(s, ix, ix.bosses[s.boss.id].attack, { pid });
    }
  }
  for (const p of s.players) p.perDay = {};
  if (s.expedition) s.expedition.used = [];
}

function startTurn(s, ix) {
  if (s.result) {
    s.turn.phase = 'over';
    return;
  }
  // Leere Abenteuerplätze (z. B. aus Spielständen vor 0.3.1) wieder auffüllen.
  if (!s.boss.awake) for (let i = 0; i < BOARD_SIZE; i++) if (!s.board[i]) fillSlot(s, ix, i);
  const p = activePlayer(s);
  if (s.boss.awake) {
    s.turn.phase = 'action';
    p.location = 'boss';
    createAttempt(s, 'boss');
    const card = s.battle && ix.battles[s.battle];
    if (card && card.onTurn) applyEffects(s, ix, card.onTurn, { pid: p.id });
  } else {
    s.turn.phase = 'move';
  }
  fireTriggers(s, ix, p, 'turnStart');
  settle(s, ix);
  if (s.result) s.turn.phase = 'over';
}

function endTurn(s, ix) {
  let clockPhase = true;
  for (let guard = 0; guard < 64; guard++) {
    if (!s.boss.awake) collectDefeated(s, ix);
    s.turn.attempt = null;
    if (clockPhase) {
      if (!s.turn.skipClock) advanceClock(s, 1);
      log(s, 'clockTick', { pos: s.clock, toMidnight: s.clock === 0 ? CLOCK_STEPS : CLOCK_STEPS - s.clock });
      if (s.turn.crossed) midnight(s, ix);
      // Mehrfach Mitternacht in einem Zug (§27.4): Effekte nur einmal, jede weitere kostet 1 Verhängnis.
      if (s.turn.crossings > 1 && formatOf(s) && formatOf(s).extraMidnightDoom && !s.result) {
        log(s, 'extraMidnight', { n: s.turn.crossings - 1 });
        addDoom(s, ix, s.turn.crossings - 1);
      }
      settle(s, ix);
      if (s.result) {
        s.turn.phase = 'over';
        return;
      }
    }
    const next = (s.turn.index + 1) % s.players.length;
    if (next === 0) {
      s.round++;
      log(s, 'roundStart', { round: s.round });
      flavor(s, ix, s.boss.awake ? 'battle' : 'round');
    }
    const number = s.turn.number + 1;
    s.turn = newTurn(next);
    s.turn.number = number;
    if (!activePlayer(s).eliminated) {
      startTurn(s, ix);
      // Ging die Figur schon zu Zugbeginn verloren (z. B. durch eine Phobie, §23.1), ist der Zug sofort vorbei.
      if (!s.turn.mustEnd || s.result) return;
      clockPhase = true;
      continue;
    }
    // Ausgeschiedene Spieler führen im Endkampf nur ihre Uhrphase aus (§10, §13),
    // vor dem Erwachen werden sie übersprungen.
    clockPhase = s.boss.awake;
  }
}

function enterCard(s, ix, p, slot) {
  const fx = ix.adventures[slot.id].onEnter;
  if (!fx || !fx.length) return;
  log(s, 'onEnter', { pid: p.id, adventure: slot.id });
  applyEffects(s, ix, fx, { pid: p.id });
}

function createAttempt(s, target) {
  const dice = s.diceSet
    .filter((d) => d.role === 'standard' && isDieAvailable(s, d.inst))
    .map((d) => ({ inst: d.inst, die: d.die, face: null, st: 'pool' }));
  s.turn.attempt = {
    target,
    dice,
    kept: [],
    solved: [],
    rolled: false,
    roll: 0,
    perRoll: {},
    assistedRoll: false,
    assisters: [],
    forceFail: false,
    done: null,
  };
  blessCurseDice(s, target);
}

/** Gruppenaufgaben (§27.3): Für Mitglieder der Gruppe gelten sie zu Beginn des Versuchs als gelöst. */
function groupTasks(s, ix, p) {
  const at = s.turn.attempt;
  if (!at || at.target === 'boss' || !p.group) return;
  const slot = findSlot(s, at.target).slot;
  const card = ix.adventures[slot.id];
  for (const tk of tasksOf(s, packFromIx(ix), slot)) {
    const n = tk.key[0] === 't' ? Number(tk.key.slice(1)) : -1;
    if (n >= 0 && card.tasks[n] && card.tasks[n].group === p.group && !at.solved.includes(tk.key)) {
      at.solved.push(tk.key);
      log(s, 'groupTask', { pid: p.id, group: p.group });
    }
  }
}

// ---------------------------------------------------------------- Segen und Fluch (§25, ab 0.17.0)

const dieOfRole = (s, role) => s.diceSet.find((d) => d.role === role);

/** Zu Beginn jedes Abenteuers: Gesegnete bekommen den Segenswürfel, Verfluchte den Fluchwürfel. */
function blessCurseDice(s, target) {
  const p = activePlayer(s);
  const at = s.turn.attempt;
  if (target === 'boss' || !p) return;
  const b = p.blessed && dieOfRole(s, 'blessing');
  if (b && isDieAvailable(s, b.inst)) at.dice.push({ inst: b.inst, die: b.die, face: null, st: 'pool' });
  const c = p.cursed && dieOfRole(s, 'curse');
  if (c) at.curse = { inst: c.inst, die: c.die, face: null };
}

/** Nach jedem Wurf: Zeigt der Fluchwürfel dasselbe wie ein anderer Würfel, gehen beide weg. */
function curseMatch(s, ix) {
  const at = s.turn.attempt;
  if (!at || !at.curse || !at.curse.face) return;
  const f = at.curse.face;
  const matches = at.dice.filter((d) => d.st === 'pool' && d.face && d.face.sym === f.sym && (d.face.value || 0) === (f.value || 0));
  if (!matches.length) return;
  // Passen mehrere, wählt im Original der Spieler. Da die Ergebnisse gleich sind, zählt nur die Würfelart:
  // Die App legt wie beim Fehlwurf zuerst einen Standardwürfel ab, einen Zusatzwürfel zuletzt (§25, ab 0.29.0).
  const same = autoDiscard(ix, matches, null);
  same.st = 'gone';
  if (ix.dice[same.die].role === 'bonus') s.turn.usedBonus.push(same.inst);
  log(s, 'curseMatched', { die: same.die, face: f });
  at.curse = null;
  if (!poolDice(at).length && !at.done) {
    if (at.target === 'boss') at.done = 'exhausted';
    else at.forceFail = true;
  }
}

function blessPlayer(s, ix, p) {
  if (!dieOfRole(s, 'blessing')) return;
  if (p.cursed) {
    p.cursed = false;
    log(s, 'curseLifted', { pid: p.id });
    return;
  }
  if (p.blessed) {
    // Schon gesegnet: stattdessen 1 Hinweis oder eine Karte nach Wahl.
    const alt = [[{ type: 'gain', res: 'res_clue', amount: 1 }], ...['item_common', 'item_rare', 'spell'].map((deck) => [{ type: 'drawItem', deck }])];
    offerEffects(s, ix, alt, p.id, { kind: 'effects' });
    return;
  }
  p.blessed = true;
  log(s, 'blessed', { pid: p.id });
}

function cursePlayer(s, ix, p) {
  if (!dieOfRole(s, 'curse')) return;
  if (p.blessed) {
    p.blessed = false;
    log(s, 'blessingLost', { pid: p.id });
    return;
  }
  if (p.cursed) {
    // Zweiter Fluch: Die Figur geht verloren.
    log(s, 'curseDevours', { pid: p.id });
    p.health = 0;
    return;
  }
  p.cursed = true;
  log(s, 'cursed', { pid: p.id });
}

function post(s, ix) {
  prunePending(s, ix);
  settle(s, ix);
  if (s.result) {
    s.turn.phase = 'over';
    return;
  }
  const at = s.turn.attempt;
  if (at && at.forceFail && !at.done && at.unlock) endUnlock(s, ix, false, []);
  else if (at && at.forceFail && !at.done) {
    attemptFailed(s, ix);
    settle(s, ix);
    if (s.result) {
      s.turn.phase = 'over';
      return;
    }
  }
  if (s.turn.phase === 'clock' || s.turn.phase === 'clockGo') {
    if (s.turn.phase === 'clockGo' || !contractReady(s, ix)) endTurn(s, ix);
  } else if (s.turn.mustEnd || (at && at.done) || s.turn.baseDone) {
    // Aufträge (§29.4) dürfen auch zu Beginn der Uhrphase erfüllt werden: dann hält der Zug hier an.
    if (!s.turn.mustEnd && !s.boss.awake) collectDefeated(s, ix);
    if (!s.turn.mustEnd && !s.turn.clockOffered && contractReady(s, ix)) {
      s.turn.clockOffered = true;
      s.turn.attempt = null;
      s.turn.phase = 'clock';
    } else endTurn(s, ix);
  }
  prunePending(s, ix);
}

/** Kann die aktive Figur jetzt einen Auftrag erfüllen (§29.4)? */
export function contractReady(s, ix) {
  if (s.boss.awake || s.result || !s.turn) return false;
  const p = activePlayer(s);
  if (!p || p.eliminated) return false;
  const have = trophyTotal(p);
  return (p.contracts || []).some((c) => ix.monsters[c.id] && ix.monsters[c.id].contract && have >= ix.monsters[c.id].contract.cost);
}

// ---------------------------------------------------------------- Aktionen

const poolDice = (at) => at.dice.filter((d) => d.st === 'pool');

function requireAttempt(s, rolled) {
  const at = s.turn.attempt;
  if (s.turn.phase !== 'action' || !at || at.done) fail('noAttempt');
  if (rolled === true && !at.rolled) fail('notRolled');
  if (rolled === false && at.rolled) fail('alreadyRolled');
  return at;
}

function rerollDice(s, ix, at, insts) {
  for (const inst of insts) {
    const d = at.dice.find((x) => x.inst === inst && x.st === 'pool' && x.face);
    if (!d) fail('badDie', inst);
    d.face = rollFace(s, ix, d.die);
  }
  log(s, 'rerolled', { faces: at.dice.filter((d) => d.st === 'pool').map((d) => d.face) });
  curseMatch(s, ix);
}

/** Würfel, der bei einem misslungenen Wurf automatisch abgelegt wird. */
export function autoDiscard(ix, pool, keep) {
  const order = Object.keys(ix.dice);
  const rank = (d) => (ix.dice[d.die].role === 'standard' ? 0 : 1000) + order.indexOf(d.die);
  const cand = pool.filter((d) => d.inst !== keep);
  return (cand.length ? cand : pool).slice().sort((x, y) => rank(x) - rank(y))[0];
}

const HANDLERS = {
  /** Offene Entscheidung treffen: Monsterplatz (§11) oder Ersatzfigur (§10). */
  choose(s, ix, a) {
    const c = pendingChoice(s, packFromIx(ix));
    if (!c) fail('noChoice');
    s.pending = s.pending.filter((x) => !(x.type === c.type && x.muid === c.muid && x.pid === c.pid && x.id === c.id));
    if (c.type === 'placeMonster') {
      const o = c.options.find((x) => x.slot === a.slot && (x.i ?? null) === (a.i ?? null));
      if (!o) fail('badTarget');
      const from = findMonster(s, c.muid);
      const to = findSlot(s, o.slot).slot;
      from.slot.monsters = from.slot.monsters.filter((m) => m !== from.m);
      from.m.slot = o.i;
      to.monsters.push(from.m);
      log(s, 'monsterPlaced', { monster: from.m.id, adventure: to.id, slot: o.i ?? null });
    } else if (c.type === 'placeStorm') {
      if (!c.options.includes(a.slot)) fail('badTarget');
      if (a.slot !== c.slot) {
        const from = findSlot(s, c.slot).slot;
        from.storms.splice(from.storms.indexOf(c.storm), 1);
        const to = findSlot(s, a.slot).slot;
        (to.storms = to.storms || []).push(c.storm);
      }
    } else if (c.type === 'pick') {
      resolvePick(s, ix, c, a.index ?? 0);
    } else if (c.type === 'loss') {
      if (!c.options.includes(a.res)) fail('badTarget');
      const p = playerById(s, c.pid);
      if (a.res !== c.res) {
        const [from, to] = c.res === 'res_health' ? ['health', 'sanity'] : ['sanity', 'health'];
        const Max = (k) => 'max' + k[0].toUpperCase() + k.slice(1);
        if (c.max) {
          p[Max(from)] += c.amount;
          p[from] = Math.min(p[Max(from)], p[from] + c.curLost);
          lowerMax(p, a.res, c.amount);
        } else {
          p[from] = Math.min(p[Max(from)], p[from] + c.amount);
          p[to] -= c.amount;
        }
      }
      log(s, 'lossChosen', { pid: p.id, res: a.res, amount: c.amount, max: c.max });
    } else if (c.type === 'character') {
      if (!c.options.includes(a.character)) fail('badTarget');
      const p = playerById(s, c.pid);
      if (a.character !== p.characterId) {
        for (const inst of [...p.items]) returnItem(s, ix, p, inst.uid);
        s.unusedCharacters = s.unusedCharacters.filter((id) => id !== a.character);
        s.unusedCharacters.push(p.characterId);
        replaceCharacter(s, ix, p, a.character);
      }
      log(s, 'characterChosen', { pid: p.id, character: p.characterId });
    }
  },

  /** Ellenbogen-Modus: einmal pro Tag zu Zugbeginn einen zufälligen Gegenstand einer anderen Figur nehmen. */
  steal(s, ix, a) {
    if (!opt(s, 'mean')) fail('ruleBlocked', 'mean');
    if (s.turn.phase !== 'move' || s.boss.awake) fail('wrongPhase');
    const p = activePlayer(s);
    if (p.perDay.steal) fail('usedToday');
    const v = playerById(s, a.from);
    if (!v || v.id === p.id || v.eliminated || !v.items.length) fail('badTarget');
    const inst = transferItem(ix, v, p, v.items[randInt(s, v.items.length)].uid);
    p.perDay.steal = true;
    log(s, 'stole', { pid: p.id, victim: v.id, item: inst.id });
  },

  /** Auftrag erfüllen (§29.4): zu Beginn der Bewegungsphase Trophäen im angegebenen Wert ausgeben. */
  contract(s, ix, a) {
    if (!['move', 'clock'].includes(s.turn.phase) || s.boss.awake) fail('wrongPhase');
    const p = activePlayer(s);
    const c = (p.contracts || []).find((x) => x.uid === a.uid);
    if (!c) fail('badTarget');
    const def = ix.monsters[c.id].contract;
    if (!payTrophies(s, p, def.cost)) fail('notEnoughTrophies');
    p.contracts = p.contracts.filter((x) => x !== c);
    log(s, 'contractDone', { pid: p.id, monster: c.id });
    applyEffects(s, ix, def.reward || [], { pid: p.id });
  },

  /** Uhrphase ohne (weiteren) Auftrag fortsetzen (§29.4). */
  continueClock(s) {
    if (s.turn.phase !== 'clock') fail('wrongPhase');
    s.turn.phase = 'clockGo';
  },

  /** Verborgene Kammer aufschließen (§30.3): einmal pro Zug vor dem Ziehen; gelingt es, zieht die Figur hin. */
  unlock(s, ix, a) {
    if (s.turn.phase !== 'move') fail('wrongPhase');
    const f = findSlot(s, a.to);
    const card = f && ix.adventures[f.slot.id];
    if (!f || !card.chamber || !f.slot.hidden || f.slot.unlocked) fail('badTarget', a.to);
    if (s.turn.unlockTried) fail('usedThisTurn');
    s.turn.unlockTried = true;
    startUnlock(s, ix, a.to);
  },

  /** Expeditionsfeld nutzen (§30.1): Marke abgeben (oder einmal pro Tag bei `keep`) und Effekte abhandeln. */
  expedition(s, ix, a) {
    const p = activePlayer(s);
    const sp = ix.expeditions[a.space];
    if (!s.expedition || !sp || !s.expedition.spaces.includes(a.space) || !sp.effects || s.boss.awake) fail('badTarget');
    if (s.turn.attempt && !s.turn.attempt.done && sp.when === 'move') fail('wrongPhase');
    if (sp.when === 'move' && s.turn.phase !== 'move') fail('wrongPhase');
    if (sp.keep) {
      if ((s.expedition.used || []).includes(a.space)) fail('usedToday');
      (s.expedition.used ||= []).push(a.space);
    } else removeExpedition(s, a.space);
    log(s, 'expeditionUsed', { pid: p.id, space: a.space });
    applyEffects(s, ix, sp.effects, { pid: p.id });
  },

  move(s, ix, a) {
    if (s.turn.phase !== 'move') fail('wrongPhase');
    const p = activePlayer(s);
    const toEntrance = isEntranceLoc(a.to);
    if (toEntrance && a.to !== 'base' && !entranceAt(s, a.to)) fail('badTarget', a.to);
    if (!toEntrance && !findSlot(s, a.to)) fail('badTarget', a.to);
    if (!toEntrance && findSlot(s, a.to).slot.hidden && ix.adventures[findSlot(s, a.to).slot.id].chamber && !findSlot(s, a.to).slot.unlocked) fail('chamberLocked');
    // Abenteuer mit offenem Tor sind gesperrt (§27.1).
    if (!toEntrance && findSlot(s, a.to).slot.gate) fail('gateBlocked', a.to);
    const stayed = p.location === a.to;
    p.location = a.to;
    s.turn.phase = 'action';
    if (!toEntrance) createAttempt(s, a.to);
    log(s, 'moved', { pid: p.id, to: toEntrance ? a.to : findSlot(s, a.to).slot.id });
    if (!toEntrance) revealSlot(s, ix, findSlot(s, a.to).slot, p);
    if (!toEntrance) groupTasks(s, ix, p);
    // Beim Betreten (§22): nur wer neu hinzieht, nicht wer stehen bleibt.
    if (!toEntrance && !stayed) enterCard(s, ix, p, findSlot(s, a.to).slot);
    // Begegnungssymbol (§27.2): vor dem Versuch eine Begegnung abhandeln, auch beim Stehenbleiben.
    if (!toEntrance && findSlot(s, a.to) && ix.adventures[findSlot(s, a.to).slot.id].encounter) drawEncounter(s, ix, p);
    // Sturmmarken (§28.1): zu Beginn der Abenteuerphase am eigenen Ort aufdecken.
    if (!toEntrance && findSlot(s, a.to)) resolveStorms(s, ix, p, findSlot(s, a.to).slot);
    if (!stayed) fireTriggers(s, ix, p, 'move');
  },

  base(s, ix, a) {
    const p = activePlayer(s);
    if (s.turn.phase !== 'action' || !isEntranceLoc(p.location) || s.turn.baseDone) fail('wrongPhase');
    const r = rules(s, ix);
    const ent = entranceView(s, ix, p.location);
    // An Eingängen ohne Basisfunktionen (§24) nur deren eigene Aktionen oder nichts tun.
    if (ent && !ent.base && ['heal', 'search', 'shop'].includes(a.action)) fail('badOption');
    if (a.action === 'entrance') {
      useEntrance(s, ix, p, ent, a.index);
    } else if (a.action === 'rest' && ent && ent.mandatory && ent.actions.some((x, i) => entranceAffordable(s, ix, p, ent, i))) {
      fail('mustUseEntrance');
    } else if (a.action === 'heal') {
      if (a.option === 'free') {
        if (r.noFreeHeal) fail('ruleBlocked', 'noFreeHeal');
        if (!['res_health', 'res_sanity'].includes(a.res)) fail('badRes');
        heal(p, a.res, 1);
        log(s, 'gain', { pid: p.id, res: a.res, amount: 1 });
      } else if (a.option === 'full') {
        if (!['res_health', 'res_sanity'].includes(a.res)) fail('badRes');
        if (!payTrophies(s, p, HEAL_FULL_ONE)) fail('notEnoughTrophies');
        applyEffects(s, ix, [{ type: 'healFull', res: a.res }], { pid: p.id });
      } else if (a.option === 'both') {
        if (!payTrophies(s, p, HEAL_FULL_BOTH)) fail('notEnoughTrophies');
        applyEffects(s, ix, [{ type: 'healFull', res: 'both' }], { pid: p.id });
      } else fail('badOption');
    } else if (a.action === 'search') {
      const std = s.diceSet.find((d) => d.role === 'standard');
      const face = rollFace(s, ix, std.die);
      log(s, 'searched', { pid: p.id, face });
      const result = {
        [SYM.COUNT]: [{ type: 'lose', res: 'choice', amount: 1 }],
        [SYM.B]: [{ type: 'gain', res: 'res_clue', amount: 1 }],
        [SYM.C]: [{ type: 'drawItem', deck: 'item_common' }],
        [SYM.TERROR]: [{ type: 'drawItem', deck: 'spell' }],
        [SYM.WILD]: [{ type: 'drawItem', deck: 'spell' }],
      }[face.sym];
      applyEffects(s, ix, result, { pid: p.id });
    } else if (a.action === 'shop') {
      if (r.shopClosed) fail('ruleBlocked', 'shopClosed');
      const base = SHOP_PRICES[a.item];
      if (!base) fail('badOption');
      const ab = abilityOf(ix, p);
      const price = Math.max(1, base - (ab.type === 'shopDiscount' ? ab.amount || 1 : 0));
      if (!payTrophies(s, p, price)) fail('notEnoughTrophies');
      if (a.item === 'clue') gainClues(s, ix, p, 1);
      else if (a.item === 'key') gainKeys(s, 1, p.id);
      else drawItems(s, ix, p, a.item, 1);
      log(s, 'bought', { pid: p.id, item: a.item });
    } else if (a.action !== 'rest' && a.action !== 'entrance') fail('badOption');
    s.turn.baseDone = true;
  },

  roll(s, ix) {
    const at = requireAttempt(s, false);
    const pool = poolDice(at);
    if (!pool.length) fail('noDice');
    for (const d of pool) d.face = rollFace(s, ix, d.die);
    if (at.curse) at.curse.face = rollFace(s, ix, at.curse.die);
    at.rolled = true;
    at.roll++;
    at.perRoll = {};
    at.assistedRoll = false;
    log(s, 'rolled', { faces: pool.map((d) => d.face), curse: at.curse ? at.curse.face : undefined });
    curseMatch(s, ix);
  },

  reroll(s, ix, a) {
    const at = requireAttempt(s, true);
    const p = activePlayer(s);
    if (rules(s, ix).noClues) fail('ruleBlocked', 'noClues');
    if (p.clues < 1) fail('noClues');
    // a.all: alle Würfel des Wurfs neu werfen (§6.4 „beliebig viele“), ohne sie einzeln auszuwählen.
    const dice = a.all ? at.dice.filter((d) => d.st === 'pool' && d.face).map((d) => d.inst) : a.dice;
    if (!dice || !dice.length) fail('badDie');
    p.clues--;
    rerollDice(s, ix, at, dice);
  },

  solve(s, ix, a) {
    const at = requireAttempt(s, true);
    const p = activePlayer(s);
    const task = openTasks(s, packFromIx(ix)).find((t) => t.key === a.task);
    if (!task) fail('taskNotOpen', a.task);
    const fromPool = (a.dice || []).map((inst) => {
      const d = at.dice.find((x) => x.inst === inst && x.st === 'pool' && x.face);
      if (!d) fail('badDie', inst);
      return d;
    });
    const fromHeld = (a.held || []).map((inst) => {
      const h = s.holds.find((x) => x.dice.some((d) => d.inst === inst));
      if (!h) fail('badDie', inst);
      return { h, d: h.dice.find((d) => d.inst === inst) };
    });
    const fromKept = (a.kept || []).map((inst) => {
      const k = at.kept.find((x) => x.inst === inst);
      if (!k) fail('badDie', inst);
      return k;
    });
    const faces = [...fromPool.map((d) => d.face), ...fromHeld.map((x) => x.d.face), ...fromKept.map((k) => k.face)];
    if (!faces.length || !satisfies(task.conds, faces)) fail('notSatisfied');
    for (const c of costConds(task.conds)) {
      if (c.cost === 'res_health' && p.health - c.n <= 0) fail('costTooHigh');
      if (c.cost === 'res_sanity' && p.sanity - c.n <= 0) fail('costTooHigh');
    }
    for (const d of fromPool) d.st = 'used';
    for (const { h, d } of fromHeld) {
      h.dice = h.dice.filter((x) => x !== d);
      returnSpellIfEmpty(s, h);
    }
    at.kept = at.kept.filter((k) => !fromKept.includes(k));
    // Helfen: Wird der Würfel der Helferin zum Lösen verwendet, ist die unterstützte Aufgabe gelungen (§6.5).
    for (const k of fromKept) if (k.by === 'assist') (at.assistDone ||= []).push(k.pid);
    for (const c of costConds(task.conds)) {
      if (c.cost === 'clock') advanceClock(s, c.n || 1);
      else if (c.cost === 'doom') addDoom(s, ix, c.n || 1);
      else if (c.cost === 'curse') cursePlayer(s, ix, p);
      else loseRes(s, p, c.cost, c.n);
    }
    if (at.unlock) return endUnlock(s, ix, true, faces);
    at.rolled = false;
    for (const d of poolDice(at)) d.face = null;
    if (at.target === 'boss') {
      s.doom = Math.max(0, s.doom - 1);
      log(s, 'bossHit', { pid: p.id, doom: s.doom });
      if (s.doom > 0 && !poolDice(at).length) at.done = 'exhausted';
      return;
    }
    at.solved.push(task.key);
    log(s, 'taskSolved', { pid: p.id, task: task.key });
    if (task.monster) {
      const found = findSlot(s, at.target);
      const m = found.slot.monsters.find((x) => x.uid === task.monster);
      if (m) {
        m.defeated = true;
        s.turn.defeated.push(m.uid);
      }
    }
    if (!remainingTasks(s, packFromIx(ix)).length) attemptSucceeded(s, ix);
    else if (!poolDice(at).length) attemptFailed(s, ix);
  },

  fail(s, ix, a) {
    const at = requireAttempt(s, true);
    // Kammerwurf (§30.3): nur ein Wurf, kein Ablegen und Weiterwürfeln.
    if (at.unlock) return endUnlock(s, ix, false, poolDice(at).map((d) => d.face).filter(Boolean));
    const p = activePlayer(s);
    const r = rules(s, ix);
    const pool = poolDice(at);
    let terrorHit = false;
    // Terror (§6.3) vor dem Ablegen
    if (at.target !== 'boss' && pool.some((d) => d.face && d.face.sym === SYM.TERROR)) {
      terrorHit = true;
      const card = ix.adventures[findSlot(s, at.target).slot.id];
      const terror = [...(card.terror || [])];
      for (const id of [...(s.event ? [s.event.id] : []), ...s.persistent]) terror.push(...(ix.events[id].terror || []));
      // Ohne Terror-Effekt auf Karte oder Ereignis passiert nichts, also auch keine Meldung.
      if (terror.length) {
        log(s, 'terror', { pid: p.id });
        applyEffects(s, ix, terror, { pid: p.id });
        fireTriggers(s, ix, p, 'terror');
        if (at.forceFail || at.done) return;
      }
    }
    let pool2 = poolDice(at);
    if (!pool2.length) {
      attemptFailed(s, ix);
      return;
    }
    // Hat der Terror Würfel entfernt, wird eine ungültig gewordene Wahl ersetzt bzw. ignoriert.
    const keepWanted = a.focus || (a.assist && a.assist.die);
    // Ohne Angabe wird automatisch abgelegt (§6.3): Da alle übrigen Würfel neu geworfen werden, zählt nur die
    // Würfelart. Zuerst ein Standardwürfel, Zusatzwürfel zuletzt, nie der Würfel, der gesichert werden soll.
    let disc = pool2.find((d) => d.inst === a.discard) || autoDiscard(ix, pool2, keepWanted);
    if (terrorHit) {
      const left = pool2.filter((d) => d !== disc);
      if (a.focus && !left.some((d) => d.inst === a.focus)) a = { ...a, focus: undefined };
      if (a.assist && !left.some((d) => d.inst === a.assist.die)) a = { ...a, assist: undefined };
    }
    disc.st = 'gone';
    if (ix.dice[disc.die].role === 'bonus') s.turn.usedBonus.push(disc.inst);
    log(s, 'dieDiscarded', { die: disc.die });
    pool2 = poolDice(at);
    if (at.target !== 'boss' && a.focus && a.assist) fail('focusOrAssist');
    if (at.target !== 'boss' && a.focus) {
      const limit = abilityOf(ix, p).type === 'focusExtra' ? 2 : 1;
      if (r.noFocus) fail('ruleBlocked', 'noFocus');
      if (s.turn.focusCount >= limit) fail('focusUsed');
      const d = pool2.find((x) => x.inst === a.focus && x.face);
      if (!d) fail('badDie', a.focus);
      d.st = 'kept';
      at.kept.push({ inst: d.inst, die: d.die, face: d.face, pid: p.id, by: 'focus' });
      s.turn.focusCount++;
      log(s, 'focused', { pid: p.id });
    } else if (at.target !== 'boss' && a.assist) {
      if (r.noAssist) fail('ruleBlocked', 'noAssist');
      const h = playerById(s, a.assist.pid);
      if (!h || h.eliminated || h.id === p.id || h.location !== p.location) fail('badHelper');
      if (s.turn.assisters.includes(h.id)) fail('helperUsed');
      const d = pool2.find((x) => x.inst === a.assist.die && x.face);
      if (!d) fail('badDie', a.assist.die);
      d.st = 'kept';
      at.kept.push({ inst: d.inst, die: d.die, face: d.face, pid: h.id, by: 'assist' });
      s.turn.assisters.push(h.id);
      at.assisters.push(h.id);
      log(s, 'assisted', { pid: p.id, helper: h.id });
    }
    at.rolled = false;
    for (const d of poolDice(at)) d.face = null;
    if (!poolDice(at).length) {
      if (at.target === 'boss') at.done = 'exhausted';
      else attemptFailed(s, ix);
    }
  },

  giveUp(s, ix) {
    const at = requireAttempt(s);
    if (at.unlock) return endUnlock(s, ix, false, poolDice(at).map((d) => d.face).filter(Boolean));
    if (at.target === 'boss') at.done = 'exhausted';
    else attemptFailed(s, ix);
  },

  useItem(s, ix, a) {
    const p = activePlayer(s);
    if (s.turn.phase === 'over') fail('wrongPhase');
    const inst = p.items.find((i) => i.uid === a.uid);
    if (!inst) fail('noItem');
    const def = ix.items[inst.id];
    const u = def.use;
    if (!u) fail('notUsable');
    if (def.perDay && p.perDay[inst.uid]) fail('usedToday');
    const at = s.turn.attempt;
    switch (u.type) {
      case 'addDie':
        requireAttempt(s);
        addBonusDie(s, u.die);
        break;
      case 'heal': {
        const t = playerById(s, a.target || p.id);
        if (!t || t.eliminated) fail('badTarget');
        heal(t, u.res, u.amount);
        log(s, 'gain', { pid: t.id, res: u.res, amount: u.amount });
        break;
      }
      case 'healFull':
        applyEffects(s, ix, [{ type: 'healFull', res: u.res }], { pid: a.target || p.id });
        break;
      case 'gainClues':
        gainClues(s, ix, p, u.amount);
        break;
      case 'changeFace': {
        requireAttempt(s, true);
        const d = at.dice.find((x) => x.inst === a.die && x.st === 'pool' && x.face);
        if (!d) fail('badDie', a.die);
        d.face = { sym: u.to, value: u.to === SYM.COUNT ? u.value || 1 : undefined };
        log(s, 'faceChanged', { face: d.face });
        break;
      }
      case 'freeReroll':
        rerollDice(s, ix, requireAttempt(s, true), a.dice || []);
        break;
      case 'defeatMonster': {
        let target = null;
        for (const slot of s.board.filter(Boolean)) {
          const m = slot.monsters.find((x) => x.uid === a.monster && !x.defeated);
          if (m) target = m;
        }
        if (!target || ix.monsters[target.id].contract) fail('badTarget');
        target.defeated = true;
        s.turn.defeated.push(target.uid);
        log(s, 'monsterBanished', { monster: target.id });
        if (at && at.target !== 'boss' && findSlot(s, at.target) && !remainingTasks(s, packFromIx(ix)).length)
          attemptSucceeded(s, ix);
        break;
      }
      case 'hold': {
        requireAttempt(s, true);
        const chosen = (a.dice || []).map((inst) => {
          const d = at.dice.find((x) => x.inst === inst && x.st === 'pool' && x.face);
          if (!d) fail('badDie', inst);
          return d;
        });
        if (!chosen.length || chosen.length > (u.slots || 1)) fail('badDie');
        for (const d of chosen) d.st = 'held';
        s.holds.push({ spellUid: inst.uid, spellId: inst.id, owner: p.id, dice: chosen.map((d) => ({ inst: d.inst, die: d.die, face: d.face })) });
        p.items = p.items.filter((i) => i.uid !== inst.uid);
        log(s, 'diceHeld', { pid: p.id, item: inst.id });
        break;
      }
      case 'removeDoom':
        s.doom = Math.max(0, s.doom - (u.amount || 1));
        log(s, 'doomRemoved', { doom: s.doom });
        break;
      case 'restoreDice':
        // Relikt (§24.3): vor dem Wurf Würfel zurückholen, auch nach einem misslungenen Wurf abgelegte.
        requireAttempt(s, false);
        if (!restoreDice(s, ix, u.die, u.n || 1)) fail('dieUnavailable', u.die);
        break;
      default:
        fail('notUsable');
    }
    applyEffects(s, ix, def.cost || [], { pid: p.id });
    if (u.type !== 'hold') {
      log(s, 'itemUsed', { pid: p.id, item: inst.id });
      if (def.perDay) p.perDay[inst.uid] = true;
      else if (p.items.some((i) => i.uid === inst.uid)) returnItem(s, ix, p, inst.uid);
      applyEffects(s, ix, def.after || [], { pid: p.id });
    }
  },

  releaseHold(s, ix, a) {
    const at = requireAttempt(s, false);
    const h = s.holds.find((x) => x.dice.some((d) => d.inst === a.die));
    if (!h) fail('badDie', a.die);
    const d = h.dice.find((x) => x.inst === a.die);
    h.dice = h.dice.filter((x) => x !== d);
    returnSpellIfEmpty(s, h);
    const existing = at.dice.find((x) => x.inst === d.inst);
    if (existing) {
      existing.st = 'pool';
      existing.face = null;
    } else at.dice.push({ inst: d.inst, die: d.die, face: null, st: 'pool' });
    log(s, 'holdReleased', { die: d.die });
  },

  useAbility(s, ix, a) {
    const p = activePlayer(s);
    const ab = abilityOf(ix, p);
    const at = s.turn.attempt;
    if (ab.per === 'day' && p.perDay.ability) fail('usedToday');
    if (ab.per === 'roll' && at && at.perRoll.ability) fail('usedThisRoll');
    switch (ab.type) {
      case 'rerollDice':
      case 'freeReroll': {
        const att = requireAttempt(s, true);
        if (!a.dice || !a.dice.length || a.dice.length > (ab.n || 1)) fail('badDie');
        rerollDice(s, ix, att, a.dice);
        break;
      }
      case 'changeFace': {
        const att = requireAttempt(s, true);
        const d = att.dice.find((x) => x.inst === a.die && x.st === 'pool' && x.face && x.face.sym === ab.from);
        if (!d) fail('badDie', a.die);
        d.face = { sym: ab.to, value: ab.to === SYM.COUNT ? ab.value || 1 : undefined };
        log(s, 'faceChanged', { face: d.face });
        break;
      }
      case 'healStart': {
        if (s.turn.phase !== 'move') fail('wrongPhase');
        const t = playerById(s, a.target || p.id);
        if (!t || t.eliminated) fail('badTarget');
        heal(t, ab.res, ab.amount || 1);
        log(s, 'gain', { pid: t.id, res: ab.res, amount: ab.amount || 1 });
        break;
      }
      case 'extraDie':
        requireAttempt(s);
        addBonusDie(s, ab.die, !!ab.ignoresLock);
        break;
      default:
        fail('passiveAbility');
    }
    if (ab.per === 'day') p.perDay.ability = true;
    if (ab.per === 'roll' && at) at.perRoll.ability = true;
    log(s, 'abilityUsed', { pid: p.id });
  },
};

// Kleiner Adapter, damit interne Aufrufe die öffentlichen Hilfen nutzen können.
const ixToPack = new WeakMap();
function packFromIx(ix) {
  return ixToPack.get(ix);
}

/** Wendet eine Aktion an und liefert den neuen Zustand. Wirft RuleError bei ungültigen Aktionen. */
export function apply(state, pack, action, countCtx = null) {
  if (state.result) fail('gameOver');
  const ix = indexPack(pack);
  ixToPack.set(ix, pack);
  const handler = HANDLERS[action && action.type];
  if (!handler) fail('unknownAction', action && action.type);
  if (action.type !== 'choose' && pendingChoice(state, pack)) fail('pendingChoice');
  const s = structuredClone(state);
  // Echte Würfel: Augen aus der Aktion. Ohne `faces` (oder mit faces: 'random') wird per Zufall gewürfelt (z. B. KI).
  const prevManual = manual;
  manual = countCtx || (opt(s, 'tableDice') && Array.isArray(action.faces) ? { faces: action.faces, next: 0 } : null);
  try {
    handler(s, ix, action);
    post(s, ix);
  } finally {
    manual = prevManual;
  }
  return s;
}

/** Prüft, ob eine Aktion gültig wäre, ohne den Zustand zu verändern. */
export function canApply(state, pack, action) {
  try {
    apply(state, pack, action);
    return true;
  } catch (e) {
    if (e instanceof RuleError) return false;
    throw e;
  }
}

export { rules as activeRules };

/** Ruhm-Rangliste (Ellenbogen-Modus), absteigend. */
export function fameRanking(s) {
  return [...s.players].sort((a, b) => (b.fame || 0) - (a.fame || 0));
}
