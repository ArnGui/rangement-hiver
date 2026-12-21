# Le grand rangement d'hiver

Un petit jeu de ski en papier découpé pour ranger sa vie numérique. Édition 2026-2027.

- Aucun compte, aucun cookie, aucun pistage : les coches restent dans le navigateur.
- Aucune étape de construction pour le site : tout est dans `public/`. Les sources des dessins, des textes et du PDF sont dans `atelier/`.

## Modifier

| Fichier | Contenu |
|---|---|
| `public/data.js` | Textes des étapes, répliques de la chouette, sources |
| `public/art.js` | Dessins (SVG) |
| `public/jeu.js` | Règles, décor, sons |
| `public/guide/` | Le guide en PDF |

`art.js`, `data.js` et `fonts.css` sont fabriqués par les scripts d'`atelier/jeu` : modifier plutôt les scripts, voir `atelier/LISEZ-MOI.md`.

## Essayer chez soi

    python3 -m http.server --directory public

Puis ouvrir http://localhost:8000.

## Mettre en ligne

Le dépôt est relié à Cloudflare Workers : chaque modification envoyée sur `main` met le site à jour.
Commande de déploiement : `npx wrangler deploy`.

## Crédits

- Moteur 3D : [Three.js](https://threejs.org) r160, licence MIT.
- Police : Atkinson Hyperlegible Next et Mono, Braille Institute, licence SIL OFL (voir `LICENCE-POLICE.txt`).
- Idée du monde en papier : [Mr. Panda](https://github.com/andrewwoan/mr-pandas-psychologically-safe-portfolio), d'Andrew Woan. Dessins et code originaux.
- Musique : airs de Noël traditionnels du domaine public, joués par une boîte à musique synthétisée dans le navigateur.
