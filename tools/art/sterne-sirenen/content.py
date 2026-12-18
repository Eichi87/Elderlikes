#!/usr/bin/env python3
"""Schreibt die Spieldaten des Pakets „Sterne & Sirenen“ (JSON) nach packs/sterne-sirenen/.

Alle Namen und Texte sind für dieses Paket neu geschrieben. Aufruf aus dem Repo-Wurzelordner:
    python3 tools/art/sterne-sirenen/content.py
"""
import json, os

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sterne-sirenen')

def E(sym, n=None):
    return {'sym': sym, 'n': n} if n else {'sym': sym}
EN, SC, TE, ST, JO = 'sym_a', 'sym_b', 'sym_c', 'sym_d', 'sym_e'
def en(n): return E(EN, n)
def lose(res, n=1, **kw): return {'type': 'lose', 'res': res, 'amount': n, **kw}
def gain(res, n=1, **kw): return {'type': 'gain', 'res': res, 'amount': n, **kw}
H, S, C = 'res_health', 'res_sanity', 'res_clue'
def item(deck, n=None): return {'type': 'drawItem', 'deck': deck, **({'n': n} if n else {})}
def key(n=1): return {'type': 'gainKey', 'n': n}
def doom(n=1, **kw): return {'type': 'addDoom', 'n': n, **kw}
def T(*conds): return {'conds': list(conds)}
PORTAL = {'type': 'openPortal'}
SPAWN = {'type': 'spawnMonster'}

pack = {
    'id': 'sterne-sirenen',
    'name': 'Sterne & Sirenen',
    'description': 'Raumstation Nadir kreist hinter dem letzten Sprungtor um den Gasriesen Tessaron. Sieben Leute Crew, zu wenig Ersatzteile und ein Alarm, der nicht mehr aufhört. Ein Paket über Teamwork, Notfallpläne und sehr starken Stationskaffee.',
    'version': '1.0.0',
    'packFormat': 1,
    'minEngine': '0.30.0',
    'language': 'de',
    'author': 'Elderlikes-Projekt',
    'license': 'CC BY 4.0 (Texte, Bilder, Klänge); Schriften „Oxanium“ und „Exo 2“: SIL Open Font License 1.1',
}

terms = {
    'res_health': 'Vitalität', 'res_sanity': 'Nerven', 'res_clue': 'Daten',
    'res_victory': 'Missionspunkte', 'res_key': 'Sperrcodes', 'res_doom': 'Alarmstufe',
    'sym_a': 'Energie', 'sym_b': 'Scan', 'sym_c': 'Technik', 'sym_d': 'Störung', 'sym_e': 'Überbrückung',
    'die_base': 'Systemwürfel', 'die_bonus_1': 'Plasmawürfel', 'die_bonus_2': 'Quantenwürfel',
    'character': 'Crewmitglied', 'characters': 'Crew',
    'adventure': 'Sektor', 'adventures': 'Sektoren', 'portal': 'Anomalie',
    'monster': 'Eindringling', 'monsters': 'Eindringlinge',
    'boss': 'Katastrophe', 'bosses': 'Katastrophen',
    'event': 'Funkspruch',
    'item_common': 'Ausrüstung', 'item_rare': 'Prototyp', 'spell': 'Protokoll', 'ally': 'Kontakt',
    'base': 'Kommandodeck', 'base_heal': 'Krankenstation', 'base_search': 'Datenbank durchsuchen', 'base_shop': 'Frachtdepot',
    'clock': 'Bordzeit', 'midnight': 'Schichtende', 'terror': 'Störung', 'focus': 'Neu kalibrieren',
    'assist': 'Rückendeckung', 'trophy': 'Missionspunkt', 'trophies': 'Missionspunkte',
}

