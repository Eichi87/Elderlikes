#!/usr/bin/env python3
"""Schreibt visuals.json (ohne cards, die schreibt art.py) für packs/funken-fabelwesen."""
import json, os
P = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'funken-fabelwesen', 'visuals.json')
X = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"'
ICONS = {
    # Lebenskraft: Herz mit Blatt
    'res_health': f'<svg {X}><path d="M12 21.5s-9-5.6-9-11.6A4.8 4.8 0 0 1 12 7.3a4.8 4.8 0 0 1 9 2.6c0 6-9 11.6-9 11.6z" fill="currentColor"/><path d="M12 7.3Q11 3 15 1.5q1 3.5-3 5.8z" fill="currentColor"/><path d="M8 11.5q2-2.2 4 0" stroke="#000a" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
    # Fassung: Kristallkugel auf Sockel
    'res_sanity': f'<svg {X}><circle cx="12" cy="10" r="8" fill="currentColor"/><path d="M6 21.5h12l-2-4H8z" fill="currentColor"/><path d="M8 7.5a5 5 0 0 1 4-2.5" stroke="#000a" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M13 11l.7 1.5 1.5.7-1.5.7L13 15.4l-.7-1.5-1.5-.7 1.5-.7z" fill="#000a"/></svg>',
    # Merkzettel: Pergament mit Feder
    'res_clue': f'<svg {X}><path d="M4 3h11l3 3v15H4z" fill="currentColor"/><path d="M7 8h7M7 11h8M7 14h6M7 17h4" stroke="#000a" stroke-width="1.3" stroke-linecap="round"/><path d="M22.5 1.5Q15 4 13.5 13l1 .5Q18 7 22.5 1.5z" fill="currentColor" stroke="#000a" stroke-width=".8"/></svg>',
    # Sternchen: Stern mit Schleife
    'res_victory': f'<svg {X}><path d="M8 14l-3 8.5 3-1.5 2 2.5 1.5-8zM16 14l3 8.5-3-1.5-2 2.5-1.5-8z" fill="currentColor" opacity=".75"/><path d="M12 1l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 14.4l-5.2 2.7 1-5.8L3.5 7.2l5.9-.9z" fill="currentColor"/><circle cx="12" cy="9" r="2.2" fill="#0007"/></svg>',
    # Mondsiegel: runder Siegelstein mit Siegelzeichen
    'res_key': f'<svg {X}><path d="M12 2.5c5.5 0 9.5 3.6 9.5 9 0 5.6-4.4 10-9.5 10S2.5 17.1 2.5 11.5c0-5.4 4-9 9.5-9z" fill="currentColor"/><circle cx="12" cy="12" r="5" fill="none" stroke="#000a" stroke-width="1.4"/><path d="M12 6.5v11M7.2 9.5l9.6 5M16.8 9.5l-9.6 5" stroke="#000a" stroke-width="1.2"/></svg>',
    # Unruhe: Tatze mit Zornstrahlen
    'res_doom': f'<svg {X}><path d="M12 13c-2.6 0-5 2.8-5 5 0 1.6 1.3 2.4 2.7 2.1.9-.2 1.5-.6 2.3-.6s1.4.4 2.3.6c1.4.3 2.7-.5 2.7-2.1 0-2.2-2.4-5-5-5z" fill="currentColor"/><ellipse cx="6.6" cy="11" rx="1.7" ry="2.2" fill="currentColor"/><ellipse cx="10" cy="7.8" rx="1.8" ry="2.3" fill="currentColor"/><ellipse cx="14" cy="7.8" rx="1.8" ry="2.3" fill="currentColor"/><ellipse cx="17.4" cy="11" rx="1.7" ry="2.2" fill="currentColor"/><path d="M12 1v2.6M4.5 3.5l1.6 2M19.5 3.5l-1.6 2M1.5 9h2.4M20.1 9h2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    # Turmuhr: Uhr unter Spitzdach
    'clock': f'<svg {X}><path d="M12 1L3.5 8.5h17z" fill="currentColor"/><rect x="5" y="8.5" width="14" height="14" rx="1" fill="currentColor"/><circle cx="12" cy="15" r="4.8" fill="#000a"/><path d="M12 15v-3.4M12 15l2.4 1.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
}
vis = json.load(open(P)) if os.path.exists(P) else {}
out = {
    'cover': 'images/titelbild.svg',
    'background': 'images/hintergrund.svg',
    'backgroundOpacity': 0.5,
    'cards': vis.get('cards', {}),
    'icons': {k: {'svg': v} for k, v in ICONS.items()},
    'clockFace': {'style': 'dial'},
    'fonts': {'head': 'fonts/BerkshireSwash-Regular.ttf', 'body': 'fonts/Alegreya-Regular.ttf'},
}
with open(P, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
print('visuals.json geschrieben,', len(out['cards']), 'Kartenbilder')
