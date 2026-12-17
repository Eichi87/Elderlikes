// Darstellung (ab 0.29.0): „Brettspiel“ (Standard) legt Materialien über die Paketfarben –
// Tisch, Kartenkarton, Holzrahmen, Pappmarken, schwere Würfel. „Schlicht“ zeigt die glatten
// Flächen wie bis 0.28.0. Die Wahl gilt für alle Pakete und steht am <html>-Element.

const STORE_KEY = 'elderlikes.look';
export const LOOKS = Object.freeze(['board', 'clean']);

export function getLook() {
  try {
    const v = globalThis.localStorage?.getItem(STORE_KEY);
    return LOOKS.includes(v) ? v : 'board';
  } catch {
    return 'board';
  }
}

export function applyLook(look = getLook()) {
  const root = globalThis.document?.documentElement;
  if (root) root.dataset.look = look;
  return look;
}

export function setLook(look) {
  const v = LOOKS.includes(look) ? look : 'board';
  try {
    globalThis.localStorage?.setItem(STORE_KEY, v);
  } catch {
    /* egal */
  }
  return applyLook(v);
}

export const toggleLook = () => setLook(getLook() === 'board' ? 'clean' : 'board');
