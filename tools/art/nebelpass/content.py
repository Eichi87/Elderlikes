#!/usr/bin/env python3
"""Baut das Fantasy-Paket „Die Feste am Nebelpass“ (packs/sample-fantasy) auf vollen Umfang aus.

Bestehende Karten bleiben erhalten (die Bausteine der Erweiterungen hängen daran); dieses Skript
ergänzt bzw. ersetzt Einträge mit derselben ID. Mehrfaches Ausführen ist unschädlich.
Das eingefrorene Testpaket liegt getrennt unter tests/fixtures/sample-fantasy.

    python3 tools/art/nebelpass/content.py
"""
import json, os

PACK = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sample-fantasy')

EX, WI, KA, FU, GL = 'sym_a', 'sym_b', 'sym_c', 'sym_d', 'sym_e'
def S(sym, n=None): return {'sym': sym, 'n': n} if n else {'sym': sym}
def ex(n): return S(EX, n)
H, M, C = 'res_health', 'res_sanity', 'res_clue'
def lose(res, n=1, **kw): return {'type': 'lose', 'res': res, 'amount': n, **kw}
def gain(res, n=1, **kw): return {'type': 'gain', 'res': res, 'amount': n, **kw}
def item(deck, n=None): return {'type': 'drawItem', 'deck': deck, **({'n': n} if n else {})}
def key(n=1): return {'type': 'gainKey', 'n': n}
def doom(n=1, **kw): return {'type': 'addDoom', 'n': n, **kw}
def T(*c): return {'conds': list(c)}
PORTAL, SPAWN, CLOCK = {'type': 'openPortal'}, {'type': 'spawnMonster'}, {'type': 'advanceClock'}
def back(name, diff, **kw): return {'name': name, 'difficulty': diff, **kw}

PACK_META = {
    'name': 'Die Feste am Nebelpass',
    'description': 'Eine Grenzfeste hoch über dem einzigen Pass durch die Grauen Zinnen. Seit der Nebel nicht mehr weicht, regen sich in den Bergen Mächte, die das Tal längst vergessen hatte. Helden, Burgvolk und ein letztes Wachfeuer gegen die Finsternis.',
    'version': '2.0.0',
    'minEngine': '0.30.0',
    'license': 'CC BY 4.0 (Texte, Bilder, Klänge); Schrift „Cinzel“: SIL Open Font License 1.1',
}

CHARACTERS = [
    dict(id='hagen', name='Hagen Eisenhut', title='Hauptmann der Burgwache',
         flavor='Hat die Feste zweimal gehalten, als alle anderen schon die Pferde sattelten. Sein Helm hat mehr Dellen als Erinnerungen.',
         health=7, sanity=4, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='extraDie', per='day', die='die_bonus_1', name='Schildwall',
                      text='Einmal pro Tag darf er bei einem Auftrag den Bronzewürfel dazunehmen, ohne Ausrüstung abzulegen.')),
    dict(id='merle', name='Merle Funkenhand', title='Feuermagierin auf Wanderschaft',
         flavor='Kam wegen eines Briefes, blieb wegen des Nebels. Wo sie schläft, schmilzt der Reif von den Fenstern.',
         health=4, sanity=7, start=[{'deck': 'spell', 'n': 1}],
         ability=dict(type='changeFace', per='roll', **{'from': FU}, to=KA, name='Flammenzunge',
                      text='Einmal pro Wurf darf sie einen Würfel mit Furcht auf Kampf drehen.')),
    dict(id='torvin', name='Torvin Steinbart', title='Zwergenschmied aus dem Grauen Stollen',
         flavor='Schmiedet nur, wenn er dabei singen darf. Die Klingen werden davon besser. Die Lieder nicht.',
         health=7, sanity=5, start=[{'deck': 'item_rare', 'n': 1}],
         ability=dict(type='shopDiscount', amount=1, name='Zunftpreis',
                      text='Beim Quartiermeister kostet ihn jeder Kauf 1 Beute weniger (mindestens 1).')),
    dict(id='aelis', name='Aelis vom Silberhain', title='Bogenschützin aus dem Elfenwald',
         flavor='Trifft eine Kerze auf hundert Schritt. Würde aber lieber wissen, wer sie angezündet hat.',
         health=5, sanity=5, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='rerollDice', per='day', n=2, name='Zweiter Pfeil',
                      text='Einmal pro Tag darf sie bis zu 2 Würfel kostenlos neu werfen.')),
    dict(id='ysolde', name='Ysolde Sternfeder', title='Gelehrte der alten Sternwarte',
         flavor='Liest Sterne wie andere Leute Briefe. Seit dem Nebel bekommt sie keine Post mehr.',
         health=4, sanity=6, start=[{'res': 'res_clue', 'amount': 1}, {'deck': 'spell', 'n': 1}],
         ability=dict(type='clueBonus', amount=1, name='Randnotiz',
                      text='Immer wenn sie Spuren erhält, bekommt sie 1 zusätzliche.')),
    dict(id='grimm', name='Grimm der Säumer', title='Packeselführer und Schmuggler',
         flavor='Kennt jeden Weg über den Pass, auch die, die es offiziell nicht gibt. Sein Esel Kordula kennt noch zwei mehr.',
         health=6, sanity=5, start=[{'deck': 'ally', 'n': 1}],
         ability=dict(type='focusExtra', name='Eselsgeduld',
                      text='Er darf in jedem Zug zweimal Würfel sammeln statt einmal.')),
]

