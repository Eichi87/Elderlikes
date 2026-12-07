// Textbausteine: verbindet Sprachdatei (Menütexte) und Paketbegriffe (terms.json).
// Die UI enthält keine festen Spieltexte; alles kommt von hier.

import { safeSvg } from './svg.js';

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
  return `<span class="${cls} ${sym}" title="${esc(term(sym))}" aria-label="${esc(term(sym))}">${svg}</span>`;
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
  if (c.cost) return `<span class="cond cost">${esc(t('cost.res', { n: c.n, res: term(c.cost) }))}</span>`;
  if (c.any) return `<span class="cond any">${symIcon(c.any[0])}<i>/</i>${symIcon(c.any[1])}</span>`;
  if (c.sym === 'sym_a') return `<span class="cond count">${symIcon('sym_a')}<b>${c.n}</b></span>`;
  return `<span class="cond">${symIcon(c.sym)}</span>`;
}

export function condsHtml(conds) {
  return conds.map(condHtml).join('');
}

export function effectText(e) {
  const p = {
    amount: e.amount,
    n: e.n || 1,
    res: resName(e.res),
    deck: term(e.deck),
    die: term(e.die),
    sym: term(e.sym),
  };
  let text = t(`eff.${e.type}`, p);
  if (e.noMonster) text += ' ' + t('eff.noMonster');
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
      }),
    );
  }
  if (def.passive) parts.push(t('use.maxBonus', { amount: def.passive.amount, res: term(def.passive.res) }));
  if (def.cost && def.cost.length) parts.push(t('use.cost', { text: effectsText(def.cost) }));
  if (def.perDay) parts.push(t('use.perDay'));
  return parts.join(' · ');
}
