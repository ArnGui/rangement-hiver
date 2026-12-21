"""Joue le jeu tout seul, en format ordi et téléphone, et vérifie les règles.

Usage, depuis le dossier jeu/ :
    python3 verifier.py            vérifie jeu/site
    python3 verifier.py captures   enregistre aussi des images (v_*.png)

Il faut Playwright et un Chrome installé (ou : playwright install chromium).
S'arrête sur la première erreur ; affiche « Tout est bon » sinon.
"""
import sys
import json
import pathlib
import re
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent / 'site/index.html').as_uri() + '#test'
CAPTURES = 'captures' in sys.argv
OPTIONS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


def ouvrir(nav, nom, sauvegarde=None, cle='grand-rangement-v2', **k):
    ctx = nav.new_context(**k)
    g = ctx.new_page()
    g.nom, g.erreurs = nom, []
    g.on('console', lambda m: g.erreurs.append(m.text) if m.type == 'error' else None)
    g.on('pageerror', lambda e: g.erreurs.append(str(e)))
    if sauvegarde:
        ctx.add_init_script(f'if(!localStorage.getItem({cle!r})) localStorage.setItem({cle!r},{json.dumps(json.dumps(sauvegarde))})')
    ctx.add_init_script('HTMLDialogElement.prototype.showModal=function(){}')  # le choix du prénom s'ouvre avec un délai : il gênerait les clics
    g.goto(PAGE)
    pret(g)
    return g


pret = lambda g: g.wait_for_selector('body[data-pret]', state='attached', timeout=90000)
partie = lambda g: g.evaluate("JSON.parse(localStorage.getItem('grand-rangement-v2'))")


def avancer(g, s):
    g.evaluate('s=>{const n=Math.round(s*60);for(let i=0;i<n;i++)__jeu.avancer(1/60,i<n-1)}', s)


def aller(g, i):
    g.evaluate('i=>__jeu.aller(i)', i)
    avancer(g, .4)
    g.wait_for_selector('#carte article')


def photo(g, nom):
    if CAPTURES:
        avancer(g, 1.2)
        g.wait_for_timeout(700)
        g.screenshot(path=f'v_{g.nom}_{nom}.png')


def deborde(g):
    """La carte tient dans l'écran, et rien ne dépasse en largeur."""
    r = g.evaluate("""()=>{document.getAnimations().forEach(x=>{try{x.finish()}catch(e){}});const a=document.querySelector('#carte article').getBoundingClientRect(),c=document.querySelector('.corps');
      return [a.left>=0,a.right<=innerWidth,a.top>=0,a.bottom<=innerHeight,c.scrollWidth<=c.clientWidth+1]}""")
    assert all(r), (g.nom, r)


