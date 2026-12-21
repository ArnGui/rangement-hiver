# Le grand rangement d'hiver

![Une chouette à skis tire sa luge dans une forêt de sapins en papier découpé](public/apercu.jpg)

**Reprendre le contrôle de sa vie numérique, un geste à la fois. Avec une chouette à skis.**

Tu sais qu'il faudrait un gestionnaire de mots de passe, des sauvegardes, moins de Google. Tu ne l'as pas encore fait, comme à peu près tout le monde. Ce projet sert à ça : passer à l'acte, une étape à la fois, sans jargon et sans rien installer de louche.

👉 **[Jouer sur rangement.arnaudguillard.com](https://rangement.arnaudguillard.com)**

📄 Ou imprimer le guide complet, en 13 étapes : [version couleur](https://rangement.arnaudguillard.com/guide/Le-grand-rangement-d-hiver.pdf) · [version éco-encre](https://rangement.arnaudguillard.com/guide/Le-grand-rangement-d-hiver_eco-encre.pdf) (PDF, 20 pages A4)

## Comment ça marche

Tu skies de gauche à droite dans un monde en papier découpé. À chaque arrêt, une étape, et un seul geste à la fois. Un gros bouton t'emmène sur le site officiel de l'outil. Les explications sont là si tu les veux, toujours repliées. Chaque étape bouclée fait monter un bébé chouette dans la luge.

**Les indispensables** : mots de passe (Bitwarden) · navigateur (Firefox et uBlock Origin) · documents (LibreOffice) · trois copies de tes fichiers. Tu peux t'arrêter là, c'est déjà gagné.

**Quand tu veux** : adieu Gmail · double authentification · téléphone · argent · ordi · fichiers.

Au chalet, tu choisis un geste et un créneau, et le jeu te prépare un rappel pour ton agenda. Et si tu te sens un peu nerd, cherche l'entrée de la grotte.

## Promis

- **Aucun compte, aucun cookie, aucun pistage.** Tes coches restent dans ton navigateur, sur ton appareil. Le site n'a pas de serveur à lui : il ne fait que servir des fichiers.
- **Des outils gratuits et open source d'abord.** Les rares exceptions sont marquées d'un †.
- **Des conseils sourcés.** Études évaluées par les pairs en priorité, puis sources officielles. La liste est dans le jeu (« À propos ») et à la fin du guide.
- **Vérifié chaque hiver.** Édition 2026-2027, vérifiée en décembre 2026.

## Essayer chez soi

Aucune installation, aucune compilation :

```sh
python3 -m http.server --directory public
```

Puis ouvrir http://localhost:8000.

## Modifier

| Fichier | Contenu |
|---|---|
| `public/jeu.js` | Règles, décor 3D, sons, interface |
| `public/index.html` | Accueil, styles, écran de chargement |
| `public/data.js` | Textes des étapes et du niveau secret, liens, sources |
| `public/art.js` | Dessins (SVG) |
| `public/guide/` | Le guide en PDF |

`art.js`, `data.js` et `fonts.css` sont fabriqués par les scripts d'`atelier/jeu`, et le PDF par `atelier/iso` : modifie plutôt les sources, la marche à suivre est dans [`atelier/LISEZ-MOI.md`](atelier/LISEZ-MOI.md).

Une coquille, un lien mort, un conseil daté ? Ouvre une *issue* ou propose une modification. Un lien ne change que s'il mène au site officiel de l'outil.

## Mise en ligne

Le dépôt est relié à Cloudflare Workers, qui sert le dossier `public/` tel quel. Chaque modification envoyée sur `main` met le site à jour en une minute environ.

## Licence

Le projet est open source :

- **le code** (règles du jeu, pages, scripts) est sous licence [MIT](LICENSE) ;
- **les textes, les dessins et le guide** sont sous licence [CC BY-SA 4.0](LICENCE-CONTENUS.md).

Tu peux tout reprendre, adapter, traduire et partager, à condition de citer la source et de garder la même licence pour les contenus.

## Crédits

- Moteur 3D : [Three.js](https://threejs.org) r160, licence MIT.
- Police : Atkinson Hyperlegible Next et Mono, Braille Institute, licence SIL OFL (voir [`LICENCE-POLICE.txt`](LICENCE-POLICE.txt)).
- Idée du monde en papier : [Mr. Panda](https://github.com/andrewwoan/mr-pandas-psychologically-safe-portfolio), d'Andrew Woan. Dessins et code originaux.
- Musique : airs de Noël traditionnels du domaine public, joués par une boîte à musique synthétisée dans le navigateur.

Fait avec le ❤️ par Arnaud G. et Claude.