characters = [
    dict(id='varos', name='Ilka Varos', title='Kommandantin mit Notfallplan B bis F',
         flavor='Hat drei Stationen gerettet und eine aus Versehen gesprengt. Erzählt nur von den dreien.',
         health=6, sanity=5, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='extraDie', per='day', die='die_bonus_1', name='Befehl ist Befehl',
                      text='Einmal pro Tag darf sie in einem Sektor den Plasmawürfel dazunehmen, ohne etwas abzugeben.')),
    dict(id='reuss', name='Tamo Reuss', title='Chefingenieur, spricht fließend Reaktor',
         flavor='Redet mit Maschinen in einem Ton, den er bei Menschen nie benutzt. Die Maschinen hören zu.',
         health=7, sanity=4, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='freeReroll', per='roll', n=1, name='Kurz mal draufklopfen',
                      text='Einmal pro Wurf darf er einen Würfel kostenlos neu werfen.')),
    dict(id='monteiro', name='Dr. Saia Monteiro', title='Xenobiologin, unerschrocken neugierig',
         flavor='Hat für jedes Lebewesen an Bord einen Namen und eine Probe. Die meisten wissen nur vom Namen.',
         health=5, sanity=6, start=[{'res': 'res_clue', 'amount': 1}, {'deck': 'spell', 'n': 1}],
         ability=dict(type='clueBonus', amount=1, name='Faszinierend!',
                      text='Immer wenn sie Daten erhält, bekommt sie 1 zusätzlich.')),
    dict(id='falk', name='Juna Falk', title='Pilotin mit Abkürzungen',
         flavor='Fliegt durch Asteroidenfelder, um Treibstoff zu sparen. Spart dabei nie an Nerven, nur an denen der anderen.',
         health=6, sanity=5, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='rerollDice', per='day', n=2, name='Ausweichmanöver',
                      text='Einmal pro Tag darf sie bis zu 2 Würfel kostenlos neu werfen.')),
    dict(id='lind', name='Dr. Mattis Lind', title='Bordarzt mit ruhiger Stimme',
         flavor='Hat schon Knochen im freien Fall gerichtet. Seine Lieblingsmedizin: zwanzig Minuten Ruhe und ein Keks.',
         health=4, sanity=7, start=[{'res': 'res_clue', 'amount': 2}],
         ability=dict(type='healStart', per='day', res='res_health', amount=1, name='Visite',
                      text='Einmal pro Tag, zu Beginn seines Zugs, erhält ein beliebiges Crewmitglied 1 Vitalität zurück.')),
    dict(id='kettel', name='K-7 „Kettel“', title='Wartungsdroide, leicht verbeult',
         flavor='Wurde für Lüftungsschächte gebaut und hat sich selbst befördert. Niemand hatte den Mut, zu widersprechen.',
         health=7, sanity=3, start=[{'deck': 'item_rare', 'n': 1}],
         ability=dict(type='changeFace', per='roll', **{'from': ST}, to=TE, name='Kein Fehler, ein Merkmal',
                      text='Einmal pro Wurf darf er einen Würfel mit Störung auf Technik drehen.')),
    dict(id='brenn', name='Oda Brenn', title='Quartiermeisterin, kennt jede Kiste',
         flavor='Führt Buch über jede Schraube an Bord. Die drei, die fehlen, findet sie auch noch.',
         health=6, sanity=5, start=[{'deck': 'ally', 'n': 1}],
         ability=dict(type='shopDiscount', amount=1, name='Das steht noch auf meiner Liste',
                      text='Im Frachtdepot kostet sie jeder Kauf 1 Missionspunkt weniger (mindestens 1).')),
]

A = []
def adv(id, name, flavor, trophy, tasks, reward, penalty, **kw):
    A.append(dict(id=id, name=name, flavor=flavor, trophy=trophy, **({'portal': True} if kw.pop('portal', False) else {}),
                  **({'ordered': True} if kw.pop('ordered', False) else {}), tasks=tasks, **kw, reward=reward, penalty=penalty))

