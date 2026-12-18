#!/usr/bin/env python3
"""Schreibt visuals.json (ohne cards, die schreibt art.py) für packs/sterne-sirenen."""
import json, os
P = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sterne-sirenen', 'visuals.json')
X = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"'
ICONS = {
    # Vitalität: Herz mit Herzschlaglinie
    'res_health': f'<svg {X}><path d="M12 21s-8.5-5.2-8.5-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 15.8 12 21 12 21z" fill="currentColor"/><path d="M4 12h4l1.6-3 2.4 6 1.8-4 1 1H20" stroke="#000a" stroke-width="1.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    # Nerven: Kopf im Profil mit Wellen
    'res_sanity': f'<svg {X}><path d="M14 22v-3h2.5a1.5 1.5 0 0 0 1.5-1.5V15l2-.5-1.8-3.5C18 6 15 2.5 10.5 2.5 6 2.5 3 6 3 10c0 3 1.5 5 3.5 6.3V22z" fill="currentColor"/><path d="M7 9.5q1.5-2 3 0t3 0M7 13q1.5-2 3 0t3 0" stroke="#000a" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
    # Daten: Speicherchip
    'res_clue': f'<svg {X}><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/><path d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 8h3M2 12h3M2 16h3M19 8h3M19 12h3M19 16h3" stroke="currentColor" stroke-width="1.6"/><rect x="9" y="9" width="6" height="6" rx="1" fill="#0008"/></svg>',
    # Missionspunkte: Abzeichen mit Stern
    'res_victory': f'<svg {X}><path d="M12 1.5l8.5 3.5v6.5c0 5-3.6 9-8.5 11-4.9-2-8.5-6-8.5-11V5z" fill="currentColor"/><path d="M12 6.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6L12 14.7l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#0008"/></svg>',
    # Sperrcodes: Schlüsselkarte
    'res_key': f'<svg {X}><rect x="3" y="4" width="18" height="16" rx="2.5" fill="currentColor"/><rect x="6" y="8" width="6" height="5" rx="1" fill="#0008"/><path d="M7 9.5h4M7 11.5h4M9 8v5" stroke="currentColor" stroke-width=".8" opacity=".7"/><path d="M14 9h4M14 12h3M6 16h12" stroke="#0008" stroke-width="1.6" stroke-linecap="round"/></svg>',
    # Alarmstufe: Sirene
    'res_doom': f'<svg {X}><path d="M6 18v-6a6 6 0 0 1 12 0v6z" fill="currentColor"/><rect x="4" y="18" width="16" height="3.5" rx="1" fill="currentColor"/><path d="M12 1v3M3.5 4.5l2 2M20.5 4.5l-2 2M1 11h2.5M20.5 11H23" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 16v-4a2.5 2.5 0 0 1 2.5-2.5" stroke="#0008" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    # Bordzeit: Digitaluhr
    'clock': f'<svg {X}><rect x="2" y="5" width="20" height="14" rx="3" fill="currentColor"/><path d="M6 9v2.5M6 12.5V15M9 9v6M14 9h3v2.5h-3V15h3" stroke="#000a" stroke-width="1.6" fill="none"/><circle cx="11.5" cy="10.5" r=".9" fill="#000a"/><circle cx="11.5" cy="13.5" r=".9" fill="#000a"/></svg>',
}
vis = json.load(open(P)) if os.path.exists(P) else {}
out = {
    'cover': 'images/titelbild.svg',
    'background': 'images/hintergrund.svg',
    'backgroundOpacity': 0.45,
    'cards': vis.get('cards', {}),
    'icons': {k: {'svg': v} for k, v in ICONS.items()},
    'clockFace': {'style': 'ring'},
    'fonts': {'head': 'fonts/Oxanium-SemiBold.ttf', 'body': 'fonts/Exo2-Regular.ttf'},
}
with open(P, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
print('visuals.json geschrieben,', len(out['cards']), 'Kartenbilder')
