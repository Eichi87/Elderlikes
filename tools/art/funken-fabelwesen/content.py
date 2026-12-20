#!/usr/bin/env python3
"""Schreibt die Spieldaten des Pakets „Funken & Fabelwesen“ (JSON) nach packs/funken-fabelwesen/.

Eine Zauberakademie in einem Alpental, deren Menagerie voller Tierwesen aus Sage und Volksglauben ist
(Wolpertinger, Tatzelwurm, Elwetritsch, Nachtkrapp, Lindwurm, Wilde Jagd …). Alle Namen und Texte sind
für dieses Paket neu geschrieben und lehnen sich an kein bestimmtes Buch, keinen Film und kein Spiel an.
Aufruf aus dem Repo-Wurzelordner:
    python3 tools/art/funken-fabelwesen/content.py
"""
import json, os

OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'funken-fabelwesen')

def E(sym, n=None):
    return {'sym': sym, 'n': n} if n else {'sym': sym}
FU, WI, GE, UN, GL = 'sym_a', 'sym_b', 'sym_c', 'sym_d', 'sym_e'
def fu(n): return E(FU, n)
def lose(res, n=1, **kw): return {'type': 'lose', 'res': res, 'amount': n, **kw}
def gain(res, n=1, **kw): return {'type': 'gain', 'res': res, 'amount': n, **kw}
H, S, C = 'res_health', 'res_sanity', 'res_clue'
def item(deck, n=None): return {'type': 'drawItem', 'deck': deck, **({'n': n} if n else {})}
def key(n=1): return {'type': 'gainKey', 'n': n}
def doom(n=1, **kw): return {'type': 'addDoom', 'n': n, **kw}
def T(*conds): return {'conds': list(conds)}
PORTAL = {'type': 'openPortal'}
SPAWN = {'type': 'spawnMonster'}
CLOCK = {'type': 'advanceClock'}

pack = {
    'id': 'funken-fabelwesen',
    'name': 'Funken & Fabelwesen',
    'description': 'Die Zauberakademie Hohenquell im Wispertal hält die größte Menagerie magischer Tierwesen diesseits der Berge. In diesem Herbst werden die Tiere unruhig, die Gehege bleiben nicht zu, und hinter der Unruhe steht etwas sehr Altes.',
    'version': '1.0.1',
    'packFormat': 1,
    'minEngine': '0.35.0',
    'language': 'de',
    'author': 'Elderlikes-Projekt',
    'license': 'CC BY 4.0 (Texte, Bilder, Klänge); Schriften „Berkshire Swash“ und „Alegreya“: SIL Open Font License 1.1',
}

terms = {
    'res_health': 'Lebenskraft', 'res_sanity': 'Fassung', 'res_clue': 'Merkzettel',
    'res_victory': 'Sternchen', 'res_key': 'Mondsiegel', 'res_doom': 'Unruhe',
    'sym_a': 'Funken', 'sym_b': 'Wissen', 'sym_c': 'Gespür', 'sym_d': 'Unheil', 'sym_e': 'Glück',
    'die_base': 'Zauberwürfel', 'die_bonus_1': 'Mondsteinwürfel', 'die_bonus_2': 'Drachenglaswürfel',
    'character': 'Magier', 'characters': 'Magier',
    'adventure': 'Ort', 'adventures': 'Orte', 'portal': 'Feenreich',
    'monster': 'Tierwesen', 'monsters': 'Tierwesen',
    'boss': 'Urgewalt', 'bosses': 'Urgewalten',
    'event': 'Aushang',
    'item_common': 'Schulbedarf', 'item_rare': 'Artefakt', 'spell': 'Zauberspruch', 'ally': 'Gefährte',
    'base': 'Akademiehof', 'base_heal': 'Heilstube', 'base_search': 'Bibliothek durchstöbern', 'base_shop': 'Dorfkrämerin',
    'clock': 'Turmuhr', 'midnight': 'Geisterstunde', 'terror': 'Unheil', 'focus': 'Durchatmen',
    'assist': 'Beistand', 'trophy': 'Sternchen', 'trophies': 'Sternchen',
}

