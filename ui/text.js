// Textbausteine: verbindet Sprachdatei (Menütexte) und Paketbegriffe (terms.json).
// Die UI enthält keine festen Spieltexte; alles kommt von hier.

import { safeSvg } from './svg.js';
import { iconHtml } from './visuals.js';

let strings = {};
let terms = {};
let pack = null;

export async function loadStrings(lang = 'de') {
  const r = await fetch(`ui/i18n/${lang}.json`);
  strings = await r.json();
}

export function setPack(p) {
  pack = p;
  terms = p ? p.terms : {};
}

// Ohne geladenes Paket (z. B. Kurzanleitung im Hauptmenü) gelten die neutralen Begriffe aus der Sprachdatei ("term.*").
const termOf = (key) => terms[key] ?? strings['term.' + key];

export function term(key) {
  return termOf(key) || key;
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export { esc };

/** Übersetzt einen Schlüssel; {platzhalter} werden aus params oder den Paketbegriffen gefüllt. */
export function t(key, params = {}) {
  const s = strings[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? params[k] : termOf(k) !== undefined ? termOf(k) : `{${k}}`));
}

export function symIcon(sym, cls = 'sym') {
  const svg = safeSvg(pack?.dice?.symbols?.[sym]?.svg || '');
  return `<span class="${cls} ${sym}" title="${esc(term(sym))}" aria-label="${esc(term(sym))}" data-tip="${sym}">${svg}</span>`;
}

export function faceHtml(face) {
  if (!face) return '<span class="face empty">?</span>';
  const val = face.sym === 'sym_a' ? `<b class="val">${face.value || 1}</b>` : face.sym === 'sym_e' ? '' : '';
  return `<span class="face">${symIcon(face.sym)}${val}</span>`;
}

export function faceText(face) {
  if (!face) return '?';
  return face.sym === 'sym_a' ? `${face.value || 1} ${term('sym_a')}` : term(face.sym);
}

function resName(res) {
  if (res === 'choice') return t('eff.choice');
  if (res === 'both') return t('eff.both');
  return term(res);
}

export function condHtml(c) {
  if (c.cost === 'clock') return `<span class="cond cost">${esc(t('cost.clock'))}</span>`;
  if (c.cost === 'curse') return `<span class="cond cost">${esc(t('cost.curse'))}</span>`;
  if (c.cost === 'doom') return `<span class="cond cost">${esc(t('cost.doom', { n: c.n || 1 }))}</span>`;
  if (c.cost) return `<span class="cond cost">${esc(t('cost.res', { n: c.n, res: term(c.cost) }))}</span>`;
  if (c.any) return `<span class="cond any">${symIcon(c.any[0])}<i>/</i>${symIcon(c.any[1])}</span>`;
  if (c.sym === 'sym_a') return `<span class="cond count">${symIcon('sym_a')}<b>${c.n}</b></span>`;
  return `<span class="cond">${symIcon(c.sym)}</span>`;
}

export function condsHtml(conds) {
  return conds.map(condHtml).join('');
}

/** Name einer Karte aus modules.json (Eingang, Leiste …). */
function modName(kind, id) {
  const x = ((pack && pack.modules && pack.modules[kind]) || []).find((y) => y.id === id);
  return x ? x.name : id;
}

export function effectText(e) {
  const p = {
    amount: e.amount,
    n: e.n || 1,
    res: resName(e.res),
    deck: term(e.deck),
    die: term(e.die),
    sym: term(e.sym),
    entrance: e.entrance ? modName('entrances', e.entrance) : t('eff.anEntrance'),
    track: e.track ? modName('tracks', e.track) : '',
    group: e.group ? modName('groups', e.group) : '',
    storm_t: term('storm'),
    fragment_t: term('fragment'),
    expedition_t: term('expedition'),
    space: e.space ? modName('expeditions', e.space) : '',
    monster: e.monster ? ((pack && pack.monsters.find((x) => x.id === e.monster)) || {}).name || e.monster : '',
    supply_t: term('supply'),
    adventure: e.adventure ? ((pack && pack.adventures.find((x) => x.id === e.adventure)) || {}).name || e.adventure : '',
  };
  if (e.type === 'choose') return t('eff.choose', { text: (e.options || []).map((o) => effectsText(o)).join(t('eff.or')) });
  let text = t(e.type === 'loseItem' && e.deck ? 'eff.loseItemDeck' : `eff.${e.type}`, p);
  if (e.noMonster) text += ' ' + t('eff.noMonster');
  if (e.target === 'any') return t('eff.any', { text });
  return e.target === 'all' ? t('eff.all', { text }) : text;
}