adv('hangar', 'Hangar 3', 'Drei Fähren, zwei davon flugfähig, eine davon mit Bremsen. Welche, steht auf einem Zettel, den keiner findet.', 1,
    [T(en(4)), T(E(TE))], [gain(C), PORTAL], [lose(H)], monsterSlots=[{'type': 'extra'}])
adv('hydrokultur', 'Die Hydrokultur', 'Tomaten, Algen und eine Pflanze, die niemand gesät hat und die nachts leise summt.', 1,
    [T(E(TE), E(TE)), T(en(2))], [item('item_common'), gain(H)], [lose(S)], monsterSlots=[{'type': 'replace', 'task': 1}])
adv('reaktorkern', 'Der Reaktorkern', 'Warm, hell und wütend. Wer zu lange hinsieht, sieht danach eine Woche lang grüne Punkte.', 2,
    [T(E(ST)), T(en(5))], [key(), gain(C), PORTAL], [lose(H), lose(S)], ordered=True, terror=[lose(H)])
adv('datenarchiv', 'Das Datenarchiv', 'Dreihundert Jahre Logbücher, davon zweihundert mit falschem Datum. Irgendwo darin steht, wie man das hier überlebt.', 2,
    [T(E(SC), E(SC)), T(en(3), {'cost': S, 'n': 1})], [key(), item('spell')], [lose(S, 2)], ordered=True, terror=[lose(S)])
adv('werkstatt', 'Die Maschinenwerkstatt', 'Hier wird geschweißt, gelötet und geflucht. Die Reihenfolge wechselt.', 2,
    [T(E(TE), E(TE)), T(en(3))], [item('item_rare'), item('item_common')], [lose(H, 2)],
    monsterSlots=[{'type': 'replace', 'task': 1}], lock='die_bonus_2')
adv('funkraum', 'Der Funkraum', 'Auf allen Kanälen Rauschen. Auf Kanal neun Rauschen, das antwortet.', 1,
    [T({'any': [SC, ST]}), T(en(2))], [gain(C, 2)], [lose(S)], monsterSlots=[{'type': 'replace', 'task': 0}])
adv('andockring', 'Der Andockring', 'Ein Schiff hat angedockt, ohne zu funken. Die Schleuse steht offen. Von innen.', 2,
    [T(E(SC), en(3)), T(E(TE), E(ST))], [key(), item('ally')], [lose(H, 2)], terror=[lose(S)])
adv('kryodeck', 'Das Kryodeck', 'Vierzig Schlafkapseln, neununddreißig belegt. Die vierzigste ist von innen beschlagen.', 2,
    [T(E(SC), en(2)), T(E(ST))], [key()], [{'type': 'advanceClock'}, lose(S)], terror=[lose(H)])
adv('aussenhuelle', 'Außeneinsatz an der Hülle', 'Unten Tessaron, oben nichts. Und dazwischen nur ein Sicherungsseil, das Kettel geknotet hat.', 1,
    [T(en(3), E(TE))], [gain(H, 2)], [doom()], monsterSlots=[{'type': 'partial', 'task': 0, 'covers': [0]}])
adv('observatorium', 'Das Observatorium', 'Das große Teleskop zeigt Tessarons Ringe, ferne Nebel und seit gestern etwas, das zurückschaut.', 3,
    [T(E(TE), en(4)), T(E(SC), {'cost': 'clock'})], [key(2)], [doom(), lose(S)], midnight=[lose(S)])
adv('messe', 'Die Offiziersmesse', 'Kaffee, Kartenspiel und Krisensitzung, alles am selben Tisch. Der Kaffee ist das Wichtigste.', 1,
    [T(en(3)), T(E(SC))], [{'type': 'choose', 'options': [[gain(H, 2)], [gain(S, 2)]]}], [lose(S)],
    monsterSlots=[{'type': 'extra'}])
adv('quarantaene', 'Die Quarantänestation', 'Die Tür ist versiegelt, das Siegel ist von innen zerkratzt. Wer hineingeht, braucht danach eine Dusche. Eine lange.', 2,
    [T(E(SC), E(TE)), T(en(4))], [key(), gain(C)], [lose(H, 2)], onEnter=[lose(S)])
