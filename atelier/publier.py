"""Prépare la version publique du jeu à partir de jeu/site.

Usage, depuis la racine du dépôt :
    python3 atelier/publier.py .

Ce script copie le jeu dans public/ (le dossier servi par le site) et
réinsère dans index.html le « bloc de partage » déjà en ligne : la
description, l'image d'aperçu et l'adresse du site, que les réseaux
sociaux affichent quand on partage le lien.
"""
import re
import sys
import shutil
import hashlib
import pathlib

DEPOT = pathlib.Path(sys.argv[1])                     # la racine du dépôt rangement-hiver
SOURCE = pathlib.Path(__file__).parent / 'jeu/site'   # le jeu tel qu'on le modifie
# La ligne de index.html juste avant laquelle se place le bloc de partage
REPERE = '<link rel="stylesheet" href="fonts.css" id="polices" media="print">'

# 1. Copier les fichiers du jeu, tels quels
for nom in ('jeu.js', 'art.js', 'data.js', 'fonts.css', 'three.min.js'):
    shutil.copy(SOURCE / nom, DEPOT / 'public' / nom)

# 2. Fabriquer le nouvel index.html
neuf = (SOURCE / 'index.html').read_text()
en_ligne = (DEPOT / 'public/index.html').read_text()
# La description réservée à l'aperçu privé n'a rien à faire en ligne
neuf = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', neuf)

# Le repère doit exister une fois, et une seule, dans les deux versions
assert neuf.count(REPERE) == 1 == en_ligne.count(REPERE)
# Le bloc de partage va de la balise « description » jusqu'au repère
bloc = en_ligne[en_ligne.index('<meta name="description"'):en_ligne.index(REPERE)]
assert 'og:image' in bloc and 'canonical' in bloc  # vérifier qu'on a bien attrapé le bon bloc

neuf = neuf.replace(REPERE, bloc + REPERE)

# 3. Ajouter une empreinte à chaque fichier (jeu.js?v=1a2b3c4d). Sans elle, un
# navigateur peut garder un vieux data.js avec un jeu.js neuf, et le jeu casse.
for nom in ('jeu.js', 'art.js', 'data.js', 'three.min.js'):
    empreinte = hashlib.sha256((SOURCE / nom).read_bytes()).hexdigest()[:8]
    assert neuf.count(f'<script src="{nom}">') == 1, nom
    neuf = neuf.replace(f'<script src="{nom}">', f'<script src="{nom}?v={empreinte}">')

(DEPOT / 'public/index.html').write_text(neuf)
print('public/ est à jour : vérifier, puis git commit et git push origin main')