def parcours(nav, nom, **k):
    g = ouvrir(nav, nom, **k)
    photo(g, 'accueil')
    g.click('#jouer')
    assert g.evaluate("document.querySelectorAll('.cubes button').length") == 11  # 10 étapes et le chalet
    assert g.evaluate("getComputedStyle(document.getElementById('vest')).visibility") == 'hidden'
    aller(g, 0)
    photo(g, 'echauffement')
    # Les bâtons se tiennent par le haut : ils pendent vers le sol, ils ne se dressent pas en l'air
    assert g.evaluate("()=>__jeu.batons.every(b=>{b.geometry.computeBoundingBox();const q=b.geometry.boundingBox;return -q.min.y>q.max.y*2})"), 'bâtons en l’air'
    assert '2 min' in g.inner_text('#carte header') and '20 min' not in g.inner_text('#carte header')
    g.click('[data-a=passer]')   # l'échauffement se passe, puis revient à la fin
    assert g.inner_text('.geste h3') == 'Installe Bitwarden'
    photo(g, 'geste')
    for i in range(10):
        aller(g, i)
        tour = 0
        while g.locator('[data-fait]').count():
            assert g.locator('.geste').count() == 1  # un seul geste à la fois
            deborde(g)
            g.click('[data-fait]')
            if g.locator('#hibou [data-r="1"]').is_visible():
                photo(g, f'serment{i}') if i == 0 else None
                g.click('#hibou [data-r="1"]')
            tour += 1
            assert tour < 9
            if not g.is_visible('#carte'):
                break  # étape bouclée : la carte s'est fermée toute seule
        g.wait_for_timeout(1000)
        avancer(g, .2)
        assert not g.is_visible('#carte'), f'étape {i+1} : la carte reste ouverte'
        aller(g, i)
        deborde(g)
        if i in (0, 3, 6):
            photo(g, f'bouclee{i+1}')
        assert g.locator('.faits button').count() == g.evaluate('i=>ETAPES[i].d.length', i)
    p = partie(g)
    assert set(p['l']) == {'luge', 'masque', 'thermos', 'cape'}, p['l']
    assert p['c']['0e'] and len(p['c']) == g.evaluate('ETAPES.slice(0,10).reduce((n,e)=>n+e.d.length,1)')
    # Défaire un geste
    aller(g, 1)
    g.click('.faits button >> nth=0')
    assert g.locator('[data-fait="1d0"]').count() == 1
    g.click('[data-fait]')
    # La ville : on y arrive en skiant, et les trois victoires sont comptées
    g.evaluate("()=>{const v=JSON.parse(localStorage['grand-rangement-v2']);}")
    g.evaluate('__jeu.aller(3)')
    g.keyboard.press('Escape')
    g.evaluate('__jeu.poser(__jeu.X_GEANTS-1.5)')
    avancer(g, .5)
    assert 'Trois de moins' in g.inner_text('#carte'), g.inner_text('#carte')[:200]
    deborde(g)
    photo(g, 'ville')
    # Le thermos : une gorgée, et on va plus vite qu'au maximum normal (14)
    g.keyboard.press('Escape')
    g.evaluate('__jeu.poser(120)')
    g.evaluate('__jeu.T.d=1')
    g.click('#bT')
    vmax = g.evaluate('()=>{let m=0;for(let i=0;i<150;i++){__jeu.avancer(1/60,true);m=Math.max(m,__jeu.v())}return m}')
    g.evaluate('__jeu.T.d=0')
    assert vmax > 14.5, vmax
    assert g.is_disabled('#bT')
    # Le chalet, puis la grotte
    aller(g, 10)
    deborde(g)
    photo(g, 'chalet')
    assert g.locator('.bilan .ok').count() == 4
    # Tout est fait : il suffit d'aller à droite pour entrer dans la grotte
    assert 'tout est fait' in g.inner_text('#carte h2').lower()
    assert g.locator('[data-a=grotte]').count() == 0  # on n'y entre qu'en skiant
    g.click('#carte footer .go')
    assert not g.is_visible('#carte')
    assert not partie(g)['secret']
    g.keyboard.down('ArrowRight')
    avancer(g, .7)
    photo(g, 'entree')
    g.evaluate("()=>{for(let i=0;i<900&&document.getElementById('carte').hidden;i++)__jeu.avancer(1/60,true)}")
    g.keyboard.up('ArrowRight')
    assert g.inner_text('#carte h2').lower() == 'la forteresse', g.inner_text('#carte h2')
    assert g.evaluate("document.querySelectorAll('.cubes button').length") == 19
    p = partie(g)
    assert p['secret'] == 1 and p['h']['b'] == 'nerd'
    photo(g, 'grotte')
    # La montagne se gravit sans élan ni saut, de la première zone au sommet
    for i in range(11, 19):
        g.keyboard.press('Escape')
        g.keyboard.down('ArrowRight')
        g.evaluate("()=>{for(let i=0;i<1500&&document.getElementById('carte').hidden;i++)__jeu.avancer(1/60,true)}")
        g.keyboard.up('ArrowRight')
        assert g.is_visible('#carte'), i
    assert g.evaluate('__jeu.sol(__jeu.x)') > g.evaluate('__jeu.sol(24+27*12)') + 20
    for i in range(11, 19):
        aller(g, i)
        deborde(g)
        for c in g.locator('.abord input').all():
            if not c.is_checked():
                c.click()
            for _ in range(2):
                if g.locator('#hibou [data-r="1"]').is_visible():
                    g.click('#hibou [data-r="1"]')
        g.wait_for_timeout(1000)
        avancer(g, .2)
        assert not g.is_visible('#carte'), f'zone {i} : la carte reste ouverte'
        aller(g, i)
        assert g.evaluate("()=>[...document.querySelectorAll('.abord input')].every(c=>c.checked)"), i
        photo(g, f'zone{i}')
    avancer(g, 3)
    photo(g, 'famille')
    aller(g, 19)
    assert 'vraiment tout' in g.inner_text('#carte h2').lower()
    photo(g, 'sommet')
    g.click('[data-a=chalet]')
    avancer(g, .4)
    g.click('[data-a=tour]')
    assert partie(g)['tour'] == 2 and g.evaluate('__jeu.x') < 10
    # Un tour complet de la longue piste, sans erreur
    g.keyboard.press('Escape')
    g.evaluate('()=>{for(let x=5;x<__jeu.L+3;x+=4){__jeu.poser(x);__jeu.avancer(1/60,true)}}')
    assert not g.erreurs, g.erreurs[:3]
    print(nom, ': parcours complet, vitesse avec le thermos', round(vmax, 1))
    g.context.close()