ADVENTURES = []
def adv(id, name, flavor, trophy, tasks, reward, penalty, bk, **kw):
    e = {'id': id, 'back': bk, 'name': name, 'flavor': flavor, 'trophy': trophy}
    if kw.pop('portal', False): e = {'id': id, 'name': name, 'flavor': flavor, 'trophy': trophy, 'portal': True}
    if kw.pop('ordered', False): e['ordered'] = True
    e['tasks'] = tasks
    e.update(kw)
    e['reward'], e['penalty'] = reward, penalty
    ADVENTURES.append(e)

adv('wehrgang', 'Der Wehrgang im Sturm', 'Der Wind reißt an den Mänteln und an den Nerven. Irgendwo da draußen bewegt sich der Nebel gegen den Wind.', 1,
    [T(ex(4)), T(S(KA))], [gain(C), PORTAL], [lose(H)], back('Pfeifender Wind', 'easy'), monsterSlots=[{'type': 'extra'}])
adv('kraeutergarten', 'Der Kräutergarten', 'Salbei, Beinwell und ein Kraut, das nachts zu den Mauern hin wächst.', 1,
    [T(S(WI), S(WI)), T(ex(2))], [item('item_common'), gain(H)], [lose(M)], back('Duft von Salbei', 'easy'),
    monsterSlots=[{'type': 'replace', 'task': 1}])
adv('knochenfeld', 'Das Feld der alten Knochen', 'Hier wurde vor dreihundert Jahren die letzte Schlacht geschlagen. Das Gras wächst weiß.', 2,
    [T(S(FU)), T(ex(5))], [key(), gain(C), PORTAL], [lose(H), lose(M)], back('Weißes Gras', 'hard'), ordered=True, terror=[lose(H)])
adv('turmbibliothek', 'Die Turmbibliothek', 'Die Bücher sind an die Regale gekettet. Bei einigen weiß man nicht genau, warum.', 2,
    [T(S(WI), S(WI)), T(ex(3), {'cost': M, 'n': 1})], [key(), item('spell')], [lose(M, 2)], back('Flackerndes Kerzenlicht', 'normal'),
    ordered=True, terror=[lose(M)])
adv('waffenkammer', 'Die Waffenkammer', 'Speere, Schilde und ein Schwert, das jede Nacht ein Stück weiter aus der Scheide rutscht.', 2,
    [T(S(KA), S(KA)), T(ex(3))], [item('item_rare'), item('item_common')], [lose(H, 2)], back('Klirren hinter der Tür', 'normal'),
    monsterSlots=[{'type': 'replace', 'task': 1}], lock='die_bonus_2')