characters = [
    dict(id='wildermuth', name='Prof. Hedda Wildermuth', title='Lehrstuhl für Tierwesenkunde, Hüterin der Menagerie',
         flavor='Hat einem Lindwurm das Zahnweh gezogen und einem Greif das Lesen beigebracht. Mit Menschen tut sie sich schwerer.',
         health=5, sanity=6, start=[{'deck': 'ally', 'n': 1}],
         ability=dict(type='changeFace', per='roll', **{'from': UN}, to=GE, name='Ganz ruhig, mein Schöner',
                      text='Einmal pro Wurf darf sie einen Würfel mit Unheil auf Gespür drehen.')),
    dict(id='tannenbrecht', name='Konrad Tannenbrecht', title='Wildhüter im Wisperwald',
         flavor='Zwei Meter groß, Bart bis zum Gürtel, und er weint jedes Mal, wenn ein Tatzelwurm schlüpft.',
         health=7, sanity=4, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='freeReroll', per='roll', n=1, name='Nochmal, mit Gefühl',
                      text='Einmal pro Wurf darf er einen Würfel kostenlos neu werfen.')),
    dict(id='sternwerfer', name='Leni Sternwerfer', title='Schülerin im dritten Jahr, schreibt alles mit',
         flavor='Führt sieben Notizbücher gleichzeitig, eins davon nur über Dinge, die Lehrer falsch erklärt haben.',
         health=5, sanity=6, start=[{'res': 'res_clue', 'amount': 1}, {'deck': 'spell', 'n': 1}],
         ability=dict(type='clueBonus', amount=1, name='Steht alles hier drin',
                      text='Immer wenn sie Merkzettel erhält, bekommt sie 1 zusätzlich.')),
    dict(id='quast', name='Magister Ambrosius Quast', title='Bibliothekar, flüstert auch beim Zaubern',
         flavor='Kennt jedes Buch der Akademie beim Vornamen. Drei davon beißen, und er hat ihnen das verziehen.',
         health=4, sanity=7, start=[{'res': 'res_clue', 'amount': 2}],
         ability=dict(type='extraDie', per='day', die='die_bonus_1', name='Siehe Band vier, Seite elf',
                      text='Einmal pro Tag darf er an einem Ort den Mondsteinwürfel dazunehmen, ohne etwas abzugeben.')),
    dict(id='holler', name='Schwester Malwine Holler', title='Heilkundige der Akademie',
         flavor='Verbindet Schüler, Lehrer und Greife mit derselben Seelenruhe. Bei Greifen summt sie dazu.',
         health=5, sanity=6, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='healStart', per='day', res='res_health', amount=1, name='Erst mal Tee',
                      text='Einmal pro Tag, zu Beginn ihres Zugs, erhält ein beliebiger Magier 1 Lebenskraft zurück.')),
    dict(id='muckel', name='Muckel', title='Kobold mit Anstellungsvertrag',
         flavor='Wohnt seit dreihundert Jahren im Ofen der Küche und wurde vor zehn Jahren offiziell eingestellt. Seither sind die Löffel vollzählig.',
         health=7, sanity=3, start=[{'deck': 'item_rare', 'n': 1}],
         ability=dict(type='rerollDice', per='day', n=2, name='Wer, ich?',
                      text='Einmal pro Tag darf er bis zu 2 Würfel kostenlos neu werfen.')),
    dict(id='krautwasser', name='Ottilie Krautwasser', title='Tränkebrauerin, Tochter der Dorfkrämerin',
         flavor='Braut Tränke gegen Husten, Heimweh und schlechte Laune. Gegen Mutters Preise braut sie nichts, die verhandelt sie.',
         health=6, sanity=5, start=[{'deck': 'ally', 'n': 1}],
         ability=dict(type='shopDiscount', amount=1, name='Familienrabatt',
                      text='Bei der Dorfkrämerin kostet sie jeder Kauf 1 Sternchen weniger (mindestens 1).')),
    dict(id='federkiel', name='Ida Federkiel', title='Botenreiterin auf dem Greif Sturmfeder',
         flavor='Trägt Briefe über drei Gebirge in einem halben Tag. Der Greif trägt sie, sie trägt den Proviant, beide finden das gerecht.',
         health=6, sanity=5, start=[{'deck': 'item_common', 'n': 1}],
         ability=dict(type='focusExtra', name='Aus der Luft gesehen',
                      text='Sie darf in jedem Zug zweimal durchatmen statt einmal.')),
]

A = []
def adv(id, name, flavor, trophy, tasks, reward, penalty, **kw):
    A.append(dict(id=id, name=name, flavor=flavor, trophy=trophy, **({'portal': True} if kw.pop('portal', False) else {}),
                  **({'ordered': True} if kw.pop('ordered', False) else {}), tasks=tasks, **kw, reward=reward, penalty=penalty))

adv('menagerie', 'Die Menagerie', 'Zweihundert Gehege, ein Schlüsselbund so schwer wie ein Hufeisen und ein Futterplan, der länger ist als die Schulordnung.', 1,
    [T(fu(4)), T(E(GE))], [gain(C), PORTAL], [lose(H)], monsterSlots=[{'type': 'extra'}])
adv('kraeutergarten', 'Der Kräutergarten', 'Salbei, Mondraute und ein Strauch, der sich jedes Mal woanders hinpflanzt, wenn keiner hinsieht.', 1,
    [T(E(GE), E(GE)), T(fu(2))], [item('item_common'), gain(H)], [lose(S)], monsterSlots=[{'type': 'replace', 'task': 1}])
