// Paket-Validator: prüft Paketdateien gegen die JSON-Schemas in diesem Ordner
// und führt zusätzliche Querverweis-Prüfungen durch. Läuft im Browser und in Node.
// Unterstützt die Teilmenge von JSON Schema, die die Schemas hier verwenden.

// Wie engine/game.js ANY_TARGET: Effekte, die mit target "any" einer Figur nach Wahl gelten.
const ANY_TARGET = new Set(['gain', 'lose', 'loseMax', 'healFull', 'drawItem', 'loseItem', 'bless', 'curse', 'gainFragment', 'loseFragment']);

export const PACK_FILES = Object.freeze({
  'pack.json': 'pack.schema.json',
  'terms.json': 'terms.schema.json',
  'dice.json': 'dice.schema.json',
  'characters.json': 'characters.schema.json',
  'adventures.json': 'adventures.schema.json',
  'monsters.json': 'monsters.schema.json',
  'bosses.json': 'bosses.schema.json',
  'events.json': 'events.schema.json',
  'items.json': 'items.schema.json',
});
// Optionale JSON-Dateien mit eigenem Schema.
export const OPTIONAL_JSON = Object.freeze({ 'sounds.json': 'sounds.schema.json', 'visuals.json': 'visuals.schema.json', 'modules.json': 'modules.schema.json' });
export const SCHEMA_FILES = Object.freeze(['common.schema.json', ...new Set([...Object.values(PACK_FILES), ...Object.values(OPTIONAL_JSON)])]);
export const OPTIONAL_FILES = Object.freeze(['theme.css', ...Object.keys(OPTIONAL_JSON)]);

const typeOf = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : Number.isInteger(v) ? 'integer' : typeof v);

function resolveRef(ref, schemas, current) {
  const [file, pointer] = ref.split('#');
  const root = file ? schemas[file] : current;
  if (!root) throw new Error(`Schema nicht gefunden: ${ref}`);
  let node = root;
  for (const part of (pointer || '').split('/').filter(Boolean)) node = node[part];
  if (!node) throw new Error(`Verweis nicht auflösbar: ${ref}`);
  return { node, root };
}