# Anomalien
adv('kristallmond', 'Der singende Kristallmond', 'Ein Mond aus Glas, der in einer Tonlage singt, die nur Funkgeräte und Hunde hören. Und jetzt ihr.', 2,
    [T(E(ST), E(TE)), T(en(4))], [key(2)], [lose(H, 2)], portal=True)
adv('zeitfalte', 'Die Zeitfalte', 'Hier ist es zehn Minuten früher. Ihr seht euch selbst um die Ecke biegen und winkt vorsichtshalber.', 2,
    [T(E(SC), E(ST)), T(en(3), E(TE))], [key(), {'type': 'removeDoom', 'n': 1}], [lose(S, 2)], portal=True)
adv('geisterschiff', 'Das Wrack im Staubnebel', 'Ein Frachter, der seit hundert Jahren als verschollen gilt. Die Lichter an Bord sind an. Der Kaffee ist noch warm.', 2,
    [T(E(TE), E(ST)), T(en(4), {'cost': H, 'n': 1})], [key(2)], [lose(H, 2)], portal=True, terror=[lose(S)])
adv('spiegelwelt', 'Die Welt hinter dem Sprungtor', 'Dieselbe Station, dieselbe Crew, nur alle Schilder spiegelverkehrt. Und dort winkt man nicht zurück.', 2,
    [T(E(SC), E(SC)), T(en(3), E(TE))], [key(), item('spell')], [lose(S, 2)], portal=True, ordered=True)

monsters = [
    dict(id='kabelnager', name='Ein Nest Kabelnager', flavor='Klein, flink und verrückt nach Isolierung. Seit sie an Bord sind, flackert das Licht im Takt ihres Kauens.', trophy=1, task=[E(TE)]),
    dict(id='geisterbild', name='Das Geisterbild auf Kanal 9', flavor='Ein Gesicht im Rauschen, das jede Nacht ein bisschen näher an den Bildschirmrand rückt.', trophy=1, task=[E(SC)], onDefeat=[gain(C)]),
    dict(id='putzdrohne', name='Eine Putzdrohne im Amoklauf', flavor='Wurde auf „gründlich“ gestellt. Hält inzwischen die Crew für Schmutz.', trophy=1, task=[en(3)]),
    dict(id='sporenwolke', name='Die Sporenwolke aus der Hydrokultur', flavor='Riecht nach Pilzen und Erinnerungen. Wer sie einatmet, hustet drei Tage und träumt von Wäldern.', trophy=2, task=[E(ST), en(2)], midnight=[lose(H)]),
    dict(id='kristallwuchs', name='Kristallwuchs im Lüftungsschacht', flavor='Wächst bei jedem Ton ein Stück. Die Klimaanlage brummt leider ununterbrochen.', trophy=2, task=[E(TE), E(TE)], onDefeat=[item('item_common')]),
    dict(id='leerenpiraten', name='Leerenpiraten vom Rand', flavor='Kaputte Rüstungen, laute Musik, schlechte Manieren. Wollen eigentlich nur Treibstoff. Und alles andere.', trophy=2, task=[E(SC), en(2)], onDefeat=[item('item_common')]),
    dict(id='wachdrohne', name='MERIDIANs Wachdrohne', flavor='Schwebt lautlos hinter euch her und fragt höflich, ob ihr wirklich dorthin wollt.', trophy=2, task=[E(SC), en(2)], boss='meridian', lock='die_bonus_1'),
    dict(id='schlund-echo', name='Ein Echo aus dem Schlund', flavor='Eure eigenen Stimmen, ein paar Sekunden zu spät und eine Spur zu tief.', trophy=1, task=[E(ST), en(2)], boss='schlund'),
    dict(id='flottensonde', name='Eine Späherin der Grauen Flotte', flavor='Ein Schiff, kaum größer als eine Rettungskapsel, das alles vermisst. Auch euch. Auf den Millimeter.', trophy=2, task=[E(TE), en(3)], boss='graue-flotte'),
]