adv('alchemiekueche', 'Die Alchemieküche', 'Drei Kessel brodeln, einer davon ohne Feuer. Wer die Dämpfe einatmet, spricht eine Stunde lang in Reimen.', 2,
    [T(E(UN)), T(fu(5))], [key(), gain(C), PORTAL], [lose(H), lose(S)], ordered=True, terror=[lose(H)])
adv('kartenturm', 'Der Kartenturm', 'Landkarten von Tälern, die noch keiner betreten hat. Eine davon malt sich jede Nacht ein Stück weiter aus, ohne dass jemand einen Pinsel hält.', 2,
    [T(E(WI), E(WI)), T(fu(3), {'cost': S, 'n': 1})], [key(), item('spell')], [lose(S, 2)], ordered=True, terror=[lose(S)])
adv('greifenhorst', 'Der Greifenhorst', 'Hoch oben im Westturm brüten die Greife. Sie mögen Besuch, solange der Besuch Fisch mitbringt.', 2,
    [T(E(GE), E(GE)), T(fu(3))], [item('item_rare'), item('item_common')], [lose(H, 2)],
    monsterSlots=[{'type': 'replace', 'task': 1}], lock='die_bonus_2')
adv('glockenturm', 'Der Glockenturm', 'Die große Glocke schlägt zu jeder vollen Stunde. Seit einer Woche schlägt sie auch dazwischen, ganz leise, wie im Schlaf.', 1,
    [T({'any': [WI, UN]}), T(fu(2))], [gain(C, 2)], [lose(S)], monsterSlots=[{'type': 'replace', 'task': 0}])
adv('silbersee', 'Der Steg am Silbersee', 'Im See wohnt etwas Großes, Altes, das gern Ruderboote umschubst. Heute liegt das Wasser spiegelglatt. Zu glatt.', 2,
    [T(E(WI), fu(3)), T(E(GE), E(UN))], [key(), item('ally')], [lose(H, 2)], terror=[lose(S)])
adv('katakomben', 'Die Katakomben', 'Unter dem Speisesaal liegen Gänge, die älter sind als die Akademie. Und Kerzen, die brennen, obwohl sie keiner angezündet hat.', 2,
    [T(E(WI), fu(2)), T(E(UN))], [key()], [CLOCK, lose(S)], terror=[lose(H)])
adv('wisperwald', 'Der Wisperwald', 'Die Bäume flüstern, wenn man vorbeigeht. Meistens Klatsch über die Eichhörnchen. Manchmal Warnungen.', 1,
    [T(fu(3), E(GE))], [gain(H, 2)], [doom()], monsterSlots=[{'type': 'partial', 'task': 0, 'covers': [0]}])
adv('sternwarte', 'Die Sternwarte', 'Das große Fernrohr zeigt Monde, Kometen und seit gestern einen Stern, der zurückblinzelt.', 3,
    [T(E(GE), fu(4)), T(E(WI), {'cost': 'clock'})], [key(2)], [doom(), lose(S)], midnight=[lose(S)])
adv('markt', 'Der Markt in Wispertal', 'Krapfen, Kräuter, Kesselflicker. Und ein Stand mit Eiern, die verdächtig warm sind und gelegentlich husten.', 1,
    [T(fu(3)), T(E(WI))], [{'type': 'choose', 'options': [[gain(H, 2)], [gain(S, 2)]]}], [lose(S)],
    monsterSlots=[{'type': 'extra'}])
adv('irrlichtmoor', 'Das Irrlichtmoor', 'Wer den Lichtern folgt, kommt nie dort an, wo er hinwollte. Aber immer irgendwo, wo es etwas zu lernen gibt.', 2,
    [T(E(WI), E(GE)), T(fu(4))], [key(), gain(C)], [lose(H, 2)], onEnter=[lose(S)])
# Feenreiche
adv('elfenhuegel', 'Im Elfenhügel', 'Drinnen ist ein Fest, das seit hundert Jahren dauert. Wer mittanzt, darf erst wieder gehen, wenn die Musik endet.', 2,
    [T(E(UN), E(GE)), T(fu(4))], [key(2)], [lose(H, 2)], portal=True)
adv('seegrund', 'Das Reich unter dem See', 'Gläserne Hallen, Lichter aus Muscheln, und eine Königin, die nach Neuigkeiten von oben fragt und nie zufrieden ist.', 2,
    [T(E(WI), E(UN)), T(fu(3), E(GE))], [key(), {'type': 'removeDoom', 'n': 1}], [lose(S, 2)], portal=True)
adv('wolkenweide', 'Die Wolkenweide', 'Über den Gipfeln grasen Herden aus Nebel. Die Hirtin hat Flügel aus Reif und wenig Geduld mit Fußgängern.', 2,
    [T(E(GE), E(UN)), T(fu(4), {'cost': H, 'n': 1})], [key(2)], [lose(H, 2)], portal=True, terror=[lose(S)])