adv('glockenturm', 'Der Glockenturm', 'Die große Glocke hat kein Seil mehr. Sie läutet trotzdem, immer kurz vor Morgengrauen.', 1,
    [T({'any': [WI, FU]}), T(ex(2))], [gain(C, 2)], [lose(M)], back('Eine Glocke ohne Seil', 'easy'),
    monsterSlots=[{'type': 'replace', 'task': 0}])
adv('zollhaus', 'Das Zollhaus am Pass', 'Der Zöllner ist fort, sein Eintopf noch warm. Im Buch steht als letzter Eintrag: „Ein Reiter ohne Gesicht. Zahlt in Eis.“', 2,
    [T(S(WI), ex(3)), T(S(KA), S(FU))], [key(), item('ally')], [lose(H, 2)], back('Ein Licht im Fenster', 'normal'), terror=[lose(M)])
adv('eiskeller', 'Der Eiskeller', 'Hier lagert man Fleisch für den Winter. Und seit kurzem etwas, das sich unter dem Eis bewegt.', 2,
    [T(S(WI), ex(2)), T(S(FU))], [key()], [CLOCK, lose(M)], back('Frost an der Klinke', 'normal'), terror=[lose(H)])
adv('zinnen', 'Auf den Zinnen', 'Pfeile, Pech und kalte Finger. Unten im Nebel glimmen Augen wie Kohlen.', 1,
    [T(ex(3), S(KA))], [gain(H, 2)], [doom()], back('Wind und Pfeile', 'easy'),
    monsterSlots=[{'type': 'partial', 'task': 0, 'covers': [0]}])
adv('sternwarte', 'Die alte Sternwarte', 'Das Fernrohr zeigt Sterne, die es nicht gibt. Einer davon kommt näher.', 3,
    [T(S(KA), ex(4)), T(S(WI), {'cost': 'clock'})], [key(2)], [doom(), lose(M)], back('Ein Fernrohr ins Nichts', 'hard'),
    midnight=[lose(M)])
adv('taverne', 'Die Taverne zum Letzten Licht', 'Hier wird gesungen, gewürfelt und gelogen. Wer zuhört, erfährt mehr als in jeder Bibliothek.', 1,
    [T(ex(3)), T(S(WI))], [{'type': 'choose', 'options': [[gain(H, 2)], [gain(M, 2)]]}], [lose(M)], back('Lärm und Lieder', 'easy'),
    monsterSlots=[{'type': 'extra'}])
adv('krypta', 'Die Krypta der Kastellane', 'Siebzehn Kastellane liegen hier begraben. Achtzehn Särge stehen bereit.', 2,
    [T(S(WI), S(KA)), T(ex(4))], [key(), gain(C)], [lose(H, 2)], back('Kalter Atem', 'hard'), onEnter=[lose(M)])
adv('silbermine', 'Die verlassene Silbermine', 'Die Bergleute sind vor zwanzig Jahren gegangen. Ihre Lampen brennen noch.', 2,
    [T(S(KA), ex(3)), T(ex(3), {'cost': H, 'n': 1})], [key(), item('item_common')], [lose(H, 2)], back('Tropfendes Wasser', 'normal'))
adv('hexenhuette', 'Die Hütte der Nebelhexe', 'Ein krummer Schornstein, ein Kessel, der von selbst köchelt, und eine Katze mit zu vielen Augen.', 2,
    [T(S(WI), S(FU)), T(ex(3))], [key(), item('spell')], [lose(M, 2)], back('Krummer Schornstein', 'normal'), terror=[{'type': 'curse'}])
adv('haengebruecke', 'Die Hängebrücke', 'Hundert Schritt Seil und Holz über einer Schlucht ohne Boden. Die Bretter zählen leise mit.', 1,
    [T(ex(3)), T(S(KA))], [gain(C), gain(H)], [lose(H, 2)], back('Knarrende Seile', 'easy'), ordered=True)
adv('wachtfeuer', 'Die Ruine des Wachtfeuers', 'Einst brannte hier ein Feuer, das man bis ins Tal sah. Die Asche ist noch warm.', 2,
    [T(S(KA), S(FU)), T(ex(4))], [key(), gain(C)], [doom()], back('Kaltes Feuer', 'normal'))