export function effectsText(list) {
  return list && list.length ? list.map(effectText).join(' · ') : t('eff.none');
}

export function itemUseText(def) {
  const parts = [];
  if (def.use) {
    const u = def.use;
    parts.push(
      t(`use.${u.type}`, {
        die: term(u.die),
        res: resName(u.res),
        amount: u.amount || 1,
        sym: term(u.to),
        slots: u.slots || 1,
        n: u.n || 1,
      }),
    );
  }
  if (def.passive) parts.push(t('use.maxBonus', { amount: def.passive.amount, res: term(def.passive.res) }));
  if (def.cost && def.cost.length) parts.push(t('use.cost', { text: effectsText(def.cost) }));
  if (def.perDay) parts.push(t('use.perDay'));
  return parts.join(' · ');
}

// ---- Effekte als Marken (Symbol + Zahl), damit Belohnung und Strafe auf einen Blick lesbar sind ----

// Ersatzsymbole, wenn das Paket in visuals.json → icons keines liefert.
const FALLBACK = {
  res_health: '❤', res_sanity: '🧠', res_clue: '🔎', res_victory: '🏆', res_key: '🗝', res_doom: '🌑', clock: '🕛',
  choose: '⇄', any: '☝', stage: '⛰', bless: '☀', curse: '☾', track: '▸', entrance: '⌂', gate: '⛩', group: '⚑', encounter: '❖', storm: '🌨', supply: '🥫', lost: '☠', fragment: '◈', amulet: '🔒', expedition: '⛺', special: '☥', skill: '★', relic: '⚱',
  item_common: '🎒', item_rare: '💎', spell: '✦', ally: '🤝', item: '🎒',
  portal: '🌀', monster: '☠', fail: '✖', die: '🎲', all: '👥', heal: '✚',
};
const GOOD = new Set(['gain', 'healFull', 'drawItem', 'gainKey', 'removeDoom', 'addDie', 'openPortal', 'skipClock', 'returnMonster', 'openEntrance', 'retreatTrack', 'bless', 'placeAdventure', 'nextStage', 'revealAdventure', 'closeGate', 'joinGroup', 'drawEncounter', 'removeStorms', 'gainSupply', 'gainFragment', 'gainExpedition', 'placeExpedition']);

/** Symbol für eine Ressource oder einen Begriff: Paketsymbol, sonst ein Ersatz-Emoji. */
function fxIcon(key) {
  return iconHtml(key) || `<span class="fx-ico" aria-hidden="true">${FALLBACK[key] || '•'}</span>`;
}

function resIcons(res) {
  if (res === 'choice') return `${fxIcon('res_health')}<i class="fx-or">/</i>${fxIcon('res_sanity')}`;
  if (res === 'both') return `${fxIcon('res_health')}<i class="fx-or">+</i>${fxIcon('res_sanity')}`;
  return fxIcon(res);
}

/** Ob ein Effekt für die Spieler gut ist (grün) oder schlecht (rot). */
export const effectGood = (e) => GOOD.has(e.type);

/**
 * Ein Effekt als Marke: Symbol und Zahl, grün oder rot. `short` lässt den Namen weg (Kacheln der Übersicht).
 * Der volle Text steht immer in title/aria-label.
 */
