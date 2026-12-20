// Oberfläche: rendert ausschließlich aus Engine-Zustand und Paketdaten.
import * as E from '../engine/index.js';
import { db } from './db.js';
import { listAllPacks, loadAnyPack, importZip, readPackAsset } from './packs.js';
import * as sound from './sound.js';
import * as music from './music.js';
import * as visuals from './visuals.js';
import { artHtml, coverHtml, iconHtml, clockFace } from './visuals.js';
import { diffState, newlySolved, cuesForEntries, shakeFor, animateRolls, reducedMotion } from './fx.js';
import { NEWS_SKIP, NEWS_BIG, OUTCOME, sectionize, splitAfterOutcome, rowsOf, splitAtClock, newsKind, turnsOf, turnsToMidnight as toMid, clockStep, handAngles, arcPath, clockHoldMs, figureLabel } from './news.js';
import { t, term, setPack, loadStrings, esc, symIcon, faceHtml, faceText, condsHtml, effectsText, effectText, effectChip, effectChips, itemUseText } from './text.js';
import { loadHistory, recordGame, clearHistory, gameRecord, summarize } from './stats.js';
import { TUTORIAL_STEPS, tutorialSeen, markTutorialSeen } from './tutorial.js';
import * as haptics from './haptics.js';
import * as look from './look.js';
import { installQuickInfo } from './quickinfo.js';
import { newSlotId, displayName, cleanName, sortSaves, shortDate } from './saves.js';

const app = document.getElementById('app');
const ui = {
  screen: 'start',
  packs: [],
  selectedPack: null,
  packEntry: null,
  pack: null,
  state: null,
  sel: new Set(),
  mode: null,
  message: null,
  info: null,
  expanded: null,
  showLog: false,
  showEvent: false,
  handoff: false,
  // Meldungen nach einer Aktion, nacheinander (ab 0.11.0): { kind: 'news', mode: 'outcome'|'big', entries }
  // oder { kind: 'clock', from, to, midnight, round } für die Uhr-Einblendung.
  queue: [],
  // Kleine Meldung, die von selbst verschwindet: { entries, at }.
  toast: null,
  // Schritt zurück: frühere Zustände des laufenden Zugs (nur im Speicher, nicht im Spielstand).
  undo: [],
  // Echte Würfel: laufende Eingabe der Augen { action, need: [dieId], pips: [] }.
  dice: null,
  // Ausrüstung als Blatt über dem Spiel (aus der Leiste mit den eigenen Werten).
  sheet: false,
  // Ortswahl (0.6.0): welcher Ort groß gezeigt wird, und ob die Kachelübersicht offen ist.
  focus: null,
  map: false,
  // Kurzlebige Rückmeldungen: gelten genau für die nächste Darstellung.
  flash: new Set(),
  rolled: new Set(),
  deltas: null,
  solvedNow: new Set(),
  shake: false,
  save: null,
  // Mehrere Spielstände (0.27.0): alle gespeicherten Partien, die laufende (slot/Name/Start) und Löschabfrage.
  saves: [],
  slot: null,
  slotName: null,
  slotStarted: null,
  saveDel: null,
  setup: null,
  update: null,
  busy: false,
  menu: false,
  tutorial: null,
  statsBack: 'start',
  recorded: false,
};

// ---------------------------------------------------------------- Spieloptionen (gemerkt für die nächste Partie)

const OPTIONS_KEY = 'elderlikes.options';
const OPTION_DEFAULTS = { placeMonsters: true, chooseCharacter: true, chooseLoss: true, mean: false, tableDice: false, expertEvents: false, phobias: false, epitaphs: false, epicBattle: false, placeStorms: true };
function loadOptions() {
  try {
    return { ...OPTION_DEFAULTS, ...JSON.parse(localStorage.getItem(OPTIONS_KEY) || '{}') };
  } catch {
    return { ...OPTION_DEFAULTS };
  }
}
// Gewählte Bausteine (§24) je Paket merken: { entrances, tracks, deck, hidden, mech }.
const LAYOUT_KEY = 'elderlikes.layout.';
const EMPTY_LAYOUT = () => ({ preset: '', entrances: [], tracks: [], deck: null, hidden: false, mech: {} });
/** Bausteine für den Spielstart: Grundspiel (''), eine Vorlage oder benutzerdefiniert ('custom'). */
function layoutOptions(L) {
  if (!L || !L.preset) return { entrances: [], tracks: [], deck: null, hidden: false, mech: {} };
  if (L.preset !== 'custom') return E.presetOptions(ix(), L.preset) || { entrances: [], tracks: [], deck: null, hidden: false, mech: {} };
  return { entrances: L.entrances, tracks: L.tracks, deck: L.deck, hidden: L.hidden, mech: L.mech };
}
function loadLayout(packId) {
  try {
    const l = { ...EMPTY_LAYOUT(), ...JSON.parse(localStorage.getItem(LAYOUT_KEY + packId) || '{}') };
    // Gespeicherte Auswahl aus 0.24.0 (ohne Vorlage): als benutzerdefiniert übernehmen.
    if (l.preset === undefined || (l.preset === '' && (l.entrances.length || l.tracks.length || l.deck || l.hidden || Object.values(l.mech).some(Boolean)))) l.preset = 'custom';
    return l;
  } catch {
    return EMPTY_LAYOUT();
  }
}
function saveLayout(packId, l) {
  try {
    localStorage.setItem(LAYOUT_KEY + packId, JSON.stringify(l));
  } catch {
    /* egal */
  }
}
function saveOptions(o) {
  try {
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(o));
  } catch {
    /* egal */
  }
}

// ---------------------------------------------------------------- Hilfen

const ix = () => E.indexPack(ui.pack);
const player = (pid) => ui.state.players.find((p) => p.id === pid);
const charName = (p) => ix().characters[p.characterId]?.name || p.characterId;
// Figur vorne, Spielername in Klammern dahinter (0.36.3, Daniels Wunsch).
const playerLabel = (p) => figureLabel(charName(p), p.name);
const dieColor = (dieId) => ui.pack.dice.dice[dieId]?.color || '#888';

function render() {
  hideQuickInfo?.();
  const fn = { start: renderStart, packs: renderPacks, saves: renderSaves, setup: renderSetup, game: renderGame, stats: renderStats }[ui.screen];
  app.innerHTML = fn() + menuHtml() + tutorialHtml();
  if (ui.screen !== 'game' || !ui.queue.length) document.querySelector('.clockfx:not(.out)')?.remove();
  music.setScene(musicScene());
  const rolled = ui.rolled.size > 0;
  ui.rolled = new Set();
  ui.flash = new Set();
  ui.deltas = null;
  ui.solvedNow = new Set();
  ui.shake = false;
  if (rolled) animateRolls(app, randomFaceHtml);
  rememberCards();
}

// ---------------------------------------------------------------- Karten umdrehen (ab 0.32.0)
// Neu aufgedeckte Karten (anderes Abenteuer im selben Platz, verdeckt → offen) drehen sich um und machen
// das Kartengeräusch. Im Brettspiel-Look blättert auch der Wechsel zur nächsten Karte leise um.
const seen = { on: false, focus: null, slots: new Map(), reveal: false, turn: false };
const slotKey = (slot) => `${slot.id}${slot.hidden ? ':h' : ''}`;

function flipClass(slot, focus) {
  if (!seen.on) return '';
  const was = seen.slots.get(slot.uid);
  if (was !== undefined && was !== slotKey(slot)) {
    seen.reveal = true;
    return 'flip-reveal';
  }
  if (focus && seen.focus !== null && seen.focus !== slot.uid) {
    seen.turn = true;
    // Beim Blättern schiebt slideRender die Karten selbst; dann keine zweite Animation.
    return ui.sliding ? '' : 'flip-in';
  }
  return '';
}

function rememberCards() {
  if (ui.screen !== 'game' || !ui.state) {
    Object.assign(seen, { on: false, focus: null, slots: new Map(), reveal: false, turn: false });
    return;
  }
  if (seen.reveal) sound.play('flip', 0.05);
  else if (seen.turn && look.getLook() === 'board') sound.play('flip', 0, 0.3);
  seen.reveal = seen.turn = false;
  seen.slots = new Map(ui.state.board.filter(Boolean).map((sl) => [sl.uid, slotKey(sl)]));
  seen.focus = ui.map ? '#map' : focusUid(ui.state);
  seen.on = true;
}

// ---------------------------------------------------------------- Karten blättern (ab 0.35.1)
// Beim Wechsel zum nächsten oder vorigen Ort gleitet die alte Karte zur Seite hinaus und die neue
// schiebt sich direkt dahinter herein, in Blätterrichtung und beim Wischen ab der Fingerposition.
const reduceMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const focusCard = () => app.querySelector('.stage > .card.focus');
const SLIDE_EASE = 'cubic-bezier(.22,.8,.3,1)';
const slideTilt = () => (look.getLook() === 'clean' ? 0 : 2.5);

/** Aktuelle waagerechte Verschiebung eines Elements (auch mitten in einer Animation). */
function currentShift(el) {
  try {
    return new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 || 0;
  } catch {
    return 0;
  }
}

/** Neu zeichnen und die Karte in Richtung dir (1 = weiter, -1 = zurück, 0 = ohne Schieben) wechseln. */
function slideRender(dir, dx = 0) {
  const old = dir && !reduceMotion() ? focusCard() : null;
  let from = dx;
  if (old) {
    from = dx || currentShift(old);
    old.getAnimations().forEach((a) => a.cancel());
  }
  ui.sliding = !!old;
  render();
  ui.sliding = false;
  toTop();
  const card = focusCard();
  if (!old || !card) return;
  const stage = card.parentElement;
  const w = stage.clientWidth || 360;
  const tilt = slideTilt();
  old.classList.remove('flip-in', 'flip-reveal');
  old.classList.add('slide-ghost');
  old.setAttribute('aria-hidden', 'true');
  old.removeAttribute('data-act');
  old.style.transform = '';
  Object.assign(old.style, {
    top: `${card.offsetTop}px`,
    left: `${card.offsetLeft}px`,
    width: `${card.offsetWidth}px`,
    maxHeight: `${Math.max(120, stage.clientHeight - card.offsetTop)}px`,
  });
  stage.classList.add('sliding');
  stage.append(old);
  // Restweg bestimmt die Dauer: nach weitem Wischen läuft die Karte schneller aus.
  const rest = Math.max(0.35, 1 - Math.abs(from) / w);
  const opts = { duration: Math.round(320 * rest), easing: SLIDE_EASE };
  const out = old.animate(
    [{ transform: `translateX(${from}px) rotate(${(from / w) * tilt}deg)` }, { transform: `translateX(${from - dir * w}px) rotate(${-dir * tilt}deg)`, opacity: 0.55 }],
    { ...opts, fill: 'forwards' },
  );
  card.animate([{ transform: `translateX(${from + dir * w}px) rotate(${dir * tilt}deg)` }, { transform: 'none' }], opts);
  const done = () => {
    old.remove();
    stage.classList.remove('sliding');
  };
  out.finished.then(done, done);
}

/** Richtung von der gezeigten Karte zu uid entlang der Ortsreihenfolge (0 = kein Schieben). */
function slideDirTo(s, uid) {
  if (ui.map) return 0;
  const order = locOrder(s);
  const i = order.indexOf(focusUid(s));
  const j = order.indexOf(uid);
  return i < 0 || j < 0 || i === j ? 0 : Math.sign(j - i);
}

/** Musik-Szene passend zum Bildschirm und zur Spiellage. */
function musicScene() {
  if (ui.screen === 'setup') return 'setup';
  if (ui.screen !== 'game' || !ui.state) return null;
  const s = ui.state;
  if (s.result) return s.result === 'won' ? 'victory' : 'defeat';
  return s.boss.awake ? 'boss' : 'game';
}

/** Zufällige Seite eines Würfels (nur für die Wurfanimation). */
function randomFaceHtml(dieId) {
  const faces = ui.pack?.dice.dice[dieId]?.faces || [];
  return faceHtml(faces[Math.floor(Math.random() * faces.length)]);
}

