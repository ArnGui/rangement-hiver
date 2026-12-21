# Sources du grand rangement d'hiver

Ce dossier sert à fabriquer le jeu et le guide. Le site en ligne, lui, est dans `public/`.

Les scripts attendent ce dossier dans `/home/claude/hiver` ; ailleurs, remplacer ce chemin dans les fichiers `.py`.

1. `npm install` à la racine (polices), `pip install playwright` puis `playwright install chromium`.
2. Jeu : `cd jeu && python3 art.py && python3 data.py`, puis ouvrir `site/index.html`.
3. PDF : `cd iso && python3 build.py` (les PDF sortent dans `/home/claude`).
4. Publication : `python3 atelier/publier.py .` depuis la racine du dépôt, puis commit et push sur `main`.
