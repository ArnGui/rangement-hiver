"""Fabrique les textes du jeu (site/data.js) et ses polices (site/fonts.css).

Usage, depuis le dossier jeu/ :
    python3 data.py

Les 10 étapes viennent de textes.py, le niveau secret reprend les gestes du
guide PDF (dossier iso/). Ce script les adapte au web : gras,
espaces insécables, apostrophes typographiques, liens qui s'ouvrent dans
un nouvel onglet. Ne pas modifier site/data.js à la main : il serait écrasé.
"""
import sys
import re
import json
import pathlib

# Le dossier du guide, pour y lire ses textes
ISO = pathlib.Path(__file__).resolve().parents[1] / 'iso'
sys.path.insert(0, str(ISO))
import c2
from content import E as E_GUIDE, SRC, ROUT

from textes import ETAPES, SECRET, LIENS_SECRET, ANCIENS, COUVERTS, ECHAUFFEMENT


def f(t):
    """Met un texte du guide à la mode du web."""
    # *texte* devient du gras. On protège d'abord le code *#06# (le numéro IMEI), qui n'est pas du gras.
    t = t.replace('*#06#', '@@')
    t = re.sub(r'\*([^*]+)\*', r'<b>\1</b>', t).replace('@@', '*#06#')
    t = re.sub(r'<sup>.*?</sup>', '', t)  # les appels de note du PDF ne servent à rien ici
    # Les noms de dossiers (10_PERSO, 2027-02_...) ne doivent pas être coupés en fin de ligne
    t = re.sub(r'(\d\d_[A-Z-]+|2027-02_[\w-]+)', r'<span class=nb>\1</span>', t)
    # Typographie française : apostrophe courbe, et espace insécable (\u00a0) dans les guillemets,
    # devant : ; ? ! » %, et entre un nombre et son unité
    t = t.replace("'", "’").replace('« ', '«\u00a0')
    t = re.sub(r' ([:;?!»%])', '\u00a0\\1', t)
    return re.sub(r'(\d) (Go|ans|jours|mois|%)', '\\1\u00a0\\2', t)


# ---------- Les 10 étapes pour débutants ----------
def bouton(b):
    """(texte, nom du site, adresse) avec la typographie du web, ou None."""
    return [f(b[0]), f(b[1]), b[2]] if b else None


jeu = []
for e in ETAPES:
    assert all(len(phrase.split()) <= 15 for _, phrase, _, _ in e['g']), e['t']  # la règle des 15 mots
    assert len(e['o']) == len(e['g']), e['t']
    jeu.append(dict(
        o=e['o'],
        t=f(e['t']), p=f(e['p']), u=e['u'], a=e['a'], x=e['x'],
        d=[f(titre) for titre, _, _, _ in e['g']],
        g=[[f(phrase), bouton(b), [[f(x[0]), f(x[1]), [bouton(b2) for b2 in x[2:] if b2]] for x in (plus if isinstance(plus, list) else [plus])] if plus else None] for _, phrase, b, plus in e['g']],
        k=[[q[0], f(q[1]), f(q[2]), bouton(q[3]) if len(q) > 3 else None] for q in e['k']],
        r=[e['r'][0], f(e['r'][1])] if e['r'] else None,
        c=[f(e['c'][0]), f(e['c'][1])]))
NB = len(jeu)
jeu.append(dict(t='Le chalet', d=[], chalet=1))  # une halte sans geste, entre les étapes et le niveau secret

# ---------- Le niveau secret ----------
# Tous les gestes du guide, rangés par référence : '3d2', '3s0_1'...
guide = {}
for i in range(1, 15):
    d, S = c2.D[i]
    # Deux étapes ont un contenu spécial dans le guide (un schéma, un tableau) : on les remplace par du texte
    if S == 'PROJ':
        S = [("", "", ["Créer un projet modèle dans 60_RESSOURCES, avec quatre sous-dossiers : 01_INFOS, 02_PAPIERS, 03_EN-COURS, 04_FINI", "Le copier dans 30_PROJETS à chaque projet : déménagement, voyage, mariage"]), ("", "", ["Mettre la date d'abord : 2027-01-15_EDF_facture.pdf", "Numéroter les versions : v01, v02, v03, et plus jamais « final2 »"])]
        d = [x.replace(', comme sur le dessin', ' : 00_A-TRIER, 10_PERSO, 20_TRAVAIL, 30_PROJETS, 40_PHOTOS, 50_LOISIRS, 60_RESSOURCES, 90_ARCHIVES') for x in d]
    if S == 'PAP':
        S = c2.PAP2
    for j, x in enumerate(d):
        guide[f'{i-1}d{j}'] = x
    for a, sec in enumerate(S):
        for j, x in enumerate(sec[2]):
            guide[f'{i-1}s{a}_{j}'] = x

pris = {r for z in SECRET for r in z['d'] + [r for _, L in z['s'] for r in L] if r in guide}
deja = {k for k in ANCIENS} | COUVERTS | {k for k in guide if k.startswith('13')}
nouveau = {}  # référence dans le guide -> identifiant dans le jeu


def etendre(refs):
    """Remplace '3s0' par les gestes de la section qui ne sont pris nulle part ailleurs."""
    for r in refs:
        if r in guide or not re.fullmatch(r'\d+s\d+', r):  # un geste du guide, ou un texte propre au jeu
            yield r
        else:
            L = [k for k in guide if k.startswith(r + '_') and k not in pris and k not in deja]
            assert L, r
            yield from L


