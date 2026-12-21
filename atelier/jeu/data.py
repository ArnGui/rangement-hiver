"""Fabrique les textes du jeu (site/data.js) et ses polices (site/fonts.css).

Usage, depuis le dossier jeu/ :
    python3 data.py

Les textes viennent du guide PDF (dossier iso/), pour que le jeu et le
guide disent toujours la même chose. Ce script les adapte au web : gras,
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
from content import E, SRC, ROUT

# Les titres des étapes, tels qu'affichés dans le jeu (plus courts que dans le guide)
ti = ["L’essentiel", "Comptes et mots de passe", "Argent, identité, traces", "L’ordinateur", "Navigateur et box", "Le smartphone", "Construire ses dossiers", "Trier l’existant", "Papiers et photos", "Mails, agenda, notes", "Sauvegarder", "Automatiser", "Préparer son NAS", "À son compte"]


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


# Les 14 étapes. Pour chacune, on combine le contenu du guide (E) et ses
# corrections pour le jeu (c2) : gestes « D'abord », sections « Pour aller
# plus loin », matériel nécessaire, encadré « À savoir ».
out = []
for i in range(1, 15):
    t, pr, ef, need, _, _, why = E[i - 1]
    d, S = c2.D[i]
    why = c2.W.get(i, why)
    need = c2.NEED.get(i, need)
    info = ''
    # Deux étapes ont un contenu spécial dans le guide (un schéma, un tableau) : on les remplace par du texte
    if S == 'PROJ':
        S = [("", "Un projet, toujours le même squelette", ["Créer un projet modèle dans 60_RESSOURCES, avec quatre sous-dossiers : 01_INFOS, 02_PAPIERS, 03_EN-COURS, 04_FINI", "Le copier dans 30_PROJETS à chaque projet : déménagement, voyage, mariage"]), ("", "Nommer pour retrouver", ["Mettre la date d'abord : 2027-01-15_EDF_facture.pdf", "Numéroter les versions : v01, v02, v03, et plus jamais « final2 »"])]
        d = [x.replace(', comme sur le dessin', ' : 00_A-TRIER, 10_PERSO, 20_TRAVAIL, 30_PROJETS, 40_PHOTOS, 50_LOISIRS, 60_RESSOURCES, 90_ARCHIVES') for x in d]
    if S == 'PAP':
        S = c2.PAP2
        info = '<b>Combien de temps garder ses papiers ?</b><br>' + '<br>'.join(f'{f(a)} : {f(b)}' for a, b in c2.KEEP2)
    if i == 13:
        need = "un NAS, des disques, du temps"
    # Les clés courtes économisent de la place : t titre, p promesse, e effort, n il te faut,
    # d « D'abord », s sections, w à savoir, i infos
    out.append(dict(t=ti[i - 1], p=f(pr), e=ef, n=f(need), d=[f(x) for x in d], s=[[f(a), [f(x) for x in L]] for _, a, L in S], w=f(why), i=info))

# Les sources : on retire les « er » en exposant, et chaque lien s'ouvre dans un nouvel onglet
src = [re.sub(r'<span class=.er.>er</span>', 'er', s).replace("'", "’") for s in SRC]
src = [re.sub(r"<a href=.([^>]*?).>", lambda m: '<a href="' + m.group(1) + '" target="_blank" rel="noopener">', s) for s in src]

# Écriture de data.js, en plusieurs morceaux. ensure_ascii=False garde les accents lisibles.
open('site/data.js', 'w').write('// Contenu du guide : t titre, p promesse, e effort, n il te faut, d « d’abord », s sections, w à savoir, i infos\nconst ETAPES=[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in out) + '\n];\nconst ROUTINE=' + json.dumps([f(x) for x in ROUT], ensure_ascii=False) + ';\nconst SOURCES=' + json.dumps(src, ensure_ascii=False) + ';\n')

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

# Ce que dit la chouette, étape par étape :
# [quand on part sans rien faire, la question avant de boucler l'étape]
M = [("Donc ton mot de passe reste le prénom du chat, suivi de 2019. D'accord.", "La phrase de Bitwarden et la clé d'Ente Auth sont écrites sur papier, loin de l'ordi ?"),
("Le même mot de passe partout, c'est pratique. Pour toi, et pour les voleurs.", "Le fichier d'export est supprimé, corbeille comprise ?"),
("Si quelqu'un paie avec ta carte ce soir, tu l'apprends quand ?", "L'alerte de paiement, tu l'as déjà vue s'afficher une fois ?"),
("On te vole l'ordi dans le train, on lit tout. Voilà, c'est dit.", "La clé de récupération est sur papier, et pas seulement dans l'ordi chiffré ?"),
("Le mot de passe de ta box, c'est encore celui d'origine. Je le sais, tu le sais.", "Firefox est ton navigateur par défaut, pas juste une icône de plus ?"),
("Combien de notifications depuis le début de la piste ? Je demande, c'est tout.", "Tu as vraiment supprimé des applis, ou tu les as rangées dans un dossier ?"),
("« Nouveau dossier (4) » te remercie de ta fidélité.", "Les huit dossiers existent pour de vrai, là, sur ton ordi ?"),
("Ton Bureau compte combien d'icônes ? Prends ton temps, je recompte derrière toi.", "00_A-TRIER est vide ? Vide, vide ?"),
("Dix ans de photos sur un seul téléphone. Et il est où, là, ton téléphone ?", "Les photos sont à deux endroits, et tu as ouvert les deux pour voir ?"),
("Tes milliers de mails non lus te disent à demain. Comme hier.", "Tu as envoyé un mail d'essai, et il est arrivé dans la nouvelle boîte ?"),
("Un disque ne prévient pas avant de lâcher. Moi, je préviens.", "Tu as restauré un dossier, ou tu supposes que ça marche ?"),
("Tu vas donc y penser toi-même, tous les jours. Bon courage.", "Kopia a déjà tourné sans toi, au moins une fois ?"),
("Celle-là est facultative, tu as le droit. Mais j'ai vu comment tu regardais les disques.", "Aucune appli n'est ouverte sur Internet, tu as vérifié ?"),
("Pas de clients ? File. Sinon, ils comptent sur toi.", "L'inscription à la plateforme est finie, ou l'onglet est juste ouvert ?")]
open('site/data.js', 'a').write('// La chouette : [quand on part sans rien faire, vérification avant de boucler]\nconst CHOUETTE=' + json.dumps([[f(a), f(b)] for a, b in M], ensure_ascii=False) + ';\n')

# Un petit bilan dans le terminal : nombre d'étapes, nombre de cases, début de la première source
print(len(out), sum(len(x['d']) + sum(len(s[1]) for s in x['s']) for x in out))
print(src[0][:200])

# La durée estimée des gestes « D'abord » de chaque étape (estimations maison, à corriger à l'usage)
open('site/data.js', 'a').write('// Durée des gestes « d’abord » : estimations maison, sans l’attente des téléchargements\nconst DUREES=' + json.dumps(["1 h", "1 h 30", "15 min", "1 h", "30 min", "20 min", "15 min", "1 h", "un après-midi", "45 min", "1 h", "30 min", "un week-end", "1 h"], ensure_ascii=False) + ';\n')

# Les polices, encodées dans le CSS (voir iso/fonts.py)
from fonts import FONTS
open('site/fonts.css', 'w').write(FONTS)
print(len(FONTS))