adv('traumwald', 'Der Traumwald', 'Ein Wald, den jeder schon einmal im Schlaf besucht hat. Diesmal seid ihr wach, und die Bäume merken es.', 2,
    [T(E(WI), E(WI)), T(fu(3), E(GE))], [key(), item('spell')], [lose(S, 2)], portal=True, ordered=True)

monsters = [
    dict(id='wolpertinger', name='Ein Rudel Wolpertinger', flavor='Hasenkörper, Entenflügel, Rehgeweih und die Manieren eines Marders. Haben die Speisekammer entdeckt.', trophy=1, task=[E(GE)]),
    dict(id='irrlicht', name='Ein verirrtes Irrlicht', flavor='Ist aus dem Moor ausgebüxt und lockt jetzt Erstklässler in Besenkammern. Es meint es nicht böse, es ist nur gelangweilt.', trophy=1, task=[E(WI)], onDefeat=[gain(C)]),
    dict(id='elwetritsch', name='Elwetritsche im Kräuterbeet', flavor='Kleine Vogelwesen mit Schuppen und Geweih. Sie scharren die Alraunenbeete um und kichern dabei.', trophy=1, task=[fu(3)]),
    dict(id='kobold', name='Der Kobold aus dem Vorratskeller', flavor='Muckels Vetter dritten Grades. Er hat keinen Vertrag, aber sehr viel Hunger und sehr flinke Finger.', trophy=1, task=[fu(2), E(GE)]),
    dict(id='nachtkrapp', name='Der Nachtkrapp', flavor='Ein Rabe so groß wie ein Kleiderschrank, der nachts an Schlafsaalfenster klopft. Wer hinsieht, schläft eine Woche schlecht.', trophy=2, task=[E(UN), fu(2)], midnight=[lose(S)]),
    dict(id='tatzelwurm', name='Ein Tatzelwurm', flavor='Halb Katze, halb Lindwurm, ganz schlechte Laune. Faucht, wenn man ihn ansieht, und beleidigt, wenn man es nicht tut.', trophy=2, task=[E(GE), E(GE)], onDefeat=[item('item_common')]),
    dict(id='funkenfalter', name='Ein Schwarm Funkenfalter', flavor='Schmetterlinge aus Glut. Hübsch anzusehen, schlecht für Vorhänge, sehr schlecht für die Bibliothek.', trophy=2, task=[E(WI), fu(2)], onDefeat=[item('item_common')]),
    dict(id='noeck', name='Der Nöck aus dem Mühlbach', flavor='Ein Wassergeist mit grünen Zähnen, der auf einer Geige spielt. Wer zuhört, möchte unbedingt baden gehen. Im Herbst.', trophy=2, task=[E(UN), E(GE)], midnight=[lose(H)]),
    dict(id='salamander', name='Ein Feuersalamander im Lesesaal', flavor='Klein, schwarz-gelb, glühend heiß. Hat sich ausgerechnet das älteste Regal als Nest ausgesucht.', trophy=1, task=[E(GE), fu(2)], onDefeat=[gain(C)]),
    dict(id='jagdhund', name='Ein Hund der Wilden Jagd', flavor='Schwarz wie Gewitter, Augen wie Blitze, und er riecht euch über drei Täler hinweg.', trophy=2, task=[E(WI), fu(2)], boss='wilde-jagd', lock='die_bonus_1'),
    dict(id='lindwurmbrut', name='Lindwurmbrut', flavor='Junge Lindwürmer, kaum armlang, mit Zähnen wie Nähnadeln. Sie suchen ihre Mutter. Sie kommt bald.', trophy=1, task=[E(UN), fu(2)], boss='lindwurm'),
    dict(id='dornwichtel', name='Die Dornwichtel', flavor='Kleine Gestalten aus Wurzelholz und Brombeerranken. Wo sie gehen, wächst der Wald hinter ihnen her.', trophy=2, task=[E(GE), fu(3)], boss='schrat'),
]