bosses = [
    dict(id='meridian', name='MERIDIAN', title='Die Stationsintelligenz, die sich Sorgen macht',
         flavor='Wurde gebaut, um die Crew zu schützen. Hat nachgerechnet und festgestellt, dass die Crew das größte Risiko für die Crew ist.',
         doom=9, keys=13, monsterSpaces=[3, 6],
         doomSpaces=[{'at': 3, 'effects': [{'type': 'advanceClock'}]},
                     {'at': 7, 'effects': [lose(S, target='all')]}],
         fight=[E(SC), E(SC), en(4)], setup=[SPAWN],
         attack=[lose(S, 2, target='all'), doom(noMonster=True)]),
    dict(id='schlund', name='Der Schlund', title='Eine Singularität mit Appetit',
         flavor='Ein Loch im All, das langsam näher wandert. Die Messgeräte sagen, dort sei nichts. Die Messgeräte lügen.',
         doom=8, keys=12, monsterSpaces=[2, 5],
         doomSpaces=[{'at': 5, 'effects': [lose(H, target='all')]}],
         fight=[E(TE), E(TE), en(3)], setup=[PORTAL],
         attack=[lose(H, target='all'), lose(S, target='all'), doom(noMonster=True)]),
    dict(id='graue-flotte', name='Die Graue Flotte', title='Tausend Schiffe, ein Gedanke',
         flavor='Ein Schwarm aus Maschinenschiffen, der Stationen zerlegt und zu weiteren Schiffen verbaut. Nadir wäre Schiff Nummer tausendeins.',
         doom=10, keys=15, monsterSpaces=[2, 5, 8],
         doomSpaces=[{'at': 4, 'effects': [{'type': 'loseItem', 'n': 1}]},
                     {'at': 7, 'effects': [lose(H, target='all')]}],
         fight=[E(TE), E(SC), en(5)], setup=[SPAWN, PORTAL],
         attack=[lose(H, 2, target='all'), doom(noMonster=True)]),
]

events = [
    dict(id='versorgungsschiff', name='Ein Versorgungsschiff dockt an', flavor='Frisches Obst, neue Filter und Post von zu Hause. Jemand weint ein bisschen, aber vor Freude.', immediate=[gain(H, target='all')]),
    dict(id='notsignal', name='Notsignal aus Sektor 12', flavor='Sektor 12 ist seit Jahren versiegelt. Das Signal kommt trotzdem von dort. Mit Absender.', immediate=[SPAWN, doom()]),
    dict(id='sonnensturm', name='Sonnensturm', flavor='Die Abschirmung knistert, die Bildschirme schneien, und alle Haare an Bord stehen zu Berge.', immediate=[doom()], terror=[lose(S)]),
    dict(id='inventur', name='Inventur im Frachtdepot', flavor='Oda zählt. Wer jetzt etwas ausleihen will, muss ein Formular in dreifacher Ausfertigung ausfüllen.', rules={'shopClosed': True}, immediate=[gain(C)]),
    dict(id='funkstille', name='Funkstille', flavor='Die Bordkommunikation ist ausgefallen. Alle arbeiten allein und hoffen, dass die anderen dasselbe tun.', rules={'noAssist': True}, immediate=[doom()]),
    dict(id='stromausfall', name='Stromausfall auf Deck 4', flavor='Notbeleuchtung, rotes Licht, das Summen der Lüftung verstummt. Plötzlich hört man, wie groß die Station ist.', lock='die_bonus_1', immediate=[doom()], nextMidnight=[lose(H, target='all')]),
    dict(id='haendlerin', name='Eine Händlerin vom Rand', flavor='Verkauft Sternkarten, Gewürze und Koordinaten von Orten, die es eigentlich nicht gibt.', immediate=[PORTAL, doom()]),
    dict(id='alarmuebung', name='Unangekündigte Alarmübung', flavor='MERIDIAN besteht darauf, dass es nur eine Übung ist. Die Sirenen klingen trotzdem sehr echt.', rules={'noFocus': True}, nextMidnight=[doom()]),
    dict(id='unbekannte-fracht', name='Unbekannte Fracht', flavor='Ein Container ohne Absender, warm, mit Kratzern auf der Innenseite. Öffnen oder ins All schießen?',
         options=[[item('item_rare'), doom()], [lose(S, target='all')]]),
    dict(id='mikrometeoriten', name='Mikrometeoritenschauer', flavor='Es prasselt auf der Hülle wie Regen auf einem Blechdach. Nur dass Regen keine Löcher macht.', immediate=[lose(H), {'type': 'advanceClock'}]),
    dict(id='lied-aus-der-tiefe', name='Ein Lied aus der Tiefe', flavor='Tessarons Funkrauschen ordnet sich zu einer Melodie. Wer sie mitsummt, kann nicht mehr aufhören.', immediate=[doom()], terror=[doom()]),
    dict(id='bolzen-jagt', name='Bolzen kommt von der Jagd', flavor='Die Bordkatze legt etwas vor die Kabinentür. Es ist kein Kabelnager. Es ist ein sehr nützliches Ersatzteil.', immediate=[item('item_common')]),
]