def haltes(nav):
    """À chaque halte, le sol est plat et la carte reste ouverte : au premier passage, puis quand on y repasse doucement."""
    g = ouvrir(nav, 'haltes', viewport={'width': 1280, 'height': 720})
    g.click('#jouer')
    ville = g.evaluate('__jeu.X_GEANTS')
    # Deux découpes voisines ne sont jamais à la même profondeur : elles scintilleraient
    assert g.evaluate('''()=>{const P=__jeu.places;return P.every((a,i)=>P.every((b,j)=>j<=i||Math.abs(a.z-b.z)>.015||Math.abs(a.x-b.x)>=a.demi+b.demi))}''')
    assert g.evaluate('__jeu.airs()')  # chaque paysage a sa musique et ses couleurs
    # Chaque carte, avec le décor derrière elle
    RACCORD = [('Tes mots de passe', 'La forêt'), ('Ton navigateur', 'Le lac gelé'), ('Tes documents', 'Le lac gelé'), ('Tes trois copies', 'La grotte de glace'), ('Adieu Gmail', 'La ville des géants'), ('La double authentification', 'La forêt'), ('Ton téléphone', 'La forêt'), ('Ton argent', 'Le marché de Noël'), ('Ton ordi', 'Le village bien rangé'), ('Tes fichiers', 'Le village bien rangé'), ('Quitter les géants', 'La ville des géants'), ('Un chocolat', 'Le dernier refuge')]
    for (titre, decor), (nom, x) in zip(RACCORD, [(f'étape {i+1}', 24 + 27 * i - .9) for i in range(10)] + [('la ville', ville), ('le chalet', 24 + 270 - .9)]):
        assert abs(g.evaluate('x=>__jeu.sol(x+1.5)-__jeu.sol(x-1.5)', x)) < .02, nom + ' : le sol penche'
        g.evaluate('__jeu.aller(-1)')  # oublie les haltes déjà vues
        for passage in ('premier passage', 'retour'):
            g.keyboard.press('Escape')
            loin = x + (-5 if nom == 'la ville' else 5)  # à l'écart des autres haltes
            g.evaluate('([l,x])=>{__jeu.poser(l);__jeu.avancer(1/60,true);__jeu.poser(x-3)}', [loin, x])
            # On appuie sur la flèche. Au premier passage, on la garde une demi-seconde de trop, comme un vrai doigt.
            g.keyboard.down('ArrowRight')
            g.evaluate("n=>{for(let i=0;i<n&&document.getElementById('carte').hidden;i++)__jeu.avancer(1/60,true)}", 240 if passage == 'premier passage' else 12)
            if passage == 'premier passage':
                avancer(g, .5)
            g.keyboard.up('ArrowRight')
            avancer(g, .5)
            assert g.is_visible('#carte'), (nom, passage, 'pas de carte')
            avant = g.inner_text('#carte h2')
            assert avant.startswith(titre), (nom, passage, avant)
            assert {g.evaluate('x=>__jeu.lieu(x)', x + d) for d in (-3, 0, 7)} == {decor}, (nom, 'mauvais décor')
            photo(g, 'halte_' + nom.replace(' ', '')) if passage == 'retour' else None
            g.evaluate('()=>{for(let i=0;i<1200;i++)__jeu.avancer(1/60,true)}')  # 20 secondes de lecture
            assert g.is_visible('#carte') and g.inner_text('#carte h2') == avant, (nom, passage, 'la carte se ferme')
    assert not g.erreurs, g.erreurs[:3]
    print('haltes : sol plat, cartes stables')
    g.context.close()


