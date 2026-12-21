# Sources du grand rangement d'hiver

Ce dossier sert à fabriquer le jeu et le guide. Le site en ligne, lui, est dans `public/`.

Les scripts trouvent leurs chemins tout seuls, à partir de l'endroit où se trouve le dépôt. Lancer chaque script depuis son dossier (`atelier/jeu` ou `atelier/iso`).

1. `npm install` dans `atelier/` (polices), `pip install playwright` puis `playwright install chromium`.
2. Jeu : `cd jeu && python3 art.py && python3 data.py`, puis ouvrir `site/index.html`.
3. PDF : `cd iso && python3 build.py` (les PDF sortent directement dans `public/guide/`).
4. Publication : `python3 atelier/publier.py .` depuis la racine du dépôt, puis commit et push sur `main`.
