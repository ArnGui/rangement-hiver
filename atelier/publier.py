"""Prépare la version publique à partir de jeu/site. Usage : python3 publier.py <dossier du dépôt rangement-hiver>
Copie le jeu dans public/ et réinsère dans index.html le bloc de partage (description, image d'aperçu, adresse) déjà en ligne."""
import re,sys,shutil,pathlib
R=pathlib.Path(sys.argv[1]); G=pathlib.Path(__file__).parent/'jeu/site'; A='<link rel="stylesheet" href="fonts.css" id="polices" media="print">'
for f in ('jeu.js','art.js','data.js','fonts.css','three.min.js'): shutil.copy(G/f,R/'public'/f)
s=(G/'index.html').read_text(); o=(R/'public/index.html').read_text(); s=re.sub(r'<meta name="claude:search"[^>]*>\n?','',s)
assert s.count(A)==1==o.count(A); b=o[o.index('<meta name="description"'):o.index(A)]; assert 'og:image' in b and 'canonical' in b
(R/'public/index.html').write_text(s.replace(A,b+A)); print('public/ est à jour : vérifier, puis git commit et git push origin main')