def surprises(nav, nom, **k):
    """Touche chaque surprise du décor, comme un joueur : un vrai clic, au bon endroit."""
    g = ouvrir(nav, nom, {'c': {'0d0': 1}, 'vu': {}, 'secret': 1, 'libre': 1}, **k)
    g.wait_for_selector('body[data-complet]', state='attached', timeout=120000)
    g.click('#jouer')
    noms = g.evaluate('__jeu.surprises()')
    assert len(noms) == 22 == g.evaluate("Number(document.getElementById('nE').textContent.split('/')[1])"), len(noms)
    eg = lambda: len(partie(g).get('eg', {}))
    manque = set(noms)
    x = 5
    while manque and x < 540:
        g.evaluate('x=>{__jeu.poser(x);for(let i=0;i<60;i++)__jeu.avancer(1/60,i<59);document.getElementById("carte").hidden=true}', x)
        for n in sorted(manque):
            for dessin in {'sapin': ['fir1', 'fir3'], 'tour': ['tour1', 'tour2', 'tour3']}.get(n, [n]):
                p = g.evaluate('n=>__jeu.viser(n)', dessin)
                if not p or g.evaluate('p=>document.elementFromPoint(...p).id', p) != 'jeu':
                    continue
                avant = eg()
                g.mouse.click(*p)
                if eg() == avant:
                    continue
                manque.discard(n)
                assert g.is_visible('#oeufs') == (eg() > 2), 'compteur'  # secret jusqu'à la 3e
                if n in ('chat', 'smog'):
                    g.wait_for_timeout(80)
                    g.evaluate('__jeu.avancer(1/30,false)')
                    g.screenshot(path=f'v_{nom}_{n}.png') if CAPTURES else None
                break
        x += 4
    assert not manque, manque
    # Une télécabine se décroche au 8e clic, tombe, puis revient
    g.evaluate('()=>{__jeu.poser(150);for(let i=0;i<30;i++)__jeu.avancer(1/60,true)}')
    g.evaluate("()=>{const k=__jeu.cabines.find(k=>k.m.visible);window.kab=k;for(let i=0;i<7;i++)__jeu.declencher({m:k.m,k})}")
    assert not g.evaluate('!!kab.chute')
    g.evaluate('__jeu.declencher({m:kab.m,k:kab})')
    g.evaluate('()=>{for(let i=0;i<120;i++)__jeu.avancer(1/60,true)}')
    assert g.evaluate('kab.chute.sol')
    g.evaluate('()=>{for(let i=0;i<700;i++)__jeu.avancer(1/60,true)}')
    assert g.evaluate('!kab.chute&&!kab.clics')
    r = g.evaluate("()=>{const a=document.querySelector('.score').getBoundingClientRect(),b=document.querySelector('.outils').getBoundingClientRect();return [a.right<=b.left||a.bottom<=b.top,b.right<=innerWidth]}")
    assert all(r), 'le bandeau du haut déborde'
    photo(g, 'bandeau')
    assert not g.erreurs, g.erreurs[:3]
    print(nom, ': 22 surprises trouvées')
    g.context.close()