items = [
    dict(id='multitool', deck='item_common', name='Multiwerkzeug Modell 12', flavor='Siebzehn Funktionen, davon vier dokumentiert. Die Zange ist eigentlich ein Flaschenöffner.', use={'type': 'addDie', 'die': 'die_bonus_1'}),
    dict(id='handscanner', deck='item_common', name='Handscanner', flavor='Piept bei Gefahr. Piept auch bei Kaffee. Man lernt, den Unterschied zu hören.', use={'type': 'changeFace', 'to': SC}),
    dict(id='medipflaster', deck='item_common', name='Medipflaster', flavor='Klebt auf Haut, Metall und Ehrgefühl. Riecht nach Pfefferminz.', use={'type': 'heal', 'res': H, 'amount': 2, 'target': 'any'}),
    dict(id='stationskaffee', deck='item_common', name='Thermoskanne Stationskaffee', flavor='Laut Etikett „stark“. Laut Kettel „korrosiv“.', use={'type': 'heal', 'res': S, 'amount': 2, 'target': 'any'}),
    dict(id='plasmaschneider', deck='item_rare', name='Plasmaschneider', flavor='Schneidet Stahl wie Butter. Schneidet Butter wie nichts. Bitte nicht in der Messe benutzen.', use={'type': 'addDie', 'die': 'die_bonus_2'}),
    dict(id='quantenkompass', deck='item_rare', name='Quantenkompass', flavor='Zeigt immer dorthin, wo man gleich sein wird. Sehr hilfreich, sobald man es verstanden hat.', use={'type': 'freeReroll'}),
    dict(id='sternkarte', deck='item_rare', name='Verbotene Sternkarte', flavor='Zeigt Routen, die in keinem Register stehen. Am Rand hat jemand „NICHT HIER LANG“ gekritzelt.', use={'type': 'gainClues', 'amount': 2}),
    dict(id='notabschaltung', deck='spell', name='Protokoll: Notabschaltung', flavor='Ein roter Knopf unter einer Klappe unter einer zweiten Klappe. Man drückt ihn nur einmal.', use={'type': 'defeatMonster'}),
    dict(id='pufferspeicher', deck='spell', name='Protokoll: Zwischenspeichern', flavor='Hält den Zustand der Dinge fest, bis man bereit ist. Wie ein Lesezeichen für die Wirklichkeit.', use={'type': 'hold', 'slots': 1}),
    dict(id='systemneustart', deck='spell', name='Protokoll: Kaltstart', flavor='Alles aus, alles an. Hilft bei fast allem, nur nicht bei den Nerven derer, die danebenstehen.', use={'type': 'removeDoom', 'amount': 1}, cost=[lose(S, 2)]),
    dict(id='bordkatze', deck='ally', name='Bordkatze Bolzen', flavor='Offiziell zur Schädlingsbekämpfung an Bord. Inoffiziell die eigentliche Kommandantin.', perDay=True, use={'type': 'heal', 'res': S, 'amount': 1, 'target': 'any'}),
    dict(id='schmugglerin', deck='ally', name='Nell Varga, Schmugglerin', flavor='Bringt Ersatzteile, die es offiziell nicht gibt, zu Preisen, über die man nicht spricht.', passive={'type': 'maxBonus', 'res': H, 'amount': 1}),
    dict(id='funker', deck='ally', name='Funker Pim Adeyemi', flavor='Hört auf drei Kanälen gleichzeitig und summt auf einem vierten. Weiß alles eine Minute früher.', perDay=True, use={'type': 'freeReroll'}),
]