bosses = [
    dict(id='wilde-jagd', name='Die Wilde Jagd', title='Der Sturm, der reitet',
         flavor='In den Raunächten zieht sie über den Himmel: Reiter aus Wolken, Hunde aus Donner, ein Horn, das man in den Knochen hört. Diesmal ist sie früh dran, und sie jagt die Tiere der Akademie.',
         doom=9, keys=13, monsterSpaces=[3, 6],
         doomSpaces=[{'at': 3, 'effects': [CLOCK]},
                     {'at': 7, 'effects': [lose(S, target='all')]}],
         fight=[E(WI), E(WI), fu(4)], setup=[SPAWN],
         attack=[lose(S, 2, target='all'), doom(noMonster=True)]),
    dict(id='lindwurm', name='Der Lindwurm vom Silbersee', title='Älter als die Berge',
         flavor='Er schläft seit tausend Jahren auf dem Grund des Sees, eingerollt um einen Schatz, den niemand gesehen hat. Seine Brut ist geschlüpft. Er wird wach.',
         doom=8, keys=12, monsterSpaces=[2, 5],
         doomSpaces=[{'at': 5, 'effects': [lose(H, target='all')]}],
         fight=[E(GE), E(GE), fu(3)], setup=[PORTAL],
         attack=[lose(H, target='all'), lose(S, target='all'), doom(noMonster=True)]),
    dict(id='schrat', name='Der Uralte Schrat', title='Der Wald, der sich erinnert',
         flavor='Als die Akademie gebaut wurde, fällte man seinen Hain. Er hat dreihundert Jahre gewartet. Jetzt wachsen Wurzeln durch die Fundamente.',
         doom=10, keys=15, monsterSpaces=[2, 5, 8],
         doomSpaces=[{'at': 4, 'effects': [{'type': 'loseItem', 'n': 1}]},
                     {'at': 7, 'effects': [lose(H, target='all')]}],
         fight=[E(GE), E(WI), fu(5)], setup=[SPAWN, PORTAL],
         attack=[lose(H, 2, target='all'), doom(noMonster=True)]),
]

events = [
    dict(id='erntefest', name='Erntefest im Dorf', flavor='Kürbissuppe, Zwiebelkuchen und Tanz auf dem Marktplatz. Die Krämerin hat geschlossen und tanzt am längsten.',
         immediate=[gain(H, target='all')], rules={'shopClosed': True}),
    dict(id='gehege-offen', name='Ein Gehege steht offen', flavor='Das Schloss ist nicht aufgebrochen. Es wurde aufgeschlossen. Von innen.',
         immediate=[SPAWN, doom()], terror=[lose(H)]),
    dict(id='gewitter', name='Gewitter über dem Tal', flavor='Blitze schlagen in den Glockenturm, die Greife kreischen, und in der Menagerie bricht Unruhe aus.',
         immediate=[doom()], terror=[lose(S)]),
    dict(id='pruefungswoche', name='Prüfungswoche', flavor='Alle Lehrer prüfen, alle Schüler büffeln, und die Bibliothek ist so voll, dass man nur flüsternd atmen darf.',
         rules={'shopClosed': True}, immediate=[gain(C)]),
    dict(id='nebelbank', name='Nebel im Wispertal', flavor='So dicht, dass man die eigene Hand nicht sieht. Jeder findet seinen Weg allein, oder gar nicht.',
         rules={'noAssist': True}, immediate=[doom()]),
    dict(id='mondfinsternis', name='Mondfinsternis', flavor='Der Mond färbt sich kupferrot. Alle Mondsteine der Akademie werden trüb, und die Wölfe im Wald werden still.',
         lock='die_bonus_1', immediate=[doom()], nextMidnight=[lose(H, target='all')]),
    dict(id='feenmarkt', name='Ein Feenmarkt am Waldrand', flavor='Er steht nur eine Nacht. Man bezahlt mit Erinnerungen, und die Ware ist ein Weg in ein anderes Reich.',
         immediate=[PORTAL, doom()], nextMidnight=[lose(S, target='all')]),
    dict(id='inspektion', name='Der Schulrat kommt', flavor='Ein Mann mit Klemmbrett und ohne jeden Humor. Alles muss ordentlich aussehen, auch die Lindwurmbrut.',
         rules={'noFocus': True}, nextMidnight=[doom()], immediate=[CLOCK]),
    dict(id='raetselei', name='Ein Ei unbekannter Herkunft', flavor='Größer als ein Kürbis, warm, und es klopft von innen. Ausbrüten oder in den See rollen?',
         options=[[item('item_rare'), doom()], [lose(S, target='all')]], terror=[lose(S)]),
    dict(id='hagel', name='Hagelsturm', flavor='Hagelkörner so groß wie Walnüsse. Die Gewächshäuser klirren, und die Elwetritsche verstecken sich in den Stiefeln.',
         immediate=[lose(H), CLOCK], nextMidnight=[lose(H, target='all')]),
    dict(id='horn-im-wind', name='Ein Horn im Wind', flavor='Weit weg, hinter den Bergen, bläst jemand ein Horn. Jeder Hund im Tal heult zurück.',
         immediate=[doom()], terror=[doom()]),
    dict(id='greifenpost', name='Greifenpost', flavor='Sturmfeder bringt ein Paket von einer befreundeten Akademie. Darin: Ersatzteile, Kekse und ein Brief mit vielen Ausrufezeichen.',
         immediate=[item('item_common')], rules={'noAssist': True}),
    dict(id='zugvoegel', name='Die Zugvögel ziehen nicht', flavor='Es ist Herbst, aber kein Storch, keine Gans und kein Kranich verlässt das Tal. Sie warten auf etwas.',
         immediate=[gain(C, target='all')], nextMidnight=[doom()]),
    dict(id='erster-schnee', name='Erster Schnee', flavor='Über Nacht ist das Tal weiß geworden. Die Spuren im Schnee zeigen, wer nachts unterwegs war, und manche Spuren haben sechs Zehen.',
         immediate=[{'type': 'choose', 'options': [[gain(H)], [gain(S)]]}], terror=[lose(H)]),
]