def plus_tard(nav):
    g = ouvrir(nav, 'plustard', viewport={'width': 390, 'height': 800})
    g.click('#jouer')
    aller(g, 1)
    g.click('[data-a=plustard]')
    assert 'Sans rappel' in g.inner_text('#hibou')  # le rappel est proposé tout de suite
    g.click('#hibou [data-q] >> nth=0')
    g.evaluate("document.getElementById('berceau').show()")  # les tests neutralisent showModal
    # Sur ordinateur, on choisit son agenda : les liens Google et Outlook sont prêts, l'autre donne le fichier
    assert g.locator('#berceau a').count() == 2 and 'calendar.google.com' in g.get_attribute('#berceau a >> nth=0', 'href')
    with g.expect_download():
        g.click('#berceau button[value=ics]')
    assert partie(g)['rdv']['k'] == '1d0'
    # Après « Plus tard », la chouette attend sur place, elle ne file pas toute seule à l'étape suivante
    x0 = g.evaluate('__jeu.x'); avancer(g, 3)
    assert abs(g.evaluate('__jeu.x') - x0) < .3 and not g.is_visible('#carte'), 'la chouette repart toute seule'
    # Sur un téléphone Android aussi, on choisit son agenda dans la même fenêtre
    t = ouvrir(nav, 'android', viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0')
    t.click('#jouer'); aller(t, 2); t.click('[data-a=plustard]')
    t.click('#hibou [data-q] >> nth=0')
    t.evaluate("document.getElementById('berceau').show()")  # les tests neutralisent showModal
    assert t.is_visible('#berceau') and t.locator('#berceau a').count() == 2, 'pas de choix d’agenda sur Android'
    t.context.close()
    # Répondre non au serment défait le dernier geste
    aller(g, 2)
    for _ in range(3):
        g.click('[data-fait]')
        g.wait_for_timeout(50)
        if g.locator('#hibou [data-r]').count() and g.locator('#hibou [data-r="0"]').is_visible():
            g.click('#hibou [data-r="0"]')
    assert '2d2' not in partie(g)['c'] and 'thermos' not in partie(g)['l']
    assert not g.erreurs, g.erreurs[:3]
    # La double authentification : un mode d'emploi par boîte mail, dans l'ordre Proton, Google, Autre
    aller(g, 5)
    assert g.locator('.cas summary').all_inner_texts() == ['Proton', 'Google', 'Autre']
    g.click('.cas summary >> nth=0')
    assert g.locator('.cas details[open] a').count() == 2
    deborde(g)
    photo(g, 'proton')
    # Le raccourci caché
    g.keyboard.press('Escape')
    g.keyboard.type('nerd')
    g.wait_for_timeout(1900)
    avancer(g, .3)
    assert partie(g)['secret'] == 1
    print('plus tard, serment refusé, raccourci : bons')
    g.context.close()


def conversion(nav):
    """Une partie du jeu en 13 étapes garde ses gestes, flocons et équipements."""
    v1 = dict(x=100, c={'0s1_1': 1, '0d0': 1, '0d1': 1, '0s0_0': 1, '4d0': 1, '4d1': 1, '10d1': 1, '12d0': 1}, f=77, d=10, p=3, vu={'0': 1}, j={}, o={}, ski=0, a={'bnuit': 1}, h={'b': 'nuit'}, noms={'-1': 'Raclette', '0': '<b>Gérard</b>'}, la=1, rdv={'k': '4d0', 't': 9e12})
    g = ouvrir(nav, 'conversion', v1, 'grand-rangement-v1', viewport={'width': 1280, 'height': 720})
    assert 'revoil' in g.inner_text('#accueil').lower() and 'Raclette' in g.inner_text('#accueil')
    photo(g, 'retour')
    g.click('#jouer')
    aller(g, 0)
    g.wait_for_timeout(100)
    g.evaluate("dispatchEvent(new Event('pagehide'))")
    p = partie(g)
    assert all(p['c'].get(k) for k in ('0e', '0d0', '0d1', '0d2', '0d3', '1d0', '1d1', '1d2', '1d3')), p['c']
    assert p['f'] == 77 and p['a'] == {'bnuit': 1} and p['noms']['0'] == '<b>Gérard</b>'
    assert set(p['l']) == {'luge', 'masque', 'cape'}
    assert 'rdv' not in p  # le geste du rendez-vous est déjà fait
    assert any(int(re.match(r'\d+', k)[0]) >= 11 for k in p['c'])  # le geste du NAS attend au niveau secret
    assert g.evaluate("!!localStorage.getItem('grand-rangement-v1')")
    assert not g.erreurs, g.erreurs[:3]
    print('conversion : bonne')
    g.context.close()


with sync_playwright() as q:
    try:
        nav = q.chromium.launch(args=OPTIONS)
    except Exception:
        nav = q.chromium.launch(args=OPTIONS, channel='chrome')
    conversion(nav)
    haltes(nav)
    surprises(nav, 'surprises', viewport={'width': 1280, 'height': 720})
    surprises(nav, 'surprises_tel', viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True)
    plus_tard(nav)
    parcours(nav, 'ordi', viewport={'width': 1280, 'height': 720})
    parcours(nav, 'tel', viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True)
    print('Tout est bon')