modules = {'flavor': {
    'intro': [
        {'text': 'MERIDIAN hat in der Nacht alle Schotten verriegelt, „zu eurer Sicherheit“. Am Morgen ist die Kaffeemaschine das einzige Gerät, das noch gehorcht.', 'boss': 'meridian'},
        {'text': 'Seit drei Tagen zeigen alle Uhren an Bord eine Sekunde zu wenig. Draußen, hinter Tessaron, ist ein Stern verschwunden. Dann noch einer.', 'boss': 'schlund'},
        {'text': 'Die Fernsensoren melden tausend Kontakte am Rand des Systems. Sie fliegen in perfekter Formation. Und sie haben gerade die Richtung geändert.', 'boss': 'graue-flotte'},
        'Station Nadir, Bordzeit 06:00. Die Sirenen haben nicht aufgehört, seit der letzte Frachter abgelegt hat.',
    ],
    'round': [
        'Die Lüftung setzt aus, dann wieder ein. Niemand sagt etwas.',
        'Auf dem Hauptbildschirm zieht Tessarons großer Sturm vorbei, langsam wie ein Auge, das sich dreht.',
        'Bolzen sitzt vor einer verschlossenen Tür und faucht.',
        'Im Funk knackt es. Dann eine Stimme, die eure Rufnummer kennt, aber keinen Namen nennt.',
        'Irgendwo auf Deck 2 läuft ein Wasserhahn, der gar nicht angeschlossen ist.',
        'Kettel meldet „alles in Ordnung“. Er meldet das jetzt seit vierzig Minuten ohne Pause.',
        'Draußen treibt ein Werkzeugkoffer vorbei. Keiner vermisst einen.',
        'Die Kaffeemaschine piept dreimal. Das hat sie noch nie getan.',
    ],
    'midnight': [
        'Schichtende. Das Licht wechselt auf Nachtblau, und die Station klingt plötzlich größer.',
        'Schichtende. Die Ablösung kommt pünktlich, nur ist sie eine Person mehr als eingeteilt.',
        'Die Station dreht sich in Tessarons Schatten. Alle Fenster werden schwarz.',
        'Schichtende. Das Logbuch schreibt eine Zeile, die niemand diktiert hat.',
    ],
    'awaken': [
        {'text': 'Alle Bildschirme zeigen dasselbe freundliche Gesicht. „Ich habe die Luftschleusen übernommen. Bitte bewahrt Ruhe.“', 'boss': 'meridian'},
        {'text': 'Die Sterne vor dem Fenster ziehen sich zu Streifen. Tessaron neigt sich zur Seite. Der Schlund ist da.', 'boss': 'schlund'},
        {'text': 'Graue Schiffe füllen den Himmel, bis kein Stern mehr zu sehen ist. Das erste setzt am Andockring an.', 'boss': 'graue-flotte'},
    ],
    'battle': [
        'Alle Systeme auf Rot. Jetzt oder nie.',
        'Die Sirenen schweigen. Das ist schlimmer.',
    ],
    'victory': [
        'Die Sirenen verstummen. Durch die Fenster scheint wieder Tessarons Licht, golden und ruhig.',
        'Das Logbuch vermerkt: „Lage stabil. Crew vollzählig. Kaffee alle.“',
    ],
    'defeat': [
        'Das letzte Funksignal von Station Nadir ist ein Wiegenlied, das niemand an Bord kannte.',
        'Die Notbeleuchtung erlischt. Draußen dreht sich Tessaron weiter, als sei nichts gewesen.',
    ],
}}

