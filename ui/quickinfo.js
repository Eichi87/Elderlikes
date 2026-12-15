// Schnellinfo (ab 0.28.0): langes Drücken (Touch) oder Rechtsklick (Maus) auf ein Element mit
// title oder data-tip zeigt eine kurze Erklärung als Blase. Kopf = title/aria-label des Elements,
// Text = tip.<key> bzw. help.<key> aus der Sprachdatei (Begriffe aus dem Paket, setting-neutral).

export const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE = 10;

/** Ziel für die Schnellinfo: ein Würfel als Ganzes, sonst das nächste Element mit Erklärung. */
export function tipTarget(node) {
  if (!node || !node.closest) return null;
  return node.closest('.die[data-tip]') || node.closest('[data-tip], [title]');
}

/**
 * Inhalt der Blase. `translate` liefert für unbekannte Schlüssel den Schlüssel selbst zurück (wie t()).
 * Rückgabe { head, body } oder null, wenn es nichts zu sagen gibt.
 */
export function tipContent({ tip, title, label }, translate) {
  const head = (title || label || '').trim();
  let body = '';
  if (tip) {
    for (const k of [`tip.${tip}`, `help.${tip}`]) {
      const v = translate(k);
      if (v && v !== k) {
        body = v;
        break;
      }
    }
  }
  if (body === head) body = '';
  if (!head && !body) return null;
  return { head, body };
}

/** Position der Blase: über dem Element, wenn oben Platz ist, sonst darunter; seitlich im Fenster. */
export function placeBubble(rect, size, view, gap = 8) {
  const above = rect.top - gap - size.height >= 4;
  const top = above ? rect.top - gap - size.height : Math.min(rect.bottom + gap, view.height - size.height - 4);
  const center = rect.left + rect.width / 2;
  const left = Math.max(6, Math.min(center - size.width / 2, view.width - size.width - 6));
  return { top: Math.max(4, top), left, above };
}

/**
 * Bindet die Schnellinfo an einen Container. `translate` übersetzt Schlüssel, `onShow` wird beim
 * Öffnen aufgerufen (z. B. kurze Vibration). Gibt eine Funktion zum Schließen zurück.
 */
export function installQuickInfo(root, { translate, esc, onShow = () => {} }) {
  let press = null;
  let bubble = null;
  let shownFor = null;
  let swallowUntil = 0;

  const hide = () => {
    bubble?.remove();
    bubble = null;
    shownFor = null;
  };

  const show = (el) => {
    if (shownFor === el && bubble) return;
    const c = tipContent({ tip: el.dataset.tip, title: el.getAttribute('title'), label: el.getAttribute('aria-label') }, translate);
    if (!c) return;
    hide();
    bubble = document.createElement('div');
    bubble.className = 'quickinfo';
    bubble.setAttribute('role', 'tooltip');
    bubble.innerHTML = `${c.head ? `<b>${esc(c.head)}</b>` : ''}${c.body ? `<span>${esc(c.body)}</span>` : ''}`;
    document.body.append(bubble);
    const r = el.getBoundingClientRect();
    const pos = placeBubble(r, { width: bubble.offsetWidth, height: bubble.offsetHeight }, { width: innerWidth, height: innerHeight });
    bubble.style.top = `${pos.top}px`;
    bubble.style.left = `${pos.left}px`;
    bubble.classList.add(pos.above ? 'above' : 'below');
    bubble.style.setProperty('--arrow', `${Math.max(12, Math.min(r.left + r.width / 2 - pos.left, bubble.offsetWidth - 12))}px`);
    shownFor = el;
    onShow();
  };

  const cancel = () => {
    if (press) clearTimeout(press.timer);
    press = null;
  };

  // Jede Berührung außerhalb schließt die Blase; die Berührung selbst wirkt normal weiter.
  document.addEventListener('pointerdown', (e) => {
    if (bubble && !bubble.contains(e.target)) hide();
  }, true);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && hide());
  addEventListener('scroll', hide, true);
  addEventListener('resize', hide);

  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const el = tipTarget(e.target);
    if (!el) return;
    cancel();
    press = {
      el,
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        press = null;
        show(el);
        // Das Loslassen nach dem langen Druck soll den Knopf nicht auslösen.
        swallowUntil = Date.now() + 800;
      }, LONG_PRESS_MS),
    };
  });
  root.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > MOVE_TOLERANCE) cancel();
  });
  root.addEventListener('pointerup', cancel);
  root.addEventListener('pointercancel', cancel);
  root.addEventListener('contextmenu', (e) => {
    const el = tipTarget(e.target);
    if (!el) return;
    e.preventDefault();
    cancel();
    show(el);
    if (e.pointerType !== 'mouse') swallowUntil = Date.now() + 800;
  });
  // Klick nach langem Druck verschlucken (Erfassungsphase, vor den Knopf-Handlern).
  root.addEventListener('click', (e) => {
    if (Date.now() < swallowUntil) {
      swallowUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  return hide;
}