liens = {}
for z, e in enumerate(SECRET, NB + 1):
    D = list(etendre(e['d']))
    S = [[f(titre), list(etendre(L))] for titre, L in e['s']]
    for j, r in enumerate(D):
        if r in guide:
            nouveau[r] = f'{z}d{j}'
    for a, (_, L) in enumerate(S):
        for j, r in enumerate(L):
            assert r not in nouveau, r  # un geste ne sert qu'une fois
            if r in guide:
                nouveau[r] = f'{z}s{a}_{j}'
    w = '' if e['w'] is None else c2.W.get(e['w'] + 1, E_GUIDE[e['w']][6])
    info = ''
    if e.get('i') == 'PAP':
        info = '<b>Combien de temps garder ses papiers ?</b><br>' + '<br>'.join(f'{f(a)} : {f(b)}' for a, b in c2.KEEP2)
    jeu.append(dict(t=f(e['t']), p=f(e['p']), u=e['u'], a=e['a'], x=None, n=f(e['n']),
                    d=[f(guide.get(r, r)) for r in D], s=[[t, [f(guide.get(r, r)) for r in L]] for t, L in S],
                    w=f(w), i=info, c=[f(e['c'][0]), f(e['c'][1])]))
for r, (nom, url) in LIENS_SECRET.items():
    liens[nouveau[r]] = [f(nom), url]
for i, e in enumerate(ETAPES):
    for j, g in enumerate(e['g']):
        if g[2]:
            liens[f'{i}d{j}'] = [f(g[2][1]), g[2][2]]

# Rien ne doit se perdre : chaque geste du guide est dans une étape, au niveau secret, ou volontairement écarté
perdus = [r for r in guide if r not in nouveau and r not in deja]
assert not perdus, perdus

# La table de conversion des anciennes parties. Les identifiants d'avant sont ceux du guide.
migration = {r: list(ANCIENS.get(r, [])) + ([nouveau[r]] if r in nouveau else []) for r in guide}
migration = {r: L for r, L in migration.items() if L}

# Les sources : on retire les « er » en exposant, et chaque lien s'ouvre dans un nouvel onglet
src = [re.sub(r'<span class=.er.>er</span>', 'er', s).replace("'", "’") for s in SRC]
src = [re.sub(r"<a href=.([^>]*?).>", lambda m: '<a href="' + m.group(1) + '" target="_blank" rel="noopener">', s) for s in src]

# Les sources propres au jeu, absentes du guide
lien = lambda url, titre: f'<a href="{url}" target="_blank" rel="noopener">{titre}</a>'
src += [
    'Lukic et Papadopoulos, ' + lien('https://www.petsymposium.org/popets/2026/popets-2026-0027.php', 'The Impact of Google’s Manifest Version 3 Update on Ad Blocker Effectiveness') + ', PoPETs, 2026 *',
    'Bitwarden, ' + lien('https://bitwarden.com/help/new-device-verification/', 'New Device Login Protection') + ', décembre 2026',
    'Proton, ' + lien('https://proton.me/support/switch-from-gmail-to-proton', 'Switch from Gmail to Proton') + ' et ' + lien('https://proton.me/fr/support/inactive-accounts', 'Comptes inactifs') + ', décembre 2026',
]

# Écriture de data.js. ensure_ascii=False garde les accents lisibles.
dire = lambda x: json.dumps(x, ensure_ascii=False)
morceaux = [
    '// Fabriqué par atelier/jeu/data.py : ne pas modifier à la main.',
    '// Les 10 étapes (t titre, p promesse, u durée, a dessin, d gestes, g [phrase, bouton, à déplier],',
    '// k en savoir plus, r récompense, c chouette), puis les zones secrètes (n il te faut, s sections, w à savoir, i infos)',
    'const ETAPES=[\n' + ',\n'.join(dire(x) for x in jeu) + '\n];',
    f'const NB_PRINCIPALES={NB};',
    'const TEXTE_ECHAUFFEMENT=' + dire([f(x) for x in ECHAUFFEMENT]) + ';',
    '// Les sites officiels, par geste : [nom affiché, adresse]. À revérifier à chaque édition.',
    'const LIENS=' + dire(liens) + ';',
    '// Anciens gestes (jeu en 13 étapes) : les gestes qui les remplacent',
    'const MIGRATION=' + dire(migration) + ';',
    'const ROUTINE=' + dire([f(x) for x in ROUT]) + ';',
    'const SOURCES=' + dire(src) + ';',
]
open('site/data.js', 'w').write('\n'.join(morceaux) + '\n')

# La page « Quitter les géants » : ses listes sont écrites dans build.py (le
# script du guide). Plutôt que de lancer tout build.py, on y repère les trois
# lignes PRIO=[...], G2=[...], G3=[...] et on les exécute seules.
B = open(ISO / 'build.py').read()
PB = PR = PT = PY = ''
ns = dict(PB='', PR='', PT='', PY='')  # des couleurs que ces lignes mentionnent, inutiles ici
for v in ('PRIO', 'G2', 'G3'):
    m = re.search(r'^' + v + r'=\[.*\]$', B, re.M)
    exec(m.group(0), ns)
g = lambda T: [[f(x), f(y)] for x, y, _ in T]
geants = dict(p=[[f(a), f(o), f(w)] for a, o, w, _ in ns['PRIO']], b=g(ns['G2']), c=g(ns['G3']))
open('site/data.js', 'a').write('// Page « Quitter les géants » : p tout de suite, b ensuite, c quand tu veux\nconst GEANTS=' + json.dumps(geants, ensure_ascii=False) + ';\n')

# Un petit bilan dans le terminal
print(len(jeu), 'étapes et zones,', sum(len(x['d']) + sum(len(q[1]) for q in x.get('s', [])) for x in jeu), 'gestes')

# Les polices, encodées dans le CSS (voir iso/fonts.py)
from fonts import FONTS
open('site/fonts.css', 'w').write(FONTS)
print(len(FONTS))