adv('rabenhorst', 'Der Rabenhorst', 'Die Raben der Feste tragen Botschaften ins Tal. Seit einer Woche kommen sie mit fremden zurück.', 1,
    [T(S(WI)), T(ex(3))], [item('ally')], [lose(M)], back('Krächzen im Gebälk', 'easy'), monsterSlots=[{'type': 'extra'}])
adv('thronsaal', 'Der verwaiste Thronsaal', 'Der letzte König der Grauen Zinnen ließ hier seinen Thron stehen. Wer sich daraufsetzt, hört ihn atmen.', 3,
    [T(S(WI), S(KA)), T(ex(5))], [key(2)], [doom(), lose(H)], back('Ein leerer Thron', 'hard'))
adv('feenhuegel', 'Der Feenhügel', 'Ein Kreis aus Pilzen, Musik ohne Musikanten und ein Fest, das schon hundert Jahre dauert.', 2,
    [T(S(WI), S(FU)), T(ex(3), S(KA))], [key(), {'type': 'removeDoom', 'n': 1}], [lose(M, 2)], None, portal=True)
adv('unter-dem-nebel', 'Das Reich unter dem Nebel', 'Dieselben Berge, dieselbe Feste, nur aus Rauch gebaut. Und hier wohnt jemand.', 2,
    [T(S(KA), S(FU)), T(ex(4), {'cost': H, 'n': 1})], [key(2)], [lose(H, 2)], None, portal=True, terror=[lose(M)])

MONSTERS = [
    dict(id='hoehlentroll', name='Höhlentroll', flavor='Riecht nach Moos und schlechter Laune. Hält Brücken für sein Eigentum.', trophy=2, task=[S(KA), S(KA)], onDefeat=[item('item_common')]),
    dict(id='goblinbande', name='Eine Goblinbande', flavor='Sieben Goblins, drei Messer und ein Plan, den keiner von ihnen verstanden hat.', trophy=1, task=[ex(3)]),
    dict(id='harpyie', name='Harpyie', flavor='Kreischt wie ein rostiges Tor und stiehlt alles, was glänzt. Auch Zähne.', trophy=1, task=[{'any': [KA, FU]}, ex(2)]),
    dict(id='nebelgeist', name='Nebelgeist', flavor='Ein Gesicht im Nebel, das deinen Namen kennt und ihn falsch ausspricht.', trophy=1, task=[S(WI)], midnight=[lose(M)]),
    dict(id='steinwaechter', name='Steinwächter', flavor='Eine Statue, die ihre Wache ernst nimmt. Sehr ernst. Seit vierhundert Jahren.', trophy=2, task=[S(KA), ex(3)], lock='die_bonus_1'),
    dict(id='sumpfhexe', name='Die Sumpfhexe', flavor='Bietet jedem einen Tee an. Niemand hat je erfahren, wie er schmeckt.', trophy=2, task=[S(WI), S(FU)], onDefeat=[item('spell')]),
    dict(id='riesenspinne', name='Riesenspinne', flavor='Ihr Netz spannt sich über den halben Stollen. Die andere Hälfte ist ihr Abendessen.', trophy=2, task=[S(KA), ex(2)], onDefeat=[gain(C)]),
    dict(id='nebelgaenger', name='Nebelgänger', flavor='Morvhals Diener, gemacht aus allem, was der Nebel verschluckt hat.', trophy=2, task=[S(WI), ex(2)], boss='morvhal'),
    dict(id='knochenreiter', name='Knochenreiter', flavor='Ein Ritter der Knochenkönigin. Sein Pferd ist schon länger tot als er.', trophy=2, task=[S(FU), ex(2)], boss='knochenkoenigin'),
    dict(id='glutbrut', name='Glutbrut', flavor='Junge Drachen, kaum größer als Hunde, aber deutlich heißer.', trophy=1, task=[S(KA), ex(2)], boss='glutwurm'),
]