export function effectChip(e, { short = false } = {}) {
  const n = e.amount ?? e.n ?? 1;
  let ico = '';
  let num = '';
  let label = '';
  switch (e.type) {
    case 'gain': ico = resIcons(e.res); num = `+${n}`; label = resName(e.res); break;
    case 'lose': ico = resIcons(e.res); num = `−${n}`; label = resName(e.res); break;
    case 'loseMax': ico = resIcons(e.res); num = `−${n}`; label = t('fx.max', { res: resName(e.res) }); break;
    case 'healFull': ico = resIcons(e.res); num = fxIcon('heal'); label = t('fx.full'); break;
    case 'drawItem': ico = fxIcon(e.deck); num = `+${n}`; label = term(e.deck); break;
    case 'gainKey': ico = fxIcon('res_key'); num = `+${n}`; label = term('res_key'); break;
    case 'addDoom': ico = fxIcon('res_doom'); num = `+${n}`; label = term('res_doom'); break;
    case 'removeDoom': ico = fxIcon('res_doom'); num = `−${n}`; label = term('res_doom'); break;
    case 'advanceClock': ico = fxIcon('clock'); num = `+${n}`; label = term('clock'); break;
    case 'addDie': ico = fxIcon('die'); num = '+1'; label = term(e.die); break;
    case 'loseItem': ico = fxIcon(e.deck || 'item'); num = `−${n}`; label = e.deck ? term(e.deck) : t('fx.item'); break;
    case 'loseKey': ico = fxIcon('res_key'); num = '−1'; label = term('res_key'); break;
    case 'skipClock': ico = fxIcon('clock'); num = '✋'; label = t('fx.skipClock'); break;
    case 'returnMonster': ico = fxIcon('monster'); num = '↩'; label = t('fx.returnMonster'); break;
    case 'choose': ico = fxIcon('choose'); label = effectText(e); break;
    case 'placeAdventure': case 'nextStage': case 'revealAdventure': case 'discardAdventure': ico = fxIcon('stage'); label = effectText(e); break;
    case 'bless': ico = fxIcon('bless'); label = t('fx.bless'); break;
    case 'curse': ico = fxIcon('curse'); label = t('fx.curse'); break;
    case 'advanceTrack': ico = fxIcon('track'); num = `+${n}`; label = modName('tracks', e.track); break;
    case 'retreatTrack': ico = fxIcon('track'); num = `−${n}`; label = modName('tracks', e.track); break;
    case 'closeEntrance': case 'openEntrance': case 'flipEntrance': ico = fxIcon('entrance'); label = effectText(e); break;
    case 'openGate': case 'closeGate': ico = fxIcon('gate'); label = effectText(e); break;
    case 'joinGroup': case 'leaveGroup': ico = fxIcon('group'); label = effectText(e); break;
    case 'placeStorms': ico = fxIcon('storm'); num = `+${n}`; label = term('storm'); break;
    case 'removeStorms': ico = fxIcon('storm'); num = `−${n}`; label = term('storm'); break;
    case 'gainSupply': ico = fxIcon('supply'); num = `+${n}`; label = term('supply'); break;
    case 'loseSupply': ico = fxIcon('supply'); num = `−${n}`; label = term('supply'); break;
    case 'gainExpedition': ico = fxIcon('expedition'); num = `+${n}`; label = term('expedition'); break;
    case 'loseExpedition': ico = fxIcon('expedition'); num = `−${n}`; label = term('expedition'); break;
    case 'placeExpedition': case 'removeExpedition': ico = fxIcon('expedition'); label = effectText(e); break;
    case 'placeSpecial': ico = fxIcon('special'); label = effectText(e); break;
    case 'gainFragment': ico = fxIcon('fragment'); num = `+${n}`; label = term('fragment'); break;
    case 'loseFragment': ico = fxIcon('fragment'); num = `−${n}`; label = term('fragment'); break;
    case 'activateAmulet': ico = fxIcon('amulet'); label = effectText(e); break;
    case 'flipTrack': ico = fxIcon('track'); label = effectText(e); break;
    case 'respawnMonster': ico = fxIcon('monster'); label = effectText(e); break;
    case 'loseGame': ico = fxIcon('lost'); label = effectText(e); break;
    case 'drawEncounter': ico = fxIcon('encounter'); label = effectText(e); break;
    case 'openPortal': ico = fxIcon('portal'); label = term('portal'); break;
    case 'spawnMonster': ico = fxIcon('monster'); label = term('monster'); break;
    case 'failAdventure': ico = fxIcon('fail'); label = t('fx.fail'); break;
    case 'discardDice': ico = symIcon(e.sym, 'sym fx-sym'); num = '✖'; label = t('fx.discard'); break;
    default: ico = fxIcon(''); label = effectText(e);
  }
  const all = e.target === 'all' ? `<span class="fx-all" aria-hidden="true">${FALLBACK.all}</span>` : e.target === 'any' ? `<span class="fx-all" aria-hidden="true">${FALLBACK.any}</span>` : '';
  const full = effectText(e);
  const name = short && num ? '' : `<span class="fx-name">${esc(label)}</span>`;
  const tone = e.type === 'choose' ? 'neutral' : effectGood(e) ? 'good' : 'bad';
  return `<span class="chip ${tone}" title="${esc(full)}" aria-label="${esc(full)}" role="img">${all}${ico}${num ? `<b class="fx-n">${num}</b>` : ''}${name}</span>`;
}

/** Liste von Effekten als Marken; leer → Gedankenstrich. */
export function effectChips(list, opts) {
  return list && list.length ? list.map((e) => effectChip(e, opts)).join('') : `<span class="chip none">${esc(t('eff.none'))}</span>`;
}