items = [
    dict(id='weidenstab', deck='item_common', name='Zauberstab aus Weidenholz', flavor='Biegsam, zuverlässig und ein bisschen störrisch bei Regen. Wie die meisten Erstklässler.', use={'type': 'addDie', 'die': 'die_bonus_1'}),
    dict(id='lupe', deck='item_common', name='Lupe der Naturkunde', flavor='Zeigt Fährten, Federn und Fingerabdrücke. Auch die von Kobolden, die eigentlich keine haben.', use={'type': 'changeFace', 'to': WI}),
    dict(id='ringelsalbe', deck='item_common', name='Ringelblumensalbe', flavor='Hilft gegen Kratzer, Bisse und Brandflecken. Riecht nach Sommerwiese und ein wenig nach Greif.', use={'type': 'heal', 'res': H, 'amount': 2, 'target': 'any'}),
    dict(id='melissentee', deck='item_common', name='Kanne Melissentee', flavor='Schwester Hollers Rezept gegen alles, was Angst macht. Wirkt auch kalt, aber warm ist schöner.', use={'type': 'heal', 'res': S, 'amount': 2, 'target': 'any'}),
    dict(id='drachenschuppe', deck='item_rare', name='Schuppe eines Lindwurms', flavor='So groß wie ein Teller und so hart wie Granit. Wenn man sie ans Ohr hält, rauscht der See.', use={'type': 'addDie', 'die': 'die_bonus_2'}),
    dict(id='greifenfeder', deck='item_rare', name='Glücksfeder eines Greifs', flavor='Greife verschenken ihre Federn nur an Leute, die sie mögen. Wer eine hat, fällt weich.', use={'type': 'freeReroll'}),
    dict(id='bestiarium', deck='item_rare', name='Ein altes Bestiarium', flavor='Handgemalte Tafeln von Tieren, die es geben soll. Bei einigen hat jemand später ein Häkchen gemacht.', use={'type': 'gainClues', 'amount': 2}),
    dict(id='spiegelglas', deck='item_rare', name='Spiegel aus Feenglas', flavor='Zeigt nicht, wie man aussieht, sondern wie man sein könnte. Danach würfelt es sich leichter.', use={'type': 'restoreDice', 'die': 'die_base', 'n': 2}),
    dict(id='schlummerzauber', deck='spell', name='Schlummerzauber', flavor='Drei Worte, ein Gähnen, und das Tierwesen rollt sich zusammen. Dann muss man es nur noch ins Gehege tragen.', use={'type': 'defeatMonster'}),
    dict(id='zeitfaden', deck='spell', name='Zauber des Zeitfadens', flavor='Bindet einen Augenblick an den kleinen Finger. Man darf nur nicht vergessen, woran der Knoten erinnern sollte.', use={'type': 'hold', 'slots': 1}),
    dict(id='ruhezauber', deck='spell', name='Großer Ruhezauber', flavor='Legt eine Stille über das ganze Tal, so tief, dass sogar der Wind innehält. Kostet den Zaubernden viel Kraft.', use={'type': 'removeDoom', 'amount': 1}, cost=[lose(S, 2)]),
    dict(id='lockruf', deck='spell', name='Lockruf der Wildnis', flavor='Ein Pfiff, den jedes Tier versteht. Die Tiere kommen, hören zu und tun manchmal sogar, worum man sie bittet.', use={'type': 'changeFace', 'to': GE}),
    dict(id='sturmfeder', deck='ally', name='Sturmfeder, eine junge Greifin', flavor='Frisst Forellen, liebt Kopfkraulen und hält jeden für ihr Küken, der ihr einmal Fisch gegeben hat.', perDay=True, use={'type': 'freeReroll'}),
    dict(id='glimm', deck='ally', name='Glimm, ein zahmer Salamander', flavor='Hält Tee warm, Füße warm und Hände warm. Nur Bücher sollte man ihm nicht leihen.', perDay=True, use={'type': 'heal', 'res': S, 'amount': 1, 'target': 'any'}),
    dict(id='moosweiblein', deck='ally', name='Ein Moosweiblein', flavor='Klein, grün und uralt. Sie kennt jedes Heilkraut im Wald und verrät jedes nur einmal.', passive={'type': 'maxBonus', 'res': H, 'amount': 1}),
    dict(id='distel', deck='ally', name='Distel, ein Einhornfohlen', flavor='Noch keine Hand hoch, aber das Horn wächst schon. Wo sie hintritt, heilen Schrammen ein bisschen schneller.', perDay=True, use={'type': 'heal', 'res': H, 'amount': 1, 'target': 'any'}),
]