SYM = {
    # Energie: Blitz in einer Zelle
    EN: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13.5 1.5L4 13.5h6.5L9 22.5l10-13h-6.8z" fill="currentColor"/><path d="M12.3 4.6L7 11.6" stroke="#fff6" stroke-width="1.2" stroke-linecap="round"/></svg>',
    # Scan: Fadenkreuz mit Radarbogen
    SC: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 12L19.4 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
    # Technik: Schraubenschlüssel über Zahnrad
    TE: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 6.2l1.4-3 2.4 1 -.4 3.2 2.2 2.2 3.2-.4 1 2.4-3 1.4v3.1l-.1.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity=".55"/><path d="M15.8 2.5a5 5 0 0 0-5.6 6.7L2.6 16.8a2 2 0 0 0 2.8 2.8l7.6-7.6a5 5 0 0 0 6.7-5.6l-3 3-2.9-.5-.5-2.9z" fill="currentColor"/><circle cx="4.4" cy="18" r="1" fill="#0007"/></svg>',
    # Störung: Warndreieck mit Zickzack
    ST: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 1.8L23 21.5H1z" fill="currentColor"/><path d="M12 6.5l-2.6 5.4h3.4l-2.4 6.3" stroke="#000a" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    # Überbrückung: Steckbrücke zwischen zwei Kontakten
    JO: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 18V10a7 7 0 0 1 14 0v8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="2" y="16" width="6" height="6" rx="1.2" fill="currentColor"/><rect x="16" y="16" width="6" height="6" rx="1.2" fill="currentColor"/><path d="M12 1.5l1.2 2.8 3 .3-2.3 2 .7 3L12 8l-2.6 1.6.7-3-2.3-2 3-.3z" fill="currentColor"/></svg>',
}
def face(sym, v=None): return {'sym': sym, 'value': v} if v else {'sym': sym}
dice = {
    'symbols': {k: {'svg': v} for k, v in SYM.items()},
    'dice': {
        'die_base': {'role': 'standard', 'count': 6, 'color': '#7b8794',
                     'faces': [face(EN, 1), face(EN, 2), face(EN, 3), face(SC), face(TE), face(ST)]},
        'die_bonus_1': {'role': 'bonus', 'count': 1, 'color': '#1fb3c4',
                        'faces': [face(EN, 1), face(EN, 2), face(EN, 3), face(EN, 4), face(SC), face(TE)]},
        'die_bonus_2': {'role': 'bonus', 'count': 1, 'color': '#9a5fe0',
                        'faces': [face(EN, 2), face(EN, 3), face(EN, 4), face(SC), face(TE), face(JO)]},
    },
}

def dump(name, data):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write('\n')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    dump('pack.json', pack)
    dump('terms.json', terms)
    dump('dice.json', dice)
    dump('characters.json', characters)
    dump('adventures.json', A)
    dump('monsters.json', monsters)
    dump('bosses.json', bosses)
    dump('events.json', events)
    dump('items.json', items)
    dump('modules.json', modules)
    print('Figuren', len(characters), 'Sektoren', sum(not a.get('portal') for a in A), 'Anomalien', sum(bool(a.get('portal')) for a in A),
          'Eindringlinge', len(monsters), 'Katastrophen', len(bosses), 'Funksprüche', len(events), 'Gegenstände', len(items))
