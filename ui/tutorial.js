// Kurzanleitung: wenige Seiten, Texte aus der Sprachdatei (tut.*), Begriffe aus dem Paket.
const SEEN = 'elderlikes.tutorialSeen';

export const TUTORIAL_STEPS = [
  { key: 'goal', icon: '✦' },
  { key: 'turn', icon: '➊➋➌' },
  { key: 'dice', icon: '🎲' },
  { key: 'fail', icon: '✗' },
  { key: 'clues', icon: '↻' },
  { key: 'base', icon: '⌂' },
  { key: 'night', icon: '☾' },
  { key: 'info', icon: 'ⓘ' },
  { key: 'end', icon: '☠' },
];

export function tutorialSeen() {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return true;
  }
}

export function markTutorialSeen() {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    /* egal */
  }
}