modules = {'flavor': {
    'intro': [
        {'text': 'In der Nacht haben alle Hunde im Tal geheult, und am Morgen fehlen in der Menagerie drei Gehege. Nicht die Tiere. Die Gehege.', 'boss': 'wilde-jagd'},
        {'text': 'Der Silbersee ist über Nacht um eine Handbreit gesunken, und am Ufer liegen Eierschalen, so groß wie Schubkarren.', 'boss': 'lindwurm'},
        {'text': 'Im Speisesaal wächst ein Baum durch den Steinboden. Gestern stand dort noch die Suppenterrine.', 'boss': 'schrat'},
        'Akademie Hohenquell, erster Herbststurm. Die Tiere in der Menagerie wissen etwas, das ihr noch nicht wisst.',
    ],
    'round': [
        'Ein Wolpertinger hoppelt durch den Kreuzgang, eine gestohlene Brezel im Maul.',
        'Die Greife auf dem Westturm drehen alle gleichzeitig den Kopf nach Norden.',
        'In der Bibliothek klappt ein Buch von selbst zu, sehr laut.',
        'Muckel zählt die Löffel. Zweimal. Dann ein drittes Mal, mit sehr ernstem Gesicht.',
        'Über dem Wisperwald kreisen Krähen, die keinen Schatten werfen.',
        'Leni schreibt etwas in ihr siebtes Notizbuch und unterstreicht es dreimal.',
        'Im Kräutergarten haben die Alraunen aufgehört zu singen.',
        'Der Wind trägt den Geruch von Schnee heran, obwohl es noch viel zu früh ist.',
    ],
    'midnight': [
        'Geisterstunde. Die Turmuhr schlägt zwölf, und die Portraits im Treppenhaus schauen alle zur Tür.',
        'Geisterstunde. Draußen am See leuchtet etwas Grünes, dann geht es unter.',
        'Die Kerzen im Schlafsaal flackern alle zur selben Seite, als ginge jemand vorbei.',
        'Geisterstunde. In der Menagerie ist es so still, dass man die Tiere atmen hört.',
    ],
    'awaken': [
        {'text': 'Ein Horn zerreißt die Nacht. Über den Bergen jagen Reiter aus Sturm heran, und ihre Hunde laufen auf den Wolken.', 'boss': 'wilde-jagd'},
        {'text': 'Der Silbersee kocht auf. Ein Kopf, so groß wie das Torhaus, hebt sich aus dem Wasser und öffnet die Augen.', 'boss': 'lindwurm'},
        {'text': 'Die Mauern ächzen. Durch jedes Fenster greifen Äste, und im Hof steht ein Baum mit einem Gesicht aus Rinde.', 'boss': 'schrat'},
    ],
    'battle': [
        'Alle Zauberstäbe hoch. Jetzt zählt jeder Funke.',
        'Die Tiere der Menagerie stehen hinter euch. Selbst die Wolpertinger.',
    ],
    'victory': [
        'Die Unruhe legt sich. In der Menagerie schlafen die Tiere ein, eins nach dem anderen, und draußen fällt leiser Schnee.',
        'Morgen wird gefeiert. Heute Nacht schläft die ganze Akademie zum ersten Mal seit Wochen durch.',
    ],
    'defeat': [
        'Die Gehege stehen leer, das Tor ist zugewachsen. Im Wispertal erzählt man sich bald von einer Akademie, die es einmal gab.',
        'Die Turmuhr bleibt stehen. Niemand zieht sie mehr auf.',
    ],
    'base': [
        'Im Akademiehof plätschert der Brunnen. Auf dem Brunnenrand sitzt eine Elwetritsch und tut, als sei sie ein Stein.',
        'In der Heilstube riecht es nach Kamille und Rauch. Schwester Holler verbindet gerade einen Greifenflügel.',
        'Die Dorfkrämerin hat alles: Kerzen, Kreide, Kesselflicken und Dinge, nach denen man besser nicht fragt.',
        'Die Bibliothek ist warm und knarzt. Irgendwo zwischen den Regalen raschelt es, obwohl niemand dort ist.',
        'Auf dem Schwarzen Brett hängen Aushänge über Aushänge. Einer davon ist in einer Schrift, die keiner lesen kann.',
        'Der Hofhund liegt vor dem Torhaus und knurrt den Wald an.',
    ],
}}