BOSSES = [
    dict(id='morvhal', name='Morvhal', title='Der Nebelkönig',
         flavor='Wo sein Atem den Pass berührt, vergessen Steine, dass sie Mauern waren.',
         doom=9, keys=15, monsterSpaces=[3, 6],
         doomSpaces=[{'at': 5, 'effects': [lose(H, target='all')]}, {'at': 8, 'effects': [CLOCK]}],
         fight=[S(KA), S(KA), ex(3)], setup=[], attack=[lose(H, target='all'), lose(M, target='all'), doom(noMonster=True)]),
    dict(id='knochenkoenigin', name='Die Knochenkönigin', title='Herrin der Hügelgräber',
         flavor='Sie ruft ihre Toten aus jedem Grab zwischen Pass und Tal. Und das Tal hat viele Gräber.',
         doom=10, keys=15, monsterSpaces=[2, 5, 8],
         doomSpaces=[{'at': 4, 'effects': [SPAWN]}, {'at': 7, 'effects': [lose(M, target='all')]}],
         fight=[S(WI), S(FU), ex(3)], setup=[SPAWN],
         attack=[lose(M, 2, target='all'), doom(noMonster=True)]),
    dict(id='glutwurm', name='Vargrim', title='Der Glutwurm unter dem Gletscher',
         flavor='Seit tausend Jahren schläft er unter dem Eis. Jetzt schmilzt das Eis, und der Pass dampft.',
         doom=8, keys=14, monsterSpaces=[3, 6],
         doomSpaces=[{'at': 4, 'effects': [{'type': 'loseItem', 'n': 1}]}, {'at': 7, 'effects': [lose(H, target='all')]}],
         fight=[S(KA), S(KA), ex(4)], setup=[PORTAL],
         attack=[lose(H, 2, target='all'), doom(noMonster=True)]),
]

EVENTS = [
    dict(id='pilger', name='Pilger am Tor', flavor='Sie bringen Brot, Lieder und Neuigkeiten aus dem Tal. Die Neuigkeiten sind schlecht, das Brot ist gut.', immediate=[gain(M, target='all')]),
    dict(id='lawine', name='Lawine am Pass', flavor='Ein Donnern, dann Stille. Der Weg ins Tal ist für Tage verschüttet.', immediate=[doom(), lose(H)]),
    dict(id='blutmond', name='Blutmond', flavor='Der Mond steht rot über den Zinnen. Die Hunde der Feste weigern sich, hinauszugehen.', immediate=[doom()], terror=[doom()]),
    dict(id='markttag', name='Markttag im Tal', flavor='Ein Händlerzug schafft es noch über den Pass, mit Salz, Pfeilen und Gerüchten.', immediate=[item('item_common')]),
    dict(id='bote-ohne-pferd', name='Ein Bote ohne Pferd', flavor='Er stolpert durchs Tor, sagt „Sie kommen“ und schläft drei Tage.', immediate=[SPAWN, doom()]),
    dict(id='schneesturm', name='Schneesturm', flavor='Man sieht die eigene Hand nicht mehr. Wer jetzt nach jemandem ruft, ruft ins Leere.', rules={'noAssist': True}, immediate=[doom()]),
    dict(id='wachfeuer-erloeschen', name='Die Wachfeuer erlöschen', flavor='Eins nach dem anderen, von Westen nach Osten, als ginge jemand mit einem Eimer die Mauer entlang.',
         lock='die_bonus_2', immediate=[doom()], nextMidnight=[lose(M, target='all')]),
    dict(id='geisterzug', name='Der Geisterzug', flavor='Ein Heer aus Nebel zieht lautlos den Pass hinauf. Wer hinsieht, erkennt Gesichter.', rules={'noFocus': True}, nextMidnight=[doom()]),
    dict(id='soeldner', name='Söldner am Tor', flavor='Zwölf Klingen, ein Hauptmann mit Augenklappe und ein Preis, über den man reden muss.',
         options=[[item('ally'), doom()], [lose(M, target='all')]]),
    dict(id='segen-der-schwestern', name='Der Segen der Schwestern', flavor='Die Schwestern vom Tal schicken einen Korb mit Kerzen und ein Gebet für jeden auf der Mauer.', immediate=[{'type': 'bless'}, gain(C)]),
    dict(id='wolfsgeheul', name='Wolfsgeheul', flavor='Erst einer, dann zehn, dann so viele, dass man aufhört zu zählen.', immediate=[SPAWN], terror=[lose(M)]),
    dict(id='sternschnuppe', name='Eine fallende Sternschnuppe', flavor='Sie fällt nicht ins Tal, sondern in die Berge. Und dort, wo sie aufschlägt, öffnet sich etwas.', immediate=[PORTAL, doom()]),
]

