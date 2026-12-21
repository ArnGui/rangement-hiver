# Sources du grand rangement d'hiver

Ce dossier sert à fabriquer le jeu et le guide. Le site en ligne, lui, est dans `public/`.

Les scripts trouvent leurs chemins tout seuls, à partir de l'endroit où se trouve le dépôt. Lancer chaque script depuis son dossier (`atelier/jeu` ou `atelier/iso`).

1. `npm install` dans `atelier/` (polices), `pip install playwright` puis `playwright install chromium`.
2. Jeu : `cd jeu && python3 art.py && python3 data.py`, puis ouvrir `site/index.html`. Pour vérifier : `python3 verifier.py` (joue deux parties complètes, en format ordi et téléphone, puis teste la conversion des anciennes parties).
3. PDF : `cd iso && python3 build.py` (les PDF sortent directement dans `public/guide/`).
4. Publication : `python3 atelier/publier.py .` depuis la racine du dépôt, puis commit et push sur `main`.

## Où sont les textes

- **Les 10 étapes du jeu** : `jeu/textes.py`. Un geste à la fois, une phrase de 15 mots au plus (`data.py` refuse d'aller au-delà).
- **Le guide PDF, en 13 étapes** : `iso/content.py` et `iso/c2.py`.
- **Le niveau secret du jeu** reprend les gestes du guide : `jeu/textes.py` donne seulement leur place. `data.py` s'arrête si un geste du guide n'est repris nulle part.

À chaque édition, mettre à jour les deux premiers. Changer l'ordre ou le nombre des gestes casse les parties en cours : il faut alors une nouvelle table de conversion (voir `ANCIENS` dans `textes.py` et `convertir` dans `jeu.js`).