function validateNode(value, schema, path, errors, schemas, root) {
  if (schema.$ref) {
    const { node, root: r } = resolveRef(schema.$ref, schemas, root);
    return validateNode(value, node, path, errors, schemas, r);
  }
  const t = typeOf(value);
  if (schema.const !== undefined && value !== schema.const) {
    errors.push(`${path}: muss ${JSON.stringify(schema.const)} sein`);
    return;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path}: unzulässiger Wert ${JSON.stringify(value)} (erlaubt: ${schema.enum.join(', ')})`);
    return;
  }
  if (schema.type) {
    const ok = schema.type === t || (schema.type === 'number' && (t === 'integer' || t === 'number'));
    if (!ok) {
      errors.push(`${path}: erwartet ${schema.type}, gefunden ${t}`);
      return;
    }
  }
  if (t === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: Text zu kurz`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path}: Text zu lang (max. ${schema.maxLength})`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: Format ungültig (${schema.pattern})`);
  }
  if (t === 'integer' || t === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: kleiner als ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: größer als ${schema.maximum}`);
  }
  if (t === 'array') {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: mindestens ${schema.minItems} Einträge nötig`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path}: höchstens ${schema.maxItems} Einträge erlaubt`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) errors.push(`${path}: Einträge doppelt`);
    if (schema.items) value.forEach((v, i) => validateNode(v, schema.items, `${path}[${i}]`, errors, schemas, root));
  }
  if (t === 'object') {
    const props = schema.properties || {};
    for (const key of schema.required || []) if (!(key in value)) errors.push(`${path}: Feld "${key}" fehlt`);
    for (const [key, v] of Object.entries(value)) {
      if (props[key]) validateNode(v, props[key], `${path}.${key}`, errors, schemas, root);
      else if (schema.additionalProperties === false) errors.push(`${path}: unbekanntes Feld "${key}"`);
      else if (typeof schema.additionalProperties === 'object') validateNode(v, schema.additionalProperties, `${path}.${key}`, errors, schemas, root);
    }
  }
}

export function validateSchema(value, schemaFile, schemas, label = schemaFile) {
  const errors = [];
  validateNode(value, schemas[schemaFile], label, errors, schemas, schemas[schemaFile]);
  return errors;
}

// ---------------------------------------------------------------- Querverweise

function checkSounds(def, errors) {
  for (const [cue, spec] of Object.entries(def.cues || {})) {
    const kinds = ['file', 'synth', 'off'].filter((k) => k in spec);
    if (kinds.length !== 1) errors.push(`sounds.json.cues.${cue}: genau eines von file, synth, off angeben`);
  }
}

/** Alle Audiodateien, auf die sounds.json verweist (Klänge und Musik). */
export function soundFiles(def) {
  return assetList({ sounds: def }).map((a) => a.path);
}

/** Höchstgröße je Art von Paketdatei in Bytes. */
export const ASSET_LIMITS = Object.freeze({
  sound: 2 * 1024 * 1024,
  music: 8 * 1024 * 1024,
  image: 2 * 1024 * 1024,
  font: 1024 * 1024,
});
/** Höchstgröße aller Paketdateien zusammen. */
export const ASSET_TOTAL_LIMIT = 40 * 1024 * 1024;

/**
 * Alle Binärdateien, auf die ein Paket verweist: [{ path, kind }], kind ∈ sound, music, image, font.
 * `pack` braucht nur die Felder sounds und visuals (Inhalt von sounds.json und visuals.json).
 */
export function assetList(pack) {
  const out = new Map();
  const add = (path, kind) => path && !out.has(path) && out.set(path, kind);
  const snd = pack && pack.sounds;
  for (const c of Object.values((snd && snd.cues) || {})) add(c && c.file, 'sound');
  for (const tr of Object.values((snd && snd.music && snd.music.tracks) || {})) add(tr && tr.file, 'music');
  const vis = pack && pack.visuals;
  if (vis) {
    add(vis.cover, 'image');
    add(vis.background, 'image');
    for (const f of Object.values(vis.cards || {})) add(f, 'image');
    for (const ic of Object.values(vis.icons || {})) add(ic && ic.file, 'image');
    add(vis.clockFace && vis.clockFace.image, 'image');
    for (const f of Object.values(vis.fonts || {})) add(f, 'font');
  }
  return [...out].map(([path, kind]) => ({ path, kind }));
}

function checkVisuals(def, ids, errors) {
  // `base`: Bild der Basis (Seemannsheim o. Ä.), ab App 0.32.1.
  const known = new Set(['base', ...Object.values(ids).flatMap((s) => [...s])]);
  for (const id of Object.keys(def.cards || {})) {
    if (!known.has(id)) errors.push(`visuals.json.cards: unbekannte Karte "${id}"`);
  }
  for (const [k, ic] of Object.entries(def.icons || {})) {
    const kinds = ['svg', 'file'].filter((x) => x in ic);
    if (kinds.length !== 1) errors.push(`visuals.json.icons.${k}: genau eines von svg, file angeben`);
  }
}

/** Vergleicht zwei SemVer-Angaben "a.b.c". Ergebnis < 0, 0 oder > 0. */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

function eachEffect(list, fn, where) {
  (list || []).forEach((e, i) => {
    fn(e, `${where}[${i}]`);
    // Effekte zur Wahl (choose) werden mitgeprüft.
    (e.options || []).forEach((o, k) => eachEffect(o, fn, `${where}[${i}].options[${k}]`));
  });
}

function checkConds(conds, where, errors, ctx) {
  const counts = conds.filter((c) => c.sym === 'sym_a');
  if (counts.length > 1) errors.push(`${where}: höchstens eine Zählbedingung (sym_a) pro Aufgabe`);
  for (const [i, c] of conds.entries()) {
    const kinds = ['sym', 'any', 'cost'].filter((k) => k in c);
    if (kinds.length !== 1) errors.push(`${where}[${i}]: genau eines von sym, any, cost angeben`);
    if (c.sym && c.sym !== 'sym_a' && c.n) errors.push(`${where}[${i}]: "n" nur bei sym_a`);
    if (c.sym === 'sym_a' && !c.n) errors.push(`${where}[${i}]: sym_a braucht "n"`);
    if (c.cost && !['clock', 'curse'].includes(c.cost) && !c.n) errors.push(`${where}[${i}]: Kosten brauchen "n"`);
    if (c.cost === 'curse' && ctx && !ctx.roles.has('curse')) errors.push(`${where}[${i}]: Fluch als Kosten braucht einen Würfel mit role "curse"`);
  }
  if (!conds.some((c) => !c.cost)) errors.push(`${where}: mindestens eine Würfelbedingung nötig`);
}

const EFFECT_NEEDS = {
  gain: ['res', 'amount'],
  lose: ['res', 'amount'],
  loseMax: ['res', 'amount'],
  healFull: ['res'],
  drawItem: ['deck'],
  addDie: ['die'],
  discardDice: ['sym'],
  choose: ['options'],
  advanceTrack: ['track'],
  placeAdventure: ['adventure'],
  joinGroup: ['group'],
  retreatTrack: ['track'],
};

function checkEffect(e, where, errors, ctx) {
  for (const f of EFFECT_NEEDS[e.type] || []) if (!(f in e)) errors.push(`${where}: Effekt "${e.type}" braucht "${f}"`);
  if (e.die && !ctx.dice[e.die]) errors.push(`${where}: unbekannter Würfel "${e.die}"`);
  if (e.type === 'gain' && ['choice', 'res_victory'].includes(e.res)) errors.push(`${where}: "gain" mit ${e.res} nicht erlaubt`);
  if (e.type === 'loseMax' && !['res_health', 'res_sanity', 'choice'].includes(e.res)) errors.push(`${where}: "loseMax" nur für Ausdauer/Seele`);
  if (e.options && e.type !== 'choose') errors.push(`${where}: "options" nur bei "choose"`);
  if (e.target === 'any' && !(ANY_TARGET.has(e.type) && !['res_key', 'res_doom'].includes(e.res))) errors.push(`${where}: target "any" nur bei Effekten, die eine Figur betreffen (nicht Siegel/Verhängnis)`);
  if (e.type === 'bless' && !ctx.roles.has('blessing')) errors.push(`${where}: "bless" braucht einen Würfel mit role "blessing"`);
  if (e.type === 'curse' && !ctx.roles.has('curse')) errors.push(`${where}: "curse" braucht einen Würfel mit role "curse"`);
  if (e.group && ctx.groups && !ctx.groups.has(e.group)) errors.push(`${where}: unbekannte Gruppe "${e.group}"`);
  if (e.adventure && ctx.adventures && !ctx.adventures.has(e.adventure)) errors.push(`${where}: unbekanntes Abenteuer "${e.adventure}"`);
  if (e.advDeck && ctx.advDecks && !ctx.advDecks.has(e.advDeck)) errors.push(`${where}: unbekannter Abenteuerstapel "${e.advDeck}"`);
  if (['gainFragment', 'loseFragment', 'activateAmulet'].includes(e.type) && ctx.fragments === false) errors.push(`${where}: "${e.type}" braucht Fragmente in modules.json`);
  if (e.type === 'placeSpecial' && ctx.specialGroups && !ctx.specialGroups.has(e.specialGroup)) errors.push(`${where}: "placeSpecial" braucht eine bekannte "specialGroup"`);
  if (['gainExpedition', 'loseExpedition'].includes(e.type) && ctx.expeditions === false) errors.push(`${where}: "${e.type}" braucht Expeditionsfelder in modules.json`);
  if (e.pool && ctx.pools && !ctx.pools.has(e.pool)) errors.push(`${where}: unbekannter Monstervorrat "${e.pool}"`);
  if (e.pool && e.type !== 'spawnMonster') errors.push(`${where}: "pool" nur bei "spawnMonster"`);
  if (e.type === 'flipTrack' && !e.track) errors.push(`${where}: Effekt "flipTrack" braucht "track"`);
  if (['placeStorms', 'removeStorms'].includes(e.type) && ctx.storms === false) errors.push(`${where}: "${e.type}" braucht Sturmmarken in modules.json`);
  if (e.eventDeck && ctx.eventDecks && !ctx.eventDecks.has(e.eventDeck)) errors.push(`${where}: unbekannter Ereignisstapel "${e.eventDeck}"`);
  if (e.type === 'nextStage' && !e.advDeck && !e.eventDeck) errors.push(`${where}: nextStage braucht "advDeck" oder "eventDeck"`);
  if (e.track && !(ctx.tracks || new Set()).has(e.track)) errors.push(`${where}: unbekannte Leiste "${e.track}"`);
  if (e.entrance && !(ctx.entrances || new Set()).has(e.entrance)) errors.push(`${where}: unbekannter Eingang "${e.entrance}"`);
  if (e.track && !['advanceTrack', 'retreatTrack', 'flipTrack'].includes(e.type)) errors.push(`${where}: "track" nur bei advanceTrack/retreatTrack/flipTrack`);
  if (e.entrance && !/Entrance$/.test(e.type)) errors.push(`${where}: "entrance" nur bei Eingangseffekten`);
}

/**
 * Prüft ein vollständig geladenes Paket. Rückgabe: { errors, counts }.
 * `data` enthält die geparsten Dateien unter ihren Dateinamen.
 */
export function validatePackData(data, schemas, { packFormat, engineVersion } = {}) {
  const errors = [];
  for (const [file, schemaFile] of Object.entries(PACK_FILES)) {
    if (data[file] === undefined) {
      errors.push(`${file}: Datei fehlt`);
      continue;
    }
    errors.push(...validateSchema(data[file], schemaFile, schemas, file));
  }
  for (const [file, schemaFile] of Object.entries(OPTIONAL_JSON)) {
    if (data[file] !== undefined) errors.push(...validateSchema(data[file], schemaFile, schemas, file));
  }
  if (errors.length) return { errors, counts: {} };
  if (data['sounds.json']) checkSounds(data['sounds.json'], errors);

  const meta = data['pack.json'];
  if (packFormat !== undefined && meta.packFormat !== packFormat) {
    errors.push(`pack.json: Paketformat ${meta.packFormat} wird nicht unterstützt (erwartet ${packFormat})`);
  }
  if (engineVersion && meta.minEngine && compareVersions(meta.minEngine, engineVersion) > 0) {
    errors.push(`pack.json: Paket braucht App-Version ${meta.minEngine} oder neuer (installiert: ${engineVersion})`);
  }
  const dice = data['dice.json'].dice;
  const ctx = { dice, roles: new Set(Object.values(dice).map((d) => d.role)) };
  for (const role of ['blessing', 'curse']) {
    const list = Object.entries(dice).filter(([, d]) => d.role === role);
    if (list.length > 1) errors.push(`dice.json: höchstens ein Würfel mit role "${role}"`);
    if (list.some(([, d]) => d.count !== 1)) errors.push(`dice.json: Würfel mit role "${role}" braucht count 1`);
  }
  const terms = data['terms.json'];
  if (!Object.values(dice).some((d) => d.role === 'standard')) errors.push('dice.json: mindestens ein Würfel mit role "standard" nötig');
  for (const [id, d] of Object.entries(dice)) {
    if (!/^die_[a-z0-9_]+$/.test(id)) errors.push(`dice.json: ungültige Würfel-ID "${id}"`);
    if (!terms[id]) errors.push(`terms.json: Begriff für Würfel "${id}" fehlt`);
    d.faces.forEach((f, i) => {
      if (f.sym === 'sym_a' && !f.value) errors.push(`dice.json: ${id}.faces[${i}] braucht "value"`);
      if (f.sym !== 'sym_a' && f.value) errors.push(`dice.json: ${id}.faces[${i}] "value" nur bei sym_a`);
    });
  }

  const ids = {};
  for (const file of ['characters.json', 'adventures.json', 'monsters.json', 'bosses.json', 'events.json', 'items.json']) {
    const seen = new Set();
    for (const x of data[file]) {
      if (seen.has(x.id)) errors.push(`${file}: ID "${x.id}" doppelt`);
      seen.add(x.id);
    }
    ids[file] = seen;
  }
  // Module (modules.json, ab 0.15.0): IDs je Modul eindeutig, Effekte gültig.
  const mods = data['modules.json'] || {};
  // Abenteuer- und Ereignisstapel (§26): ohne "deck" gehört eine Karte zum Hauptstapel "main".
  const advs = data['adventures.json'];
  ctx.adventures = new Set(advs.map((a) => a.id));
  ctx.advDecks = new Set(advs.filter((a) => !a.portal && !a.special).map((a) => a.deck || 'main'));
  ctx.eventDecks = new Set(data['events.json'].map((e) => e.deck || 'main'));
  ctx.tracks = new Set((mods.tracks || []).map((x) => x.id));
  ctx.groups = new Set((mods.groups || []).map((x) => x.id));
  ctx.storms = (mods.storms || []).length > 0;
  ctx.fragments = (mods.fragments || []).length > 0;
  ctx.specialGroups = new Set(advs.filter((a) => a.special && a.specialGroup).map((a) => a.specialGroup));
  ctx.expeditions = (mods.expeditions || []).length > 0;
  ctx.pools = new Set(data['monsters.json'].filter((m) => m.pool).map((m) => m.pool));
  for (const fr of mods.fragments || []) if (!dice[fr.die]) errors.push(`modules.json.fragments:${fr.id}: unbekannter Würfel "${fr.die}"`);
  for (const m of data['monsters.json']) {
    if (m.ransom && !m.pool) errors.push(`monsters.json:${m.id}: "ransom" nur mit "pool"`);
    if (m.contract && m.pool) errors.push(`monsters.json:${m.id}: Auftrag kann nicht in einem eigenen Vorrat liegen`);
  }
  ctx.entrances = new Set((mods.entrances || []).map((x) => x.id));
  for (const key of ['phobias', 'epitaphs', 'battles', 'entrances', 'tracks', 'decks', 'presets', 'encounters', 'groups', 'storms', 'fragments', 'expeditions']) {
    const seen = new Set();
    for (const x of mods[key] || []) {
      if (seen.has(x.id)) errors.push(`modules.json.${key}: ID "${x.id}" doppelt`);
      seen.add(x.id);
    }
    ids['modules.json:' + key] = seen;
  }
  for (const ph of mods.phobias || []) {
    const w = `modules.json.phobias:${ph.id}`;
    eachEffect(ph.immediate, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.immediate`);
    (ph.triggers || []).forEach((tr, i) => eachEffect(tr.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.triggers[${i}]`));
    if (!ph.immediate && !ph.triggers && !ph.rules) errors.push(`${w}: braucht "immediate", "triggers" oder "rules"`);
  }
  for (const ep of mods.epitaphs || []) eachEffect(ep.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.epitaphs:${ep.id}.effects`);
  for (const b of mods.battles || []) {
    const w = `modules.json.battles:${b.id}`;
    for (const k of ['start', 'onTurn', 'bossAttack']) eachEffect(b[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.${k}`);
    if (!b.first && (b.onTurn || b.bossAttack)) errors.push(`${w}: Kampfereignis (ohne "first") hat nur "start"`);
  }
  if (mods.battles && !mods.battles.some((b) => b.first)) errors.push('modules.json.battles: mindestens eine Karte mit "first" nötig');
  for (const en of mods.entrances || []) {
    const w = `modules.json.entrances:${en.id}`;
    for (const side of [en, en.back].filter(Boolean)) {
      (side.actions || []).forEach((a, i) => eachEffect(a.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}${side === en ? '' : '.back'}.actions[${i}]`));
      if (side.advDeck && !ctx.advDecks.has(side.advDeck)) errors.push(`${w}: unbekannter Abenteuerstapel "${side.advDeck}"`);
    }
  }
  for (const sp of mods.expeditions || []) eachEffect(sp.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.expeditions:${sp.id}.effects`);
  if (mods.exhibit) mods.exhibit.actions.forEach((a, i) => eachEffect(a.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.exhibit.actions[${i}]`));
  for (const tr of mods.tracks || []) {
    const w = `modules.json.tracks:${tr.id}`;
    if ((tr.start || 0) > tr.length) errors.push(`${w}: "start" liegt außerhalb der Leiste`);
    for (const f of [...(tr.spaces || []), ...((tr.back && tr.back.spaces) || [])]) {
      if (f.at > tr.length) errors.push(`${w}.spaces: Feld ${f.at} außerhalb der Leiste`);
      eachEffect(f.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.spaces.${f.at}`);
    }
  }
  for (const en of mods.encounters || []) {
    eachEffect(en.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.encounters:${en.id}.effects`);
    (en.options || []).forEach((o, i) => eachEffect(o, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.encounters:${en.id}.options[${i}]`));
  }
  if (advs.some((a) => a.encounter) && !(mods.encounters || []).length) errors.push('adventures.json: "encounter" braucht Begegnungskarten in modules.json');
  for (const a of advs) {
    for (const [i, t] of a.tasks.entries()) if (t.group && !ctx.groups.has(t.group)) errors.push(`adventures.json:${a.id}.tasks[${i}]: unbekannte Gruppe "${t.group}"`);
    if (a.groupReward) {
      if (!ctx.groups.has(a.groupReward.group)) errors.push(`adventures.json:${a.id}.groupReward: unbekannte Gruppe "${a.groupReward.group}"`);
      eachEffect(a.groupReward.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `adventures.json:${a.id}.groupReward`);
    }
  }
  // Bausteine (§24): Eingänge, Leisten und Stapel bringen optional Aufbau, Mitternacht, Spezialabenteuer, Schwellen mit.
  const blockCheck = (b, w) => {
    for (const id of b.specials || []) if (!advs.some((a) => a.id === id && a.special)) errors.push(`${w}: "${id}" ist kein Spezialabenteuer`);
    eachEffect(b.setup, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.setup`);
    eachEffect(b.midnight, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.midnight`);
    for (const [i, th] of (b.poolThresholds || []).entries()) {
      if (!ctx.pools.has(th.pool)) errors.push(`${w}.poolThresholds[${i}]: unbekannter Monstervorrat "${th.pool}"`);
      eachEffect(th.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.poolThresholds[${i}]`);
    }
  };
  for (const en of mods.entrances || []) blockCheck(en, `modules.json.entrances:${en.id}`);
  for (const tr of mods.tracks || []) blockCheck(tr, `modules.json.tracks:${tr.id}`);
  for (const dk of mods.decks || []) {
    const w = `modules.json.decks:${dk.id}`;
    const deck = dk.adventures || dk.id;
    if (advs.filter((a) => !a.portal && !a.special && (a.deck || 'main') === deck).length < 6) errors.push(`${w}: Abenteuerstapel "${deck}" braucht mindestens 6 Abenteuer`);
    if (dk.eventDeck && !ctx.eventDecks.has(dk.eventDeck)) errors.push(`${w}: unbekannter Ereignisstapel "${dk.eventDeck}"`);
    blockCheck(dk, w);
  }
  const mech = mods.mechanics || {};
  for (const [k, def] of Object.entries(mech)) {
    eachEffect(def.setup, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.mechanics.${k}.setup`);
    eachEffect(def.noSupply, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.mechanics.${k}.noSupply`);
  }
  if (mech.gates && !advs.some((a) => a.portal)) errors.push('modules.json.mechanics.gates: Tore brauchen Portal-Abenteuer');
  if (mech.fragments && !ctx.fragments) errors.push('modules.json.mechanics.fragments: braucht Splitter in modules.json');
  if (mech.expedition && !ctx.expeditions) errors.push('modules.json.mechanics.expedition: braucht Expeditionsfelder in modules.json');
  // Vorlagen (§24.0): Bausteine, die sinnvoll zusammenpassen; nur Verweise auf Vorhandenes.
  for (const pr of mods.presets || []) {
    const w = `modules.json.presets:${pr.id}`;
    for (const id of pr.entrances || []) if (!ctx.entrances.has(id)) errors.push(`${w}: unbekannter Eingang "${id}"`);
    for (const id of pr.tracks || []) if (!ctx.tracks.has(id)) errors.push(`${w}: unbekannte Leiste "${id}"`);
    if (pr.deck && !(mods.decks || []).some((d) => d.id === pr.deck)) errors.push(`${w}: unbekannter Stapel "${pr.deck}"`);
    for (const k of Object.keys(pr.mech || {})) if (!mech[k]) errors.push(`${w}: Mechanik "${k}" fehlt in modules.json.mechanics`);
  }
  for (const [kind, list] of Object.entries(mods.flavor || {}))
    list.forEach((e, i) => {
      if (e && typeof e === 'object' && e.boss && !ids['bosses.json'].has(e.boss)) errors.push(`modules.json.flavor.${kind}[${i}]: unbekannter Erzfeind "${e.boss}"`);
    });
  if (mech.storms && !ctx.storms) errors.push('modules.json.mechanics.storms: braucht Sturmmarken in modules.json');
  for (const st of mods.storms || []) eachEffect(st.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `modules.json.storms:${st.id}.effects`);
  if (data['visuals.json']) checkVisuals(data['visuals.json'], ids, errors);

  const bonusDice = new Set(Object.entries(dice).filter(([, d]) => d.role === 'bonus').map(([id]) => id));
  for (const c of data['characters.json']) {
    const w = `characters.json:${c.id}`;
    for (const [i, st] of c.start.entries()) {
      if (!st.deck && !st.res) errors.push(`${w}.start[${i}]: "deck" oder "res" angeben`);
    }
    const a = c.ability;
    if (['rerollDice', 'healStart', 'extraDie'].includes(a.type) && a.per !== 'day') errors.push(`${w}: Fähigkeit "${a.type}" braucht per "day"`);
    if (['freeReroll', 'changeFace'].includes(a.type) && !a.per) errors.push(`${w}: Fähigkeit "${a.type}" braucht "per"`);
    if (a.type === 'changeFace' && (!a.from || !a.to)) errors.push(`${w}: changeFace braucht "from" und "to"`);
    if (a.type === 'healStart' && !a.res) errors.push(`${w}: healStart braucht "res"`);
    if (a.type === 'extraDie' && !bonusDice.has(a.die)) errors.push(`${w}: extraDie braucht einen Bonuswürfel`);
  }

  const adventures = data['adventures.json'];
  if (adventures.filter((a) => !a.portal && !a.special && !a.deck).length < 6) errors.push('adventures.json: mindestens 6 normale Abenteuer (ohne "deck") nötig');
  for (const a of adventures) {
    const w = `adventures.json:${a.id}`;
    a.tasks.forEach((t, i) => checkConds(t.conds, `${w}.tasks[${i}]`, errors, ctx));
    (a.monsterSlots || []).forEach((m, i) => {
      if (m.type !== 'extra' && (m.task === undefined || m.task >= a.tasks.length)) errors.push(`${w}.monsterSlots[${i}]: gültiges "task" nötig`);
      if (m.type === 'partial') {
        const n = m.task !== undefined && a.tasks[m.task] ? a.tasks[m.task].conds.length : 0;
        if (!m.covers || m.covers.some((c) => c >= n)) errors.push(`${w}.monsterSlots[${i}]: "covers" ungültig`);
        else if (m.covers.length >= n) errors.push(`${w}.monsterSlots[${i}]: "partial" muss Bedingungen übrig lassen`);
      }
      if (m.type !== 'partial' && m.covers) errors.push(`${w}.monsterSlots[${i}]: "covers" nur bei partial`);
    });
    if (a.lock && !dice[a.lock]) errors.push(`${w}: unbekannter Würfel "${a.lock}"`);
    for (const k of ['reward', 'penalty', 'terror', 'midnight', 'onEnter']) eachEffect(a[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.${k}`);
    if (a.back) for (const k of ['onReveal', 'midnight']) eachEffect(a.back[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.back.${k}`);
    if (a.special && (a.portal || a.deck)) errors.push(`${w}: Spezialabenteuer ohne "portal" und "deck"`);
    if (a.specialGroup && !a.special) errors.push(`${w}: "specialGroup" nur bei Spezialabenteuern`);
    if (a.chamber && (a.special || a.portal || !a.back)) errors.push(`${w}: Kammer ("chamber") nur bei normalen Abenteuern mit Rückseite`);
    if (a.chamber) checkConds(a.chamber.conds, `${w}.chamber`, errors, ctx);
    if (a.chamber) eachEffect(a.chamber.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.chamber.effects`);
  }
  for (const m of data['monsters.json']) {
    const w = `monsters.json:${m.id}`;
    checkConds(m.task, `${w}.task`, errors, ctx);
    if (m.boss && !ids['bosses.json'].has(m.boss)) errors.push(`${w}: unbekannter Erzfeind "${m.boss}"`);
    if (m.lock && !dice[m.lock]) errors.push(`${w}: unbekannter Würfel "${m.lock}"`);
    for (const k of ['onDefeat', 'midnight', 'ransom']) eachEffect(m[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.${k}`);
    if (m.contract) eachEffect(m.contract.reward, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.contract.reward`);
    const rq = m.requires || {};
    if (rq.entrance && !ctx.entrances.has(rq.entrance)) errors.push(`${w}.requires: unbekannter Eingang "${rq.entrance}"`);
    if (rq.track && !ctx.tracks.has(rq.track)) errors.push(`${w}.requires: unbekannte Leiste "${rq.track}"`);
    if (rq.deck && !(mods.decks || []).some((d) => d.id === rq.deck)) errors.push(`${w}.requires: unbekannter Stapel "${rq.deck}"`);
    if (rq.mechanic && !mech[rq.mechanic]) errors.push(`${w}.requires: Mechanik "${rq.mechanic}" fehlt in modules.json.mechanics`);
  }
  for (const b of data['bosses.json']) {
    const w = `bosses.json:${b.id}`;
    checkConds(b.fight, `${w}.fight`, errors, ctx);
    if (b.fight.some((c) => c.cost)) errors.push(`${w}.fight: keine Kosten im Endkampf`);
    if (b.monsterSpaces.some((x) => x > b.doom)) errors.push(`${w}: Monsterfeld außerhalb der Leiste`);
    for (const f of b.doomSpaces || []) {
      if (f.at >= b.doom) errors.push(`${w}.doomSpaces: Feld ${f.at} muss vor dem letzten Feld liegen`);
      eachEffect(f.effects, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.doomSpaces.${f.at}`);
    }
    if (new Set((b.doomSpaces || []).map((f) => f.at)).size !== (b.doomSpaces || []).length) errors.push(`${w}.doomSpaces: Feld doppelt`);
    for (const k of ['setup', 'attack', 'midnight']) eachEffect(b[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.${k}`);
  }
  for (const ev of data['events.json']) {
    const w = `events.json:${ev.id}`;
    if (ev.lock && !dice[ev.lock]) errors.push(`${w}: unbekannter Würfel "${ev.lock}"`);
    for (const k of ['immediate', 'nextMidnight', 'terror']) eachEffect(ev[k], (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.${k}`);
    (ev.options || []).forEach((o, i) => eachEffect(o, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.options[${i}]`));
  }
  for (const it of data['items.json']) {
    const w = `items.json:${it.id}`;
    if (!it.use && !it.passive) errors.push(`${w}: "use" oder "passive" nötig`);
    if (it.use) {
      const u = it.use;
      if (u.type === 'addDie' && !bonusDice.has(u.die)) errors.push(`${w}: addDie braucht einen Bonuswürfel`);
      if (['heal', 'healFull'].includes(u.type) && !u.res) errors.push(`${w}: "${u.type}" braucht "res"`);
      if (u.type === 'heal' && !u.amount) errors.push(`${w}: heal braucht "amount"`);
      if (u.type === 'changeFace' && !u.to) errors.push(`${w}: changeFace braucht "to"`);
      if (u.type === 'hold' && it.deck !== 'spell') errors.push(`${w}: "hold" nur für Zauber`);
    }
    if (it.perDay && !['ally', 'skill'].includes(it.deck)) errors.push(`${w}: "perDay" nur für Verbündete und Fertigkeiten`);
    if (it.use && it.use.type === 'restoreDice' && !it.use.die) errors.push(`${w}: restoreDice braucht "die"`);
    eachEffect(it.after, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.after`);
    eachEffect(it.cost, (e, ww) => checkEffect(e, ww, errors, ctx), `${w}.cost`);
  }

  const counts = {
    characters: data['characters.json'].length,
    adventures: adventures.filter((a) => !a.portal && !a.special && !a.deck).length,
    portals: adventures.filter((a) => a.portal).length,
    monsters: data['monsters.json'].length,
    bosses: data['bosses.json'].length,
    events: data['events.json'].length,
    items: data['items.json'].length,
    item_common: data['items.json'].filter((i) => i.deck === 'item_common').length,
    item_rare: data['items.json'].filter((i) => i.deck === 'item_rare').length,
    spell: data['items.json'].filter((i) => i.deck === 'spell').length,
    ally: data['items.json'].filter((i) => i.deck === 'ally').length,
  };
  for (const key of ['phobias', 'epitaphs', 'battles', 'entrances', 'tracks', 'decks', 'presets', 'encounters', 'groups', 'storms', 'fragments', 'expeditions']) if (mods[key]) counts[key] = mods[key].length;
  if (adventures.some((a) => a.special)) counts.specials = adventures.filter((a) => a.special).length;
  for (const a of adventures) if (a.deck && !a.portal) counts['deck_' + a.deck] = (counts['deck_' + a.deck] || 0) + 1;
  for (const d of ['skill', 'relic']) {
    const n = data['items.json'].filter((i) => i.deck === d).length;
    if (n) counts[d] = n;
  }
  return { errors, counts };
}

/** Wandelt geprüfte Paketdaten in das Objekt um, das die Engine erwartet. */
export function toPack(data, theme = '') {
  // sounds.json und visuals.json sind optional; ohne sie gelten Klänge und Aussehen der App.
  return {
    meta: data['pack.json'],
    terms: data['terms.json'],
    dice: data['dice.json'],
    characters: data['characters.json'],
    adventures: data['adventures.json'],
    monsters: data['monsters.json'],
    bosses: data['bosses.json'],
    events: data['events.json'],
    items: data['items.json'],
    sounds: data['sounds.json'] || null,
    visuals: data['visuals.json'] || null,
    modules: data['modules.json'] || null,
    theme,
  };
}

/**
 * Lädt und prüft ein Paket über eine Lesefunktion (Pfad → Text oder null).
 * Rückgabe: { pack|null, errors, counts }.
 */
export async function loadPack(readText, schemas, opts = {}) {
  const data = {};
  const errors = [];
  for (const file of Object.keys(PACK_FILES)) {
    const text = await readText(file);
    if (text === null || text === undefined) {
      errors.push(`${file}: Datei fehlt`);
      continue;
    }
    try {
      data[file] = JSON.parse(text);
    } catch (e) {
      errors.push(`${file}: kein gültiges JSON (${e.message})`);
    }
  }
  for (const file of Object.keys(OPTIONAL_JSON)) {
    const text = await readText(file);
    if (text === null || text === undefined) continue;
    try {
      data[file] = JSON.parse(text);
    } catch (e) {
      errors.push(`${file}: kein gültiges JSON (${e.message})`);
    }
  }
  if (errors.length) return { pack: null, errors, counts: {} };
  const res = validatePackData(data, schemas, opts);
  if (res.errors.length) return { pack: null, ...res };
  const theme = (await readText('theme.css')) || '';
  return { pack: toPack(data, theme), ...res };
}