ITEMS = [
    dict(id='kurzschwert', deck='item_common', name='Kurzschwert der Wache', flavor='Schlicht, scharf und schon von drei Hauptleuten getragen.', use={'type': 'addDie', 'die': 'die_bonus_1'}),
    dict(id='wetzstein', deck='item_common', name='Wetzstein', flavor='Zehn Striche, und jede Klinge sieht wieder aus wie neu. Fast.', use={'type': 'changeFace', 'to': KA}),
    dict(id='sturmlaterne', deck='item_common', name='Sturmlaterne', flavor='Brennt bei jedem Wind. Zeigt Dinge, die man bei Tag übersieht.', use={'type': 'changeFace', 'to': WI}),
    dict(id='honigkuchen', deck='item_common', name='Honigkuchen aus dem Tal', flavor='Hart wie ein Ziegel, süß wie der Sommer. Hilft gegen fast jeden Kummer.', use={'type': 'heal', 'res': M, 'amount': 2, 'target': 'any'}),
    dict(id='elfenmantel', deck='item_rare', name='Elfenmantel', flavor='Grau wie Nebel, leicht wie Laub. Wer ihn trägt, wird übersehen, auch vom eigenen Pech.', use={'type': 'freeReroll'}),
    dict(id='zwergenaxt', deck='item_rare', name='Zwergenaxt', flavor='Torvins Großvater hat sie geschmiedet. Sie ist schwer, ehrlich und sehr nachtragend.', use={'type': 'addDie', 'die': 'die_bonus_2'}),
    dict(id='phiole-des-feldschers', deck='item_rare', name='Phiole des Feldschers', flavor='Ein Tropfen weckt Tote. Zwei Tropfen wecken auch die Nachbarn.', use={'type': 'healFull', 'res': H}),
    dict(id='kristallkugel', deck='item_rare', name='Trübe Kristallkugel', flavor='Zeigt die Zukunft. Leider immer nur die nächsten drei Herzschläge.', use={'type': 'gainClues', 'amount': 2}),
    dict(id='bannwort', deck='spell', name='Rune: Bannwort', flavor='Ein einziges Wort, und das Ungeheuer erinnert sich, dass es nie hätte kommen dürfen.', use={'type': 'defeatMonster'}),
    dict(id='rune-der-ruhe', deck='spell', name='Rune der Ruhe', flavor='Sie legt sich über die Feste wie eine Decke. Wer sie wirkt, zittert danach eine Stunde.', use={'type': 'removeDoom', 'amount': 1}, cost=[lose(M, 2)]),
    dict(id='rune-der-staerke', deck='spell', name='Rune der Stärke', flavor='Für einen Augenblick fühlt sich jeder Arm wie zwei. Der Muskelkater kommt später.', use={'type': 'addDie', 'die': 'die_bonus_2'}, cost=[lose(H)]),
    dict(id='zweites-gesicht', deck='spell', name='Rune des Zweiten Gesichts', flavor='Man sieht, wie es ausgehen könnte. Und dann sorgt man dafür.', use={'type': 'changeFace', 'to': GL}, cost=[lose(M)]),
    dict(id='rune-der-geduld', deck='spell', name='Rune der Geduld', flavor='Was gut ist, soll bleiben. Der Rest darf fallen.', use={'type': 'hold', 'slots': 1}),
    dict(id='wolfshund', deck='ally', name='Wolfshund Asko', flavor='Riecht Ungeheuer drei Mauern weit und bellt nur, wenn es wirklich wichtig ist.', perDay=True, use={'type': 'freeReroll'}),
    dict(id='mutter-wendelin', deck='ally', name='Mutter Wendelin', flavor='Die Kräuterfrau der Feste. Ihre Salben brennen, ihre Ratschläge noch mehr.', perDay=True, use={'type': 'heal', 'res': H, 'amount': 1, 'target': 'any'}),
    dict(id='barde-lirian', deck='ally', name='Barde Lirian', flavor='Singt so falsch, dass selbst der Nebel zurückweicht. Aber er singt von Mut.', passive={'type': 'maxBonus', 'res': M, 'amount': 1}),
    dict(id='schmiedin-ragnhild', deck='ally', name='Schmiedin Ragnhild', flavor='Flickt Rüstungen, während man sie noch trägt. Sanft ist sie dabei nicht.', passive={'type': 'maxBonus', 'res': H, 'amount': 1}),
    dict(id='kastellan-edmund', deck='ally', name='Kastellan Edmund', flavor='Hat die Burgchronik geführt, seit er schreiben kann. Er weiß, wo jede Leiche liegt. Wörtlich.', perDay=True, use={'type': 'gainClues', 'amount': 1}),
]