/** Schwebende Änderungsanzeige, z. B. „+1“ oder „−2“. */
function deltaHtml(d) {
  if (!d) return '';
  return `<span class="delta ${d > 0 ? 'up' : 'down'}" aria-hidden="true">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
}

/** Schalter für Vibration; nur wo der Browser sie kann (nicht auf iOS). */
function hapticsToggleHtml(cls) {
  const test = `<button class="${cls} small haptics-test" data-act="testHaptics">📳 ${esc(t('haptics.test'))}</button>`;
  if (!haptics.isSupported()) return `${test}${hapticsDiagHtml()}`;
  const on = haptics.isEnabled();
  return `<button class="${cls} haptics-toggle ${on ? '' : 'off'}" data-act="toggleHaptics" aria-pressed="${on}">📳 ${esc(t(on ? 'haptics.on' : 'haptics.off'))}</button>${test}${hapticsDiagHtml()}`;
}

/** Ergebnis der Vibrations-Diagnose (ab 0.28.2): was der Browser meldet und was man am Handy prüfen kann. */
function hapticsDiagHtml() {
  const d = ui.hapticsDiag;
  if (!d) return '';
  const yes = (v) => (v === null || v === undefined ? '–' : t(v ? 'haptics.diag.yes' : 'haptics.diag.no'));
  const rows = [
    [t('haptics.diag.browser'), t('haptics.browser.' + d.browser) + (d.android ? ' · Android' : '')],
    [t('haptics.diag.installed'), yes(d.standalone)],
    [t('haptics.diag.supported'), yes(d.supported)],
    [t('haptics.diag.enabled'), yes(d.enabled)],
    [t('haptics.diag.test'), d.supported ? t(d.test ? 'haptics.diag.accepted' : 'haptics.diag.refused') : '–'],
    [t('haptics.diag.last'), d.last ? `${d.last.cue}: ${t(d.last.ok ? 'haptics.diag.accepted' : 'haptics.diag.refused')}` : t('haptics.diag.none')],
  ];
  const tips = [];
  if (!d.supported) tips.push(t(d.browser === 'ios' ? 'haptics.tip.ios' : 'haptics.tip.unsupported'));
  else if (!d.test) tips.push(t('haptics.tip.refused'));
  if (d.supported && !d.enabled) tips.push(t('haptics.tip.off'));
  if (d.browser === 'firefox' && d.supported) tips.push(t('haptics.tip.firefox'));
  if (d.supported && d.test && d.android) tips.push(t('haptics.tip.android'));
  return `<div class="haptics-diag" role="status"><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${tips.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`;
}

/** Schalter für die Darstellung: Brettspiel-Materialien oder schlichte Flächen. */
function lookToggleHtml(cls) {
  const board = look.getLook() === 'board';
  return `<button class="${cls} look-toggle" data-act="toggleLook" aria-pressed="${board}">🎲 ${esc(t(board ? 'look.board' : 'look.clean'))}</button>`;
}

function soundToggleHtml(cls = 'icon') {
  const on = sound.isEnabled();
  return `<button class="${cls} sound-toggle" data-act="toggleSound" aria-pressed="${on}" aria-label="${t(on ? 'sound.turnOff' : 'sound.turnOn')}" title="${t(on ? 'sound.turnOff' : 'sound.turnOn')}">${on ? '🔊' : '🔇'}${cls === 'icon' ? '' : ` ${t(on ? 'sound.on' : 'sound.off')}`}</button>`;
}

/** Ton testen und Klangausgabe (ab 0.31.3), im Haupt- und Spielmenü. */
function soundTestHtml(cls) {
  const d = ui.soundDiag;
  const compat = sound.getMode() === 'element';
  let diag = '';
  if (d) {
    const yes = (v) => t(v ? 'haptics.diag.yes' : 'haptics.diag.no');
    const rows = [
      [t('sound.diag.enabled'), yes(d.enabled)],
      [t('sound.diag.webAudio'), d.webAudio ? t('sound.state.' + (d.state || 'none')) : t('haptics.diag.no')],
      [t('sound.diag.mode'), t(compat ? 'sound.mode.element' : 'sound.mode.auto')],
      [t('sound.diag.pack'), String(d.packSounds)],
    ];
    const tips = [];
    if (!d.enabled) tips.push(t('sound.tip.off'));
    tips.push(t('sound.tip.listen'));
    if (d.state && d.state !== 'running') tips.push(t('sound.tip.suspended'));
    diag = `<div class="haptics-diag" role="status"><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${tips.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`;
  }
  return `<button class="${cls} small" data-act="testSound">🔊 ${esc(t('sound.test'))}</button>
    <button class="${cls} small" data-act="toggleSoundMode" aria-pressed="${compat}">${esc(t(compat ? 'sound.mode.elementBtn' : 'sound.mode.autoBtn'))}</button>${diag}`;
}

function musicToggleHtml(cls = 'icon') {
  if (!music.hasMusic()) return '';
  const on = music.isEnabled();
  const label = t(on ? 'music.turnOff' : 'music.turnOn');
  return `<button class="${cls} music-toggle ${on ? '' : 'off'}" data-act="toggleMusic" aria-pressed="${on}" aria-label="${label}" title="${label}">♫${cls === 'icon' ? '' : ` ${t(on ? 'music.on' : 'music.off')}`}</button>`;
}

function applyTheme(css) {
  let el = document.getElementById('pack-theme');
  if (!el) {
    el = document.createElement('style');
    el.id = 'pack-theme';
    document.head.appendChild(el);
  }
  el.textContent = css || '';
}

function messageHtml() {
  let out = '';
  if (ui.message) out += `<div class="toast error" role="alert" data-act="dismiss">${esc(ui.message)}</div>`;
  if (ui.info) out += `<div class="toast info" role="status" data-act="dismiss">${esc(ui.info)}</div>`;
  return out;
}

// ---------------------------------------------------------------- Start und Pakete

function renderStart() {
  const packs = ui.packs
    .map(
      (p) => `<button class="pack ${ui.selectedPack === p.id ? 'active' : ''}" data-act="selectPack" data-id="${esc(p.id)}">
        <strong>${esc(p.name)}</strong> <small>${esc(p.version)} · ${t(p.source === 'builtin' ? 'menu.builtin' : 'menu.imported')}</small>
        <span>${esc(p.description || '')}</span></button>`,
    )
    .join('');
  const save = ui.save
    ? `<button class="primary" data-act="continue" data-slot="${esc(ui.save.slot)}">${t('menu.continue')}<small>${esc(t('menu.saveInfo', { name: saveName(ui.save), pack: ui.save.packName || ui.save.packId, round: ui.save.state.round }))}</small></button>
      <button data-act="showSaves">${esc(t('saves.open', { n: ui.saves.length }))}</button>`
    : '';
  return `<div class="screen start">
    <header class="title"><h1>${t('app.title')}</h1><p>${t('app.tagline')}</p></header>
    ${ui.update ? `<button class="update" data-act="applyUpdate">${t('menu.update')}</button>` : ''}
    ${messageHtml()}
    ${save}
    <h2>${t('menu.choosePack')}</h2>
    <div class="pack-list">${packs}</div>
    <button class="primary" data-act="newGame" ${ui.selectedPack ? '' : 'disabled'}>${t('menu.newGame')}</button>
    <div class="grid2"><button data-act="showTutorial">${t('menu.tutorial')}</button><button data-act="showStats">${t('menu.stats')}</button></div>
    <button data-act="showPacks">${t('menu.packs')}</button>
    <footer class="start-foot">
      <span>${t('menu.version', { version: E.ENGINE_VERSION })}</span>
      <button class="ghost link-btn" data-act="toggleStartMore" aria-expanded="${!!ui.startMore}" aria-controls="start-more">⚙ ${esc(t('menu.more'))} ${ui.startMore ? '▴' : '▾'}</button>
    </footer>
    ${ui.startMore ? `<div class="start-more" id="start-more">${soundToggleHtml('ghost')}${soundTestHtml('ghost')}${hapticsToggleHtml('ghost')}${lookToggleHtml('ghost')}</div>` : ''}
  </div>`;
}

function renderPacks() {
  const imported = ui.packs.filter((p) => p.source === 'imported');
  const list = imported.length
    ? imported
        .map(
          (p) => `<div class="pack-row"><span><strong>${esc(p.name)}</strong> <small>${esc(p.id)} ${esc(p.version)}</small></span>
          <button class="danger small" data-act="deletePack" data-id="${esc(p.id)}">${t('menu.delete')}</button></div>`,
        )
        .join('')
    : '';
  return `<div class="screen packs">
    <header class="bar"><button data-act="toStart">← ${t('menu.back')}</button><h2>${t('menu.packs')}</h2></header>
    ${messageHtml()}
    <label class="button primary file">${t('menu.import')}<input type="file" accept=".zip,application/zip" data-change="importFile" hidden></label>
    <div class="pack-rows">${list}</div>
  </div>`;
}

/** Name eines Spielstands zum Anzeigen. */
function saveName(rec) {
  return displayName(rec, rec.bossName || rec.state?.boss?.id || '');
}

/** Liste aller Spielstände: fortsetzen, umbenennen, löschen. */
function renderSaves() {
  const rows = ui.saves
    .map((r) => {
      const del = ui.saveDel === r.slot;
      const who = (r.players || []).join(', ');
      return `<div class="save-row ${del ? 'del' : ''}">
        <label class="save-name"><span class="sr">${esc(t('saves.name'))}</span><input type="text" maxlength="60" value="${esc(saveName(r))}" data-change="renameSave" data-slot="${esc(r.slot)}" aria-label="${esc(t('saves.name'))}"></label>
        <small>${esc(t('saves.info', { pack: r.packName || r.packId, round: r.state.round, date: shortDate(r.savedAt) }))}${who ? ` · ${esc(who)}` : ''}</small>
        <div class="row">${del
          ? `<button class="danger small" data-act="deleteSave" data-slot="${esc(r.slot)}">${esc(t('saves.reallyDelete'))}</button><button class="small" data-act="cancelDeleteSave">${esc(t('saves.keep'))}</button>`
          : `<button class="primary small" data-act="continue" data-slot="${esc(r.slot)}">${t('menu.continue')}</button><button class="ghost small" data-act="askDeleteSave" data-slot="${esc(r.slot)}">${t('menu.delete')}</button>`}</div>
      </div>`;
    })
    .join('');
  return `<div class="screen saves">
    <header class="bar"><button data-act="toStart">← ${t('menu.back')}</button><h2>${esc(t('saves.title'))}</h2></header>
    ${messageHtml()}
    <p class="hint">${esc(t('saves.hint'))}</p>
    <div class="save-rows">${rows || `<p class="hint">${esc(t('menu.noSave'))}</p>`}</div>
  </div>`;
}

async function refreshPacks() {
  ui.packs = await listAllPacks();
  if (!ui.packs.some((p) => p.id === ui.selectedPack)) ui.selectedPack = ui.packs[0]?.id || null;
  try {
    ui.saves = sortSaves(await db.listSaves());
    for (const r of ui.saves) r.packName = ui.packs.find((p) => p.id === r.packId)?.name || r.packName;
    ui.save = ui.saves[0] || null;
  } catch {
    ui.saves = [];
    ui.save = null;
  }
}

async function usePack(entry) {
  const res = await loadAnyPack(entry);
  if (!res.pack) throw new Error(res.errors.join('\n'));
  ui.pack = res.pack;
  ui.packEntry = entry;
  setPack(res.pack);
  applyTheme(res.pack.theme);
  const read = (path) => readPackAsset(entry, path);
  sound.configure(res.pack.sounds, read).catch((e) => console.warn(e));
  // Bilder vor der ersten Darstellung laden (lokal, schnell); Musik im Hintergrund.
  await visuals.configure(res.pack.visuals, read).catch((e) => console.warn(e));
  music.configure(res.pack.sounds, read).then(() => render()).catch((e) => console.warn(e));
  return res.pack;
}

// ---------------------------------------------------------------- Spielvorbereitung

function renderSetup() {
  const s = ui.setup;
  const p = ui.pack;
  const bosses = [`<option value="">${t('setup.random')}</option>`, ...p.bosses.map((b) => `<option value="${esc(b.id)}" ${s.boss === b.id ? 'selected' : ''}>${esc(b.name)} – ${esc(b.title)}</option>`)].join('');
  const maxPlayers = Math.min(E.MAX_PLAYERS, p.characters.length);
  const counts = Array.from({ length: maxPlayers }, (_, i) => `<button class="${s.count === i + 1 ? 'active' : ''}" data-act="setCount" data-n="${i + 1}">${i + 1}</button>`).join('');
  const rows = Array.from({ length: s.count }, (_, i) => {
    const opts = [`<option value="">${t('setup.random')}</option>`, ...p.characters.map((c) => `<option value="${esc(c.id)}" ${s.chars[i] === c.id ? 'selected' : ''}>${esc(c.name)} – ${esc(c.title)}</option>`)].join('');
    const c = s.chars[i] && ix().characters[s.chars[i]];
    const info = c
      ? `${artHtml(c.id, 'art portrait', c.name)}<p class="char-info">${esc(term('res_health'))} ${c.health} · ${esc(term('res_sanity'))} ${c.sanity}<br><b>${esc(c.ability.name)}:</b> ${esc(c.ability.text)}</p>`
      : '';
    return `<fieldset><legend>${t('setup.player', { n: i + 1 })}</legend>
      <select data-change="setChar" data-i="${i}">${opts}</select>
      <input type="text" maxlength="20" placeholder="${t('setup.name')}" value="${esc(s.names[i] || '')}" data-change="setName" data-i="${i}">
      ${info}</fieldset>`;
  }).join('');
  const boss = s.boss && ix().bosses[s.boss];
  const formatSel = layoutHtml(s);
  return `<div class="screen setup">
    <header class="bar"><button data-act="toStart">← ${t('menu.back')}</button><h2>${esc(p.meta.name)}</h2><span class="bar-end">${musicToggleHtml()}</span></header>
    ${coverHtml(p.meta.name)}
    ${messageHtml()}
    <label>${esc(term('boss'))}<select data-change="setBoss">${bosses}</select></label>
    ${boss ? `${artHtml(boss.id, 'art wide', boss.name)}<p class="flavor">${esc(boss.flavor)}</p><p>${esc(term('res_doom'))} ${boss.doom} · ${esc(term('res_key'))} ${boss.keys}</p>` : ''}
    ${formatSel}
    <div class="field"><span>${t('setup.players')}</span><div class="seg">${counts}</div></div>
    ${rows}
    ${optionsHtml(s)}
    <details class="help"><summary>${t('help.title')}</summary><p>${esc(t('help.text'))}</p></details>
    <button class="primary" data-act="startGame">${t('menu.start')}</button>
  </div>`;
}

/** Einklappbarer Bereich der Vorbereitung; geschlossen zeigt die Kopfzeile nur die aktuelle Wahl. */
function foldHtml(key, title, summary, body) {
  const open = !!(ui.fold && ui.fold[key]);
  return `<section class="fold ${open ? 'open' : ''}"><button class="fold-head" data-act="fold" data-key="${key}" aria-expanded="${open}">
    <span><b>${esc(title)}</b><small>${esc(summary)}</small></span><span class="chev" aria-hidden="true">${open ? '▴' : '▾'}</span></button>
    ${open ? `<div class="fold-body">${body}</div>` : ''}</section>`;
}

/** Aufbau (§24.0): Grundspiel, eine Vorlage des Pakets oder benutzerdefiniert aus Bausteinen. */
function layoutHtml(s) {
  const m = ui.pack.modules || {};
  const L = (s.layout ||= EMPTY_LAYOUT());
  const ents = m.entrances || [];
  const tracks = m.tracks || [];
  const decks = m.decks || [];
  const presets = m.presets || [];
  const mechs = E.MECHANICS.filter((k) => E.mechanicAvailable(ix(), k));
  const custom = ents.length || tracks.length || decks.length || mechs.length;
  if (!custom && !presets.length) return '';
  const pr = presets.find((x) => x.id === L.preset);
  const summary = L.preset === 'custom' ? t('setup.custom') : pr ? pr.name : t('setup.base');
  const sel = `<label>${esc(t('setup.preset'))}<select data-change="setPreset"><option value="">${esc(t('setup.base'))}</option>${presets.map((x) => `<option value="${esc(x.id)}" ${L.preset === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${custom ? `<option value="custom" ${L.preset === 'custom' ? 'selected' : ''}>${esc(t('setup.custom'))}</option>` : ''}</select></label>`;
  let body = `<p class="hint">${esc(t('setup.layoutIntro'))}</p>${sel}`;
  if (pr) body += `<p class="hint">${esc(pr.text)}</p>${blockInfoHtml(E.presetOptions(ix(), pr.id))}`;
  else if (!L.preset) body += `<p class="hint">${esc(t('setup.baseHint'))}</p>`;
  else body += customLayoutHtml(L, ents, tracks, decks, mechs);
  return foldHtml('layout', t('setup.layout'), summary, body);
}

/**
 * Erklärung der gewählten Bausteine (§24.0): je Eingang, Leiste, Stapel und Mechanik eine Zeile mit dem,
 * was sie im Spiel tut. `long` nimmt die ausführlichen Spielhilfe-Texte (im Spiel), sonst die kurzen (Vorbereitung).
 */
function blockInfoHtml(o, long = false) {
  const m = ui.pack.modules || {};
  const find = (list, id) => (list || []).find((x) => x.id === id);
  const items = [];
  const li = (kind, name, text) => items.push(`<li><b><small>${esc(kind)}</small> ${esc(name)}</b>${text ? `<span>${esc(text)}</span>` : ''}</li>`);
  (o.entrances || []).forEach((id, k) => {
    const e = find(m.entrances, id);
    if (!e) return;
    const acts = (e.actions || []).map(entranceActionText).join(' · ');
    const base = e.base ? t('info.entranceBase') : '';
    li(t('info.entrance'), e.name, [k === 0 ? t('info.entranceFirst') : '', e.mandatory ? t('info.entranceMandatory') : '', base, acts ? t('info.actions', { list: acts }) : '', e.back ? t('info.entranceBack', { name: e.back.name }) : ''].filter(Boolean).join(' '));
  });
  for (const id of o.tracks || []) {
    const tr = find(m.tracks, id);
    if (!tr) continue;
    const sp = (tr.spaces || []).map((x) => `${x.at}${x.label ? ` (${x.label})` : ''}: ${effectsText(x.effects)}`).join(' · ');
    li(t('info.track'), tr.name, [tr.flavor || '', t(tr.midnight ? 'info.trackOwn' : 'info.trackMidnight', { start: tr.start || 0, len: tr.length }), sp ? t('info.spaces', { list: sp }) : ''].filter(Boolean).join(' '));
  }
  if (o.deck) {
    const d = find(m.decks, o.deck);
    if (d) li(t('info.deck'), d.name, d.text);
  }
  if (o.hidden) li(t('info.rule'), t('setup.hidden'), t(long ? 'help.hidden' : 'setup.hidden.text'));
  for (const k of Object.keys(o.mech || {}).filter((x) => o.mech[x])) li(t('info.mechanic'), t('mech.' + k), t(long ? 'help.' + k : 'mech.' + k + '.text'));
  return items.length ? `<ul class="blockinfo">${items.join('')}</ul>` : '';
}

function customLayoutHtml(L, ents, tracks, decks, mechs) {
  const chip = (act, id, name, on, n) => `<button class="${on ? 'active' : ''}" data-act="${act}" data-id="${esc(id)}" aria-pressed="${on}">${n ? `<b class="ord">${n}</b> ` : ''}${esc(name)}</button>`;
  const entHtml = ents.length
    ? `<div class="field"><span>${esc(t('setup.entrances'))}</span><div class="seg chips">${ents.map((e) => chip('toggleEntrance', e.id, e.name, L.entrances.includes(e.id), L.entrances.indexOf(e.id) + 1 || 0)).join('')}</div>
      <small class="hint">${esc(t(L.entrances.length ? 'setup.entrancesHint' : 'setup.entrancesNone'))}</small></div>`
    : '';
  const trHtml = tracks.length
    ? `<div class="field"><span>${esc(t('setup.tracks'))}</span><div class="seg chips">${tracks.map((tr) => chip('toggleTrack', tr.id, tr.name, L.tracks.includes(tr.id))).join('')}</div>
      ${L.tracks.length ? '' : `<small class="hint">${esc(t('setup.tracksNone'))}</small>`}</div>`
    : '';
  const dk = decks.find((d) => d.id === L.deck);
  const deckHtml = decks.length
    ? `<label>${esc(t('setup.deck'))}<select data-change="setDeck"><option value="">${esc(t('setup.deckMain'))}</option>${decks.map((d) => `<option value="${esc(d.id)}" ${L.deck === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>${dk ? `<p class="hint">${esc(dk.text)}</p>` : ''}`
    : '';
  const row = (act, key, label, text, on) => `<button class="opt ${on ? 'on' : ''}" data-act="${act}" data-key="${key}" aria-pressed="${on}">
      <span class="switch" aria-hidden="true"></span><span class="opt-text"><b>${esc(label)}</b><small>${esc(text)}</small></span></button>`;
  const hidden = row('toggleHidden', 'hidden', t('setup.hidden'), t('setup.hidden.text'), !!L.hidden);
  const mechRows = mechs.map((k) => row('toggleMech', k, t('mech.' + k), t('mech.' + k + '.text'), !!L.mech[k])).join('');
  const info = blockInfoHtml({ entrances: L.entrances, tracks: L.tracks, deck: null });
  return `<div class="options layout"><p class="hint">${esc(t('setup.layoutHint'))}</p>
    ${entHtml}${trHtml}${info ? `<details class="help"><summary>${esc(t('setup.blockInfo'))}</summary>${info}</details>` : ''}${deckHtml}${hidden}${mechs.length ? `<p class="sub">${esc(t('setup.mechanics'))}</p>${mechRows}` : ''}</div>`;
}

function optionsHtml(s) {
  const row = (key, disabled = false) => {
    const on = !!s.options[key] && !disabled;
    return `<button class="opt ${on ? 'on' : ''}" data-act="toggleOption" data-key="${key}" aria-pressed="${on}" ${disabled ? 'disabled' : ''}>
      <span class="switch" aria-hidden="true"></span><span class="opt-text"><b>${esc(t('opt.' + key))}</b><small>${esc(t('opt.' + key + '.text'))}</small>
      ${disabled ? `<small class="opt-note">${esc(t('setup.options.solo'))}</small>` : ''}</span></button>`;
  };
  // Echte W6 gehen nur, wenn jede Würfelart des Pakets genau sechs Seiten hat.
  const sixSided = Object.values(ui.pack.dice.dice).every((d) => d.faces.length === 6);
  // Expertenereignisse nur anbieten, wenn das Paket welche hat.
  const expert = (ui.pack.events || []).some((e) => e.expert);
  // Module (§23) nur, wenn das Paket Karten dafür hat.
  const mods = ui.pack.modules || {};
  const modRows = [['phobias', 'phobias'], ['epitaphs', 'epitaphs'], ['epicBattle', 'battles']].map(([k, f]) => ((mods[f] || []).length ? row(k) : '')).join('') + (mods.exhibit ? row('exhibit') : '');
  const keys = ['placeMonsters', 'chooseCharacter', 'chooseLoss', 'placeStorms', 'mean', 'tableDice', 'expertEvents', 'phobias', 'epitaphs', 'epicBattle', 'exhibit'];
  const body = `<p class="hint">${esc(t('setup.optionsIntro'))}</p><div class="options">${row('placeMonsters')}${row('chooseCharacter')}${row('chooseLoss')}${(mods.storms || []).length ? row('placeStorms') : ''}${row('mean', s.count < 2)}${sixSided ? row('tableDice') : ''}${expert ? row('expertEvents') : ''}${modRows}</div>`;
  const on = keys.filter((k) => body.includes(`data-key="${k}" aria-pressed="true"`)).map((k) => t('opt.' + k));
  return foldHtml('options', t('setup.options'), on.length ? t('setup.optionsOn', { n: on.length }) : t('setup.optionsNone'), body);
}

// ---------------------------------------------------------------- Spielbildschirm

/** Züge bis Mitternacht, den laufenden mitgezählt (Uhr rückt am Zugende vor, §5, §9); 1, wenn es am Zugende schlägt. */
const turnsToMidnight = (s) => toMid(s, E.CLOCK_STEPS);
/** Zeigerstellung der Uhr: Viertel bis 12 Uhr (4 = genau 12). */
const dialPos = (s) => E.CLOCK_STEPS - s.clock;

function clockLine(s) {
  const n = turnsToMidnight(s);
  if (n > 1) return t('game.clockLine', { n });
  return t(s.boss.awake ? 'game.clockLineBoss' : 'game.clockLineLast');
}

/** Uhr als Segmentring (0.6.0, per visuals.json → clockFace.style = "ring" wählbar). */
function clockRingHtml(s, n) {
  // Leuchtend sind die verbleibenden Züge bis Mitternacht (so viele wie die Zahl in der Mitte); die schon
  // gespielten Züge seit 12 Uhr sind dunkel. Das letzte Stück vor 12 ist rot: der Zug, an dessen Ende es schlägt.
  const steps = E.CLOCK_STEPS;
  const seg = 360 / steps;
  const mid = 360 - seg;
  const done = (steps - Math.min(Math.max(n, 1), steps)) * seg;
  const ring = `conic-gradient(var(--bg-elev) 0 ${done}deg, var(--accent) ${done}deg ${mid}deg, var(--danger) ${mid}deg 360deg)`;
  // Lange Begriffe („Schichtende“, „Mitternacht“) werden kleiner gesetzt, damit sie in den Innenkreis passen.
  const label = t('game.ringToMid', { midnight: term('midnight') });
  const len = Math.max(...label.split(/\s+/).map((w) => w.length));
  return `<div class="ring ${ui.flash.has('clock') ? 'flash' : ''} ${n === 1 ? 'soon' : ''}" style="--ring:${ring};--seg:${seg}deg" role="img" aria-label="${esc(clockLine(s))}" title="${esc(clockLine(s))}" data-tip="clock">
    <span class="ring-in"><b>${n}</b><small style="--len:${len}">${esc(label)}</small></span></div>`;
}

/** Arcs im Zifferblatt (Grad im Uhrzeigersinn ab 12 Uhr). */
/**
 * Uhr als Zifferblatt mit Zeiger (Standard ab 0.8.0). Ein Tag hat CLOCK_STEPS Züge; der Zeiger springt pro Zug
 * um ein Viertel weiter und erreicht oben (12 Uhr) Mitternacht. Das letzte Viertel vor 12 ist rot getönt.
 */
function clockDialHtml(s, n, face, fromN = null) {
  const steps = E.CLOCK_STEPS;
  const seg = 360 / steps;
  const { from: fromAngle, to: angle, mid } = handAngles(n, fromN, steps);
  const soon = turnsToMidnight(s) === 1;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = i * 30;
    const major = a % seg === 0;
    const r1 = major ? 33 : 38;
    const x = (r) => (50 + r * Math.sin((a * Math.PI) / 180)).toFixed(2);
    const y = (r) => (50 - r * Math.cos((a * Math.PI) / 180)).toFixed(2);
    return i === 0 ? '' : `<line class="${major ? 'tick major' : 'tick'}" x1="${x(r1)}" y1="${y(r1)}" x2="${x(42)}" y2="${y(42)}"/>`;
  }).join('');
  const base = face
    ? `<clipPath id="dialclip"><circle cx="50" cy="50" r="46"/></clipPath><image href="${face}" x="4" y="4" width="92" height="92" clip-path="url(#dialclip)" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle class="face" cx="50" cy="50" r="46"/>
      <path class="past" d="${arcPath(44, 0, angle % 360)}"/>
      <path class="night" d="${arcPath(44, 360 - seg, 360)}"/>${ticks}
      <path class="midmark" d="M50 5 L45.5 14 H54.5 Z"/>`;
  return `<div class="clockdial ${ui.flash.has('clock') ? 'flash' : ''} ${soon ? 'soon' : ''} ${face ? 'custom' : ''}" role="img" aria-label="${esc(clockLine(s))}" title="${esc(clockLine(s))}" data-tip="clock">
    <svg viewBox="0 0 100 100" aria-hidden="true">${base}
      <g class="hand ${mid !== null ? 'via-mid' : ''}" style="--to:${angle}deg;--from:${fromAngle}deg${mid !== null ? `;--mid:${mid}deg` : ''}"><line x1="50" y1="58" x2="50" y2="17"/><path d="M50 11 L45 21 H55 Z"/></g>
      <circle class="hub" cx="50" cy="50" r="4.5"/></svg></div>`;
}

/**
 * Uhr als Sanduhr (ab 0.9.0, visuals.json → clockFace.style = "hourglass"). Oben liegt der Sand für die Züge bis
 * Mitternacht, unten der verronnene; pro Zug rinnt ein Viertel durch. Im letzten Zug wird der Rest rot.
 */
function clockHourglassHtml(s, n) {
  const steps = E.CLOCK_STEPS;
  const left = Math.max(0, Math.min(steps, n)) / steps;
  const done = 1 - left;
  // Obere Kammer y 15–49, untere 51–85; der Sand liegt jeweils unten in der Kammer.
  const topY = (49 - 30 * left).toFixed(1);
  const botY = (85 - 30 * done).toFixed(1);
  const glass = 'M30 15 H70 C70 33 55 42 52 50 C55 58 70 67 70 85 H30 C30 67 45 58 48 50 C45 42 30 33 30 15 Z';
  return `<div class="hourglass ${ui.flash.has('clock') ? 'flash' : ''} ${n === 1 ? 'soon' : ''}" role="img" aria-label="${esc(clockLine(s))}" title="${esc(clockLine(s))}" data-tip="clock">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <clipPath id="hgclip"><path d="${glass}"/></clipPath>
      <path class="glass" d="${glass}"/>
      <g clip-path="url(#hgclip)">
        <rect class="sand top" x="20" y="${topY}" width="60" height="${(50 - Number(topY)).toFixed(1)}"/>
        ${done > 0 ? `<path class="sand" d="M20 ${botY} Q50 ${(Number(botY) - 7).toFixed(1)} 80 ${botY} V90 H20 Z"/>` : ''}
        ${left > 0 ? `<line class="stream" x1="50" y1="49" x2="50" y2="${botY}"/>` : ''}
      </g>
      <path class="glass-edge" d="${glass}"/>
      <rect class="frame" x="20" y="7" width="60" height="8" rx="2.5"/><rect class="frame" x="20" y="85" width="60" height="8" rx="2.5"/>
      <line class="post" x1="24" y1="15" x2="24" y2="85"/><line class="post" x1="76" y1="15" x2="76" y2="85"/>
    </svg></div>`;
}

/**
 * Die Uhr in der vom Paket gewählten Darstellung. `n` ist die Zeigerstellung (Viertel bis 12 Uhr), `fromN` lässt
 * den Zeiger von dort loslaufen. Ring und Sanduhr zeigen die Züge bis Mitternacht (am Zugende fällige: 1).
 */
function clockHtml(s, n, fromN = null) {
  const cf = clockFace();
  const left = Math.min(n, turnsToMidnight(s));
  return cf.style === 'ring' ? clockRingHtml(s, left) : cf.style === 'hourglass' ? clockHourglassHtml(s, left) : clockDialHtml(s, n, cf.image, fromN);
}

/** Läuft gerade ein Würfelversuch? Dann wird alles Übrige kompakt, damit die Karte ganz sichtbar bleibt. */
/** Querformat mit viel Platz (Tablet, ab 0.28.0): Kopfleiste und Karte bleiben auch beim Würfeln vollständig. */
const ROOMY_QUERY = '(orientation: landscape) and (min-width: 900px) and (min-height: 600px)';
const roomy = () => !!globalThis.matchMedia?.(ROOMY_QUERY).matches;
const attempting = (s) => !!(s.turn && s.turn.attempt && s.turn.phase !== 'move' && !s.result) && !roomy();

/** Kompakte Kopfzeile während eines Versuchs: Uhr, Leisten und Vorrat in einer Zeile; Tippen klappt alles auf. */
function hudCompactHtml(s) {
  const n = turnsToMidnight(s);
  const mini = (cls, icon, label, val) => `<span class="mini ${cls}">${icon}${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  const scen = [];
  if (typeof s.supply === 'number') scen.push(mini(s.supply <= 0 ? 'bad' : '', '', term('supply'), s.supply));
  if (s.fragments) scen.push(mini('', '', term('fragment'), `${s.fragments.length}/${Object.keys(ix().fragments).length}`));
  for (const [id, pos] of Object.entries(s.tracks || {})) {
    const def = E.trackDef(s, ix(), id);
    if (def) scen.push(mini('', '', def.name, `${pos}/${def.length}`));
  }
  const clock = s.turn && s.turn.crossed ? t('game.midnightPending') : t('game.toMidnight', { n });
  return `<header class="hud compact">
    <button class="hud-mini" data-act="toggleHud" aria-expanded="false" aria-label="${esc(t('game.hudOpen'))}">
      ${mini(n === 1 || (s.turn && s.turn.crossed) ? 'soon' : '', iconHtml('clock'), '', esc(clock))}
      ${mini(s.doom / s.boss.doomMax >= 0.7 ? 'bad' : '', iconHtml('res_doom'), '', `${s.doom}/${s.boss.doomMax}`)}
      ${mini('', iconHtml('res_key'), '', `${s.keys}/${s.boss.keysNeeded}`)}
      ${scen.join('')}<span class="chev" aria-hidden="true">▾</span></button>
    <span class="hud-btns"><button class="icon" data-act="openMenu" aria-label="${t('game.menu')}">☰</button></span>
  </header>`;
}

/** Kopfleiste: Uhr, daneben die Leisten und das Ereignis. */
function hudHtml(s) {
  if (attempting(s) && !ui.hudOpen) return hudCompactHtml(s);
  const n = turnsToMidnight(s);
  const cf = clockFace();
  const clock = clockHtml(s, dialPos(s));
  const doomPct = Math.round((s.doom / s.boss.doomMax) * 100);
  const keyPct = Math.round((s.keys / s.boss.keysNeeded) * 100);
  const d = ui.deltas || {};
  return `<header class="hud">
    ${clock}
    <div class="hud-main">
      <div class="hud-top"><span class="hud-clock"><b>${iconHtml('clock')}${esc(term('clock'))}</b>${cf.style === 'ring' ? '' : `<small class="tomid ${n === 1 ? 'soon' : ''}">${esc(s.turn && s.turn.crossed ? t('game.midnightPending') : t('game.toMidnight', { n }))}</small>`}</span><span class="hud-btns">${attempting(s) ? `<button class="icon" data-act="toggleHud" aria-expanded="true" aria-label="${esc(t('game.hudClose'))}">▴</button>` : ''}${musicToggleHtml()}${soundToggleHtml()}<button class="icon" data-act="openMenu" aria-label="${t('game.menu')}">☰</button></span></div>
      <div class="tracks">
        <button class="track doom ${ui.flash.has('doom') ? 'flash' : ''} ${doomPct >= 70 && !s.boss.awake ? 'critical' : ''} ${s.boss.awake ? 'fight' : ''}" data-act="openDoom" aria-label="${esc(t('doom.open', { doom: s.doom, max: s.boss.doomMax }))}" title="${esc(term('res_doom'))}" data-tip="res_doom"><span class="lbl">${iconHtml('res_doom')}${esc(term('res_doom'))}</span>${deltaHtml(d.res_doom)}<b>${s.doom}/${s.boss.doomMax}</b>${doomCellsHtml(s)}</button>
        <div class="track keys ${ui.flash.has('keys') ? 'flash' : ''}" title="${esc(term('res_key'))}" data-tip="res_key"><span class="lbl">${iconHtml('res_key')}${esc(term('res_key'))}</span>${deltaHtml(d.res_key)}<b>${s.keys}/${s.boss.keysNeeded}</b><span class="bar"><span style="width:${keyPct}%"></span></span></div>
      </div>
      ${scenarioTracksHtml(s)}
      ${eventHtml(s)}
    </div>
  </header>`;
}

// ---------------------------------------------------------------- Verhängnisleiste (0.12.0)

/** Felder der Leiste: Nummer, belegt, Monsterfeld, eigener Effekt, letztes Feld (Erwachen). */
function doomFields(s) {
  const spaces = E.doomSpacesOf(ix(), s.boss.id);
  return Array.from({ length: s.boss.doomMax }, (_, i) => {
    const n = i + 1;
    const fx = spaces.find((f) => f.at === n);
    return { n, on: n <= s.doom, mon: s.boss.monsterSpaces.includes(n), fx: fx ? fx.effects : null, last: n === s.boss.doomMax };
  });
}

const MON_ICON = () => iconHtml('monster') || '<span aria-hidden="true">☠</span>';

/** Leiste als Felder; `big` mit Nummern und Symbolen (Erklärfenster). */
function doomCellsHtml(s, big = false) {
  const flash = ui.flash.has('doom');
  const cells = doomFields(s)
    .map((f) => {
      const cls = ['dc', f.on && 'on', f.mon && 'mon', f.fx && 'fx', f.last && 'last', flash && f.n === s.doom && 'now'].filter(Boolean).join(' ');
      const mark = f.last ? '<span class="dc-m">✹</span>' : f.mon ? `<span class="dc-m">${MON_ICON()}</span>` : f.fx ? '<span class="dc-m">✶</span>' : '';
      return `<i class="${cls}">${big ? `<small>${f.n}</small>` : ''}${mark}</i>`;
    })
    .join('');
  const n = s.boss.doomMax;
  return `<span class="doomcells ${big ? 'big' : ''}" style="--cols:${n <= 8 ? n : Math.ceil(n / 2)}" aria-hidden="true">${cells}</span>`;
}

/** Erklärfenster zur Leiste: was auf welchem Feld geschieht, wie weit es noch ist. */
function doomSheetHtml(s) {
  if (!ui.doomInfo) return '';
  const boss = ix().bosses[s.boss.id];
  const fields = doomFields(s);
  const next = fields.find((f) => !f.on && (f.mon || f.fx));
  const left = s.boss.doomMax - s.doom;
  let status;
  if (s.boss.awake) status = t('doom.fight', { boss: boss.name, n: s.doom });
  else {
    status = t(left === 1 ? 'doom.leftOne' : 'doom.left', { n: left, boss: boss.name });
    if (next) status += ' ' + t(next.mon ? 'doom.nextMonster' : 'doom.nextEffect', { n: next.n - s.doom });
  }
  const num = (f) => `<span class="dc ${f.on ? 'on' : ''} ${f.mon ? 'mon' : ''} ${f.fx ? 'fx' : ''} ${f.last ? 'last' : ''}"><small>${f.n}</small></span>`;
  const rows = fields
    .filter((f) => f.mon || f.fx || f.last)
    .map((f) => {
      const what = [];
      if (f.mon) what.push(`<span class="chip bad">${MON_ICON()}<span class="fx-name">${esc(t('doom.monster'))}</span></span>`);
      if (f.fx) what.push(effectChips(f.fx));
      if (f.last) what.push(`<span class="chip bad"><span class="fx-ico" aria-hidden="true">✹</span><span class="fx-name">${esc(t('doom.awaken', { boss: boss.name }))}</span></span>`);
      return `<li class="${f.on ? 'past' : ''}">${num(f)}<span class="chips">${what.join('')}</span></li>`;
    })
    .join('');
  return `<div class="overlay doom-overlay" data-act="closeDoom"><div class="dialog doom-sheet" role="dialog" aria-label="${esc(t('doom.title'))}">
    <h2>${iconHtml('res_doom')}${esc(t('doom.title'))}</h2>
    <p class="doom-status ${s.boss.awake ? 'fight' : left <= 2 ? 'soon' : ''}">${esc(status)}</p>
    ${doomCellsHtml(s, true)}
    <ul class="doomlegend">${rows}</ul>
    <p class="hint">${esc(t(s.boss.awake ? 'doom.ruleFight' : 'doom.rule', { keys: s.keys, need: s.boss.keysNeeded }))}</p>
    <button class="primary" data-act="closeDoom">${t('game.continue')}</button></div></div>`;
}

// Ersatzsymbole, wenn das Paket keine eigenen Symbole für die Werte mitbringt.
const ME_ICONS = { res_health: '❤', res_sanity: '🧠', res_clue: '🔎', res_victory: '🏆' };

function initials(p) {
  return playerLabel(p)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function avatarHtml(p, cls = 'av') {
  return artHtml(p.characterId, 'art avatar') || `<span class="${cls}" aria-hidden="true">${esc(initials(p))}</span>`;
}

/** Segen oder Fluch einer Figur als kleines Symbol (§25). */
function groupBadge(p) {
  return p.group ? `<span class="tab-bag group" title="${esc(t('fx.member', { group: groupName(p.group) }))}">⚑</span>` : '';
}

function blessBadge(p) {
  if (p.blessed) return `<span class="tab-bag blessed" title="${esc(t('fx.blessed'))}" aria-label="${esc(t('fx.blessed'))}">☀</span>`;
  if (p.cursed) return `<span class="tab-bag cursed" title="${esc(t('fx.cursed'))}" aria-label="${esc(t('fx.cursed'))}">☾</span>`;
  return '';
}

/** Werte der aktiven Figur (Leiste oben und, ab 0.31.4, Kopf des Ausrüstungsblatts). */
function meStatsHtml(p, d = {}) {
  const low = (v, max) => (v <= Math.max(1, Math.floor(max / 3)) ? 'low' : '');
  const stat = (res, cls, val, max) =>
    `<span class="me-st ${cls} ${max ? low(val, max) : ''}" title="${esc(term(res))}" aria-label="${esc(term(res))}" data-tip="${res}">${iconHtml(res) || `<span class="me-ico" aria-hidden="true">${ME_ICONS[res]}</span>`}<b>${Math.max(0, val)}${max ? `<small>/${max}</small>` : ''}</b>${deltaHtml(d[res])}</span>`;
  return `<span class="tab-stats">${stat('res_health', 'h', p.health, p.maxHealth)}${stat('res_sanity', 's', p.sanity, p.maxSanity)}${stat('res_clue', 'c', p.clues)}${stat('res_victory', 'v', E.trophyTotal(p))}${mean() ? `<span class="me-st f" title="${esc(t('game.fame'))}">★<b>${p.fame || 0}</b></span>` : ''}</span>`;
}

/** Reiter für alle Figuren (0.6.0): die aktive mit allen Werten, ein Tipp öffnet Ausrüstung und Verlauf. */
function tabsHtml(s) {
  const low = (v, max) => (v <= Math.max(1, Math.floor(max / 3)) ? 'low' : '');
  const tabs = s.players.map((p, i) => {
    const d = (ui.deltas && ui.deltas.players[p.id]) || {};
    if (i === s.turn.index) {
      return `<button class="tab me" data-act="openSheet" aria-expanded="${ui.sheet}" aria-label="${esc(playerLabel(p))} · ${esc(t('game.items'))}">
        <span class="tab-name">${avatarHtml(p)}<span class="nm">${esc(playerLabel(p))}</span><span class="tab-bag">🎒 ${p.items.length + 1}</span>${(p.phobias || []).length ? `<span class="tab-bag phobia" title="${esc(term('phobias'))}">😱 ${p.phobias.length}</span>` : ''}${blessBadge(p)}${groupBadge(p)}</span>
        ${meStatsHtml(p, d)}</button>`;
    }
    const loc = E.isEntranceLoc(p.location) ? locName(s, p.location) : p.location === 'boss' ? ix().bosses[s.boss.id].name : ix().adventures[E.findSlot(s, p.location)?.slot.id]?.name || '';
    return `<div class="tab other ${p.eliminated ? 'out' : ''}" title="${esc(playerLabel(p))}${loc ? ` · ${esc(loc)}` : ''}">
      <span class="tab-name">${avatarHtml(p)}<span class="nm">${esc(playerLabel(p))}</span>${blessBadge(p)}${groupBadge(p)}</span>
      <span class="tab-stats"><span class="me-st h ${low(p.health, p.maxHealth)}"><b>${Math.max(0, p.health)}</b>${deltaHtml(d.res_health)}</span><span class="me-st s ${low(p.sanity, p.maxSanity)}"><b>${Math.max(0, p.sanity)}</b>${deltaHtml(d.res_sanity)}</span>${mean() ? `<span class="me-st f">★<b>${p.fame || 0}</b></span>` : ''}</span></div>`;
  });
  return `<nav class="tabs" aria-label="${esc(term('characters'))}">${tabs.join('')}</nav>`;
}

function sheetHtml(s) {
  const picking = ui.mode && ['target', 'monster'].includes(ui.mode.kind);
  if (!ui.sheet && !picking) return '';
  const p = activePl();
  // Ab 0.31.4: Kopf mit den eigenen Werten bleibt beim Scrollen oben stehen (Daniel: „oben meine Stats sehen“).
  const head = `<header class="sheet-head">${avatarHtml(p)}<b class="nm">${esc(playerLabel(p))}</b>${meStatsHtml(p)}</header>`;
  return `<div class="overlay sheet-overlay" data-act="closeSheet"><div class="dialog sheet" data-act="noop">${head}${phobiasHtml(p)}${itemsHtml(s)}
    ${picking ? '' : logHtml(s)}
    <button class="ghost" data-act="closeSheet">${t('game.close')}</button></div></div>`;
}

/** Wirkung einer Phobie als Text (§23.1). */
function phobiaText(ph) {
  const parts = [];
  if (ph.immediate && ph.immediate.length) parts.push(effectsText(ph.immediate));
  for (const tr of ph.triggers || []) parts.push(`${t('trig.' + tr.on)}: ${effectsText(tr.effects)}`);
  for (const r of Object.keys(ph.rules || {})) parts.push(t(`rule.${r}`));
  return parts.join(' · ');
}

function phobiasHtml(p) {
  if (!p || !(p.phobias || []).length) return '';
  const rows = p.phobias.map((id) => {
    const ph = ix().phobias[id];
    return ph ? `<li><b>${esc(ph.name)}</b><small>${esc(phobiaText(ph))}</small></li>` : '';
  });
  return `<section class="phobias"><h3>${esc(term('phobias'))} (${p.phobias.length}/3)</h3><ul>${rows.join('')}</ul></section>`;
}

/** Text einer Kampfkarte (§23.3). */
function battleText(card) {
  const parts = [];
  if (card.first) parts.push(t(card.first === 'boss' ? 'battle.bossFirst' : 'battle.playersFirst'));
  if (card.start && card.start.length) parts.push(effectsText(card.start));
  if (card.onTurn && card.onTurn.length) parts.push(`${t('battle.onTurn')}: ${effectsText(card.onTurn)}`);
  if (card.bossAttack && card.bossAttack.length) parts.push(`${t('battle.bossAttack')}: ${effectsText(card.bossAttack)}`);
  return parts.join(' · ');
}

/**
 * Die zwei Teile eines Ereignisses (Regelheft S. 15, ab 0.35.0): der Sofort-Effekt und was bis zur nächsten
 * Mitternacht gilt (Schrecken, Sperre, Regeln) bzw. zur nächsten Mitternacht geschieht. Als beschriftete Zeilen mit Marken.
 */
function eventPartsHtml(ev, { now = true, flavor = false } = {}) {
  const rows = [];
  const row = (cls, ico, label, body) => `<div class="evpart ${cls}"><span class="evlbl"><span aria-hidden="true">${ico}</span>${esc(label)}</span><span class="chips">${body}</span></div>`;
  const imm = ev.immediate && ev.immediate.length ? ev.immediate : null;
  if (now && imm) rows.push(row('now', '⚡', t('ev.now'), effectChips(imm)));
  const last = [];
  if (ev.terror && ev.terror.length) last.push(`<span class="evterror"><small>${esc(t('ev.terror', { terror: term('terror') }))}</small>${effectChips(ev.terror)}</span>`);
  if (ev.lock) last.push(`<span class="chip bad"><span class="fx-ico" aria-hidden="true">🔒</span><span class="fx-name">${esc(t('game.locks'))}: ${esc(term(ev.lock))}</span></span>`);
  for (const r of Object.keys(ev.rules || {})) last.push(`<span class="chip bad"><span class="fx-ico" aria-hidden="true">⛔</span><span class="fx-name">${esc(t(`rule.${r}`))}</span></span>`);
  if (last.length) rows.push(row('until', '⏳', t(ev.persistent ? 'ev.forever' : 'ev.until', { midnight: term('midnight') }), last.join('')));
  if (ev.nextMidnight && ev.nextMidnight.length) rows.push(row('next', '🔔', t('ev.atNext', { midnight: term('midnight') }), effectChips(ev.nextMidnight)));
  return `${flavor && ev.flavor ? `<span class="flavor">${esc(ev.flavor)}</span>` : ''}${rows.length ? `<div class="evparts">${rows.join('')}</div>` : ''}`;
}

/** Kurzfassung des Dauer-Teils für die Kopfleiste: „bis Mitternacht: …“. */
function eventLastingText(ev) {
  const last = [];
  if (ev.terror && ev.terror.length) last.push(`${t('game.terrorOn')}: ${effectsText(ev.terror)}`);
  if (ev.lock) last.push(`${t('game.locks')}: ${term(ev.lock)}`);
  for (const r of Object.keys(ev.rules || {})) last.push(t(`rule.${r}`));
  const parts = [];
  if (last.length) parts.push(`⏳ ${t(ev.persistent ? 'ev.forever' : 'ev.untilShort', { midnight: term('midnight') })}: ${last.join(' · ')}`);
  if (ev.nextMidnight && ev.nextMidnight.length) parts.push(`🔔 ${t('ev.atNextShort', { midnight: term('midnight') })}: ${effectsText(ev.nextMidnight)}`);
  return parts;
}

function eventHtml(s) {
  const b = ix().bosses[s.boss.id];
  if (s.boss.awake) {
    const card = s.battle && ix().battles[s.battle];
    return `<div class="event boss">${artHtml(b.id, 'art thumb', b.name)}<b>${t('game.fight')}: ${esc(b.name)}</b><small>${esc(t('game.fightHint'))}</small>
      <small>${esc(term('midnight'))}: ${esc(effectsText(b.attack))}</small>
      ${card ? `<small class="battle"><b>${esc(term('battle'))}: ${esc(card.name)}</b><br>${esc(battleText(card))}</small>` : ''}</div>`;
  }
  if (!s.event) return '';
  const ev = ix().events[s.event.id];
  const parts = eventLastingText(ev);
  const bossMid = b.midnight && b.midnight.length ? `${b.name} · ${term('midnight')}: ${effectsText(b.midnight)}` : '';
  return `<button class="event" data-act="toggleEvent" aria-expanded="${ui.showEvent}"><b>${esc(term('event'))}: ${esc(ev.name)} <span class="more" aria-hidden="true">${ui.showEvent ? '▴' : '▾'}</span></b>
    ${!ui.showEvent ? parts.map((x) => `<small>${esc(x)}</small>`).join('') : ''}
    ${ui.showEvent ? `${artHtml(ev.id, 'art wide', ev.name)}${eventPartsHtml(ev, { flavor: true })}` : ''}
    ${bossMid ? `<small>${esc(bossMid)}</small>` : ''}
    ${ui.showEvent ? `<small>${esc(b.name)}: ${esc(effectsText(b.setup))}</small>` : ''}</button>`;
}

function monstersHtml(slot) {
  return slot.monsters
    .map((m) => {
      const mon = ix().monsters[m.id];
      return `<div class="monster ${m.defeated ? 'defeated' : ''}">${artHtml(m.id, 'art avatar', mon.name)}<b>${esc(mon.name)}</b> <small>${mon.trophy} ${esc(term('trophies'))}</small>
        ${mon.lock ? `<small>${t('game.locks')}: ${esc(term(mon.lock))}</small>` : ''}
        ${mon.midnight && mon.midnight.length && !m.defeated ? `<small>${esc(term('midnight'))}: ${esc(effectsText(mon.midnight))}</small>` : ''}
        ${mon.ordered ? `<small>⇣ ${esc(t('game.ordered'))}</small>` : ''}</div>`;
    })
    .join('');
}

/** Wie die Monsteraufgabe zur Karte steht (§11): ersetzt eine Aufgabe, einen Teil davon oder kommt hinzu. */
function monsterSlotNote(card, m) {
  const def = m.slot === null || m.slot === undefined ? null : card.monsterSlots[m.slot];
  if (def && def.type === 'replace') return `<span class="mon-note">${esc(t('mon.instead'))} <s>${condsHtml(card.tasks[def.task].conds)}</s></span>`;
  if (def && def.type === 'partial') return `<span class="mon-note">${esc(t('mon.instead'))} <s>${condsHtml(card.tasks[def.task].conds.filter((_, i) => def.covers.includes(i)))}</s></span>`;
  return `<span class="mon-note">${esc(t('mon.extra'))}</span>`;
}

/** Verdeckte Karte (§26): nur die Rückseite ist bekannt. */
function hiddenCardHtml(slot, { interactive = true, focus = false } = {}) {
  const s = ui.state;
  const back = ix().adventures[slot.id].back || {};
  const here = s.players.filter((p) => p.location === slot.uid).map(playerLabel);
  const expanded = focus || ui.expanded === slot.uid;
  return `<article class="card hidden-card ${focus ? 'focus' : ''}" ${interactive ? `data-act="expand" data-uid="${slot.uid}"` : ''}>
    <header><h3>${esc(back.name || t('card.hidden'))}</h3>${back.difficulty ? `<span class="badge diff ${back.difficulty}">${esc(t('diff.' + back.difficulty))}</span>` : ''}</header>
    <p class="hint">${esc(t(ix().adventures[slot.id].chamber && !slot.unlocked ? 'chamber.hint' : 'card.hiddenHint'))}</p>
    <dl class="fx">
      ${ix().adventures[slot.id].chamber ? `<dt>🗝 ${esc(t('chamber.unlock'))}</dt><dd class="conds">${condsHtml(ix().adventures[slot.id].chamber.conds)}</dd>` : ''}
      ${back.onReveal && back.onReveal.length ? `<dt class="bad">${esc(t('card.onReveal'))}</dt><dd class="chips">${effectChips(back.onReveal)}</dd>` : ''}
      ${back.midnight && back.midnight.length ? `<dt>${iconHtml('clock')}${esc(term('midnight'))}</dt><dd class="chips">${effectChips(back.midnight)}</dd>` : ''}
    </dl>
    ${slot.monsters.length ? `<div class="monsters">${monstersHtml(slot)}</div>` : ''}
    ${here.length ? `<small class="here">${t('game.here')}: ${esc(here.join(', '))}</small>` : ''}
    ${interactive && expanded ? `<button class="primary" data-act="moveTo" data-uid="${slot.uid}" ${slot.gate ? 'disabled' : ''}>${t('game.goHere')}</button>` : ''}
  </article>`;
}

function cardHtml(slot, { interactive = true, attempt = null, focus = false } = {}) {
  const s = ui.state;
  if (slot.hidden && !attempt) return hiddenCardHtml(slot, { interactive, focus });
  const card = ix().adventures[slot.id];
  const tasks = E.tasksOf(s, ui.pack, slot);
  const open = attempt ? E.openTasks(s, ui.pack).map((x) => x.key) : [];
  // Freie Monsterplätze (§11) direkt an der Aufgabe markieren: ersetzt sie, einen Teil davon oder kommt hinzu.
  const freeDefs = (card.monsterSlots || []).map((def, i) => ({ ...def, i })).filter((d) => !slot.monsters.some((m) => m.slot === d.i));
  const slotMark = (tk) => {
    const n = Number(tk.key.slice(1));
    if (tk.monster || tk.key[0] !== 't') return '';
    const d = freeDefs.find((x) => x.type !== 'extra' && x.task === n);
    return d ? `<span class="mslot" title="${esc(slotText(card, d.i))}">${esc(t('game.slotMark'))}</span>` : '';
  };
  const partialCovers = (tk) => {
    const n = Number(tk.key.slice(1));
    const d = !tk.monster && tk.key[0] === 't' && freeDefs.find((x) => x.type === 'partial' && x.task === n);
    return d ? d.covers : null;
  };
  const extraFree = freeDefs.filter((d) => d.type === 'extra').length;
  const ordered = E.isOrdered(ix(), slot);
  const taskRows = tasks
    .map((tk, ti) => {
      const solved = attempt && attempt.solved.includes(tk.key);
      const mon = tk.monster ? slot.monsters.find((m) => m.uid === tk.monster) : null;
      const canSolve = attempt && attempt.rolled && open.includes(tk.key);
      const possible = canSolve && solvableNow(tk);
      const state = solved ? 'solved' : canSolve ? (possible ? 'can' : 'cant') : attempt && attempt.rolled ? 'waiting' : '';
      const covers = partialCovers(tk);
      const mark = slotMark(tk);
      const condsMarked = covers
        ? tk.conds.map((c, ci) => (covers.includes(ci) ? `<span class="mslot-cover">${condsHtml([c])}</span>` : condsHtml([c]))).join('')
        : condsHtml(tk.conds);
      return `<li class="task ${state} ${ui.solvedNow.has(tk.key) ? 'just-solved' : ''} ${mon ? 'has-monster' : ''} ${mark && !covers ? 'slot-free' : ''}">
        ${ordered ? `<i class="tnum" aria-label="${esc(t('game.step', { n: ti + 1 }))}">${ti + 1}</i>` : ''}<span class="conds">${condsMarked}</span>${mark}${taskGroup(card, tk)}
        ${mon ? `<small class="mon">${esc(ix().monsters[mon.id].name)}${monsterSlotNote(card, mon)}</small>` : ''}
        ${solved ? '<span class="ok">✓</span>' : canSolve ? `<button class="small ${possible ? 'primary' : ''}" data-act="solve" data-task="${tk.key}" ${possible ? '' : 'disabled'}>${t('game.solve')}</button>` : ''}
        ${canSolve && !possible ? missingHtml(tk) : ''}
      </li>`;
    })
    .join('') + (extraFree ? `<li class="task slot-extra"><span class="mslot">${esc(t('game.slotExtra'))}</span></li>` : '');
  const here = s.players.filter((p) => p.location === slot.uid).map(playerLabel);
  const expanded = focus || ui.expanded === slot.uid || attempt;
  const fitArt = attempt ? artHtml(slot.id, 'art banner fit', card.name) : '';
  return `${fitArt ? `<div class="art-fit" aria-hidden="true">${fitArt}</div>` : ''}<article class="card ${flipClass(slot, focus || !!attempt)} ${slot.portal ? 'portal' : ''} ${fitArt ? 'has-fit' : ''} ${attempt ? 'current' : ''} ${focus ? 'focus' : ''}" ${interactive ? `data-act="expand" data-uid="${slot.uid}"` : ''}>
    ${attempt ? '' : artHtml(slot.id, `art banner ${expanded ? '' : 'slim'}`, card.name)}
    <header><h3>${esc(card.name)}</h3><span class="trophy" title="${esc(t('game.trophyValue', { n: card.trophy }))}" data-tip="trophy">${card.trophy}</span></header>
    ${slot.portal || slot.special || slot.gate || slot.sealed || (slot.storms || []).length || E.isOrdered(ix(), slot) ? `<div class="badges">${slot.special ? `<span class="badge special">${esc(t('card.special'))}</span>` : ''}${slot.portal ? `<span class="badge portal">${esc(term('portal'))}</span>` : ''}${gateBadges(s, slot)}${E.isOrdered(ix(), slot) ? `<span class="badge">⇣ ${t('game.ordered')}</span>` : ''}</div>` : ''}
    ${slot.gate ? `<p class="hint gate-hint">${esc(t('gate.openHint'))}</p>` : ''}
    ${ordered && !attempt ? `<p class="hint ordered-hint">⇣ ${esc(t('game.orderedHint'))}</p>` : ''}
    <ol class="tasks ${ordered ? 'ordered' : ''}">${taskRows}</ol>
    <dl class="fx">
      <dt class="good"><span class="fx-mark" aria-hidden="true">✓</span>${t('game.reward')}</dt><dd class="chips">${effectChips(card.reward)}</dd>
      <dt class="bad"><span class="fx-mark" aria-hidden="true">✗</span>${t('game.penalty')}</dt><dd class="chips">${effectChips(card.penalty)}</dd>
      ${card.terror && card.terror.length ? `<dt class="bad">${symIcon('sym_d', 'sym fx-sym')}${esc(term('terror'))}</dt><dd class="chips">${effectChips(card.terror)}</dd>` : ''}
      ${card.midnight && card.midnight.length ? `<dt>${iconHtml('clock')}${esc(term('midnight'))}</dt><dd class="chips">${effectChips(card.midnight)}</dd>` : ''}
      ${card.onEnter && card.onEnter.length ? `<dt>${esc(t('game.onEnter'))}</dt><dd class="chips">${effectChips(card.onEnter)}</dd>` : ''}
      ${card.groupReward ? `<dt class="good">⚑ ${esc(t('card.groupReward', { group: groupName(card.groupReward.group) }))}</dt><dd class="chips">${effectChips(card.groupReward.effects)}</dd>` : ''}
      ${card.encounter ? `<dt>❖ ${esc(term('encounter'))}</dt><dd>${esc(t('card.encounter'))}</dd>` : ''}
      ${card.lock ? `<dt>${t('game.locks')}</dt><dd>${esc(term(card.lock))}</dd>` : ''}
    </dl>
    ${expanded && !attempt ? `<p class="flavor">${esc(card.flavor)}</p>` : ''}
    ${slot.monsters.length && !attempt ? `<div class="monsters">${monstersHtml(slot)}</div>` : ''}
    ${here.length ? `<small class="here">${t('game.here')}: ${esc(here.join(', '))}</small>` : ''}
    ${interactive && expanded ? `<button class="primary" data-act="moveTo" data-uid="${slot.uid}" ${slot.gate ? 'disabled' : ''}>${activePl().location === slot.uid ? t('game.stayHere') : t('game.goHere')}</button>` : ''}
  </article>`;
}

const groupName = (id) => ix().groups[id]?.name || id;

/** Aufgabe nur für Mitglieder einer Gruppe (§27.3). */
function taskGroup(card, tk) {
  const n = tk.key[0] === 't' && !tk.monster ? Number(tk.key.slice(1)) : -1;
  const g = n >= 0 && card.tasks[n] && card.tasks[n].group;
  return g ? `<small class="tgroup">⚑ ${esc(t('card.groupTask', { group: groupName(g) }))}</small>` : '';
}

/** Marken für Tore (§27.1): gesperrtes Abenteuer, versiegeltes Abenteuer, Tor-Portal. */
function gateBadges(s, slot) {
  let h = stormBadge(s, slot);
  if (slot.gate) h += `<span class="badge gate" title="${esc(t('gate.openHint'))}">⛩ ${esc(t('gate.open'))}</span>`;
  if (slot.sealed) h += `<span class="badge sealed" title="${esc(t('gate.sealedHint'))}">✶ ${esc(t('gate.sealed'))}</span>`;
  if (slot.gateFor) {
    const target = s.board.find((x) => x && x.uid === slot.gateFor);
    if (target) h += `<span class="badge gate">⛩ ${esc(t('gate.portal', { adventure: ix().adventures[target.id].name }))}</span>`;
  }
  return h;
}

/** Verdeckte Sturmmarken (§28.1): nur die Anzahl ist sichtbar. */
function stormBadge(s, slot) {
  const n = (slot.storms || []).length;
  if (!s.stormPool || !n) return '';
  const max = E.stormLimit(s, ix());
  return `<span class="badge storm ${n >= max ? 'full' : ''}" data-act="openRules" role="button" data-tip="storms" title="${esc(t('storm.hint', { n, max }))}">${FALLBACK_STORM} ${n}/${max} ⓘ</span>`;
}
const FALLBACK_STORM = '🌨';

const activePl = () => E.activePlayer(ui.state);
const mean = () => !!(ui.state && ui.state.options && ui.state.options.mean);

/** Reihenfolge der Orte in der Ortsleiste: alle Karten auf dem Tisch, dann die Basis. */
function locOrder(s) {
  return [...s.board.filter(Boolean).map((sl) => sl.uid), ...(s.entrances && s.entrances.length ? E.entranceLocs(s) : ['base'])];
}

/** Eingang an einem Ort (§24) oder null (klassische Basis). */
const entView = (s, uid) => (E.isEntranceLoc(uid) ? E.entranceView(s, ix(), uid) : null);

/** Welcher Ort groß gezeigt wird: der gewählte, sonst der aktuelle Ort der Figur, sonst der erste. */
function focusUid(s) {
  const order = locOrder(s);
  if (order.includes(ui.focus)) return ui.focus;
  const p = activePl();
  return order.includes(p.location) ? p.location : order[0];
}

function locName(s, uid) {
  if (E.isEntranceLoc(uid)) return entView(s, uid)?.name || term('base');
  const slot = E.findSlot(s, uid).slot;
  const card = ix().adventures[slot.id];
  return slot.hidden ? (card.back && card.back.name) || t('card.hidden') : card.name;
}

function hereHtml(s, uid) {
  const here = s.players.filter((p) => p.location === uid).map(playerLabel);
  return here.length ? `<small class="here">${t('game.here')}: ${esc(here.join(', '))}</small>` : '';
}

/** Stimmungstext der Basis (modules.flavor.base, ab 0.32.1): wechselt mit jedem Zug, ohne Zufall. */
function baseFlavor(s) {
  const list = E.flavorList(ix(), s, 'base');
  return list.length ? list[((s.turn && s.turn.number) || 0) % list.length].text : '';
}

/** Stimmungstext der Basis als Absatz oder leer. */
function baseFlavorHtml(s) {
  const fl = baseFlavor(s);
  return fl ? `<p class="flavor base-flavor">${esc(fl)}</p>` : '';
}

/** Die drei Stationen der Basis mit Symbol und kurzer Erklärung, was man dort bekommt. */
function baseStationsHtml(s, p = null) {
  const r = E.activeRules(s, ix());
  const own = p ? E.trophyTotal(p) : null;
  const res = (k) => `${iconHtml(k)}${esc(term(k))}`;
  const heal = r.noFreeHeal
    ? esc(t('base.healNoFree', { n: E.HEAL_FULL_ONE }))
    : `${t('base.healFree', { res: res('res_health'), res2: res('res_sanity') })} · ${esc(t('base.healFull', { n: E.HEAL_FULL_ONE }))}`;
  const search = [['sym_a', `−1 ${term('res_health')}/${term('res_sanity')}`], ['sym_b', `+1 ${term('res_clue')}`], ['sym_c', term('item_common')], ['sym_d', term('spell')]]
    .map(([sym, txt]) => `<span class="srow">${symIcon(sym)}<span>${esc(txt)}</span></span>`)
    .join('');
  const shop = r.shopClosed ? esc(t('rule.shopClosed')) : esc(t('base.shopInfo'));
  const st = (cls, ico, name, body) => `<li class="station ${cls}"><span class="st-ico" aria-hidden="true">${ico}</span><span class="st-body"><b>${esc(name)}</b><small>${body}</small></span></li>`;
  return `<ul class="stations">
    ${st('heal', '✚', term('base_heal'), heal)}
    ${st('search', '⚓', term('base_search'), `${esc(t('base.searchInfo', { die: term(s.diceSet.find((d) => d.role === 'standard').die) }))}<span class="stable">${search}</span>`)}
    ${st('shop', '⚖', term('base_shop'), `${shop}${own !== null ? ` · ${esc(t('base.youHave', { n: own }))}` : ''}`)}
  </ul>`;
}

/** Figuren an einem Ort mit Bild statt nur als Text. */
function hereAvatarsHtml(s, uid) {
  const here = s.players.filter((p) => p.location === uid);
  return here.length ? `<div class="here-avs"><small>${t('game.here')}:</small>${here.map((p) => `<span class="here-av">${avatarHtml(p, 'av sm')}<small>${esc(playerLabel(p))}</small></span>`).join('')}</div>` : '';
}

function baseCardHtml(s, uid = 'base') {
  const v = entView(s, uid);
  if (!v) {
    return `<article class="card base focus rich">${artHtml('base', 'art banner', term('base'))}<header><h3>${esc(term('base'))}</h3><span class="badge safe">${esc(t('base.safe'))}</span></header>
    ${baseFlavorHtml(s)}
    ${baseStationsHtml(s, activePl())}
    <p class="hint base-rule">${esc(t('base.rule'))}</p>
    ${hereAvatarsHtml(s, 'base')}</article>`;
  }
  const list = [...(v.base ? [term('base_heal'), term('base_search'), term('base_shop')] : []), ...v.actions.map(entranceActionText)];
  return `<article class="card base focus ${v.closed ? 'closed' : ''}"><header><h3>${esc(v.name || term('base'))}</h3>${v.closed ? `<span class="badge">${esc(t('ent.closed'))}</span>` : ''}</header>
    <p class="flavor">${esc(v.flavor)}</p>
    ${list.length ? `<ul class="base-list">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="hint">${esc(t(v.closed ? 'ent.closedHint' : 'ent.none'))}</p>`}
    ${v.mandatory && !v.closed ? `<small>${esc(t('ent.mandatory'))}</small>` : ''}
    ${hereHtml(s, uid)}</article>`;
}

/** Eine Aktion eines Eingangs als Text: Kosten → Wirkung. */
function entranceActionText(a) {
  if (a.exhibit && ix().exhibit) a = { ...a, label: `${ix().exhibit.name} · ${a.label || ''}` };
  const cost = [];
  if (a.cost && a.cost.trophies) cost.push(`${a.cost.trophies} ${term('trophies')}`);
  if (a.cost && a.cost.clues) cost.push(`${a.cost.clues} ${term('res_clue')}`);
  const what = a.label ? `${a.label}: ${effectsText(a.effects)}` : effectsText(a.effects);
  return cost.length ? `${cost.join(' + ')} → ${what}` : what;
}

/** Szenarioleisten (§24.2) unter der Verhängnisleiste. */
function scenarioTracksHtml(s) {
  // Gemeinsamer Vorrat (§28.2) als eigene Zeile über den Leisten.
  const sup = typeof s.supply === 'number' ? `<div class="track scen supply ${s.supply <= 0 ? 'empty' : ''}" data-act="openRules" role="button" data-tip="supplies" title="${esc(t('supply.hint'))}"><span class="lbl">${esc(term('supply'))}</span><b>${s.supply}</b></div>` : '';
  // Amulett-Fragmente (§29.3): gefundene hell, fehlende gedimmt; mit Amulett sperrt jedes fehlende einen Würfel.
  const fr = s.fragments ? `<div class="track scen fragments" data-act="openRules" role="button" data-tip="fragments" title="${esc(t(s.amulet ? 'fragment.amuletHint' : 'fragment.hint'))}"><span class="lbl">${esc(term('fragment'))}${s.amulet ? ' 🔒' : ''}</span><b>${s.fragments.length}/${Object.keys(ix().fragments).length}</b><span class="frags">${Object.values(ix().fragments).map((f) => `<i class="frag ${s.fragments.includes(f.id) ? 'on' : ''}" style="--die:${dieColor(f.die)}" title="${esc(f.name)}"></i>`).join('')}</span></div>` : '';
  if (!s.tracks) return sup + fr;
  return sup + fr + Object.entries(s.tracks)
    .map(([id, pos]) => {
      const def = E.trackDef(s, ix(), id);
      if (!def) return '';
      const cells = Array.from({ length: def.length + 1 }, (_, i) => {
        const sp = (def.spaces || []).filter((x) => x.at === i);
        const tip = sp.map((x) => `${x.label ? x.label + ': ' : ''}${x.push ? t('track.push') + ' ' : ''}${effectsText(x.effects)}`).join(' / ');
        return `<i class="${i === pos ? 'on' : ''} ${sp.length ? 'fx' : ''}" title="${esc(tip)}"></i>`;
      }).join('');
      return `<div class="track scen" data-act="openRules" role="button" title="${esc(def.flavor || def.name)}"><span class="lbl">${esc(def.name)}</span><b>${pos}/${def.length}</b><span class="cells">${cells}</span></div>`;
    })
    .join('');
}

/** Ortswahl: ein Ort groß (Wischen oder ‹ › blättert). */
function focusHtml(s) {
  const uid = focusUid(s);
  if (E.isEntranceLoc(uid)) return baseCardHtml(s, uid);
  return cardHtml(E.findSlot(s, uid).slot, { interactive: false, focus: true });
}

/** Sperrmarke für Kacheln: kleiner Würfel in der Farbe des gesperrten Würfels mit Schloss. */
function lockMarkHtml(die) {
  if (!die) return '';
  const label = `${t('game.locks')}: ${term(die)}`;
  return `<span class="tlock" style="--die:${dieColor(die)}" title="${esc(label)}" aria-label="${esc(label)}">🔒</span>`;
}

/** Ortswahl: alle Orte als Kacheln mit Aufgaben, Monstern, freien Monsterplätzen und Figuren. */
function mapHtml(s) {
  const sel = focusUid(s);
  const who = (uid) =>
    s.players
      .filter((p) => p.location === uid)
      .map((p) => `<span class="twho" title="${esc(playerLabel(p))}">${avatarHtml(p, 'av sm')}</span>`)
      .join('');
  const tiles = s.board.filter(Boolean).map((slot) => {
    const card = ix().adventures[slot.id];
    if (slot.hidden) {
      const back = card.back || {};
      const mons = slot.monsters.filter((m) => !m.defeated);
      return `<button class="tile hidden-card ${flipClass(slot, false)} ${slot.uid === sel ? 'sel' : ''}" data-act="focus" data-uid="${slot.uid}">
      <span class="tile-head"><b>${esc(back.name || t('card.hidden'))}</b>${back.difficulty ? `<span class="badge diff ${back.difficulty}">${esc(t('diff.' + back.difficulty))}</span>` : ''}</span>
      <span class="tile-foot"><small>${esc(t('card.hidden'))}</small>${gateBadges(s, slot)}${mons.map((m) => `<span class="tmon">☠ ${esc(ix().monsters[m.id].name)}</span>`).join('')}${who(slot.uid)}</span></button>`;
    }
    const tasks = E.tasksOf(s, ui.pack, slot);
    const ordered = E.isOrdered(ix(), slot);
    const free = (card.monsterSlots || []).filter((_, i) => !slot.monsters.some((m) => m.slot === i)).length;
    const mons = slot.monsters.filter((m) => !m.defeated);
    return `<button class="tile ${flipClass(slot, false)} ${slot.uid === sel ? 'sel' : ''} ${slot.portal ? 'portal' : ''} ${slot.gate ? 'gated' : ''}" data-act="focus" data-uid="${slot.uid}">
      <span class="tile-head"><b>${esc(card.name)}</b>${lockMarkHtml(card.lock)}<span class="trophy">${card.trophy}</span></span>
      <span class="tile-tasks ${ordered ? 'ordered' : ''}">${tasks.map((tk, i) => `<span class="ttask ${tk.monster ? 'mon' : ''}">${ordered ? `<i class="tnum" aria-label="${esc(t('game.step', { n: i + 1 }))}">${i + 1}</i>` : ''}${condsHtml(tk.conds)}</span>`).join('')}</span>
      <span class="tile-fx"><span class="fx-row good" title="${esc(t('fx.onWin'))}"><span class="fx-mark" aria-label="${esc(t('fx.onWin'))}">✓</span>${effectChips(card.reward, { short: true })}</span><span class="fx-row bad" title="${esc(t('fx.onLose'))}"><span class="fx-mark" aria-label="${esc(t('fx.onLose'))}">✗</span>${effectChips(card.penalty, { short: true })}</span></span>
      <span class="tile-foot">${ordered ? `<span class="badge ordered">⇣ ${esc(t('game.ordered'))}</span>` : ''}${slot.portal ? `<span class="badge portal">${esc(term('portal'))}</span>` : ''}${gateBadges(s, slot)}${mons.map((m) => `<span class="tmon">☠ ${esc(ix().monsters[m.id].name)}</span>`).join('')}${free ? `<span class="tslot">☠ ${esc(t('game.slotFree'))}${free > 1 ? ` ×${free}` : ''}</span>` : ''}${who(slot.uid)}</span>
    </button>`;
  });
  if (s.entrances && s.entrances.length) {
    for (const uid of E.entranceLocs(s)) {
      const v = entView(s, uid);
      const info = v.closed ? t('ent.closed') : [...(v.base ? [term('base_heal'), term('base_shop')] : []), ...v.actions.map(entranceActionText)].join(' · ');
      tiles.push(`<button class="tile base ${sel === uid ? 'sel' : ''} ${v.closed ? 'closed' : ''}" data-act="focus" data-uid="${uid}"><span class="tile-head"><b>${esc(v.name)}</b></span>
    <span class="tile-foot"><small>${esc(info)}</small>${who(uid)}</span></button>`);
    }
  } else {
    tiles.push(`<button class="tile base ${sel === 'base' ? 'sel' : ''}" data-act="focus" data-uid="base"><span class="tile-head"><b>${esc(term('base'))}</b></span>
    <span class="tile-foot"><small>${esc(term('base_heal'))} · ${esc(term('base_search'))} · ${esc(term('base_shop'))}</small>${who('base')}</span></button>`);
  }
  // Verdeckte Abenteuer (§26): Die Rückseite der obersten Stapelkarte ist immer bekannt.
  if (s.hiddenNew) {
    const nx = E.nextAdventure(s);
    const back = nx ? ix().adventures[nx].back : null;
    tiles.push(`<div class="tile deck-next" role="note"><span class="tile-head"><small>${esc(t('card.nextBack'))}</small></span>
    <span class="tile-head"><b>${esc(back ? back.name : nx ? t('card.nextOpen') : t('card.nextShuffle'))}</b>${back && back.difficulty ? `<span class="badge diff ${back.difficulty}">${esc(t('diff.' + back.difficulty))}</span>` : ''}</span></div>`);
  }
  return `<div class="tiles">${tiles.join('')}</div>`;
}

/** Ortsleiste unter der Karte: Übersicht und ein Knopf je Ort. */
function locbarHtml(s) {
  const sel = focusUid(s);
  const pills = locOrder(s).map((uid) => {
    const slot = E.isEntranceLoc(uid) ? null : E.findSlot(s, uid).slot;
    const mons = slot ? slot.monsters.filter((m) => !m.defeated).length : 0;
    const here = s.players.some((p) => p.location === uid);
    return `<button class="${uid === sel && !ui.map ? 'on' : ''}" data-act="focus" data-uid="${uid}" aria-current="${uid === sel}">${mons ? '<span class="pin-mon" aria-hidden="true">☠</span>' : ''}<span class="nm">${esc(locName(s, uid))}</span>${here ? '<span class="pin-who" aria-hidden="true">●</span>' : ''}</button>`;
  });
  return `<nav class="locbar" aria-label="${esc(t('game.move'))}"><button class="mapbtn ${ui.map ? 'on' : ''}" data-act="toggleMap" aria-pressed="${ui.map}" aria-label="${esc(t('game.overview'))}" title="${esc(t('game.overview'))}">⊞</button>${pills.join('')}</nav>`;
}

function moveTrayHtml(s) {
  const uid = focusUid(s);
  const p = activePl();
  const slot = !E.isEntranceLoc(uid) && E.findSlot(s, uid)?.slot;
  const blocked = slot && slot.gate;
  // Verborgene Kammer (§30.3): erst aufschließen.
  if (slot && slot.hidden && ix().adventures[slot.id].chamber && !slot.unlocked) {
    const tried = s.turn.unlockTried;
    return `<div class="move-row"><button class="nav" data-act="focusStep" data-dir="-1" aria-label="${esc(t('game.prevLoc'))}">‹</button>
    <button class="primary big" data-act="unlock" data-uid="${uid}" ${tried ? 'disabled' : ''}>${esc(t(tried ? 'chamber.tried' : 'chamber.unlockBtn'))}<small>${esc(locName(s, uid))}</small></button>
    <button class="nav" data-act="focusStep" data-dir="1" aria-label="${esc(t('game.nextLoc'))}">›</button></div>`;
  }
  return `<div class="move-row"><button class="nav" data-act="focusStep" data-dir="-1" aria-label="${esc(t('game.prevLoc'))}">‹</button>
    <button class="primary big" data-act="moveTo" data-uid="${uid}" ${blocked ? 'disabled' : ''}>${blocked ? esc(t('gate.open')) : p.location === uid ? t('game.stayHere') : t('game.goHere')}<small>${esc(locName(s, uid))}</small></button>
    <button class="nav" data-act="focusStep" data-dir="1" aria-label="${esc(t('game.nextLoc'))}">›</button></div>`;
}

/** Expedition (§30.1): Felder mit Marke nutzen (Marke abgeben oder einmal pro Tag). */
function expeditionHtml(s) {
  if (!s.expedition || s.boss.awake) return '';
  const spaces = Object.values(ix().expeditions);
  return `<section class="mean-box expedition"><h3>⛺ ${esc(term('expedition'))} <small>${esc(t('expedition.supply', { n: s.expedition.supply }))}</small></h3><small>${esc(t('expedition.hint'))}</small>
    <div class="row-wrap">${spaces
      .filter((sp) => s.expedition.spaces.includes(sp.id))
      .map((sp) => {
        const used = sp.keep && (s.expedition.used || []).includes(sp.id);
        const tag = sp.keep ? t('expedition.keep') : t('expedition.discard');
        return `<button class="small ${used ? 'ghost' : 'primary'}" data-act="useExpedition" data-space="${sp.id}" ${used ? 'disabled' : ''} title="${esc(tag)}">● ${esc(sp.name)}: ${esc(effectsText(sp.effects))}</button>`;
      })
      .join('')}</div>
    <small class="exp-empty">○ ${esc(spaces.filter((sp) => !s.expedition.spaces.includes(sp.id)).map((sp) => sp.name).join(' · '))}</small></section>`;
}

/** Aufträge der aktiven Figur (§29.4): zu Beginn der Bewegungsphase gegen Trophäen erfüllen. */
function contractsHtml(s) {
  const p = activePl();
  if (!(p.contracts || []).length || s.boss.awake) return '';
  const have = E.trophyTotal(p);
  return `<section class="mean-box contracts"><h3>📜 ${esc(t('contract.title'))}</h3><small>${esc(t('contract.hint'))}</small>
    <div class="row-wrap">${p.contracts
      .map((c) => {
        const def = ix().monsters[c.id];
        const ok = have >= def.contract.cost;
        return `<button class="small ${ok ? 'primary' : ''}" data-act="contract" data-uid="${c.uid}" ${ok ? '' : 'disabled'}>${esc(def.name)} · ${esc(t('contract.cost', { n: def.contract.cost }))} → ${esc(effectsText(def.contract.reward))}</button>`;
      })
      .join('')}</div></section>`;
}

/** Uhrphase mit erfüllbarem Auftrag (§29.4): Auftrag erfüllen oder weiter zur Uhr. */
function clockContractHtml(s) {
  if (s.turn.phase !== 'clock' || s.result) return '';
  return `<div class="overlay"><div class="dialog clock-contract"><h2>${esc(t('contract.clockTitle'))}</h2><p>${esc(t('contract.clockText'))}</p>
    ${contractsHtml(s)}
    <button class="primary big" data-act="continueClock">${esc(t('contract.clockGo'))}</button></div></div>`;
}

function stealHtml(s) {
  const p = activePl();
  if (!mean() || p.perDay.steal) return '';
  const victims = s.players.filter((q) => q.id !== p.id && !q.eliminated && q.items.length);
  if (!victims.length) return '';
  return `<section class="mean-box"><h3>★ ${esc(t('game.mean'))}</h3><small>${esc(t('game.stealHint'))}</small>
    <div class="row-wrap">${victims.map((q) => `<button class="small" data-act="steal" data-pid="${q.id}">${esc(t('game.steal', { name: playerLabel(q) }))} (${q.items.length})</button>`).join('')}</div></section>`;
}

/** Am Eingang (§24): eigene Aktionen, Basisfunktionen nur, wenn der Eingang sie anbietet. */
function entranceHtml(s, v) {
  const acts = v.actions
    .map((a, i) => `<button data-act="entranceAct" data-i="${i}" ${E.canApply(s, ui.pack, { type: 'base', action: 'entrance', index: i }) ? '' : 'disabled'}>${esc(entranceActionText(a))}</button>`)
    .join('');
  const canRest = E.canApply(s, ui.pack, { type: 'base', action: 'rest' });
  return `<h2>${esc(v.name || term('base'))}</h2><p class="flavor">${esc(v.flavor)}</p>
  ${v.closed ? `<p class="hint">${esc(t('ent.closedHint'))}</p>` : ''}
  ${acts ? `<section class="base-actions"><h3>${esc(t('ent.actions'))}</h3><div class="grid1">${acts}</div>${v.mandatory ? `<small>${esc(t('ent.mandatory'))}</small>` : ''}</section>` : ''}
  ${v.base ? '' : `<button class="ghost" data-act="rest" ${canRest ? '' : 'disabled'}>${t('game.nothingToDo')}</button>`}`;
}

function baseHtml(s) {
  const p = activePl();
  const v = entView(s, p.location);
  if (v && !v.base) return entranceHtml(s, v);
  const r = E.activeRules(s, ix());
  const trophies = E.trophyTotal(p);
  const ab = ix().characters[p.characterId].ability;
  const discount = ab.type === 'shopDiscount' ? ab.amount || 1 : 0;
  const price = (k) => Math.max(1, E.SHOP_PRICES[k] - discount);
  const shopList = [
    ['clue', t('game.buyClue')],
    ['item_common', term('item_common')],
    ['item_rare', term('item_rare')],
    ['spell', term('spell')],
    ['ally', term('ally')],
    ['key', t('game.buyKey')],
  ];
  const top = v
    ? entranceHtml(s, v).replace(/<button class="ghost" data-act="rest"[^>]*>[^<]*<\/button>/, '')
    : `${artHtml('base', 'art banner', term('base'))}<header><h3>${esc(term('base'))}</h3><span class="badge safe">${esc(t('base.safe'))}</span></header>${baseFlavorHtml(s)}`;
  const res = (k) => `<span class="base-res">${iconHtml(k)}<b>${Math.max(0, k === 'res_health' ? p.health : p.sanity)}</b><small>/${k === 'res_health' ? p.maxHealth : p.maxSanity}</small></span>`;
  // Preis als Trophäenmarke (0.35.0), damit die Knöpfe wie Kärtchen mit Preisschild aussehen.
  const cost = (n) => `<span class="price" title="${esc(`${n} ${term('trophies')}`)}">${n}</span>`;
  const ico = (k) => iconHtml(k) || `<span aria-hidden="true">${ME_ICONS[k] || ''}</span>`;
  const healBtn = (opt, res, label, n, dis) =>
    `<button class="sbtn" data-act="heal" data-option="${opt}" ${res ? `data-res="${res}"` : ''} ${dis ? 'disabled' : ''}><span class="sb-ico">${res ? ico(res) : `${ico('res_health')}${ico('res_sanity')}`}</span><span class="sb-txt">${esc(label)}</span>${n ? cost(n) : `<span class="price free">${esc(t('base.free'))}</span>`}</button>`;
  const search = [['sym_a', `−1 ${term('res_health')}/${term('res_sanity')}`], ['sym_b', `+1 ${term('res_clue')}`], ['sym_c', term('item_common')], ['sym_d', term('spell')]]
    .map(([sym, txt]) => `<span class="srow">${symIcon(sym)}<span>${esc(txt)}</span></span>`)
    .join('');
  const shopIco = { clue: ico('res_clue'), key: ico('res_key'), item_common: '🎒', item_rare: '🏺', spell: '✦', ally: '🤝' };
  const shopItems = shopList
    .map(([k, label]) => `<button class="sbtn shopbtn" data-act="shop" data-item="${k}" ${r.shopClosed || trophies < price(k) ? 'disabled' : ''}><span class="sb-ico" aria-hidden="true">${shopIco[k]}</span><span class="sb-txt">${esc(label)}</span>${cost(price(k))}</button>`)
    .join('');
  const die = term(s.diceSet.find((d) => d.role === 'standard').die);
  return `<article class="card base focus rich base-act">${top}
  <section class="base-actions station-blocks">
    <div class="station heal"><h3><span class="st-ico heal" aria-hidden="true">✚</span>${esc(term('base_heal'))} <small class="base-now">${res('res_health')} ${res('res_sanity')}</small></h3>
    <div class="grid2">
      ${healBtn('free', 'res_health', `+1 ${term('res_health')}`, 0, r.noFreeHeal)}
      ${healBtn('free', 'res_sanity', `+1 ${term('res_sanity')}`, 0, r.noFreeHeal)}
      ${healBtn('full', 'res_health', t('base.full', { res: term('res_health') }), E.HEAL_FULL_ONE, trophies < E.HEAL_FULL_ONE)}
      ${healBtn('full', 'res_sanity', t('base.full', { res: term('res_sanity') }), E.HEAL_FULL_ONE, trophies < E.HEAL_FULL_ONE)}
      ${healBtn('both', null, t('base.both'), E.HEAL_FULL_BOTH, trophies < E.HEAL_FULL_BOTH)}
    </div>${r.noFreeHeal ? `<small class="hint">${esc(t('rule.noFreeHeal'))}</small>` : ''}</div>
    <div class="station search"><h3><span class="st-ico" aria-hidden="true">⚓</span>${esc(term('base_search'))}</h3>
    <small class="hint">${esc(t('base.searchInfo', { die }))}</small><span class="stable">${search}</span>
    <button class="primary" data-act="search">${esc(t('game.search', { die }))}</button></div>
    <div class="station shop"><h3><span class="st-ico shop" aria-hidden="true">⚖</span>${esc(term('base_shop'))} <small class="base-now">${esc(t('base.youHave', { n: '' }).trim())} ${cost(trophies)}</small></h3>
    ${r.shopClosed ? `<small class="hint">${esc(t('rule.shopClosed'))}</small>` : ''}
    <div class="grid3">${shopItems}</div></div>
  </section>
  <button class="ghost" data-act="rest">${t('game.nothingToDo')}</button></article>`;
}

function dieBtn(d, src, extra = '', i = 0) {
  const selected = ui.sel.has(`${src}:${d.inst}`);
  const rolling = ui.rolled.has(d.inst) ? 'rolling' : '';
  const hinted = src === 'pool' && ui.hintDice && ui.hintDice.has(d.inst) ? 'hinted' : '';
  return `<button class="die ${selected ? 'sel' : ''} ${rolling} ${hinted} ${src} ${d.face ? '' : 'blank'}" style="--die:${dieColor(d.die)};--i:${i}" data-act="die" data-src="${src}" data-inst="${d.inst}" data-die="${esc(d.die)}" aria-pressed="${selected}" aria-label="${esc(term(d.die))}: ${esc(faceText(d.face))}" ${d.face?.sym ? `data-tip="${d.face.sym}"` : ''}>${d.face && d.face.pip ? pipFaceHtml(d.face) : faceHtml(d.face)}${extra}</button>`;
}

function attemptParts(s) {
  const at = s.turn.attempt;
  const p = activePl();
  let head;
  if (at.target === 'boss') {
    const b = ix().bosses[s.boss.id];
    const canSolve = at.rolled;
    head = `<article class="card current boss"><header><h3>${esc(b.name)}</h3><small>${esc(b.title)}</small></header>
      <ol class="tasks"><li class="task ${canSolve ? (solvableNow({ key: 'boss', conds: b.fight }) ? 'can' : 'cant') : ''}"><span class="conds">${condsHtml(b.fight)}</span>
      ${canSolve ? `<button class="small ${solvableNow({ key: 'boss', conds: b.fight }) ? 'primary' : ''}" data-act="solve" data-task="boss" ${solvableNow({ key: 'boss', conds: b.fight }) ? '' : 'disabled'}>${t('game.solve')}</button>` : ''}
      ${canSolve && !solvableNow({ key: 'boss', conds: b.fight }) ? missingHtml({ key: 'boss', conds: b.fight }) : ''}</li></ol>
      <p class="flavor">${esc(b.flavor)}</p></article>`;
  } else if (at.unlock) {
    // Kammerwurf (§30.3): ein einzelner Wurf gegen die Aufgabe auf der Rückseite.
    const slot = E.findSlot(s, at.target).slot;
    const conds = ix().adventures[slot.id].chamber.conds;
    const task = { key: 'unlock', conds };
    const can = at.rolled && solvableNow(task);
    head = `<article class="card current hidden-card"><header><h3>🗝 ${esc(locName(s, slot.uid))}</h3><small>${esc(t('chamber.unlockBtn'))}</small></header>
      <ol class="tasks"><li class="task ${at.rolled ? (can ? 'can' : 'cant') : ''}"><span class="conds">${condsHtml(conds)}</span>
      ${at.rolled ? `<button class="small ${can ? 'primary' : ''}" data-act="solve" data-task="unlock" ${can ? '' : 'disabled'}>${t('chamber.open')}</button>` : ''}
      ${at.rolled && !can ? missingHtml(task) : ''}</li></ol>
      <p class="hint">${esc(t('chamber.rollRules'))}</p></article>`;
  } else {
    head = cardHtml(E.findSlot(s, at.target).slot, { interactive: false, attempt: at });
  }
  const pool = at.dice.filter((d) => d.st === 'pool');
  const sugg = suggestionsHtml(s);
  const kept = at.kept;
  const held = s.holds.flatMap((h) => h.dice.map((d) => ({ ...d, spell: h.spellId })));
  const locked = s.diceSet.filter((d) => (s.locks[d.inst] || []).length);
  const tray = `<div class="tray">${pool.map((d, i) => dieBtn(d, 'pool', '', i)).join('')}</div>
    ${kept.length ? `<div class="tray-row"><small>${t('game.kept')}</small>${kept.map((k) => dieBtn(k, 'kept', `<em>${esc(playerLabel(player(k.pid)))}</em>`)).join('')}</div>` : ''}
    ${held.length ? `<div class="tray-row"><small>${t('game.held')}</small>${held.map((d) => dieBtn(d, 'held', `<em>${esc(ix().items[d.spell].name)}</em>`)).join('')}</div>` : ''}
    ${at.curse ? `<div class="tray-row cursed"><small>${esc(t('game.curseDie'))}</small><span class="die cursed-die" style="--die:${dieColor(at.curse.die)}" title="${esc(t('game.curseHint'))}">${at.curse.face ? faceHtml(at.curse.face) : '☾'}</span><small>${esc(t('game.curseHint'))}</small></div>` : ''}
    ${locked.length ? `<div class="tray-row locked"><small>${t('game.locked')}</small>${locked.map((d) => `<span class="die lockedd" style="--die:${dieColor(d.die)}">🔒</span>`).join('')}</div>` : ''}`;
  let controls;
  if (!at.rolled) {
    controls = `<p class="hint">${esc(at.target === 'boss' ? t('game.fightHint') : at.unlock ? t('chamber.rollHint') : t('game.hint.roll'))}</p>${sugg}<button class="primary big" data-act="roll" ${pool.length ? '' : 'disabled'}>${t('game.roll')} (${pool.length})</button>`;
  } else {
    const r = E.activeRules(s, ix());
    // Ab 0.31.4 bleibt das Panel beim Antippen der Würfel gleich hoch: der Hinweistext tauscht nur seinen Inhalt,
    // die Knöpfe stehen immer in denselben zwei Spalten, Hilfe-Knöpfe sind nach dem Wurf immer da (ggf. gesperrt).
    const ctl = at.unlock ? { main: `<button class="warn big" data-act="endUnlock">${esc(t('chamber.giveUpBtn'))}<small>${esc(t('chamber.giveUpSmall'))}</small></button>`, note: '', helpers: '' } : continueHtml(s, at, p, pool);
    const hint = ctl.note || t(at.target === 'boss' ? 'game.selectHintBoss' : at.unlock ? 'chamber.selectHint' : 'game.selectHint');
    const anySel = selectedInsts('pool').length > 0;
    controls = `<p class="hint ctl-hint" aria-live="polite">${esc(hint)}</p>
      ${sugg}
      <div class="ctl-row">${ctl.main}
      <button class="reroll" data-act="reroll" ${p.clues > 0 && !r.noClues ? '' : 'disabled'}>${esc(t(anySel ? 'game.rerollSel' : 'game.rerollAllShort'))}<small>${esc(t('game.rerollCost', { n: p.clues }))}</small></button></div>
      ${ctl.helpers}`;
  }
  return { head, dock: `<div class="dock">${tray}<div class="controls">${controls}</div></div>` };
}

/** Möglichkeiten nach einem Wurf ohne Lösung: optional einen Würfel behalten, dann weiterwürfeln. */
function keepOptions(s, at, p) {
  if (at.target === 'boss') return { focus: false, helpers: [] };
  const r = E.activeRules(s, ix());
  const ab = ix().characters[p.characterId].ability;
  const focusLimit = ab.type === 'focusExtra' ? 2 : 1;
  const focus = !r.noFocus && s.turn.focusCount < focusLimit;
  const helpers = r.noAssist ? [] : s.players.filter((h) => h.id !== p.id && !h.eliminated && h.location === p.location && !s.turn.assisters.includes(h.id));
  return { focus, helpers };
}

/**
 * Vorschläge (ab 0.11.1): Gegenstände oder Fähigkeit, die jetzt helfen. Die Engine prüft jeden Vorschlag
 * per Probelauf; ein Tipp führt ihn aus. Betroffene Würfel werden im Wurf markiert.
 */
function suggestionsHtml(s) {
  ui.suggest = E.suggestUses(s, ui.pack);
  ui.hintDice = new Set();
  if (!ui.suggest.length) return '';
  const p = activePl();
  const btns = ui.suggest.map((g, i) => {
    const a = g.action;
    if (g.reason === 'reroll') for (const inst of a.dice) ui.hintDice.add(inst);
    const def = g.source === 'item' ? ix().items[p.items.find((it) => it.uid === g.uid).id] : null;
    const name = def ? def.name : ix().characters[p.characterId].ability.name;
    const params = {};
    if (g.reason === 'reroll') params.n = (a.dice || []).length;
    if (g.reason === 'monster') {
      const m = ui.state.board.filter(Boolean).flatMap((sl) => sl.monsters).find((x) => x.uid === a.monster);
      params.monster = m ? ix().monsters[m.id].name : '';
    }
    if (g.reason === 'heal') params.res = term(g.res);
    if (g.reason === 'solve') Object.assign(params, { from: '\u0001', to: '\u0002' });
    const once = def && !def.perDay ? ` · ${t('game.suggest.once')}` : '';
    const text = esc(t('game.suggest.' + g.reason, params) + once).replace('\u0001', faceHtml(g.from)).replace('\u0002', faceHtml(g.to));
    return `<button class="suggest" data-act="suggest" data-i="${i}"><span class="bulb" aria-hidden="true">💡</span><span class="txt"><b>${esc(name)}</b><small>${text}</small></span></button>`;
  });
  return `<div class="suggestions" aria-label="${esc(t('game.suggest.title'))}">${btns.join('')}</div>`;
}

function continueHtml(s, at, p, pool) {
  const sel = selectedInsts('pool');
  const last = pool.length <= 1 || (sel.length === 1 && pool.length <= 2);
  const { focus, helpers } = keepOptions(s, at, p);
  const lose = t('game.loseOne');
  if (pool.length <= 1) return { main: `<button class="warn big" data-act="continueRoll">${esc(t('game.lastDie'))}</button>`, note: '', helpers: '' };
  const one = sel.length === 1;
  const main = one && focus
    ? `<button class="primary big" data-act="continueRoll" data-keep="self">${esc(t('game.keepRoll'))}<small>${esc(lose)}</small></button>`
    : `<button class="primary big" data-act="continueRoll" data-keep="none">${esc(t(last ? 'game.lastDie' : 'game.continueRoll'))}<small>${esc(lose)}</small></button>`;
  let note = '';
  if (sel.length > 1 && (focus || helpers.length)) note = t('game.keepOnlyOne');
  else if (one && focus) note = t('game.keepDeselect');
  else if (one && helpers.length) note = t('game.keepHelperOnly');
  else if (one) note = t('game.keepNotAllowed');
  const helpRow = helpers.length
    ? `<div class="ctl-row helpers">${helpers.map((h) => `<button data-act="continueRoll" data-keep="${h.id}" ${one ? '' : 'disabled'}>${esc(t('game.helpRoll', { name: playerLabel(h) }))}<small>${esc(lose)}</small></button>`).join('')}</div>`
    : '';
  return { main, note, helpers: helpRow };
}

function itemsHtml(s) {
  const p = activePl();
  const c = ix().characters[p.characterId];
  const ab = c.ability;
  const active = ['rerollDice', 'freeReroll', 'changeFace', 'healStart', 'extraDie'].includes(ab.type);
  const used = (ab.per === 'day' && p.perDay.ability) || (ab.per === 'roll' && s.turn.attempt && s.turn.attempt.perRoll.ability);
  const abil = `<div class="item ability"><b>${esc(ab.name)}</b><small>${esc(ab.text)}</small>
    ${active ? `<button class="small" data-act="ability" ${used ? 'disabled' : ''}>${used ? t('game.usedToday') : t('game.use')}</button>` : `<small>${t('game.passive')}</small>`}</div>`;
  const items = p.items
    .map((it) => {
      const def = ix().items[it.id];
      const usedToday = def.perDay && p.perDay[it.uid];
      return `<div class="item ${def.deck}"><b>${artHtml(def.id, 'art avatar')}${esc(def.name)}</b> <small class="deck">${esc(term(def.deck))}</small>
        <small>${esc(itemUseText(def))}</small>
        ${def.use ? `<button class="small" data-act="useItem" data-uid="${it.uid}" ${usedToday ? 'disabled' : ''}>${usedToday ? t('game.usedToday') : t('game.use')}</button>` : ''}</div>`;
    })
    .join('');
  let picker = '';
  if (ui.mode && ui.mode.kind === 'target') {
    picker = `<div class="picker"><p>${t('game.chooseTarget')}</p>${s.players
      .filter((q) => !q.eliminated)
      .map((q) => `<button data-act="pickTarget" data-pid="${q.id}">${esc(playerLabel(q))}</button>`)
      .join('')}<button class="ghost" data-act="cancelMode">${t('game.cancel')}</button></div>`;
  }
  if (ui.mode && ui.mode.kind === 'monster') {
    const mons = s.board.filter(Boolean).flatMap((sl) => sl.monsters.filter((m) => !m.defeated && !ix().monsters[m.id].contract).map((m) => ({ m, sl })));
    picker = `<div class="picker"><p>${esc(t('game.chooseMonster'))}</p>${mons
      .map(({ m, sl }) => `<button data-act="pickMonster" data-uid="${m.uid}">${esc(ix().monsters[m.id].name)} <small>${esc(ix().adventures[sl.id].name)}</small></button>`)
      .join('')}<button class="ghost" data-act="cancelMode">${t('game.cancel')}</button></div>`;
  }
  return `<section class="items"><h3>${t('game.items')}</h3>${picker}${abil}${items}</section>`;
}

/** Verlauf im Rucksack-Blatt: nach Zügen gegliedert, neuester Zug oben, Folgen als Marken. */
function logHtml(s) {
  const turns = turnsOf(s.log);
  const shown = turns.slice(ui.showLog ? -15 : -3).reverse();
  const head = (tu, i) => {
    if (tu.t === null) return t('log.earlier');
    const p = s.players.find((x) => x.id === tu.by);
    const who = p ? playerLabel(p) : '';
    const now = i === 0 && tu.t === s.turn.number;
    return [now ? t('log.thisTurn') : tu.r ? t('game.round', { n: tu.r }) : '', who].filter(Boolean).join(' · ');
  };
  return `<section class="log"><h3>${t('game.log')}</h3>${shown
    .map((tu, i) => `<div class="lturn"><h4>${esc(head(tu, i))}</h4>${sectionsHtml(tu.entries, { compact: true })}</div>`)
    .join('')}
    ${turns.length > 3 ? `<button class="ghost small" data-act="toggleLog">${t(ui.showLog ? 'log.less' : 'log.more')} ${ui.showLog ? '▴' : '▾'}</button>` : ''}</section>`;
}

function logText(e) {
  const s = ui.state;
  const name = (pid) => {
    const p = s.players.find((x) => x.id === pid);
    return p ? playerLabel(p) : '';
  };
  const params = {
    ...e,
    pid: name(e.pid),
    helper: name(e.helper),
    victim: name(e.victim),
    boss: e.boss ? ix().bosses[e.boss]?.name : '',
    event: e.event ? ix().events[e.event]?.name : '',
    event_t: term('event'),
    phobia_t: term('phobia'),
    epitaph_t: term('epitaph'),
    battle_t: term('battle'),
    adventure: e.adventure ? ix().adventures[e.adventure]?.name : '',
    to: E.isEntranceLoc(e.to) ? locName(s, e.to) : e.to ? ix().adventures[e.to]?.name : '',
    entrance: e.entrance ? ix().entrances[e.entrance]?.name : '',
    track: e.track ? ix().tracks[e.track]?.name : '',
    monster: e.monster ? ix().monsters[e.monster]?.name : '',
    item: e.item ? ix().items[e.item]?.name || term(e.item) : '',
    die: e.die ? term(e.die) : '',
    res: e.res ? (e.res === 'choice' ? t('eff.choice') : term(e.res)) : '',
    faces: e.faces ? e.faces.map(faceText).join(', ') : '',
    face: e.face ? faceText(e.face) : '',
    sym: e.sym ? term(e.sym) : '',
    phobia: e.phobia ? ix().phobias[e.phobia]?.name : '',
    epitaph: e.epitaph ? ix().epitaphs[e.epitaph]?.name : '',
    battle: e.battle ? ix().battles[e.battle]?.name : '',
    encounter: e.encounter ? ix().encounters[e.encounter]?.name : '',
    encounter_t: term('encounter'),
    group: e.group ? ix().groups[e.group]?.name : '',
    portal: e.portal ? ix().adventures[e.portal]?.name : '',
    storm: e.storm ? ix().storms[e.storm]?.name : '',
    fragment: e.fragment ? ix().fragments[e.fragment]?.name : '',
    space: e.space ? ix().expeditions[e.space]?.name : '',
    exhibit: ix().exhibit ? ix().exhibit.name : '',
    fragment_t: term('fragment'),
    storm_t: term('storm'),
    supply_t: term('supply'),
  };
  let key = e.choose && (e.key === 'monsterSpawned' || e.key === 'newCharacter') ? e.key + 'Choose' : e.key;
  if (e.key === 'clockTick') key = e.pos === 0 ? 'clockTickMidnight' : e.toMidnight === 1 ? 'clockTickLast' : 'clockTick';
  if (e.key === 'unlockRoll') key = e.ok ? 'unlockOk' : 'unlockFail';
  if (e.key === 'bought') params.item = { key: term('res_key'), clue: term('res_clue') }[e.item] || term(e.item);
  return t(`log.${key}`, params);
}

// ---------------------------------------------------------------- Rückmeldungen

// Schwere: bestimmt Farbe und Symbol.
const NEWS_KIND = {
  devoured: 'bad', eliminated: 'bad', awakened: 'bad', doomSpace: 'bad', bossAttack: 'bad', monsterSpawned: 'bad', terror: 'bad', doom: 'bad',
  adventureFailed: 'bad', adventureDrawn: 'bad', cursed: 'bad', blessingLost: 'bad', curseDevours: 'bad', curseMatched: 'bad', phobiaDrawn: 'bad', phobiaTrigger: 'bad', epitaph: 'bad', battleCard: 'bad', lose: 'bad', loseMax: 'bad', itemLost: 'bad', keyLost: 'bad', lossChosen: 'bad', dieLocked: 'bad', portalOpened: 'bad', monsterPlaced: 'bad', gateOpened: 'bad', gatesExhausted: 'bad', sealsBroken: 'bad', extraMidnight: 'bad', stormsPlaced: 'bad', storm: 'bad', stormDoom: 'bad', supplyLost: 'bad', poolThreshold: 'bad', monsterRespawns: 'bad', fragmentLost: 'bad', amuletActive: 'bad', specialsExhausted: 'bad', expeditionRemoved: 'bad',
  adventureWon: 'good', adventurePlaced: 'good', stageChanged: 'good', blessed: 'good', curseLifted: 'good', monsterDefeated: 'good', monsterBanished: 'good', monsterReturned: 'good', skipClock: 'good', keyGained: 'good', gain: 'good', healFull: 'good',
  itemGained: 'good', doomRemoved: 'good', characterChosen: 'good', fameShare: 'good', stole: 'good', looted: 'good', bossHit: 'good', newCharacter: 'good', dieUnlocked: 'good', won: 'good', gateSealed: 'good', stormsRemoved: 'good', stormCalm: 'good', contractTaken: 'good', contractDone: 'good', fragmentGained: 'good', expeditionPlaced: 'good', chamberOpened: 'good', supplyGained: 'good', joinedGroup: 'good', groupTask: 'good', groupReward: 'good',
};
const NEWS_ICON = { bad: '⚠', good: '✦', neutral: '•' };
const HEAD_ICON = { adventureDrawn: '🂠', adventureWon: '✓', monsterDefeated: '✓', bossHit: '✓', adventureFailed: '✗', terror: '⚠', bossAttack: '⚠', awakened: '☠', doomSpace: '✶', phobiaDrawn: '😱', epitaph: '✝', battleCard: '⚔', event: '✉', encounter: '❖', gateOpened: '⛩', storm: '🌨', stormDoom: '🌨', searched: '🔎', stole: '✋' };

/** Text eines Eintrags; bei verlorenen Figuren der Name der verlorenen, nicht der neuen Figur. */
function newsText(e) {
  if (e.key === 'devoured' && e.character) return t('log.devoured', { pid: ix().characters[e.character]?.name || '' });
  return logText(e);
}

/** Zusatzzeile mit Details, z. B. Stimmungstext eines Ereignisses. */
function newsDetail(e) {
  if (e.key === 'event') {
    // Sofort- und Dauer-Teil stehen als beschriftete Marken darunter (eventPartsHtml), hier nur der Stimmungstext.
    const ev = ix().events[e.event];
    return [ev.flavor].filter(Boolean);
  }
  if (e.key === 'searched') return [t('game.searchTable')];
  if (e.key === 'phobiaDrawn') {
    const ph = ix().phobias[e.phobia];
    return ph ? [ph.flavor, phobiaText(ph), t('phobia.rule')] : [];
  }
  if (e.key === 'epitaph') {
    const ep = ix().epitaphs[e.epitaph];
    return ep ? [ep.flavor, effectsText(ep.effects)] : [];
  }
  if (e.key === 'battleCard') {
    const card = ix().battles[e.battle];
    return card ? [card.flavor, battleText(card)] : [];
  }
  if (e.key === 'monsterSpawned' || e.key === 'monsterPlaced') {
    const where = !e.choose && 'slot' in e && ix().adventures[e.adventure] ? slotText(ix().adventures[e.adventure], e.slot) : '';
    return [where && t('mon.where', { where }), e.key === 'monsterSpawned' && ix().monsters[e.monster]?.flavor].filter(Boolean);
  }
  if (e.key === 'awakened') return [t('game.fightHint')];
  return [];
}

/** Ein einzelner Eintrag als Textzeile (mit Würfel beim Suchen und Details bei großen Meldungen). */
function entryRowHtml(e, compact) {
  if (e.key === 'flavor') return `<div class="nrow flavor ${esc(e.kind || '')}"><span class="ntext">${esc(e.text)}</span></div>`;
  const kind = NEWS_KIND[e.key] || 'neutral';
  const detail = !compact && NEWS_BIG.has(e.key) ? newsDetail(e) : [];
  const die = e.key === 'searched' && e.face ? `<span class="die news-die" style="--die:${dieColor(ui.state.diceSet.find((x) => x.role === 'standard').die)}">${faceHtml(e.face)}</span>` : '';
  return `<div class="nrow txt ${kind}"><span class="ico" aria-hidden="true">${NEWS_ICON[kind]}</span><span class="ntext">${esc(newsText(e))}${die}${detail.map((d) => `<small>${esc(d)}</small>`).join('')}</span></div>`;
}

/** Zeilen eines Abschnitts: Figur mit ihren Marken, Leisten mit neuem Stand, sonst Text. */
function rowsHtml(rows, compact) {
  const s = ui.state;
  return rows
    .map((r) => {
      if (r.kind === 'player') {
        const p = s.players.find((x) => x.id === r.pid);
        return `<div class="nrow who"><b>${esc(p ? playerLabel(p) : '')}</b><span class="chips">${r.fx.map((f) => effectChip(f)).join('')}</span></div>`;
      }
      if (r.kind === 'board') {
        const max = { keys: s.boss.keysNeeded, doom: s.boss.doomMax };
        return `<div class="nrow board"><span class="chips">${r.items.map((b) => `${effectChip(b.fx)}<small class="now">→ ${b.now}/${max[b.track]}</small>`).join('')}</span></div>`;
      }
      if (['itemGained', 'itemLost'].includes(r.e.key) && r.e.item) {
        const p = s.players.find((x) => x.id === r.e.pid);
        const good = r.e.key === 'itemGained';
        const name = ix().items[r.e.item]?.name || term(r.e.item);
        return `<div class="nrow who"><b>${esc(p ? playerLabel(p) : '')}</b><span class="chip ${good ? 'good' : 'bad'}" title="${esc(newsText(r.e))}"><span class="fx-ico" aria-hidden="true">🎒</span><b class="fx-n">${good ? '+' : '−'}</b><span class="fx-name">${esc(name)}</span></span></div>`;
      }
      return entryRowHtml(r.e, compact);
    })
    .join('');
}

/** Kopfzeile eines Abschnitts: was geschah (Abenteuer, Mitternacht, Ereignis …). */
function sectionHeadHtml(e, tone, compact, hasRows = false) {
  if (e.key === 'clockTick') return `<div class="nhead clock"><span class="ico" aria-hidden="true">${iconHtml('clock') || '🕛'}</span><span class="ntext">${esc(logText(e))}</span></div>`;
  if (e.key === 'midnight') return `<div class="nhead midnight"><span class="ico" aria-hidden="true">${iconHtml('clock') || '🔔'}</span><span>${esc(term('midnight'))}</span></div>`;
  const ico = HEAD_ICON[e.key] || NEWS_ICON[NEWS_KIND[e.key] || 'neutral'];
  const detail = compact ? [] : newsDetail(e);
  // Ereignis: Sofort-Teil (falls keine Zeilen je Figur folgen) und Dauer-Teil als beschriftete Marken.
  const parts = !compact && !hasRows && e.key === 'event' && ix().events[e.event] ? eventPartsHtml(ix().events[e.event]) : '';
  return `<div class="nhead"><span class="ico" aria-hidden="true">${ico}</span><span class="ntext">${esc(newsText(e))}${detail.map((d) => `<small>${esc(d)}</small>`).join('')}${parts}</span></div>`;
}

/** Einträge als Abschnitte: Ursache oben, Folgen darunter, Ressourcen als Marken. */
function sectionsHtml(entries, { compact = false } = {}) {
  const secs = sectionize(entries.filter((e) => compact || !NEWS_SKIP.has(e.key)));
  return `<ul class="news ${compact ? 'compact' : ''}">${secs
    .map((sec) => {
      const head = sec.head ? sectionHeadHtml(sec.head, sec.tone, compact, sec.rows.length > 0) : '';
      let rows = rowsHtml(sec.rows, compact);
      // Beim Ereignis sind die Zeilen je Figur der Sofort-Teil (0.35.0).
      if (rows && !compact && sec.head && sec.head.key === 'event' && ix().events[sec.head.event])
        rows = `<div class="nrow evlbl-row"><span class="evlbl"><span aria-hidden="true">⚡</span>${esc(t('ev.now'))}</span></div>${rows}${eventPartsHtml(ix().events[sec.head.event], { now: false })}`;
      return `<li class="nsec ${sec.tone} ${head ? '' : 'nohead'}">${head}${rows ? `<div class="nrows">${rows}</div>` : ''}</li>`;
    })
    .join('')}</ul>`;
}

/** Kleine Meldung ohne Fenster (z. B. Fähigkeit benutzt): verschwindet nach ein paar Sekunden von selbst. */
const TOAST_MS = 4500;
function toastNewsHtml() {
  const tn = ui.toast;
  if (!tn) return '';
  const age = Date.now() - tn.at;
  if (age >= TOAST_MS) {
    ui.toast = null;
    return '';
  }
  return `<div class="newsstrip" role="status" data-act="toastOk" style="animation-delay:-${age}ms">${sectionsHtml(tn.entries)}</div>`;
}

/** Fenster nach einem Versuch: Geschafft/Gescheitert groß, darunter Belohnung bzw. Strafe als Marken. */
function outcomeHtml(entries) {
  const shown = entries.filter((e) => !NEWS_SKIP.has(e.key));
  const i = shown.findLastIndex((e) => OUTCOME.has(e.key));
  const head = shown[i];
  const good = head.key !== 'adventureFailed';
  const pre = shown.slice(0, i);
  const rows = rowsHtml(rowsOf(shown.slice(i + 1)), false);
  return `<div class="overlay outcome-overlay ${good ? 'good' : 'bad'}"><div class="dialog outcome" role="dialog" aria-label="${esc(t(good ? 'fx.success' : 'fx.failure'))}">
    <div class="stamp" aria-hidden="true">${good ? '✓' : '✗'}</div>
    <h2>${t(good ? 'fx.success' : 'fx.failure')}</h2>
    <p class="what">${esc(newsText(head))}</p>
    ${pre.length ? sectionsHtml(pre) : ''}
    <h3 class="fx-title">${t(good ? 'game.reward' : 'game.penalty')}</h3>
    <div class="nrows reward">${rows || `<span class="chip none">${esc(t('eff.none'))}</span>`}</div>
    <button class="primary big" data-act="newsOk">${t('game.continue')}</button></div></div>`;
}

function overlayHtml(s) {
  if (ui.dice) return diceEntryHtml();
  if (ui.mode && ui.mode.kind === 'confirmGiveUp' && s.turn.attempt) {
    const at = s.turn.attempt;
    let what;
    if (at.target === 'boss') what = t('game.giveUpBoss');
    else if (at.unlock) what = t('chamber.giveUpText');
    else {
      const card = ix().adventures[E.findSlot(s, at.target).slot.id];
      what = t('game.giveUpPenalty', { name: card.name, penalty: effectsText(card.penalty) });
    }
    return `<div class="overlay"><div class="dialog"><h2>${t('game.giveUpTitle')}</h2><p>${esc(what)}</p>
      <div class="row"><button class="primary" data-act="cancelMode">${t('game.giveUpNo')}</button><button class="warn" data-act="giveUp">${t('game.giveUpYes')}</button></div></div></div>`;
  }
  const step = !s.result && ui.queue[0];
  if (step && step.kind === 'news') {
    if (step.mode === 'outcome') return outcomeHtml(step.entries);
    if (step.mode === 'intro') {
      const b = ix().bosses[s.boss.id];
      return `<div class="overlay news-overlay intro-overlay"><div class="dialog intro">${artHtml(b.id, 'art wide', b.name)}<h2>${esc(t('game.introTitle', { boss: b.name }))}</h2>
        <div class="intro-text">${step.entries.map((e) => `<p class="flavor-text">${esc(e.text)}</p>`).join('')}</div>
        <button class="primary big" data-act="newsOk">${t('game.introGo')}</button></div></div>`;
    }
    return `<div class="overlay news-overlay"><div class="dialog"><h2>${t('game.whatHappened')}</h2>${sectionsHtml(step.entries)}
      <button class="primary big" data-act="newsOk">${t('game.continue')}</button></div></div>`;
  }
  // Während die Uhr groß eingeblendet wird, wartet alles Weitere.
  if (step && step.kind === 'clock') return '<div class="overlay clock-wait" aria-hidden="true"></div>';
  // Nach dem Fortsetzen zuerst das Gerät übergeben, sonst zuerst die offene Entscheidung des bisherigen Spielers.
  const choice = E.pendingChoice(s, ui.pack);
  if (choice && ui.handoff !== 'resume') return choiceHtml(s, choice);
  if (ui.handoff) {
    const p = activePl();
    return `<div class="overlay"><div class="dialog"><p>${t('game.passDevice')}</p><h2>${esc(playerLabel(p))}</h2>
      <p class="clockline ${turnsToMidnight(s) === 1 ? 'soon' : ''}">${esc(t('game.round', { n: s.round }))} · ${esc(clockLine(s))}</p>
      <button class="primary big" data-act="ready">${t('game.ready')}</button></div></div>`;
  }
  return '';
}

/** Text zur Art eines Monsterplatzes (§11). */
function slotText(card, i) {
  if (i === null || i === undefined) return t('slot.attached');
  const def = card.monsterSlots[i];
  if (def.type === 'replace') return t('slot.replace', { n: def.task + 1 });
  if (def.type === 'partial') return t('slot.partial', { n: def.task + 1 });
  return t('slot.extra');
}

/** Vorschau eines Monsterplatzes: Kartenaufgaben, die betroffene durchgestrichen mit dem Monster daneben. */
function placementPreview(s, slot, card, preview, muid, i) {
  const def = i === null || i === undefined ? null : card.monsterSlots[i];
  const mon = preview.monsters.find((m) => m.uid === muid);
  const montask = ix().monsters[mon.id].task;
  return E.tasksOf(s, ui.pack, preview)
    .map((tk) => {
      if (tk.monster !== muid) return `<span class="ptask">${condsHtml(tk.conds)}</span>`;
      if (def && def.type !== 'extra') {
        const orig = card.tasks[def.task].conds;
        const gone = def.type === 'partial' ? orig.filter((_, ci) => def.covers.includes(ci)) : orig;
        const kept = def.type === 'partial' ? orig.filter((_, ci) => !def.covers.includes(ci)) : [];
        return `<span class="ptask mon">${kept.length ? condsHtml(kept) : ''}<s>${condsHtml(gone)}</s><i class="sep">→</i>${condsHtml(montask)}</span>`;
      }
      return `<span class="ptask mon"><i class="sep">+</i>${condsHtml(montask)}</span>`;
    })
    .join('');
}

/** Auswahl aus mehreren Möglichkeiten (Erweiterungsbausteine, 0.14.0): Effekte, Figur, Monster oder Gegenstand. */
function pickHtml(s, c) {
  const p = c.pid ? player(c.pid) : null;
  const name = p ? playerLabel(p) : '';
  const btn = (k, body) => `<button class="choice" data-act="pick" data-i="${k}">${body}${k === 0 ? `<span class="badge">${esc(t('choice.lossSuggested'))}</span>` : ''}</button>`;
  let title = t('choice.pickTitle', { name });
  let head = '';
  let opts = '';
  if (c.kind === 'player') {
    title = t('choice.pickPlayer', { text: effectText({ ...c.effect, target: undefined }) });
    opts = c.options
      .map((o, k) => {
        const q = player(o.target);
        return btn(k, `<b>${esc(playerLabel(q))}</b><small>${esc(term('res_health'))} ${q.health}/${q.maxHealth} · ${esc(term('res_sanity'))} ${q.sanity}/${q.maxSanity}</small>`);
      })
      .join('');
  } else if (c.kind === 'monster') {
    title = t('choice.pickMonster');
    opts = c.options
      .map((o, k) => {
        const f = s.board.filter(Boolean).find((sl) => sl.monsters.some((m) => m.uid === o.muid));
        const m = f.monsters.find((x) => x.uid === o.muid);
        const mon = ix().monsters[m.id];
        return btn(k, `<b>${artHtml(mon.id, 'art avatar', mon.name)}${esc(mon.name)}</b><small>${esc(ix().adventures[f.id].name)}</small><span class="conds">${condsHtml(mon.task)}</span>`);
      })
      .join('');
  } else if (c.kind === 'gate') {
    // Tor öffnen (§27.1): Die Spieler wählen das Abenteuer, das das Tor sperrt.
    title = t('choice.pickGate');
    opts = c.options
      .map((o, k) => {
        const f = E.findSlot(s, o.slot);
        return btn(k, `<b>${esc(f ? locName(s, o.slot) : '')}</b>`);
      })
      .join('');
  } else if (c.kind === 'item') {
    title = t('choice.pickItem', { name });
    opts = c.options
      .map((o, k) => {
        const inst = p.items.find((i) => i.uid === o.uid);
        const def = ix().items[inst.id];
        return btn(k, `<b>${esc(def.name)}</b><small>${esc(itemUseText(def))}</small>`);
      })
      .join('');
  } else {
    if (c.kind === 'event' && c.event) {
      const ev = ix().events[c.event];
      title = `${term('event')}: ${ev.name}`;
      head = `${artHtml(ev.id, 'art wide', ev.name)}<p class="flavor">${esc(ev.flavor)}</p>`;
    }
    if (c.kind === 'ransom' && c.monster) {
      title = t('ransom.title', { monster: ix().monsters[c.monster].name });
      head = `<p class="hint">${esc(t('ransom.hint'))}</p>`;
    }
    if (c.kind === 'encounter' && c.encounter) {
      const en = ix().encounters[c.encounter];
      title = `${term('encounter')}: ${en.name}`;
      head = en.flavor ? `<p class="flavor">${esc(en.flavor)}</p>` : '';
    }
    opts = c.options.map((o, k) => btn(k, `<span class="chips">${effectChips(o.effects)}</span><small>${esc(effectsText(o.effects))}</small>`)).join('');
  }
  return `<div class="overlay choice-overlay"><div class="dialog"><h2>${esc(title)}</h2>${head}
    <p class="hint">${esc(t('choice.pickHint', { name }))}</p><div class="choices">${opts}</div></div></div>`;
}

/** Offene Entscheidung: Monsterplatz oder Ersatzfigur. */
function choiceHtml(s, c) {
  if (c.type === 'pick') return pickHtml(s, c);
  if (c.type === 'loss') {
    const p = player(c.pid);
    const name = playerLabel(p);
    const opts = c.options
      .map((res) => {
        const key = res === 'res_health' ? 'Health' : 'Sanity';
        // Vorschau: Wert nach dem Verlust, falls diese Ressource gewählt wird (die vorläufige ist schon abgezogen).
        const v = p[key.toLowerCase()];
        const m = p['max' + key];
        const now = res === c.res ? { v, m } : c.max ? { v: Math.min(v, m - c.amount), m: m - c.amount } : { v: v - c.amount, m };
        const dies = now.v <= 0;
        return `<button class="choice ${dies ? 'warn' : ''}" data-act="chooseLoss" data-res="${res}">
          <b>${esc(term(res))}</b><small>${esc(t(c.max ? 'choice.lossMaxAfter' : 'choice.lossAfter', { v: now.v, m: now.m }))}</small>
          ${dies ? `<small>${esc(t('choice.lossDies'))}</small>` : ''}
          ${res === c.res ? `<span class="badge">${esc(t('choice.lossSuggested'))}</span>` : ''}</button>`;
      })
      .join('');
    return `<div class="overlay choice-overlay"><div class="dialog"><h2>${esc(t(c.max ? 'choice.lossMaxTitle' : 'choice.lossTitle', { name, n: c.amount }))}</h2>
      <p class="hint">${esc(t('choice.lossHint'))}</p><div class="choices">${opts}</div></div></div>`;
  }
  if (c.type === 'placeStorm') {
    const max = E.stormLimit(s, ix());
    const opts = c.options
      .map((uid) => {
        const slot = E.findSlot(s, uid).slot;
        const n = (slot.storms || []).length - (uid === c.current ? 1 : 0);
        const here = s.players.filter((p) => p.location === uid).map(playerLabel);
        return `<button class="choice" data-act="placeStorm" data-slot="${uid}">
          <b>${esc(locName(s, uid))}</b>
          <small>${esc(t('storm.count', { n, max }))}${here.length ? ` · ${esc(t('game.here'))}: ${esc(here.join(', '))}` : ''}</small>
          ${uid === c.current ? `<span class="badge">${esc(t('storm.suggested'))}</span>` : ''}</button>`;
      })
      .join('');
    return `<div class="overlay choice-overlay"><div class="dialog"><h2>${esc(t('storm.placeTitle'))}</h2>
      <p class="hint">${esc(t('storm.placeHint', { max }))}</p><div class="choices">${opts}</div></div></div>`;
  }
  if (c.type === 'placeMonster') {
    const mon = ix().monsters[c.monster];
    const opts = c.options
      .map((o) => {
        const slot = E.findSlot(s, o.slot).slot;
        const card = ix().adventures[slot.id];
        const here = s.players.filter((p) => p.location === slot.uid).map(playerLabel);
        // Vorschau: Aufgaben dieses Abenteuers, wenn das Monster hierhin kommt.
        const preview = { ...slot, monsters: [...slot.monsters.filter((m) => m.uid !== c.muid), { uid: c.muid, id: c.monster, slot: o.i, defeated: false }] };
        const suggested = c.current.slot === o.slot && (c.current.i ?? null) === (o.i ?? null);
        return `<button class="choice" data-act="placeMonster" data-slot="${o.slot}" data-i="${o.i ?? ''}">
          <b>${esc(card.name)} <span class="trophy">${card.trophy}</span></b>
          <small><b class="where">${esc(slotText(card, o.i))}</b>${here.length ? ` · ${esc(t('game.here'))}: ${esc(here.join(', '))}` : ''}</small>
          <span class="conds">${placementPreview(s, slot, card, preview, c.muid, o.i)}</span>
          ${suggested ? `<span class="badge">${esc(t('game.suggested'))}</span>` : ''}</button>`;
      })
      .join('');
    return `<div class="overlay choice-overlay"><div class="dialog"><h2>${esc(t('choice.placeTitle', { monster: mon.name }))}</h2>
      <div class="monster">${artHtml(mon.id, 'art avatar', mon.name)}<b>${esc(mon.name)}</b> ${condsHtml(mon.task)} <small>${mon.trophy} ${esc(term('trophies'))}</small>${mon.lock ? `<small>${t('game.locks')}: ${esc(term(mon.lock))}</small>` : ''}</div>
      ${mon.flavor ? `<p class="flavor">${esc(mon.flavor)}</p>` : ''}
      <p class="hint">${esc(t('choice.placeHint'))}</p><div class="choices">${opts}</div></div></div>`;
  }
  const p = player(c.pid);
  const opts = c.options
    .map((cid, k) => {
      const ch = ix().characters[cid];
      return `<button class="choice" data-act="chooseChar" data-id="${esc(cid)}">
        <b>${artHtml(cid, 'art avatar', ch.name)}${esc(ch.name)}</b><small>${esc(ch.title || '')}</small>
        <small>${esc(term('res_health'))} ${ch.health} · ${esc(term('res_sanity'))} ${ch.sanity}</small>
        <small><b>${esc(ch.ability.name)}:</b> ${esc(ch.ability.text)}</small>
        ${k === 0 ? `<span class="badge">${esc(t('game.suggested'))}</span>` : ''}</button>`;
    })
    .join('');
  return `<div class="overlay choice-overlay"><div class="dialog"><h2>${esc(t('choice.charTitle', { name: p.name || t('choice.playerN', { n: s.players.indexOf(p) + 1 }) }))}</h2>
    <p class="hint">${esc(t('choice.charHint'))}</p><div class="choices">${opts}</div></div></div>`;
}

/** Spielmenü (☰). */
/** Was in dieser Partie zusätzlich gilt: gewählte Bausteine und Mechaniken mit Erklärung (Spielhilfe). */
function rulesSheetHtml(s) {
  if (!ui.rulesInfo) return '';
  const o = s.options || {};
  const info = blockInfoHtml({ entrances: o.entrances || [], tracks: o.tracks || [], deck: o.deck, hidden: o.hidden, mech: o.mech || {} }, true);
  const opts = ['placeMonsters', 'chooseCharacter', 'chooseLoss', 'placeStorms', 'mean', 'tableDice', 'expertEvents', 'phobias', 'epitaphs', 'epicBattle', 'exhibit'].filter((k) => o[k]);
  return `<div class="overlay rules-overlay" data-act="closeRules"><div class="dialog rules-sheet" role="dialog" aria-label="${esc(t('info.title'))}">
    <h2>${esc(t('info.title'))}</h2>
    ${info || `<p class="hint">${esc(t('info.baseGame'))}</p>`}
    ${opts.length ? `<h3>${esc(t('setup.options'))}</h3><ul class="blockinfo">${opts.map((k) => `<li><b>${esc(t('opt.' + k))}</b><span>${esc(t('opt.' + k + '.text'))}</span></li>`).join('')}</ul>` : ''}
    <button class="primary" data-act="closeRules">${t('game.continue')}</button></div></div>`;
}

function currentSaveName() {
  if (!ui.state) return '';
  return displayName({ name: ui.slotName, startedAt: ui.slotStarted }, ix().bosses[ui.state.boss.id]?.name || '');
}

function menuHtml() {
  if (!ui.menu || ui.screen !== 'game') return '';
  return `<div class="overlay menu-overlay" data-act="closeMenu"><div class="dialog menu">
    <h2>${t('game.menu')}</h2>
    <button class="primary" data-act="closeMenu">${t('menu.resume')}</button>
    <button data-act="openRules">${esc(t('info.title'))}</button>
    <button data-act="showTutorial">${t('menu.tutorial')}</button>
    <button data-act="showStats">${t('menu.stats')}</button>
    <label class="save-name"><small>${esc(t('saves.name'))}</small><input type="text" maxlength="60" value="${esc(currentSaveName())}" data-change="renameCurrent" aria-label="${esc(t('saves.name'))}"></label>
    ${soundTestHtml('')}${hapticsToggleHtml('')}${lookToggleHtml('')}
    <button data-act="quit">${t('menu.toMain')}</button>
    <small>${esc(t('menu.toMainHint'))}</small></div></div>`;
}

/** Kurzanleitung als Folge kleiner Seiten. */
function tutorialHtml() {
  if (ui.tutorial === null) return '';
  const i = ui.tutorial;
  const step = TUTORIAL_STEPS[i];
  const last = i === TUTORIAL_STEPS.length - 1;
  const dots = TUTORIAL_STEPS.map((_, k) => `<i class="${k === i ? 'now' : ''}"></i>`).join('');
  return `<div class="overlay tutorial-overlay"><div class="dialog tutorial" role="dialog" aria-label="${esc(t('tut.title'))}">
    <small>${esc(t('tut.title'))} · ${esc(t('tut.step', { n: i + 1, total: TUTORIAL_STEPS.length }))}</small>
    <div class="tut-icon" aria-hidden="true">${step.icon}</div>
    <h2>${esc(t('tut.' + step.key + '.title'))}</h2>
    <p>${esc(t('tut.' + step.key + '.text'))}</p>
    <div class="tut-dots" aria-hidden="true">${dots}</div>
    <div class="row">${i > 0 ? `<button data-act="tutPrev">${t('tut.prev')}</button>` : `<button class="ghost" data-act="tutClose">${t('tut.skip')}</button>`}
    <button class="primary" data-act="${last ? 'tutClose' : 'tutNext'}">${t(last ? 'tut.done' : 'tut.next')}</button></div>
  </div></div>`;
}

// ---------------------------------------------------------------- Statistik

function renderStats() {
  const list = loadHistory();
  const st = summarize(list);
  const tile = (label, value) => `<div><small>${esc(label)}</small><b>${value}</b></div>`;
  const bar = (wins, games) => `<span class="mbar win"><span style="width:${games ? Math.round((wins / games) * 100) : 0}%"></span></span>`;
  const body = !st.games
    ? `<p class="hint">${esc(t('stats.empty'))}</p>`
    : `<section class="end-stats">
        ${tile(t('stats.games'), st.games)}${tile(t('stats.rate'), `${st.rate}%`)}
        ${tile(t('stats.wins'), st.wins)}${tile(t('stats.losses'), st.losses)}
        ${tile(t('stats.avgRounds'), String(st.avgRounds).replace('.', ','))}${tile(t('stats.fastest'), st.fastestWin ? esc(t('stats.fastestValue', { n: st.fastestWin.rounds })) : '–')}
        ${tile(t('stats.streak'), st.streak)}${tile(t('stats.bestStreak'), st.bestStreak)}
      </section>
      <section><h3>${t('stats.byBoss')}</h3><ul class="stat-rows">${st.byBoss
        .map((g) => `<li><span><b>${esc(g.bossName)}</b><small>${esc(g.packName)}</small></span><small>${esc(t('stats.row', g))}</small>${bar(g.wins, g.games)}</li>`)
        .join('')}</ul></section>
      <section><h3>${t('stats.byCharacter')}</h3><ul class="stat-rows">${st.byCharacter
        .slice(0, 12)
        .map((g) => `<li><span><b>${esc(g.name)}</b></span><small>${esc(t('stats.row', g))}</small>${bar(g.wins, g.games)}</li>`)
        .join('')}</ul></section>
      <section><h3>${t('stats.totals')}</h3><div class="end-stats">${tile(t('stats.adventures'), st.adventures)}${tile(t('stats.monsters'), st.monsters)}${tile(t('stats.lost'), st.lost)}${tile(t('stats.undos'), st.undos)}</div></section>
      <section><h3>${t('stats.recent')}</h3><ul class="stat-rows recent">${st.recent
        .map(
          (r) => `<li class="${r.result}"><span><b>${r.result === 'won' ? '✦' : '☠'} ${esc(r.bossName)}</b><small>${esc(new Date(r.date).toLocaleDateString('de-DE'))} · ${esc(r.packName)}</small></span>
          <small>${esc(t('game.round', { n: r.rounds }))} · ${esc(r.players.map((p) => figureLabel(p.character, p.name)).join(', '))}${r.options && r.options.mean ? ' · ★' : ''}</small></li>`,
        )
        .join('')}</ul></section>
      <button class="ghost danger-text" data-act="resetStats">${t('stats.reset')}</button>`;
  return `<div class="screen stats">
    <header class="bar"><button data-act="statsBack">← ${t('menu.back')}</button><h2>${t('stats.title')}</h2></header>
    ${body}
    <footer>${esc(t('stats.local'))}</footer>
  </div>`;
}

// ---------------------------------------------------------------- Partieende

function endHtml(s) {
  const b = ix().bosses[s.boss.id];
  const won = s.result === 'won';
  const how = s.log.slice().reverse().find((l) => l.key === 'won');
  const text = won ? t(how && how.how === 'fight' ? 'game.wonFight' : 'game.wonKeys', { boss: b.name }) : t('game.lostText', { boss: b.name });
  const st = s.stats || {};
  const stat = (label, value) => `<div><small>${esc(label)}</small><b>${value}</b></div>`;
  const players = s.players
    .map((p) => {
      const status = p.eliminated ? t('end.out') : t('end.alive', { health: p.health, sanity: p.sanity });
      return `<li class="${p.eliminated ? 'out' : ''}"><b>${esc(playerLabel(p))}</b><small>${esc(status)}</small></li>`;
    })
    .join('');
  const last = s.log.filter((e) => !NEWS_SKIP.has(e.key) && e.key !== 'won' && e.key !== 'lost' && e.key !== 'flavor').slice(-6);
  // Stimmungstext zum Ausgang aus dem Paket (§31), fest je Partie gewählt.
  const fl = E.flavorList(ix(), s, won ? 'victory' : 'defeat');
  const outro = fl.length ? fl[(s.round + s.logCount) % fl.length].text : '';
  return `<div class="screen end ${won ? 'won' : 'lost'}">
    <div class="end-head">${artHtml(b.id, 'art wide', b.name) || `<div class="end-mark" aria-hidden="true">${won ? '✦' : '☠'}</div>`}
      <h1>${t(won ? 'game.won' : 'game.lost')}</h1><p>${esc(text)}</p>${outro ? `<p class="flavor-text">${esc(outro)}</p>` : ''}</div>
    <section class="end-stats">
      ${stat(t('end.boss'), esc(b.name))}
      ${stat(t('end.rounds'), s.round)}
      ${stat(term('res_key'), `${s.keys}/${s.boss.keysNeeded}`)}
      ${stat(term('res_doom'), `${s.doom}/${s.boss.doomMax}`)}
      ${stat(t('end.adventuresWon'), st.adventureWon ?? '–')}
      ${stat(t('end.adventuresFailed'), st.adventureFailed ?? '–')}
      ${stat(t('end.monsters'), st.monsterDefeated ?? '–')}
      ${stat(t('end.lostCharacters'), st.devoured ?? '–')}
    </section>
    ${mean() ? fameHtml(s) : ''}
    <section><h3>${t('game.players')}</h3><ul class="end-players">${players}</ul></section>
    <section><h3>${t('end.lastEvents')}</h3>${sectionsHtml(last)}</section>
    <div class="end-actions">
      <button class="primary big" data-act="again">${t('end.again')}</button>
      <button data-act="newSetup">${t('end.newSetup')}</button>
      <button data-act="showStats">${t('menu.stats')}</button>
      <button class="ghost" data-act="endGame">${t('game.quit')}</button>
      ${ui.recorded ? `<small class="center">${esc(t('end.recorded'))}</small>` : ''}
    </div>
  </div>`;
}

function fameHtml(s) {
  const rank = E.fameRanking(s);
  const top = rank[0];
  return `<section class="fame"><h3>★ ${t('end.fame')}</h3><p><b>${esc(t('end.fameWinner', { name: playerLabel(top), n: top.fame || 0 }))}</b></p>
    <ol class="end-players">${rank.map((p) => `<li><b>${esc(playerLabel(p))}</b><small>${p.fame || 0} ${esc(t('game.fame'))}</small></li>`).join('')}</ol></section>`;
}

/** Zugzeile über dem Würfelbereich: Runde, Schritt des Zugs, Zurück und Aufgeben. */
function turnRowHtml(s) {
  const p = activePl();
  const step = s.turn.phase === 'move' ? 0 : s.turn.phase === 'clock' ? 2 : 1;
  const steps = s.boss.awake ? ['action', 'clock'] : ['move', 'action', 'clock'];
  const cur = s.boss.awake ? 0 : step;
  const hint = s.turn.phase === 'move' ? t('game.hint.move') : !s.turn.attempt && E.isEntranceLoc(p.location) ? t('game.hint.base') : '';
  const soon = turnsToMidnight(s) === 1;
  return `<div class="turnrow"><small class="rnd">${t('game.round', { n: s.round })}</small>
    <ol class="phases">${steps.map((k, i) => `<li class="${i < cur ? 'done' : i === cur ? 'now' : ''}">${esc(t('game.phase.' + k))}</li>`).join('')}</ol>
    ${ui.undo.length && !s.result ? `<button class="ghost small undo" data-act="undo" title="${esc(t('game.undoTitle'))}" aria-label="${esc(t('game.undo'))}">↶</button>` : ''}
    ${s.turn.attempt && !s.turn.attempt.done ? `<button class="ghost small giveup" data-act="askGiveUp" title="${esc(t('game.giveUp'))}" aria-label="${esc(t('game.giveUp'))}">⚑</button>` : ''}</div>
    ${soon && !attempting(s) ? `<p class="clockline soon">${iconHtml('clock')}${esc(clockLine(s))}</p>` : hint ? `<p class="hint">${esc(hint)}</p>` : ''}`;
}

function renderGame() {
  const s = ui.state;
  if (s.result) return endHtml(s);
  const p = activePl();
  let stage = '';
  let tray = '';
  if (s.turn.phase === 'move') {
    stage = contractsHtml(s) + expeditionHtml(s) + stealHtml(s) + (ui.map ? mapHtml(s) : focusHtml(s));
    tray = moveTrayHtml(s);
  } else if (s.turn.attempt) {
    const parts = attemptParts(s);
    stage = parts.head;
    tray = parts.dock;
  } else if (E.isEntranceLoc(p.location)) stage = baseHtml(s);
  return `<div class="screen game play ${ui.shake ? 'shake' : ''} ${attempting(s) ? 'attempting' : ''}">
    ${hudHtml(s)}
    ${tabsHtml(s)}
    <main class="stage phase">${messageHtml()}${toastNewsHtml()}${stage}</main>
    ${s.turn.phase === 'move' ? locbarHtml(s) : ''}
    <footer class="tray-dock">${turnRowHtml(s)}${tray}</footer>
    ${overlayHtml(s) || clockContractHtml(s) || doomSheetHtml(s) || rulesSheetHtml(s) || sheetHtml(s)}
  </div>`;
}

// ---------------------------------------------------------------- Aktionen

function setupFromState(st) {
  const o = st.options || {};
  const any = (o.entrances || []).length || (o.tracks || []).length || o.deck || o.hidden || Object.values(o.mech || {}).some(Boolean);
  const layout = { ...EMPTY_LAYOUT(), preset: any ? 'custom' : '', entrances: o.entrances || [], tracks: o.tracks || [], deck: o.deck || null, hidden: !!o.hidden, mech: o.mech || {} };
  return { boss: st.boss.id, count: st.players.length, chars: [], names: st.players.map((p) => p.name || ''), options: { ...loadOptions(), ...o }, layout };
}

async function persist() {
  try {
    if (!ui.slot) ui.slot = newSlotId();
    if (ui.state.result) await db.deleteSave(ui.slot);
    else
      await db.putSave({
        slot: ui.slot,
        name: ui.slotName,
        startedAt: ui.slotStarted,
        bossName: ix().bosses[ui.state.boss.id]?.name || ui.state.boss.id,
        packName: ui.pack.meta.name,
        players: ui.state.players.map((p) => playerLabel(p)),
        packId: ui.packEntry.id,
        packSource: ui.packEntry.source,
        packVersion: ui.pack.meta.version,
        state: ui.state,
        savedAt: new Date().toISOString(),
      });
  } catch (e) {
    ui.message = e.message;
  }
}

function errorText(err) {
  const key = `err.${err.code}`;
  const txt = t(key);
  return txt === key ? t('err.default') : txt;
}

/**
 * Führt eine Aktion aus. `then(state)` darf eine Folgeaktion liefern, die im selben Schritt
 * ausgeführt wird (z. B. nach einem misslungenen Wurf sofort weiterwürfeln).
 */
const UNDO_LIMIT = 30;

function act(action, then = null) {
  const prev = ui.state;
  // Echte Würfel: Erst die Augen abfragen, dann die Aktion mit `faces` ausführen.
  if (E.diceNeeded(prev, ui.pack, action).length) return askDice(action, then);
  let deferred = null;
  try {
    let next = E.apply(prev, ui.pack, action);
    let follow = then && then(next);
    if (follow && E.diceNeeded(next, ui.pack, follow).length) {
      deferred = follow;
      follow = null;
    }
    if (follow) {
      try {
        next = E.apply(next, ui.pack, follow);
        action = follow;
      } catch (err) {
        if (!(err instanceof E.RuleError)) throw err;
      }
    }
    // Schritt zurück gilt nur innerhalb des eigenen Zugs; ein neuer Zug oder das Spielende leert den Verlauf.
    if (next.result || next.turn.number !== prev.turn.number) ui.undo = [];
    else {
      ui.undo.push(prev);
      if (ui.undo.length > UNDO_LIMIT) ui.undo.shift();
    }
    ui.state = next;
    ui.sheet = false;
    ui.sel.clear();
    ui.mode = null;
    ui.message = null;
    ui.info = null;
    ui.expanded = null;
    ui.map = false;
    if (next.turn.number !== prev.turn.number) ui.focus = null;
    if (['roll', 'reroll'].includes(action.type) || (action.type === 'useAbility' && action.dice) || (action.type === 'useItem' && action.dice)) {
      const insts = action.type === 'roll' || action.all ? next.turn.attempt?.dice.filter((d) => d.st === 'pool').map((d) => d.inst) || [] : action.dice || [];
      ui.rolled = new Set(insts);
    }
    if (!next.result && next.players.length > 1 && next.turn.number !== prev.turn.number) ui.handoff = true;
    const fresh = next.log.filter((e) => e.n > prev.logCount);
    ui.queue = next.result ? [] : buildQueue(prev, next, fresh);
    ui.toast = null;
    const small = splitAtClock(fresh).before;
    if (!next.result && newsKind(small) === 'small') ui.toast = { entries: small.filter((e) => !NEWS_SKIP.has(e.key)), at: Date.now() };
    ui.flash = new Set([next.doom !== prev.doom && 'doom', next.keys !== prev.keys && 'keys', next.clock !== prev.clock && 'clock'].filter(Boolean));
    ui.deltas = diffState(prev, next);
    ui.solvedNow = newlySolved(prev, next);
    ui.shake = shakeFor(prev, next);
    const cues = next.result ? cuesForEntries(fresh) : ui.queue.length ? [] : cuesForEntries(small);
    if (ui.rolled.size) cues.unshift('roll');
    sound.playSequence(cues.slice(0, 4), 0.3);
    // Vibration: Wurf und das erste Fenster danach (z. B. Fehlwurf) als ein Muster, sonst bricht das
    // zweite Muster das Rattern ab.
    const firstNews = !next.result && ui.queue[0]?.kind === 'news' ? cuesForEntries(ui.queue[0].entries) : [];
    haptics.buzz([...cues, ...firstNews], { dice: ui.rolled.size });
    if (next.result && !prev.result) ui.recorded = recordGame(gameRecord(next, ui.pack));
    persist();
    if (deferred && !next.result) return askDice(deferred);
    if (!next.result) startStep(true);
    if (!next.result && !ui.queue.length && ui.handoff) sound.play('turn', 0.3 * cues.length);
  } catch (err) {
    if (!(err instanceof E.RuleError)) {
      console.error(err);
      ui.message = err.message;
    } else ui.message = errorText(err);
  }
  render();
}

/**
 * Reihenfolge der Meldungen nach einer Aktion (ab 0.11.0): erst das Ergebnis des Zugs (Fenster mit
 * Belohnung/Strafe oder „Was geschieht“), dann die Uhr groß, dann die Folgen des Zugendes
 * (Mitternacht, Ereignis …). Danach Gerät weitergeben bzw. offene Entscheidung.
 */
function buildQueue(prev, next, fresh) {
  const q = [];
  const { before, after, round, flavor } = splitAtClock(fresh);
  const kb = newsKind(before);
  if (kb === 'outcome') {
    // Folgen einer neu gezogenen Karte (z. B. Würfelsperre) erst nach dem Ergebnisfenster zeigen.
    const { outcome, later } = splitAfterOutcome(before);
    q.push({ kind: 'news', mode: 'outcome', entries: outcome });
    if (newsKind(later)) q.push({ kind: 'news', mode: 'big', entries: later });
  } else if (kb === 'big') q.push({ kind: 'news', mode: kb, entries: before });
  const cs = clockStep(prev, next, fresh, E.CLOCK_STEPS);
  if (cs) q.push({ kind: 'clock', ...cs, round, flavor });
  if (newsKind(after)) q.push({ kind: 'news', mode: 'big', entries: after });
  return q;
}

/** Aktiviert die vorderste Meldung: Klang abspielen bzw. Uhr einblenden. Leere Schlange → Zugwechsel. */
function startStep(first = false) {
  const step = ui.queue[0];
  if (!step) {
    if (!first && ui.handoff && !ui.state.result) sound.play('turn');
    return;
  }
  if (step.kind === 'news') {
    const cues = cuesForEntries(step.entries);
    sound.playSequence(cues.slice(0, 3), 0.3);
    if (!first) haptics.buzz(cues);
  }
  else if (step.kind === 'clock') requestAnimationFrame(() => clockInterlude(step));
}

function nextStep() {
  ui.queue.shift();
  startStep();
  render();
}

/**
 * Uhr-Einblendung: Die Uhr zoomt aus der Kopfleiste in die Mitte, der Zeiger tickt weiter,
 * um Mitternacht schlägt sie dreimal. Liegt außerhalb von #app, damit render() sie nicht neu startet.
 * Antippen überspringt.
 */
function clockInterlude(step) {
  const s = ui.state;
  if (!s || ui.queue[0] !== step) return;
  document.querySelector('.clockfx')?.remove();
  const quick = reducedMotion();
  const src = app.querySelector('.hud .clockdial, .hud .hourglass, .hud .ring');
  const r = src ? src.getBoundingClientRect() : null;
  const el = document.createElement('div');
  el.className = `clockfx ${step.midnight ? 'midnight' : ''} ${quick ? 'quick' : ''}`;
  if (r) {
    const big = Math.min(innerWidth, innerHeight) * 0.62;
    el.style.setProperty('--dx', `${r.left + r.width / 2 - innerWidth / 2}px`);
    el.style.setProperty('--dy', `${r.top + r.height / 2 - innerHeight / 2}px`);
    el.style.setProperty('--w', `${r.width.toFixed(0)}px`);
    el.style.setProperty('--k', (big / r.width).toFixed(3));
  }
  const line = step.round ? t('clockfx.round', { n: step.round }) : step.turnEnd === false ? t('clockfx.timePasses') : t('clockfx.turnOver');
  // Mitten im Zug (Aufgabe mit Zeitkosten): Stand für diesen Zug; nach Mitternacht mit vorgestellter Uhr: neuer Stand.
  const left = step.midnight
    ? step.ahead ? t('clockfx.newDayAhead', { n: step.to }) : t('clockfx.newDay')
    : step.turnEnd === false ? clockLine(s)
    : step.to > 1 ? t('clockfx.left', { n: step.to }) : t(s.boss.awake ? 'clockfx.lastBoss' : 'clockfx.last');
  el.innerHTML = `<div class="clockfx-clock">${clockHtml(s, step.to, step.from)}${step.midnight ? '<span class="wave"></span><span class="wave w2"></span><span class="wave w3"></span>' : ''}</div>
    <div class="clockfx-text"><small>${esc(line)}</small>${step.midnight ? `<b class="mid">${esc(term('midnight'))}</b>` : ''}<span>${esc(left)}</span>${step.flavor ? `<em class="flavor-text">${esc(step.flavor)}</em>` : ''}</div>`;
  el.setAttribute('role', 'status');
  document.body.append(el);
  // Ticken: sechs Schläge, während der Zeiger läuft; um Mitternacht danach drei Glockenschläge.
  const tick0 = quick ? 0 : 0.45;
  for (let i = 0; i < 6; i++) sound.play(i % 2 ? 'tock' : 'tick', tick0 + i * 0.2, 0.9);
  if (step.midnight) for (let i = 0; i < 3; i++) sound.play('midnight', tick0 + 1.45 + i * 1.05);
  if (step.midnight) haptics.buzz('midnight');
  // So lange stehen lassen, dass sich der Text lesen lässt (Antippen beendet sofort).
  const ms = clockHoldMs({ quick, midnight: step.midnight, ahead: step.ahead, text: [line, step.midnight ? term('midnight') : '', left, step.flavor || ''].join(' ') });
  let timer = null;
  const finish = () => {
    if (!el.isConnected) return;
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => el.remove(), 260);
    if (ui.queue[0] === step) nextStep();
  };
  el.addEventListener('click', finish);
  timer = setTimeout(finish, ms);
}

function askDice(action, then = null) {
  ui.dice = { action, then, need: E.diceNeeded(ui.state, ui.pack, action), pips: [] };
  ui.sel.clear();
  ui.mode = null;
  render();
}

/** Echte Würfel: Augen eingeben. Pro Würfel eine Zahl, die Tasten zeigen, welche Seite die Zahl bedeutet. */
function diceEntryHtml() {
  const e = ui.dice;
  const cur = e.need[e.pips.length];
  const slots = e.need
    .map((id, i) => {
      const pip = e.pips[i];
      const face = pip ? E.faceOfPip(ui.pack, id, pip) : null;
      return `<span class="die entry ${i === e.pips.length ? 'now' : ''} ${pip ? '' : 'blank'}" style="--die:${dieColor(id)}">${pip ? pipFaceHtml({ ...face, pip }) : '?'}</span>`;
    })
    .join('');
  const keys = cur
    ? ui.pack.dice.dice[cur].faces.map((f, i) => `<button class="pipkey" data-act="pip" data-n="${i + 1}" style="--die:${dieColor(cur)}"><b>${i + 1}</b><span>${faceHtml({ sym: f.sym, value: f.value })}</span></button>`).join('')
    : '';
  return `<div class="overlay"><div class="dialog dice-entry"><h2>${t('dice.title')}</h2>
    <p>${esc(t('dice.text', { n: e.need.length }))}</p>
    <div class="tray entry-tray">${slots}</div>
    ${cur ? `<p class="hint">${esc(t('dice.which', { die: term(cur), i: e.pips.length + 1, n: e.need.length }))}</p>` : ''}
    <div class="pipkeys">${keys}</div>
    <div class="row"><button class="ghost" data-act="pipBack" ${e.pips.length ? '' : 'disabled'}>⌫ ${t('dice.back')}</button><button class="ghost" data-act="diceCancel">${t('dice.cancel')}</button></div>
    <button class="ghost small" data-act="diceAuto">${t('dice.auto')}</button></div></div>`;
}

/** Würfelseite mit großer Augenzahl (echte Würfel) und kleinem Symbol. */
function pipFaceHtml(face) {
  return `<span class="face pipface"><b class="pip">${face.pip}</b><span class="mini">${faceHtml(face)}</span></span>`;
}

/** Nach der Ortswahl zum Anfang der Karte: Die Bühne scrollt für sich, Kopf- und Würfelleiste bleiben stehen. */
function toCurrentCard() {
  toTop();
}

function toTop() {
  try {
    window.scrollTo(0, 0);
    const st = document.querySelector('.stage');
    if (st) st.scrollTop = 0;
  } catch {
    /* egal */
  }
}

function selectedInsts(src) {
  return [...ui.sel].filter((k) => k.startsWith(src + ':')).map((k) => k.slice(src.length + 1));
}

/** Ist die Aufgabe mit den aktuell verfügbaren Würfeln (Wurf, gesichert, Zauber) lösbar? */
function solvableNow(task) {
  const s = ui.state;
  const at = s.turn.attempt;
  const p = E.activePlayer(s);
  for (const c of E.costConds(task.conds)) {
    if (c.cost === 'res_health' && p.health - c.n <= 0) return false;
    if (c.cost === 'res_sanity' && p.sanity - c.n <= 0) return false;
  }
  return E.satisfies(task.conds, availableFaces());
}

/** Alle Würfelseiten, die jetzt zum Lösen zählen: Wurf, gesichert, Zauber. */
function availableFaces() {
  const s = ui.state;
  const at = s.turn.attempt;
  return [...at.dice.filter((d) => d.st === 'pool' && d.face).map((d) => d.face), ...at.kept.map((k) => k.face), ...s.holds.flatMap((h) => h.dice).map((d) => d.face)];
}

/**
 * Hinweis an einer gerade nicht lösbaren Aufgabe (ab 0.28.1): welches Symbol fehlt, oder dass die
 * Würfel nicht für alles zugleich reichen, oder dass die Kosten zu hoch sind.
 */
function missingHtml(task) {
  const p = E.activePlayer(ui.state);
  for (const c of E.costConds(task.conds)) {
    if ((c.cost === 'res_health' && p.health - c.n <= 0) || (c.cost === 'res_sanity' && p.sanity - c.n <= 0)) return `<small class="missing">${esc(t('game.missingCost'))}</small>`;
  }
  const m = E.missingConds(task.conds, availableFaces());
  if (!m) return '';
  if (m.together) return `<small class="missing">${esc(t('game.missingTogether'))}</small>`;
  return `<small class="missing">${esc(t('game.missing'))} <span class="conds">${condsHtml(m.conds)}</span></small>`;
}

function autoSelection(taskKey) {
  const s = ui.state;
  const task = E.openTasks(s, ui.pack).find((x) => x.key === taskKey);
  const at = s.turn.attempt;
  const all = [
    ...at.dice.filter((d) => d.st === 'pool' && d.face).map((d) => ({ src: 'pool', inst: d.inst, face: d.face })),
    ...at.kept.map((k) => ({ src: 'kept', inst: k.inst, face: k.face })),
    ...s.holds.flatMap((h) => h.dice).map((d) => ({ src: 'held', inst: d.inst, face: d.face })),
  ];
  // Gesicherte Würfel (Fehlwurf, Zauber) werden bevorzugt verwendet.
  const idx = task ? E.minimalSubset(task.conds, all.map((x) => x.face), all.map((x) => x.src !== 'pool')) : null;
  if (!idx) return null;
  const pick = idx.map((i) => all[i]);
  return {
    dice: pick.filter((x) => x.src === 'pool').map((x) => x.inst),
    kept: pick.filter((x) => x.src === 'kept').map((x) => x.inst),
    held: pick.filter((x) => x.src === 'held').map((x) => x.inst),
  };
}

function useItem(uid, extra = {}) {
  const p = activePl();
  const it = p.items.find((i) => i.uid === uid);
  const def = ix().items[it.id];
  const u = def.use;
  const pool = selectedInsts('pool');
  if (u.type === 'changeFace') {
    if (pool.length !== 1) return (ui.message = t('game.dieFor')), render();
    return act({ type: 'useItem', uid, die: pool[0] });
  }
  if (u.type === 'freeReroll' || u.type === 'hold') {
    if (!pool.length) return (ui.message = t('game.diceFor')), render();
    return act({ type: 'useItem', uid, dice: pool });
  }
  if (u.type === 'defeatMonster' && !extra.monster) {
    ui.mode = { kind: 'monster', uid };
    return render();
  }
  if ((u.type === 'heal' || u.type === 'healFull') && u.target === 'any' && ui.state.players.length > 1 && !extra.target) {
    ui.mode = { kind: 'target', uid };
    return render();
  }
  act({ type: 'useItem', uid, ...extra });
}

function useAbility(extra = {}) {
  const p = activePl();
  const ab = ix().characters[p.characterId].ability;
  const pool = selectedInsts('pool');
  if (ab.type === 'rerollDice' || ab.type === 'freeReroll') {
    if (!pool.length) return (ui.message = t('game.diceFor')), render();
    return act({ type: 'useAbility', dice: pool });
  }
  if (ab.type === 'changeFace') {
    if (pool.length !== 1) return (ui.message = t('game.dieFor')), render();
    return act({ type: 'useAbility', die: pool[0] });
  }
  if (ab.type === 'healStart' && ui.state.players.length > 1 && !extra.target) {
    ui.mode = { kind: 'target', ability: true };
    return render();
  }
  act({ type: 'useAbility', ...extra });
}

const handlers = {
  toggleMusic() {
    music.setEnabled(!music.isEnabled());
    render();
  },
  async testSound() {
    ui.soundDiag = await sound.diagnose();
    render();
  },
  toggleSoundMode() {
    sound.setMode(sound.getMode() === 'element' ? 'auto' : 'element');
    sound.play('success');
    if (ui.soundDiag) ui.soundDiag.mode = sound.getMode();
    render();
  },
  toggleSound() {
    sound.setEnabled(!sound.isEnabled());
    if (sound.isEnabled()) sound.play('select');
    render();
  },
  dismiss() {
    ui.message = null;
    ui.info = null;
    render();
  },
  selectPack(d) {
    ui.selectedPack = d.id;
    render();
  },
  async newGame() {
    const entry = ui.packs.find((p) => p.id === ui.selectedPack);
    try {
      await usePack(entry);
      ui.setup = { boss: '', count: 1, chars: [], names: [], options: loadOptions(), layout: loadLayout(ui.pack.meta.id) };
      ui.screen = 'setup';
    } catch (e) {
      ui.message = e.message;
    }
    render();
  },
  async continue(d) {
    const save = ui.saves.find((r) => r.slot === d?.slot) || ui.save;
    if (!save) return;
    const entry = ui.packs.find((p) => p.id === save.packId);
    if (!entry) return (ui.message = t('menu.packMissing')), render();
    if (save.state.format !== E.SAVE_FORMAT) return (ui.message = t('menu.saveIncompatible')), render();
    try {
      await usePack(entry);
    } catch (e) {
      ui.message = e.message;
      return render();
    }
    if (save.packVersion !== ui.pack.meta.version) ui.info = t('menu.packChanged', { old: save.packVersion, new: ui.pack.meta.version });
    ui.state = save.state;
    ui.slot = save.slot;
    ui.slotName = save.name || null;
    ui.slotStarted = save.startedAt || save.savedAt || null;
    ui.saveDel = null;
    ui.undo = [];
    ui.screen = 'game';
    ui.queue = [];
    ui.toast = null;
    ui.recorded = false;
    ui.handoff = ui.state.players.length > 1 ? 'resume' : false;
    toTop();
    render();
  },
  async showSaves() {
    ui.saveDel = null;
    ui.message = null;
    ui.screen = 'saves';
    render();
  },
  askDeleteSave(d) {
    ui.saveDel = d.slot;
    render();
  },
  cancelDeleteSave() {
    ui.saveDel = null;
    render();
  },
  async deleteSave(d) {
    try {
      await db.deleteSave(d.slot);
    } catch (e) {
      ui.message = e.message;
    }
    ui.saveDel = null;
    await refreshPacks();
    if (!ui.saves.length) ui.screen = 'start';
    render();
  },
  /** Dezentes Einstellungs-/Testmenü am Ende der Startseite (ab 0.35.6). */
  toggleStartMore() {
    ui.startMore = !ui.startMore;
    render();
  },
  toggleLook() {
    look.toggleLook();
    render();
  },
  toggleHaptics() {
    haptics.setEnabled(!haptics.isEnabled());
    haptics.buzz('success');
    render();
  },
  testHaptics() {
    // Direkt in der Nutzergeste vibrieren, damit kein Browser den Aufruf wegen fehlender Geste ablehnt.
    ui.hapticsDiag = haptics.diagnose();
    render();
  },
  async showPacks() {
    ui.screen = 'packs';
    render();
  },
  async toStart() {
    ui.screen = 'start';
    ui.message = null;
    await refreshPacks();
    setPack(null);
    applyTheme('');
    sound.reset();
    music.reset();
    visuals.reset();
    render();
  },
  async deletePack(d) {
    const p = ui.packs.find((x) => x.id === d.id);
    if (!confirm(t('menu.confirmDelete', { name: p.name }))) return;
    try {
      await db.deletePack(d.id);
      await refreshPacks();
    } catch (e) {
      ui.message = e.message;
    }
    render();
  },
  setCount(d) {
    ui.setup.count = Number(d.n);
    render();
  },
  startGame() {
    const s = ui.setup;
    const chars = Array.from({ length: s.count }, (_, i) => s.chars[i] || null);
    const chosen = chars.filter(Boolean);
    if (new Set(chosen).size !== chosen.length) return (ui.message = t('setup.duplicate')), render();
    try {
      const options = { ...(s.options || loadOptions()) };
      options.mean = !!options.mean && s.count > 1;
      Object.assign(options, layoutOptions(s.layout));
      delete options.format;
      ui.state = E.createGame(ui.pack, { bossId: s.boss || null, characters: chars, names: s.names.slice(0, s.count), options });
    } catch (e) {
      ui.message = e.message;
      return render();
    }
    ui.screen = 'game';
    ui.slot = newSlotId();
    ui.slotName = null;
    ui.slotStarted = new Date().toISOString();
    ui.undo = [];
    // Einleitung aus dem Paket (§31) als erstes Fenster.
    const intro = ui.state.log.filter((e) => e.key === 'flavor');
    ui.queue = intro.length ? [{ kind: 'news', mode: 'intro', entries: intro }] : [];
    ui.toast = null;
    ui.recorded = false;
    ui.menu = false;
    ui.handoff = ui.state.players.length > 1;
    if (!tutorialSeen()) ui.tutorial = 0;
    toTop();
    persist();
    render();
  },
  toggleHud() {
    ui.hudOpen = !ui.hudOpen;
    render();
  },
  fold(d) {
    ui.fold = { ...(ui.fold || {}), [d.key]: !(ui.fold && ui.fold[d.key]) };
    render();
  },
  toggleEntrance(d) {
    const L = ui.setup.layout;
    L.entrances = L.entrances.includes(d.id) ? L.entrances.filter((x) => x !== d.id) : [...L.entrances, d.id];
    saveLayout(ui.pack.meta.id, L);
    render();
  },
  toggleTrack(d) {
    const L = ui.setup.layout;
    L.tracks = L.tracks.includes(d.id) ? L.tracks.filter((x) => x !== d.id) : [...L.tracks, d.id];
    saveLayout(ui.pack.meta.id, L);
    render();
  },
  toggleHidden() {
    const L = ui.setup.layout;
    L.hidden = !L.hidden;
    saveLayout(ui.pack.meta.id, L);
    render();
  },
  toggleMech(d) {
    const L = ui.setup.layout;
    L.mech = { ...L.mech, [d.key]: !L.mech[d.key] };
    saveLayout(ui.pack.meta.id, L);
    render();
  },
  toggleOption(d) {
    const o = ui.setup.options;
    o[d.key] = !o[d.key];
    saveOptions(o);
    render();
  },
  openMenu() {
    ui.menu = true;
    render();
  },
  closeMenu() {
    ui.menu = false;
    ui.hapticsDiag = null;
    ui.soundDiag = null;
    render();
  },
  showTutorial() {
    ui.menu = false;
    ui.tutorial = 0;
    render();
  },
  tutNext() {
    ui.tutorial = Math.min(TUTORIAL_STEPS.length - 1, ui.tutorial + 1);
    render();
  },
  tutPrev() {
    ui.tutorial = Math.max(0, ui.tutorial - 1);
    render();
  },
  tutClose() {
    ui.tutorial = null;
    markTutorialSeen();
    render();
  },
  showStats() {
    ui.statsBack = ui.screen === 'stats' ? ui.statsBack : ui.screen;
    ui.menu = false;
    ui.screen = 'stats';
    window.scrollTo(0, 0);
    render();
  },
  statsBack() {
    ui.screen = ui.statsBack === 'game' && ui.state ? 'game' : 'start';
    render();
  },
  resetStats() {
    if (!confirm(t('stats.confirmReset'))) return;
    clearHistory();
    render();
  },
  placeStorm(d) {
    act({ type: 'choose', slot: d.slot });
  },
  endUnlock() {
    act({ type: 'fail' });
  },
  placeMonster(d) {
    act({ type: 'choose', slot: d.slot, i: d.i === '' ? null : Number(d.i) });
  },
  entranceAct(d) {
    act({ type: 'base', action: 'entrance', index: Number(d.i) });
  },
  chooseLoss(d) {
    act({ type: 'choose', res: d.res });
  },
  pick(d) {
    act({ type: 'choose', index: Number(d.i) });
  },
  chooseChar(d) {
    act({ type: 'choose', character: d.id });
  },
  steal(d) {
    act({ type: 'steal', from: d.pid });
  },
  contract(d) {
    act({ type: 'contract', uid: d.uid });
  },
  continueClock() {
    act({ type: 'continueClock' });
  },
  unlock(d) {
    act({ type: 'unlock', to: d.uid });
  },
  useExpedition(d) {
    act({ type: 'expedition', space: d.space });
  },
  newsOk() {
    if (ui.queue[0] && ui.queue[0].kind === 'news') nextStep();
    else render();
  },
  toastOk() {
    ui.toast = null;
    render();
  },
  again() {
    // Gleiche Einstellungen wie zuletzt; nach einem fortgesetzten Spielstand aus dem Spielstand übernommen.
    if (!ui.setup) ui.setup = setupFromState(ui.state);
    ui.queue = [];
    ui.toast = null;
    handlers.startGame();
  },
  newSetup() {
    ui.setup = ui.setup || setupFromState(ui.state);
    ui.state = null;
    ui.queue = [];
    ui.toast = null;
    ui.screen = 'setup';
    render();
  },
  ready() {
    ui.handoff = false;
    render();
  },
  quit() {
    ui.menu = false;
    handlers.toStart();
  },
  async endGame() {
    await handlers.toStart();
  },
  toggleLog() {
    ui.showLog = !ui.showLog;
    render();
  },
  toggleEvent() {
    ui.showEvent = !ui.showEvent;
    render();
  },
  focus(d) {
    const dir = ui.state && ui.state.turn.phase === 'move' ? slideDirTo(ui.state, d.uid) : 0;
    ui.focus = d.uid;
    ui.map = false;
    slideRender(dir);
  },
  focusStep(d) {
    const s = ui.state;
    if (!s || s.turn.phase !== 'move') return;
    const order = locOrder(s);
    const i = order.indexOf(focusUid(s));
    const dir = Number(d.dir);
    const wasMap = ui.map;
    ui.focus = order[(i + dir + order.length) % order.length];
    ui.map = false;
    slideRender(wasMap ? 0 : dir, Number(d.dx) || 0);
  },
  toggleMap() {
    ui.map = !ui.map;
    render();
    toTop();
  },
  expand(d) {
    ui.expanded = ui.expanded === d.uid ? null : d.uid;
    render();
  },
  moveTo(d) {
    const before = ui.state?.turn.phase;
    act({ type: 'move', to: d.uid });
    if (ui.state?.turn.phase !== before) toCurrentCard();
  },
  heal(d) {
    act({ type: 'base', action: 'heal', option: d.option, res: d.res });
  },
  search() {
    act({ type: 'base', action: 'search' });
  },
  shop(d) {
    act({ type: 'base', action: 'shop', item: d.item });
  },
  rest() {
    act({ type: 'base', action: 'rest' });
  },
  roll() {
    act({ type: 'roll' });
  },
  suggest(d) {
    const g = ui.suggest && ui.suggest[+d.i];
    if (!g) return;
    ui.sel.clear();
    act(g.action);
  },
  reroll() {
    // Nichts ausgewählt: alle Würfel des Wurfs neu werfen (§6.4).
    const dice = selectedInsts('pool');
    act(dice.length ? { type: 'reroll', dice } : { type: 'reroll', all: true });
  },
  die(d) {
    const s = ui.state;
    const at = s.turn.attempt;
    const key = `${d.src}:${d.inst}`;
    if (d.src === 'held' && !at.rolled) return act({ type: 'releaseHold', die: d.inst });
    if (!at.rolled) return;
    if (ui.sel.has(key)) {
      ui.sel.delete(key);
      sound.play('tap');
    } else {
      ui.sel.add(key);
      sound.play('select');
    }
    render();
  },
  solve(d) {
    let sel = { dice: selectedInsts('pool'), kept: selectedInsts('kept'), held: selectedInsts('held') };
    if (!sel.dice.length && !sel.kept.length && !sel.held.length) {
      sel = autoSelection(d.task);
      if (!sel) return (ui.message = t('err.notSatisfied')), render();
    }
    act({ type: 'solve', task: d.task, ...sel });
  },
  cancelMode() {
    ui.mode = null;
    render();
  },
  continueRoll(d) {
    const s = ui.state;
    const at = s.turn.attempt;
    const sel = selectedInsts('pool');
    const a = { type: 'fail' };
    if (sel.length === 1 && d.keep === 'self') a.focus = sel[0];
    else if (sel.length === 1 && d.keep && d.keep !== 'none') a.assist = { pid: d.keep, die: sel[0] };
    const uid = at.target;
    // Nach dem Ablegen sofort weiterwürfeln, solange der Versuch läuft und nichts zu entscheiden ist.
    act(a, (n) => {
      const nat = n.turn.attempt;
      if (!nat || nat.done || nat.rolled || nat.target !== uid || n.result || E.pendingChoice(n, ui.pack)) return null;
      return nat.dice.some((x) => x.st === 'pool') ? { type: 'roll' } : null;
    });
  },
  pip(d) {
    const e = ui.dice;
    if (!e) return;
    e.pips.push(Number(d.n));
    sound.play('tap');
    if (e.pips.length < e.need.length) return render();
    ui.dice = null;
    act({ ...e.action, faces: e.pips }, e.then);
  },
  pipBack() {
    if (ui.dice) ui.dice.pips.pop();
    render();
  },
  diceCancel() {
    ui.dice = null;
    render();
  },
  diceAuto() {
    // Ausnahmsweise die App würfeln lassen: `faces: 'random'` heißt Zufall statt Eingabe.
    const e = ui.dice;
    ui.dice = null;
    act({ ...e.action, faces: 'random' }, e.then);
  },
  undo() {
    const prev = ui.undo.pop();
    if (!prev || ui.state.result) return;
    // Der Zufallsgenerator steckt im Zustand: Er wird mit zurückgesetzt, ein neuer Wurf zeigt dieselben Augen.
    const restored = JSON.parse(JSON.stringify(prev));
    restored.stats = { ...(restored.stats || {}), undos: (ui.state.stats?.undos || 0) + 1 };
    ui.state = restored;
    ui.sel.clear();
    ui.mode = null;
    ui.message = null;
    ui.expanded = null;
    ui.queue = [];
    ui.toast = null;
    ui.rolled = new Set();
    ui.deltas = null;
    ui.solvedNow = new Set();
    ui.shake = false;
    ui.queue = [];
    ui.toast = null;
    ui.info = t('game.undone');
    sound.play('tap');
    persist();
    render();
  },
  askGiveUp() {
    ui.mode = { kind: 'confirmGiveUp' };
    render();
  },
  giveUp() {
    if (!ui.mode || ui.mode.kind !== 'confirmGiveUp') return handlers.askGiveUp();
    act({ type: 'giveUp' });
  },
  useItem(d) {
    ui.sheet = false;
    useItem(d.uid);
  },
  ability() {
    ui.sheet = false;
    useAbility();
  },
  noop() {},
  openRules() {
    ui.menu = false;
    ui.rulesInfo = true;
    render();
  },
  closeRules() {
    ui.rulesInfo = false;
    render();
  },
  openDoom() {
    ui.doomInfo = true;
    render();
  },
  closeDoom() {
    ui.doomInfo = false;
    render();
  },
  openSheet() {
    ui.sheet = true;
    render();
  },
  closeSheet() {
    ui.sheet = false;
    ui.mode = ui.mode && ['target', 'monster'].includes(ui.mode.kind) ? null : ui.mode;
    render();
  },
  pickTarget(d) {
    const m = ui.mode;
    ui.mode = null;
    if (m.ability) useAbility({ target: d.pid });
    else useItem(m.uid, { target: d.pid });
  },
  pickMonster(d) {
    const m = ui.mode;
    ui.mode = null;
    useItem(m.uid, { monster: d.uid });
  },
  applyUpdate() {
    if (ui.update && ui.update.waiting) ui.update.waiting.postMessage('skipWaiting');
    else location.reload();
  },
};

// Ton so früh wie möglich freischalten (jede Berührung, nicht nur Knöpfe) und nach dem Zurückkehren in die App.
document.addEventListener('pointerdown', () => sound.unlock(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sound.unlock();
});

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const h = handlers[el.dataset.act];
  if (!h) return;
  // Klick auf einen Knopf innerhalb einer aufklappbaren Karte soll die Karte nicht umschalten.
  if (el.dataset.act === 'expand' && e.target.closest('button') && e.target.closest('button') !== el) return;
  e.stopPropagation();
  sound.unlock();
  Promise.resolve()
    .then(() => h(el.dataset, el))
    .catch((err) => {
      console.error(err);
      ui.message = err.message;
      render();
    });
});

// Schnellinfo: langes Drücken oder Rechtsklick erklärt Symbole, Würfel, Marken und Leisten.
const hideQuickInfo = installQuickInfo(document.body, { translate: (k) => t(k), esc, });

// Beim Drehen des Geräts zwischen Hoch- und Querformat neu zeichnen, wenn sich die Platzwahl ändert.
let wasRoomy = roomy();
addEventListener('resize', () => {
  if (roomy() === wasRoomy) return;
  wasRoomy = roomy();
  if (ui.screen === 'game') render();
});

// Letzter Zug vor Mitternacht: leises Ticken im Sekundentakt (nur mit Ton, nur sichtbar, ohne Fenster davor).
let tickTock = false;
setInterval(() => {
  const s = ui.state;
  if (ui.screen !== 'game' || !s || s.result || document.hidden) return;
  if (turnsToMidnight(s) !== 1 || ui.queue.length || ui.dice || ui.handoff || ui.menu) return;
  tickTock = !tickTock;
  sound.play(tickTock ? 'tick' : 'tock', 0, 0.3);
}, 1000);

// Wischen auf der Karte blättert bei der Ortswahl zum vorigen oder nächsten Ort. Die Karte folgt dabei
// dem Finger; reicht der Wisch nicht, federt sie zurück.
let touchStart = null;
function springBack(card) {
  if (!card) return;
  const from = card.style.transform;
  card.style.transform = '';
  if (from && !reduceMotion()) card.animate([{ transform: from }, { transform: 'none' }], { duration: 220, easing: SLIDE_EASE });
}
app.addEventListener(
  'touchstart',
  (e) => {
    const ok = ui.screen === 'game' && ui.state && !ui.state.result && ui.state.turn.phase === 'move' && !ui.map && e.target.closest('.stage');
    touchStart = ok && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), axis: null, dx: 0 } : null;
  },
  { passive: true },
);
app.addEventListener(
  'touchmove',
  (e) => {
    if (!touchStart || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStart.x;
    const dy = e.touches[0].clientY - touchStart.y;
    if (!touchStart.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      touchStart.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
    }
    if (touchStart.axis !== 'x') return;
    if (e.cancelable) e.preventDefault();
    const card = focusCard();
    if (!card || reduceMotion()) return;
    touchStart.dx = dx;
    const w = card.parentElement.clientWidth || 360;
    card.getAnimations().forEach((a) => a.cancel());
    card.style.transform = `translateX(${dx}px) rotate(${(dx / w) * slideTilt()}deg)`;
  },
  { passive: false },
);
app.addEventListener(
  'touchend',
  (e) => {
    if (!touchStart) return;
    const st = touchStart;
    touchStart = null;
    if (st.axis !== 'x') return;
    const dx = e.changedTouches[0].clientX - st.x;
    const card = focusCard();
    const w = card?.parentElement.clientWidth || 360;
    const quick = Date.now() - st.t < 260 && Math.abs(dx) > 35;
    if (Math.abs(dx) > Math.min(90, w * 0.22) || quick) handlers.focusStep({ dir: dx < 0 ? '1' : '-1', dx: st.dx });
    else springBack(card);
  },
  { passive: true },
);
app.addEventListener(
  'touchcancel',
  () => {
    if (touchStart?.axis === 'x') springBack(focusCard());
    touchStart = null;
  },
  { passive: true },
);

app.addEventListener('change', async (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const kind = el.dataset.change;
  if (kind === 'setBoss') ui.setup.boss = el.value;
  if (kind === 'setPreset') {
    const L = ui.setup.layout;
    // Von einer Vorlage zu „Benutzerdefiniert“: deren Bausteine als Ausgangspunkt übernehmen.
    if (el.value === 'custom' && L.preset && L.preset !== 'custom') Object.assign(L, E.presetOptions(ix(), L.preset) || {});
    L.preset = el.value;
    saveLayout(ui.pack.meta.id, L);
    render();
  }
  if (kind === 'setDeck') {
    ui.setup.layout.deck = el.value || null;
    saveLayout(ui.pack.meta.id, ui.setup.layout);
    render();
  }
  if (kind === 'setChar') ui.setup.chars[Number(el.dataset.i)] = el.value || null;
  if (kind === 'setName') ui.setup.names[Number(el.dataset.i)] = el.value.trim();
  if (kind === 'renameCurrent') {
    ui.slotName = cleanName(el.value);
    if (!ui.slotName) el.value = currentSaveName();
    await persist();
    return;
  }
  if (kind === 'renameSave') {
    const rec = ui.saves.find((r) => r.slot === el.dataset.slot);
    if (!rec) return;
    rec.name = cleanName(el.value);
    try {
      const { packName, ...store } = rec;
      await db.putSave({ ...store, packName: packName || rec.packName });
    } catch (e) {
      ui.message = e.message;
    }
    if (!rec.name) el.value = saveName(rec);
    return;
  }
  if (kind === 'importFile' && el.files[0]) {
    ui.message = null;
    ui.info = null;
    const res = await importZip(el.files[0]);
    if (res.pack) {
      ui.info = t('menu.imported.ok', { name: res.pack.meta.name, counts: Object.entries(res.counts).filter(([k]) => !k.startsWith('item_') && k !== 'spell' && k !== 'ally').map(([k, v]) => `${k} ${v}`).join(', ') });
      await refreshPacks();
    } else {
      ui.message = `${t('menu.import.fail')} ${res.errors.slice(0, 8).join(' | ')}`;
    }
    el.value = '';
  }
  if (kind !== 'setName') render();
});

// ---------------------------------------------------------------- Service Worker und Start

// Installierte Apps auf Android werden oft nur aus dem Hintergrund zurückgeholt statt neu
// geladen. Dann prüft der Browser nie von selbst auf eine neue Version. Deshalb fragt die App
// beim Start, beim Zurückkehren in die App, wenn das Netz wiederkommt und alle 30 Minuten nach.
const SW_CHECK_MIN_GAP = 60 * 1000;
const SW_CHECK_INTERVAL = 30 * 60 * 1000;

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  let lastCheck = 0;
  const check = (reg, force) => {
    if (!navigator.onLine || (!force && Date.now() - lastCheck < SW_CHECK_MIN_GAP)) return;
    lastCheck = Date.now();
    reg.update().catch(() => {});
  };
  navigator.serviceWorker
    .register('sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const notify = () => {
        if (!navigator.serviceWorker.controller || !reg.waiting) return;
        const fresh = ui.update !== reg;
        ui.update = reg;
        if (fresh && ui.screen === 'start') render();
      };
      const watch = (w) => {
        if (w) w.addEventListener('statechange', () => w.state === 'installed' && notify());
      };
      notify();
      watch(reg.installing);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      check(reg, true);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        notify();
        check(reg);
      });
      window.addEventListener('online', () => check(reg, true));
      setInterval(() => document.visibilityState === 'visible' && check(reg), SW_CHECK_INTERVAL);
    })
    .catch((e) => console.warn('Service Worker nicht registriert:', e));
  // Nur nach einem Update neu laden, nicht bei der allerersten Installation.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || !hadController) return;
    reloaded = true;
    location.reload();
  });
}

async function main() {
  look.applyLook();
  try {
    await loadStrings('de');
    await refreshPacks();
  } catch (e) {
    app.innerHTML = `<p class="toast error">${esc(e.message)}</p>`;
    return;
  }
  render();
  registerSW();
}

main();