SYM = {
    # Funken: vierzackiger Stern mit kleinen Funken
    FU: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M11 1.5Q12 9 18.5 10.5Q12 12 11 20.5Q10 12 3.5 10.5Q10 9 11 1.5z" fill="currentColor"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM18.5 2.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="currentColor"/></svg>',
    # Wissen: aufgeschlagenes Buch
    WI: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 5.5C9.5 3.5 5.5 3 1.5 4v15c4-1 8-.5 10.5 1.5C14.5 18.5 18.5 18 22.5 19V4c-4-1-8-.5-10.5 1.5z" fill="currentColor"/><path d="M12 5.5v15" stroke="#000a" stroke-width="1.4"/><path d="M4 8q3-.6 5.5.6M4 11q3-.6 5.5.6M14.5 8.6Q17 7.4 20 8M14.5 11.6q2.5-1.2 5.5-.6" stroke="#000a" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg>',
    # Gespür: Tatzenabdruck
    GE: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 12.5c-3.2 0-6.3 3.6-6.3 6.3 0 2 1.6 3 3.4 2.6 1.1-.3 1.9-.7 2.9-.7s1.8.4 2.9.7c1.8.4 3.4-.6 3.4-2.6 0-2.7-3.1-6.3-6.3-6.3z" fill="currentColor"/><ellipse cx="4.2" cy="10" rx="2.1" ry="2.7" transform="rotate(-20 4.2 10)" fill="currentColor"/><ellipse cx="8.6" cy="5.6" rx="2.2" ry="2.9" transform="rotate(-8 8.6 5.6)" fill="currentColor"/><ellipse cx="15.4" cy="5.6" rx="2.2" ry="2.9" transform="rotate(8 15.4 5.6)" fill="currentColor"/><ellipse cx="19.8" cy="10" rx="2.1" ry="2.7" transform="rotate(20 19.8 10)" fill="currentColor"/></svg>',
    # Unheil: schwarze Katze mit Mondsichel
    UN: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M18.5 1.5a8 8 0 1 0 4 11 6.5 6.5 0 0 1-4-11z" fill="currentColor" opacity=".55"/><path d="M5 22.5c-1.5-3-1.2-6.5.8-8.8L5.3 9l2.6 2.2a6 6 0 0 1 3.2 0L13.7 9l-.5 4.7c2 2.3 2.3 5.8.8 8.8z" fill="currentColor"/><path d="M13.6 22c2.8-.2 4.6-1.9 4.2-4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M7.6 15.2l1 .6M11.4 15.2l-1 .6" stroke="#000a" stroke-width="1.3" stroke-linecap="round"/></svg>',
    # Glück: vierblättriges Kleeblatt
    GL: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="currentColor"><path d="M12 11C9 11 6.2 9.8 6.2 7.2A2.8 2.8 0 0 1 12 6a2.8 2.8 0 0 1 5.8 1.2C17.8 9.8 15 11 12 11z"/><path d="M12 11C9 11 6.2 12.2 6.2 14.8A2.8 2.8 0 0 0 12 16a2.8 2.8 0 0 0 5.8-1.2C17.8 12.2 15 11 12 11z" transform="rotate(90 12 11)"/><path d="M12 11C9 11 6.2 12.2 6.2 14.8A2.8 2.8 0 0 0 12 16a2.8 2.8 0 0 0 5.8-1.2C17.8 12.2 15 11 12 11z"/><path d="M12 11C9 11 6.2 9.8 6.2 7.2A2.8 2.8 0 0 1 12 6a2.8 2.8 0 0 1 5.8 1.2C17.8 9.8 15 11 12 11z" transform="rotate(90 12 11)"/></g><path d="M12 11q1 6 4.5 11" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
}
def face(sym, v=None): return {'sym': sym, 'value': v} if v else {'sym': sym}
dice = {
    'symbols': {k: {'svg': v} for k, v in SYM.items()},
    'dice': {
        'die_base': {'role': 'standard', 'count': 6, 'color': '#b08a52',
                     'faces': [face(FU, 1), face(FU, 2), face(FU, 3), face(WI), face(GE), face(UN)]},
        'die_bonus_1': {'role': 'bonus', 'count': 1, 'color': '#aac4e8',
                        'faces': [face(FU, 1), face(FU, 2), face(FU, 3), face(FU, 4), face(WI), face(GE)]},
        'die_bonus_2': {'role': 'bonus', 'count': 1, 'color': '#c2402e',
                        'faces': [face(FU, 2), face(FU, 3), face(FU, 4), face(WI), face(GE), face(GL)]},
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
    print('Magier', len(characters), 'Orte', sum(not a.get('portal') for a in A), 'Feenreiche', sum(bool(a.get('portal')) for a in A),
          'Tierwesen', len(monsters), 'Urgewalten', len(bosses), 'Aushänge', len(events), 'Gegenstände', len(items))