PHOBIAS = [
    dict(id='angst-vor-hoehe', name='Höhenangst', flavor='Seit der Hängebrücke schaut er nicht mehr nach unten. Leider auch nicht mehr nach vorne.', triggers=[{'on': 'move', 'effects': [lose(M)]}]),
    dict(id='angst-vor-stille', name='Angst vor der Stille', flavor='Wenn niemand redet, hört sie den Nebel atmen.', rules={'noFocus': True}),
    dict(id='angst-vor-spiegeln', name='Spiegelscheu', flavor='Im Spiegel steht jemand hinter ihm. Jedes Mal.', triggers=[{'on': 'terror', 'effects': [lose(M)]}]),
    dict(id='angst-vor-versagen', name='Angst zu versagen', flavor='Jeder Fehlschlag wiegt doppelt, und sie trägt alle mit sich herum.', triggers=[{'on': 'adventureFailed', 'effects': [lose(M)]}]),
]
EPITAPHS = [
    dict(id='schwert-im-stein', name='Ein Schwert im Stein', flavor='Man ließ es dort stecken, wo er fiel. Wer es herauszieht, führt seinen Kampf weiter.', effects=[item('item_common')]),
    dict(id='lied-am-feuer', name='Ein Lied am Feuer', flavor='Sie singen von ihr, jede Nacht. Es macht die Wache leichter.', effects=[gain(M, target='all')]),
    dict(id='letzter-brief', name='Ein letzter Brief', flavor='In der Satteltasche steckt eine Karte mit einem Kreuz darauf.', effects=[gain(C, 2)]),
]
BATTLES = [
    dict(id='pfeilhagel', name='Pfeilhagel', flavor='Von den Zinnen regnet es Pfeile in den Nebel. Manche treffen.', first='players', onTurn=[gain(M)]),
    dict(id='mauer-bricht', name='Die Mauer bricht', flavor='Ein Stück der Ostmauer stürzt ins Tal. Durch die Lücke drängt die Finsternis.', first='boss', bossAttack=[lose(H, target='all')]),
    dict(id='letztes-gebet', name='Ein letztes Gebet', flavor='In der Kapelle brennen alle Kerzen auf einmal.', start=[gain(H, target='all')]),
    dict(id='nebelsturm', name='Nebelsturm', flavor='Der Nebel wird so dicht, dass man die eigene Klinge nicht sieht.', first='boss', bossAttack=[lose(M, target='all')]),
]

FLAVOR = {
    'intro': [
        {'text': 'Seit Morvhal in den Bergen erwacht ist, ziehen die Krähen nicht mehr nach Süden. Die Burg schließt ihre Tore.', 'boss': 'morvhal'},
        {'text': 'In den Hügelgräbern unter dem Pass sind die Steine verrückt. Nachts hört man Hufschläge, und am Morgen fehlen Pferde im Stall.', 'boss': 'knochenkoenigin'},
        {'text': 'Der Gletscher über dem Pass schmilzt mitten im Winter. Aus den Spalten steigt Dampf, und das Eis glüht von innen.', 'boss': 'glutwurm'},
        'Der Nebel liegt seit vierzig Tagen auf dem Pass. Die Feste ist das letzte Licht zwischen den Bergen und dem Tal.',
    ],
    'round': [
        'Auf dem Wehrgang wechseln die Wachen. Niemand redet.',
        'Der Wind trägt den Geruch von Asche von den Gipfeln herab.',
        'In der Schmiede glüht das Eisen, aber der Schmied ist nicht zu sehen.',
        'Ein Rabe landet auf der Zinne, sieht euch an und fliegt nach Norden.',
        'Im Burghof bellt Asko in den Nebel und hört nicht mehr auf.',
        'Aus der Taverne klingt ein Lied, das gestern noch fröhlich war.',
        'Kordula der Esel steht reglos am Tor und starrt den Pass hinauf.',
        'Die Fahne über dem Bergfried hängt schlaff, obwohl der Wind pfeift.',
    ],
    'midnight': [
        'Mitternacht. Im Burghof brennen die Fackeln blau.',
        'Wachwechsel. Die neue Wache meldet einen Mann mehr auf der Mauer, als eingeteilt waren.',
        'Die Glocke im Turm schlägt zwölf. Dann noch einmal, ganz leise, von unten.',
        'Wachwechsel. Die Feuer auf der Mauer werden kleiner, ohne zu flackern.',
    ],
    'awaken': [
        {'text': 'Der Berg öffnet sein Auge.', 'boss': 'morvhal'},
        {'text': 'Aus jedem Grab im Tal steigt ein Reiter. An ihrer Spitze reitet eine Königin mit einer Krone aus Fingerknochen.', 'boss': 'knochenkoenigin'},
        {'text': 'Der Gletscher bricht. Aus dem Dampf erhebt sich ein Leib aus Glut und Schuppen, so lang wie die Burgmauer.', 'boss': 'glutwurm'},
    ],
    'battle': [
        'Nur noch ihr steht zwischen der Finsternis und dem Tal.',
        'Die Hörner der Feste rufen ein letztes Mal zu den Waffen.',
    ],
    'victory': [
        'Im Tal läuten die Glocken. Die Finsternis weicht, tiefer als zuvor.',
        'Zum ersten Mal seit vierzig Tagen sieht man von der Mauer aus die Sonne über den Gipfeln.',
    ],
    'defeat': [
        'Die Burg steht noch. Aber niemand wohnt mehr darin.',
        'Im Tal erzählt man sich bald, auf dem Pass habe es nie eine Feste gegeben.',
    ],
}

def load(name):
    return json.load(open(os.path.join(PACK, name), encoding='utf-8'))

def save(name, data, compact=False):
    with open(os.path.join(PACK, name), 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write('\n')

def merge(lst, new):
    pos = {e['id']: i for i, e in enumerate(lst)}
    for e in new:
        if e['id'] in pos: lst[pos[e['id']]] = e
        else: lst.append(e)
    return lst

def merge_adventures(lst, new):
    # neue Hauptstapel-Aufträge vor die Portale, Spezial- und Bausteinstapel bleiben, wie sie sind
    pos = {e['id']: i for i, e in enumerate(lst)}
    out = list(lst)
    for e in new:
        if e['id'] in pos: out[pos[e['id']]] = e
    fresh = [e for e in new if e['id'] not in pos]
    main = [e for e in fresh if not e.get('portal')]
    portals = [e for e in fresh if e.get('portal')]
    cut = next(i for i, e in enumerate(out) if e.get('portal') or e.get('deck') or e.get('special'))
    return out[:cut] + main + out[cut:cut + 1] + portals + out[cut + 1:]

if __name__ == '__main__':
    meta = load('pack.json'); meta.update(PACK_META); save('pack.json', meta)
    save('characters.json', merge(load('characters.json'), CHARACTERS))
    save('adventures.json', merge_adventures(load('adventures.json'), ADVENTURES))
    save('monsters.json', merge(load('monsters.json'), MONSTERS))
    save('bosses.json', merge(load('bosses.json'), BOSSES))
    save('events.json', merge(load('events.json'), EVENTS))
    save('items.json', merge(load('items.json'), ITEMS))
    mod = load('modules.json')
    merge(mod['phobias'], PHOBIAS); merge(mod['epitaphs'], EPITAPHS); merge(mod['battles'], BATTLES)
    mod['flavor'] = FLAVOR
    save('modules.json', mod)
    print('fertig')
