/* =====================================================================
   LE GRAND RANGEMENT D'HIVER : le moteur du jeu
   =====================================================================

   Ce fichier fait tout ce qui bouge : les règles, le monde en 3D,
   le son et l'interface. Il ne contient ni les textes ni les dessins,
   qui viennent de deux autres fichiers chargés juste avant lui :
     - data.js  définit ETAPES (les 10 étapes, puis le niveau secret) ;
     - art.js   définit ART (les dessins, au format SVG).
   Ces deux fichiers sont fabriqués par jeu/data.py et jeu/art.py :
   on ne les modifie pas à la main.

   Plan du fichier (cherche les lignes « ---------- ») :
     1. Réglages et petits outils
     2. Sauvegarde dans le navigateur
     3. Relief de la piste
     4. Interface (cartes, cases à cocher, pop-ups)
     5. Son
     6. Commandes (clavier, écran tactile)
     7. Monde en papier (décor 3D)
     8. Boucle (ce qui se passe à chaque image)

   Un mot pour qui débute :
     - « const » crée une valeur qui ne change plus, « let » une valeur
       qui peut changer.
     - « x => x * 2 » est une fonction écrite en raccourci : elle reçoit
       x et renvoie x * 2.
     - Tout le fichier est entouré d'accolades { } : ses variables restent
       entre elles et ne se mélangent pas avec celles de la page.
   ===================================================================== */
{
'use strict'; // mode strict : le navigateur signale les erreurs au lieu de les ignorer


// ---------- 1. Réglages et petits outils ----------

// Raccourci pour attraper un élément de la page par son id : $('carte')
const $ = id => document.getElementById(id);

// La piste est une ligne de gauche à droite. Chaque étape est un arrêt
// sur cette ligne, et la position s'exprime en « x » (des mètres du jeu).
const CLE_SAUVEGARDE = 'grand-rangement-v2';
// Les arrêts, dans l'ordre : 0 à 9 les étapes, 10 le chalet, 11 à 18 les
// zones secrètes. Le suivant (NB_ETAPES) est le sommet, au bout de tout.
const NB_ETAPES = ETAPES.length;
const ECART_ETAPES = 27;          // distance entre deux arrêts
const X_DEPART = 24;              // position du tout premier arrêt

// Les chapitres : [nom, couleur vive, couleur pâle, première étape]
const CHAPITRES = [
  ['Les indispensables', '#6EC1E4', '#BFE3F3', 0],
  ['Quand tu veux',      '#F5AE82', '#FBD9C3', 4],
  ['Niveau secret',      '#A98FDC', '#DDD1F3', NB_PRINCIPALES + 1],
];

// À quel chapitre appartient l'étape n° i (en partant de 0) ?
const chapitreDe = i => i < 4 ? 0 : i < NB_PRINCIPALES ? 1 : 2;

// Les zones secrètes ont une lettre au lieu d'un numéro : A, B, C...
const estChalet = i => i === NB_PRINCIPALES;
const estSecrete = i => i > NB_PRINCIPALES;
const lettre = i => String.fromCharCode(64 + i - NB_PRINCIPALES);
const numero = i => estChalet(i) ? '⌂' : estSecrete(i) ? lettre(i) : i + 1;
const nomEtape = i => estChalet(i) ? 'Le chalet' : i === NB_ETAPES ? 'Le sommet' : estSecrete(i) ? 'Zone ' + lettre(i) : 'Étape ' + (i + 1);

// Position x de l'arrêt n° i sur la piste
const xEtape = i => X_DEPART + i * ECART_ETAPES;

const X_CHALET = xEtape(NB_PRINCIPALES);        // le chalet d'arrivée, après les 10 étapes
const X_GROTTE = X_CHALET + ECART_ETAPES / 2;   // l'entrée de la grotte, juste à droite du chalet
const X_ARRIVEE = xEtape(NB_ETAPES);           // le sommet, après la dernière zone secrète
const LONGUEUR_TOUR = X_ARRIVEE + 46;          // longueur d'un tour complet, avant que la piste boucle
// L'altitude de chaque arrêt : on descend de 1,7 m par étape jusqu'au fond
// de la grotte, puis on grimpe la montagne, de 4,5 m par zone, jusqu'au sommet.
const ALTITUDES = [0];
for (let i = 1; i <= NB_ETAPES; i++) ALTITUDES.push(ALTITUDES[i - 1] + (i <= NB_PRINCIPALES + 2 ? -1.7 : i === NB_PRINCIPALES + 3 ? 1 : 4.5));
const DENIVELE_TOUR = ALTITUDES[NB_ETAPES] - 1.2;  // la différence de hauteur entre le début et la fin d'un tour

// La personne a demandé à son système de limiter les animations
// (réglage d'accessibilité) : on en tiendra compte partout.
const moinsDeMouvement = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Trois outils de calcul utilisés pour les animations :
// lerp  : se placer entre a et b (t = 0 donne a, t = 1 donne b, t = 0,5 le milieu)
// borne : empêcher v de sortir de l'intervalle [a, b]
// doux  : adoucir une progression de 0 à 1, pour démarrer et finir en douceur
const lerp = (a, b, t) => a + (b - a) * t;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const doux = t => t * t * (3 - 2 * t);

// Hasard « prévisible » : la même graine donne toujours la même suite de
// nombres, donc le décor est identique à chaque visite. (Math.random,
// lui, changerait les sapins de place à chaque chargement.)
let graine = 7;
const alea = (a = 0, b = 1) => {
  graine = (graine * 16807) % 2147483647;  // formule classique de Park et Miller (1988)
  return a + (b - a) * graine / 2147483647;
};

// Les polices sont chargées en arrière-plan, sans bloquer l'écran d'attente.
// policesPretes est une « promesse » : elle sera tenue quand les polices
// seront arrivées, ou au bout de 8 secondes si le réseau traîne.
const policesPretes = new Promise(tenir => {
  const lien = $('polices');
  const activer = () => { lien.media = 'all'; tenir(); };
  if (!lien || lien.sheet) return lien ? activer() : tenir();  // déjà là (ou absentes)
  lien.addEventListener('load', activer);
  lien.addEventListener('error', tenir);  // en cas d'échec, on continue avec les polices du système
  setTimeout(tenir, 8000);
});


// ---------- 2. Sauvegarde dans le navigateur ----------
//
// La partie est rangée dans le localStorage : une petite mémoire propre
// au navigateur de la personne. Rien ne part sur Internet.
//
// ATTENTION : ne renomme ni la clé ci-dessous, ni les champs de « etat »,
// ni les identifiants des gestes ('0d0', '4d1'...). Les parties déjà
// commencées ne seraient plus reconnues, et tout le monde repartirait à zéro.
// C'est pour ça que ces noms restent courts et un peu obscurs.

const ANCIENNE_CLE = 'grand-rangement-v1';  // les parties du jeu en 13 étapes
let partieLancee = false;  // devient vrai quand on clique sur « Jouer »

// Une partie toute neuve. Signification des champs :
//   x     position sur la piste
//   c     cases cochées, par identifiant de geste ({'0d0': true, ...})
//   f     flocons gagnés            d     flocons dépensés
//   p     pubs renversées
//   vu    étapes déjà visitées
//   j     promesses (« Plus tard, promis »), par étape
//   o     récompenses déjà données, pour ne pas les donner deux fois
//   l     équipements gagnés (luge, masque, thermos, cape)
//   secret  1 si le niveau secret est ouvert
//   eg    surprises déjà trouvées (voir SURPRISES)
//   ski   1 si la personne préfère les skis à la luge
//   a     habits achetés            h     habits portés
//   noms  prénoms des bébés chouettes
//   la    date de la dernière visite
// D'autres champs s'ajoutent en cours de partie : rdv (le rendez-vous
// agenda), lien (le site officiel ouvert), tour, libre, sal, son.
const partieVierge = () => ({
  x: 5, c: {}, f: 0, p: 0, vu: {}, j: {}, o: {}, l: {}, secret: 0, eg: {},
  ski: 0, d: 0, a: {}, h: {}, noms: {}, la: 0,
});
let etat = partieVierge();

// Enregistre la partie. Le try/catch évite de planter si le navigateur
// refuse (navigation privée, mémoire pleine) : on perd la sauvegarde,
// pas le jeu.
const sauvegarder = () => {
  if (partieLancee) etat.la = Date.now();
  try { localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(etat)); } catch (e) {}
};

// Convertit une partie du jeu en 13 étapes. Les coches suivent la table
// MIGRATION (data.js), les flocons, habits et équipements sont gardés.
// L'ancienne sauvegarde reste en place, au cas où.
function convertir(v1) {
  const e = partieVierge();
  for (const k of ['f', 'd', 'p', 'a', 'h', 'ski', 'son', 'la', 'libre']) if (v1[k] !== undefined) e[k] = v1[k];
  for (const k in v1.c) if (v1.c[k]) for (const n of MIGRATION[k] || []) {
    e.c[n] = 1;
    e.o['g' + n] = 1;  // ses flocons ont déjà été donnés
  }
  if (v1.c['0d0']) e.l.luge = 1;
  if (v1.c['4d1']) e.l.masque = 1;
  if (v1.c['10d1']) e.l.cape = 1;
  // Les prénoms : l'œuf garde le sien, les autres vont aux étapes déjà bouclées, dans l'ordre
  const noms = { ...(v1.noms || {}) };
  if (noms[-1]) e.noms[-1] = noms[-1];
  delete noms[-1];
  const libres = Object.values(noms);
  for (let i = 0; i < NB_PRINCIPALES; i++) if (ETAPES[i].d.every((_, j) => e.c[i + 'd' + j])) {
    e.o['e' + i] = e.o['f' + i] = 1;
    if (ETAPES[i].r) e.l[ETAPES[i].r[0]] = 1;
    if (libres.length) e.noms[i] = libres.shift();
  }
  if (v1.rdv) { const k = (MIGRATION[v1.rdv.k] || [])[0]; if (k && parseInt(k) < NB_PRINCIPALES && !e.c[k]) e.rdv = { k, t: v1.rdv.t }; }
  return e;
}

// Au chargement : reprendre la partie sauvegardée, s'il y en a une valide.
// Object.assign garde les champs de partieVierge que l'ancienne
// sauvegarde n'avait pas encore.
try {
  const sauvee = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE) || 'null');
  if (sauvee && sauvee.c) etat = Object.assign(etat, sauvee);
  else {
    const ancienne = JSON.parse(localStorage.getItem(ANCIENNE_CLE) || 'null');
    if (ancienne && ancienne.c) etat = convertir(ancienne);
  }
} catch (e) {}

// L'échauffement : un geste de deux minutes (code à 6 chiffres sur le
// téléphone), qui fait éclore l'œuf posé dans la luge dès le départ.
const ECHAUFFEMENT = '0e';

// Un rendez-vous pris dans une zone secrète refermée ne mène plus nulle part
if (etat.rdv && parseInt(etat.rdv.k) >= NB_ETAPES) delete etat.rdv;

// Les identifiants des gestes se lisent ainsi :
//   '4d1'     5e étape, 2e geste (on compte à partir de 0)
//   '12s0_2'  3e zone secrète, 1re section, 3e geste

// Combien de gestes sont cochés à l'étape i ?
const nbGestesFaits = i => ETAPES[i].d.filter((_, j) => etat.c[i + 'd' + j]).length;

// Une étape est bouclée quand tous ses gestes « D'abord » sont cochés.
const etapeBouclee = i => !estChalet(i) && nbGestesFaits(i) === ETAPES[i].d.length;

// Combien de gestes « Pour aller plus loin » sont cochés à l'étape i ?
const nbBonusFaits = i => Object.keys(etat.c)
  .filter(k => etat.c[k] && k.startsWith(i + 's'))
  .length;

// La liste des bébés chouettes nés : -1 pour celui de l'œuf (s'il a éclos),
// puis le numéro de chaque étape bouclée.
const bebesNes = () => [-1, ...ETAPES.keys()]
  .filter(i => i < 0 ? etat.c[ECHAUFFEMENT] : etapeBouclee(i));

// Les flocons, la monnaie du jeu
const soldeFlocons = () => Math.max(0, etat.f - etat.d);  // gagnés moins dépensés, jamais négatif
const PRIME_ETAPE = 20;                                    // bonus quand une étape est bouclée
// Un geste « D'abord » (ou l'échauffement) rapporte 5 flocons, un geste « Pour aller plus loin » 2.
const floconsDuGeste = k => k === ECHAUFFEMENT || /^\d+d/.test(k) ? 5 : 2;

// Protège un texte avant de l'insérer dans la page : un prénom comme
// « <b>Gérard</b> » s'affichera tel quel au lieu d'être pris pour du code.
const echapperHtml = texte => String(texte).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// pluriel(3, 'flocon') donne « 3 flocons », pluriel(1, 'flocon') « 1 flocon »
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Le prénom donné au bébé de l'étape i, ou rien s'il n'en a pas encore
const prenomDuBebe = i => etat.noms[i] || '';

// La garde-robe. Bonnets et écharpes changent de couleur, les bâtons
// changent de dessin. Chaque habit s'écrit :
//   [identifiant, nom affiché, prix en flocons, couleur ou dessin, étapes à boucler avant]
// Le dernier nombre est facultatif : les sucres d'orge demandent 1 étape
// bouclée, les étoiles 3. L'identifiant est sauvegardé : ne pas le changer.
const HABITS = {
  b: { n: 'Bonnet', l: [
    ['sapin',    'Sapin',     0, '#2AA198'],
    ['nuit',     'Nuit',     10, '#4A7FC9'],
    ['braise',   'Braise',   10, '#EE7B4F'],
    ['prune',    'Prune',    15, '#8C6FC4'],
    ['reglisse', 'Réglisse', 20, '#5B4356'],
    ['miel',     'Miel',     25, '#F2BC3A'],
  ] },
  e: { n: 'Écharpe', l: [
    ['baie',    'Baie',     0, '#E5446D'],
    ['menthe',  'Menthe',  10, '#2AA198'],
    ['ciel',    'Ciel',    10, '#4A7FC9'],
    ['soleil',  'Soleil',  15, '#F2BC3A'],
    ['lilas',   'Lilas',   20, '#8C6FC4'],
    ['corbeau', 'Corbeau', 25, '#5B4356'],
  ] },
  s: { n: 'Bâtons', l: [
    ['',        'Classiques',     0, 'baton'],
    ['crayon',  'Crayons',       15, 'bat_crayon'],
    ['carotte', 'Carottes',      20, 'bat_carotte'],
    ['coeur',   'Cœurs',         25, 'bat_coeur'],
    ['sucre',   'Sucres d’orge', 30, 'bat_sucre', 1],
    ['etoile',  'Étoiles',       40, 'bat_etoile', 3],
  ] },
};

// Le bonnet de nerd n'apparaît qu'au niveau secret
const ajouterBonnet = () => { if (!HABITS.b.l.some(h => h[0] === 'nerd')) HABITS.b.l.push(['nerd', 'Nerd', 0, '#8BE04A']); };
if (etat.secret) ajouterBonnet();

// Combien d'étapes sont bouclées en tout ?
const nbEtapesBouclees = () => ETAPES.filter((_, i) => etapeBouclee(i)).length;

// L'habit porté dans la catégorie g ('b', 'e' ou 's'), ou le premier
// de la liste si la chouette n'a encore rien choisi.
const habitPorte = categorie =>
  HABITS[categorie].l.find(habit => habit[0] === etat.h[categorie]) || HABITS[categorie].l[0];

// Recolore un dessin SVG : le vert d'origine (#2AA198) devient la couleur
// du bonnet, le rose d'origine (#E5446D) celle de l'écharpe. On passe par
// des marques provisoires (@b, @e) pour ne pas confondre les deux.
const teindre = (svg, couleurBonnet, couleurEcharpe) => svg
  .split('#2AA198').join('@b')
  .split('#E5446D').join('@e')
  .split('@b').join(couleurBonnet)
  .split('@e').join(couleurEcharpe);

// Donne le nom d'un dessin de chouette aux couleurs de sa tenue actuelle.
// La version recolorée est fabriquée une seule fois, puis rangée dans ART
// sous un nom du genre 'hibou_nuit_baie'.
const dessinHabille = nom => {
  const bonnet = habitPorte('b'), echarpe = habitPorte('e');
  const cle = nom + '_' + bonnet[0] + '_' + echarpe[0];
  if (!ART[cle]) ART[cle] = { ...ART[nom], s: teindre(ART[nom].s, bonnet[3], echarpe[3]) };
  return cle;
};

// Le code HTML d'un dessin, prêt à glisser dans la page
const dessin = (nom, cadre) =>
  `<svg viewBox="${cadre||`0 0 ${ART[nom].w} ${ART[nom].h}`}" aria-hidden="true">${ART[nom].s}</svg>`;

// La petite icône de flocon affichée à côté des prix
const ICONE_FLOCON = '<svg class="floc" viewBox="0 0 24 24" aria-hidden="true" stroke="#D9305F" stroke-width="2.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/></svg>';

// Le geste k est-il coché ?
const estFait = k => !!etat.c[k];

// Combien de sortes de surprises se cachent dans le décor (voir SURPRISES)
const NB_SURPRISES = 23;
const nbSurprises = () => Object.keys(etat.eg).length;
const compteurOuvert = () => nbSurprises() > 2;  // le compteur reste secret jusqu'à la troisième trouvée

// L'équipement est-il gagné ? (luge, masque, thermos, cape : voir r dans data.js)
const aGagne = nom => !!etat.l[nom];

// Habille la chouette dans le décor 3D. La vraie fonction est installée
// plus bas, une fois le décor construit ; d'ici là, elle ne fait rien.
let equiper = () => {};

// La ville des géants : une halte spéciale, entre la 4e et la 5e étape,
// juste avant « Adieu Gmail », qui se passe aussi en ville.
// Son numéro (50) sert seulement à la distinguer des vraies étapes.
const X_GEANTS = X_DEPART + 4 * ECART_ETAPES - 10;
const HALTE_GEANTS = 50;

const X_PANNEAU = X_GEANTS - 5.6;  // le panneau à l'entrée de la ville

// Les paysages traversés, de gauche à droite (un air de musique chacun)
const LIEUX = ['La forêt', 'Le lac gelé', 'La ville des géants', 'Le village bien rangé', 'Le marché de Noël', 'La grotte de glace', 'Les sommets', 'Le dernier refuge', 'La grotte aux serveurs', 'Le camp de base', 'La paroi', 'La mer de nuages', 'Le sommet'];


// ---------- 3. Relief de la piste ----------

// Entre deux étapes, la piste fait des bosses. Pour chaque intervalle :
// [nombre de bosses, hauteur des bosses]. La liste se répète après 15.
const bosses = [[1,.55],[2,.42],[1,.8],[1,.4],[3,.32],[1,.9],[2,.55],[1,.6],[2,.5],[3,.36],[1,.85],[2,.5],[1,.7],[2,.45],[1,.5]];

// Hauteur du sol à la position x. C'est la fonction la plus utilisée du
// jeu : le décor, la chouette et la caméra s'y posent.
function sol(x) {
  // Au-delà d'un tour, la piste recommence, juste plus bas
  if (x > LONGUEUR_TOUR - 20) return sol(x - LONGUEUR_TOUR) + DENIVELE_TOUR;

  const position = (x - X_DEPART) / ECART_ETAPES;  // 2,5 = à mi-chemin entre les étapes 2 et 3
  const i = Math.floor(position);                   // l'étape juste avant
  const t = (position - i);                         // la part du chemin déjà faite, de 0 à 1
  // Près des étapes, le sol reste plat. Avant la 5e, il l'est plus tôt : la ville
  // des géants s'y arrête aussi, et dans une pente la chouette glisserait pendant la lecture.
  const debutBosses = .21, finBosses = i === 3 ? .52 : .8;
  const palier = j => ALTITUDES[j];                 // hauteur du plat de l'arrêt j

  if (i < 0) return 1.2 * doux(borne(1 - (x - 9) / 9, 0, 1));  // le petit départ, avant la première étape
  if (i >= NB_ETAPES) return palier(NB_ETAPES);                 // l'arrivée, toute plate
  if (t < debutBosses) return palier(i);
  if (t > finBosses) return palier(i + 1);

  // Entre les deux : on descend en douceur d'un palier au suivant,
  // et on ajoute des bosses (des ondulations en sinus).
  const s = (t - debutBosses) / (finBosses - debutBosses);
  const [nbBosses, h] = bosses[i % bosses.length];
  const hauteur = i > NB_PRINCIPALES + 1 ? h * .45 : h;  // des bosses plus douces dans la montée
  return lerp(palier(i), palier(i + 1), doux(s))
    + hauteur * Math.sin(s * Math.PI * 2 * nbBosses - Math.PI / 2) * Math.sin(s * Math.PI)
    + hauteur * Math.sin(s * Math.PI) * .6;
}

// La pente à la position x : de combien le sol monte ou descend si on avance un peu
const pente = x => (sol(x + .05) - sol(x - .05)) / .1;

// Hauteur du câble des télécabines, au fond du décor. Il suit la descente,
// avec une légère ondulation...
const hauteurCableBrute = x => {
  const q = (x - X_DEPART) / ECART_ETAPES, i = borne(Math.floor(q), 0, NB_ETAPES - 1);
  return (q < 0 ? -1.7 * q : lerp(ALTITUDES[i], ALTITUDES[i + 1], Math.min(1, q - i))) + 6.4 + Math.sin(x * .24) * .12;
};
// ...et après l'arrivée, il remonte doucement pour rejoindre le début du tour suivant.
const hauteurCable = x =>
  x > LONGUEUR_TOUR - 20 ? hauteurCableBrute(x - LONGUEUR_TOUR) + DENIVELE_TOUR :
  x > X_ARRIVEE ? lerp(hauteurCableBrute(X_ARRIVEE), hauteurCableBrute(-20) + DENIVELE_TOUR, (x - X_ARRIVEE) / (LONGUEUR_TOUR - 20 - X_ARRIVEE)) :
  hauteurCableBrute(x);

// ---------- 4. Interface (cartes, cases à cocher, pop-ups) ----------
//
// L'interface est écrite en HTML directement dans des « gabarits » :
// des textes entre accents graves `...`, où ${...} insère une valeur.
// Ces gabarits sont longs et tiennent sur peu de lignes, car un retour
// à la ligne à l'intérieur changerait la page affichée.
//
// Les numéros de carte : 0 à 9 pour les étapes, 10 à 17 pour les zones
// secrètes, le suivant pour l'arrivée (NB_ETAPES), 50 pour la ville des géants, et trois cartes à part :
// 97 la liste des étapes, 98 le vestiaire, 99 « À propos ».

let carteOuverte = -1;    // la carte affichée en ce moment (-1 : aucune)
let derniereFermee = -1;  // la dernière carte fermée, pour ne pas la rouvrir aussitôt
let avanceSeule = false;  // vrai quand la chouette file seule vers l'étape suivante

// Le petit cube numéroté d'une étape, dans la barre du bas
const cubeEtape = (couleur, numero) => `<svg viewBox="0 0 32 36" aria-hidden="true"><g stroke="#D9305F" stroke-width="2" stroke-linejoin="round"><path d="M16 2l13 7v16l-13 8-13-8V9z" fill="${couleur}"/><path d="M3 9l13 8 13-8M16 17v16" fill="none"/></g>${numero==='⌂'?'<path d="M9.500 9.500L16 4.500l6.500 5v4.500h-13z" fill="#D9305F"/>':`<text x="16" y="13.8" text-anchor="middle" font-family="M,monospace" font-weight="800" font-size="12" fill="#33162B">${numero}</text>`}</svg>`;

// Redessine la barre du bas (les cubes des étapes, les flèches) et les
// compteurs du haut. On l'appelle après chaque changement.
function majPiste() {
  // Le compteur « Pour aller plus loin » de la carte ouverte, s'il y en a une
  {
    const compteur = $('suiteN');
    if (compteur && carteOuverte >= 0 && carteOuverte < NB_ETAPES) compteur.textContent = nbBonusFaits(carteOuverte) + ' /' + compteur.textContent.split('/')[1];
  }
  const fleche = trace => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${trace}"/></svg>`;
  const horsEtape = etapeIci < 0 || etapeIci > NB_ETAPES;  // au départ, ou au-delà de l'arrivée

  // Un cube par étape : couleur vive si bouclée, pâle si commencée, blanc sinon.
  // Puis les flèches précédente / suivante, avec le nom de l'endroit au milieu.
  $('piste').innerHTML=`<div class="cubes">${ETAPES.map((e,i)=>estSecrete(i)&&!etat.secret?'':`<button data-i="${i}" class="${etapeIci===i?'ici':''}" aria-label="Aller à : ${e.t}${etapeBouclee(i)?' (terminée)':''}" title="${e.t}">${cubeEtape(etapeBouclee(i)?CHAPITRES[chapitreDe(i)][1]:nbGestesFaits(i)?CHAPITRES[chapitreDe(i)][2]:'#fff',numero(i))}</button>`).join('')}</div>
  <div class="pas"><button data-i="${Math.ceil(etapeIci)-1}" aria-label="Étape précédente" ${horsEtape||!etapeIci?'disabled':''}>${fleche('M15 5l-7 7 7 7')}</button><button data-liste>${horsEtape?'Départ':etapeIci===3.5?'La ville':etapeIci>=NB_PRINCIPALES?nomEtape(etapeIci):`Étape ${etapeIci+1} sur ${NB_PRINCIPALES}`} ${fleche('M5 15l7-7 7 7')}</button><button data-i="${horsEtape?0:Math.floor(etapeIci)+1}" aria-label="Étape suivante" ${etapeIci===NB_ETAPES?'disabled':''}>${fleche('M9 5l7 7-7 7')}</button></div>`;

  // Les compteurs du haut : gestes faits, flocons à dépenser, pubs renversées
  $('nG').textContent = Object.values(etat.c).filter(Boolean).length;
  $('nF').textContent = soldeFlocons();
  $('nP').textContent = etat.p;
  $('nE').textContent = nbSurprises() + '/' + NB_SURPRISES;
  $('oeufs').hidden = !compteurOuvert();
  // Au tout début, on cache le vestiaire et les flocons : ils arrivent avec la première récompense
  document.body.classList.toggle('debut', !etat.f && !bebesNes().length);
}

let etapeIci = -1;  // l'étape la plus proche de la chouette, sur la piste

// Une case à cocher (niveau secret) pour le geste id, suivie de son bouton « Le faire
// maintenant » s'il a un site officiel et n'est pas encore coché.
const caseACocher = (id, texte) => `<label><input type="checkbox" id="c${id}" data-k="${id}" ${etat.c[id]?'checked':''}><span>${texte}</span></label>${LIENS[id]&&!etat.c[id]?`<a class="faire" data-lien="${id}" href="${LIENS[id][1]}" target="_blank" rel="noopener">Le faire maintenant <i>ouvre ${LIENS[id][0]}</i></a>`:''}`;

// L'intitulé court du geste k, pour les rendez-vous et l'agenda : sans
// balises HTML, coupé à la première ponctuation.
const texteCourt = k => (k === ECHAUFFEMENT ? TEXTE_ECHAUFFEMENT[0] : ETAPES[parseInt(k)].d[+k.split('d')[1]])
  .replace(/<[^>]+>/g, '')
  .split(/ ?[?:,;(]/)[0];

// Les gestes à proposer pour un rendez-vous, du plus utile au moins utile :
// d'abord une sélection faite à la main, puis tous les gestes « D'abord »
// dans l'ordre. On retire ceux déjà faits et les doublons.
const gestesAProposer = () => [
  ECHAUFFEMENT, '0d0', '0d1', '1d0', '1d2', '2d0', '3d1', '4d0',
  ...ETAPES.slice(0, NB_PRINCIPALES).flatMap((e, i) => e.d.map((_, q) => i + 'd' + q)),
].filter((k, rang, liste) => !etat.c[k] && liste.indexOf(k) === rang);

// Ouvre la carte de l'étape i (ou de l'arrivée, ou de la ville des géants)
function ouvrir(i) {
  if (carteOuverte === i) return;
  carteOuverte = i;
  etat.vu[i] = 1;
  cochesRecentes = [];
  const carte = $('carte');
  carte.hidden = false;
  carte.className = 'on';
  blip(520, .08); blip(780, .1, .07);  // petit « ding-dong »

  if (i === NB_ETAPES) return sommet();
  if (estChalet(i)) return arrivee();
  if (i === HALTE_GEANTS) return geants();

  if (!estSecrete(i)) return renduEtape(i);

  const etape = ETAPES[i];
  const [nomChapitre, , couleurPale] = CHAPITRES[chapitreDe(i)];
  // Nombre de gestes « Pour aller plus loin »
  const nbBonus = etape.s.reduce((total, groupe) => total + groupe[1].length, 0);

  // Une zone secrète : en-tête, gestes « D'abord »,
  // matériel, bloc « Pour aller plus loin », la chouette, puis les boutons.
  carte.innerHTML=`<article style="--pc:${couleurPale}" aria-label="${etape.t}"><header><small><span>${nomChapitre} · zone ${lettre(i)}</span><span class="nb">≈ ${etape.u}</span></small><h2>${etape.t}</h2><p>${etape.p}</p></header>
  <div class="corps">${i===NB_PRINCIPALES+1?'<p class="note">Ici, plus personne ne te tient la main. Rien n’est obligatoire, et tout prend plus de temps.</p>':''}<div class="abord"><h3>D’abord <i>${etapeBouclee(i)?'c’est bouclé, bravo':'au bout, un bébé chouette'}</i></h3>${etape.d.map((t,j)=>caseACocher(i+'d'+j,t)).join('')}</div>
  <p class="note"><strong>Il te faut :</strong> ${etape.n}</p>${etape.w?`<p class="note">${etape.w}</p>`:''}
  <details class="plus" ${etapeBouclee(i)?'open':''}><summary><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg><span><b>Pour aller plus loin</b><i>${etape.s.map(s=>s[0]).join(', ')}</i></span><em id="suiteN">${nbBonusFaits(i)} / ${nbBonus}</em></summary>${etape.s.map((s,a)=>`<h3>${s[0]}</h3>${s[1].map((t,j)=>caseACocher(i+'s'+a+'_'+j,t)).join('')}`).join('')}${etape.i?`<p class="note">${etape.i}</p>`:''}</details></div>
  <div id="hibou" hidden></div><footer><button data-a="fermer">Fermer</button><button class="go" data-a="suite">Continuer →</button></footer></article>`;
}

// ---- Les 10 étapes : un geste à la fois ----

const lienOfficiel = (k, b) => b ? `<a class="agir" ${k?`data-lien="${k}"`:''} href="${b[1]}" target="_blank" rel="noopener">${b[0]}</a>` : '';
const pli = (titre, corps) => `<details class="savoir"><summary>${titre}</summary>${corps}</details>`;

// Le geste à montrer : l'échauffement d'abord (sauf si on l'a passé ; il revient une fois, quand l'étape est bouclée), puis le premier pas encore fait
function gesteCourant(i) {
  const reste = ETAPES[i].d.findIndex((_, j) => !etat.c[i + 'd' + j]);
  if (!i && !etat.c[ECHAUFFEMENT] && (!etat.o.echp || reste < 0 && etat.o.echp < 2)) return ECHAUFFEMENT;
  return reste < 0 ? null : i + 'd' + reste;
}

// Où se passe le geste : l'étiquette au-dessus de son titre
const trait = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ORDI = trait('M5 5h14v10H5zM2 19h20'), TEL = trait('M7 2.500h10v19H7zM11 18h2');
const OU = { ordi: ORDI + 'Sur ton ordi', tel: TEL + 'Sur ton téléphone', deux: ORDI + 'Ordi ou téléphone', papier: trait('M6 3h12v18H6zM9 8h6M9 12h6') + 'Sur papier' };
const etiquette = lieu => OU[lieu] ? `<span class="ou">${OU[lieu]}</span>` : '';
// Les gestes dont on a déjà ouvert le lien : leur bouton « C'est fait » passe devant
const liensOuverts = new Set();

// Dessine la carte de l'étape i : ce qui est fait, puis UN geste, son
// bouton, et de quoi creuser, toujours replié.
function renduEtape(i, sansAnimation) {
  const etape = ETAPES[i], k = gesteCourant(i), j = k && k !== ECHAUFFEMENT ? +k.split('d')[1] : -1;
  const [nomChapitre, , couleurPale] = CHAPITRES[chapitreDe(i)];
  const bouclee = etapeBouclee(i);
  const faits = etape.d.map((t, q) => etat.c[i + 'd' + q] ? `<button class="fait" data-defaire="${i}d${q}" title="Décocher">${t}</button>` : '').join('');
  const savoir = etape.k.filter(q => bouclee || q[0] === j).map(([, question, reponse, b]) => pli(question, `<p>${reponse}</p>${b?lienOfficiel('', [b[0], b[2]]):''}`)).join('');

  let geste;
  if (k === ECHAUFFEMENT) geste = `<div class="geste echauf">${dessin('oeuf')}<div><small>Échauffement ${etiquette('tel')}</small><h3>${TEXTE_ECHAUFFEMENT[0]}</h3><p>${TEXTE_ECHAUFFEMENT[1]}</p></div></div>`;
  else if (k) {
    const [phrase, b, plus] = etape.g[j];
    geste = `<div class="geste"><small>Geste ${j+1} sur ${etape.d.length} ${etiquette(etape.o?.[j])}</small><h3>${etape.d[j]}</h3><p>${phrase}</p>${b?lienOfficiel(k, [b[0], b[2]]):''}${plus?`<div class="${plus.length>1?'cas':''}">${plus.map(([titre, texte, boutons]) => pli(titre, `<p>${texte}</p>${boutons.map(q => lienOfficiel('', [q[0], q[2]])).join('')}`)).join('')}</div>`:''}</div>`;
  } else geste = i === 3 ?
    '<div class="geste"><h3>Tu as fait l’essentiel.</h3><p>Tu peux t’arrêter là, et être fier. Ou continuer, un soir où il neige.</p></div>' :
    '<div class="geste"><h3>C’est bouclé.</h3><p>La chouette est fière. Elle ne le dira pas.</p></div>';

  // Tant qu'on n'a pas ouvert le lien, c'est lui le bouton principal ; « C'est fait » reste discret
  const aOuvrir = j >= 0 && (etape.g[j][1] || etape.g[j][2]?.length > 1) && !liensOuverts.has(k);
  const pied = k ?
    `<button data-a="${k===ECHAUFFEMENT?'passer':'plustard'}" ${sansAnimation?'':'disabled'}>${k===ECHAUFFEMENT?'Passer':'Plus tard'}</button><button class="${aOuvrir?'':'go'}" data-fait="${k}">C’est fait ✓</button>` :
    i === 3 ? '<button data-a="chalet">M’arrêter là</button><button class="go" data-a="suite">Continuer à skier →</button>' :
    `<button data-a="fermer">Fermer</button><button class="go" data-a="suite">Continuer →</button>`;

  $('carte').innerHTML=`<article class="${sansAnimation?'fixe':''}" style="--pc:${couleurPale}" aria-label="${etape.t}"><header><small><span>${nomChapitre} · étape ${i+1} sur ${NB_PRINCIPALES}</span><span class="nb">≈ ${k===ECHAUFFEMENT?'2 min':etape.u}</span></small><h2>${etape.t}</h2><p>${etape.p}</p><button class="croix" data-a="fermer" aria-label="Fermer">×</button></header>
  <div class="corps">${faits?`<div class="faits">${faits}</div>`:''}${geste}${savoir?`<div class="savoirs">${bouclee?'<small>En savoir plus</small>':''}${savoir}</div>`:''}</div>
  <div id="hibou" hidden></div><footer>${pied}</footer></article>`;
  // « Plus tard » est au même endroit que les flèches du téléphone : on ne
  // l'active qu'après 2 secondes, pour ne pas le toucher sans le vouloir.
  if (!sansAnimation) setTimeout(() => { const b = $('carte').querySelector('[data-a=plustard][disabled],[data-a=passer][disabled]'); if (b) b.disabled = false; }, 2000);
}

// La carte de la ville des géants : d'abord les victoires du joueur, puis,
// repliée, la liste complète des remplaçants. Le signe † marque les outils
// pas entièrement open source.
function geants() {
  const puces = liste => `<ul>${liste.map(([service, remplacant]) => `<li>${service} : ${remplacant.includes('†')?remplacant:`<b>${remplacant}</b>`}</li>`).join('')}</ul>`;
  const lignes = [['Mots de passe de Chrome', 'Bitwarden', '0d1'], ['Chrome', 'Firefox et uBlock Origin', '1d2'], ['Word, Excel, Google Docs', 'LibreOffice', '2d0'], ['Gmail', 'Proton Mail', '4d0']];
  const vaincus = lignes.slice(0, 3).filter(l => estFait(l[2])).length;
  $('carte').innerHTML=`<article style="--pc:#D3D0DD"><header><small><span>La ville des géants</span></small><h2>Quitter les géants</h2><p>Ici, tout est gratuit, et tout te regarde. Tu ne fais que passer.</p></header>
  <div class="corps">${vaincus===3?'<p class="note"><b>Et fuck les géants du Net !</b> Trois de moins. Ils ne t’ont pas vu passer.</p>':''}<div class="bilan">${lignes.map(([service, outil, k]) => `<button data-va="${parseInt(k)}" class="${estFait(k)?'ok':''}"><span>${service}</span><b>${outil}</b><i>${estFait(k)?'Fait ✓':parseInt(k)>3?'C’est la suite':'Y retourner'}</i></button>`).join('')}</div>
  ${pli('C’est qui, les géants ?', '<p>Google, Apple, Meta, Amazon et Microsoft. Ils gardent nos mails, nos photos et nos trajets. Plus tout est chez eux, plus il est dur d’en partir.</p>')}${pli('Tous les remplaçants', `<h3>Ensuite</h3>${puces(GEANTS.b)}<h3>Quand tu veux</h3>${puces(GEANTS.c)}<p>† Gratuit, mais pas entièrement open source.</p>`)}</div>
  <footer><button data-a="fermer">Fermer</button><button class="go" data-a="suite">Continuer →</button></footer></article>`;
}

// La carte d'arrivée : le bilan, le rendez-vous, les promesses en attente, la routine
function arrivee() {
  const nbGestes = Object.values(etat.c).filter(Boolean).length;
  const nbBouclees = ETAPES.filter((_, i) => etapeBouclee(i)).length;
  // Les étapes promises (« Plus tard, promis ») et pas encore bouclées
  const promesses = ETAPES.map((_, i) => i).filter(i => etat.j[i] && !etapeBouclee(i));
  const essentiels = [['Bitwarden', '0d1'], ['Firefox', '1d0'], ['LibreOffice', '2d0'], ['Tes trois copies', '3d3']];
  const s = n => n > 1 ? 's' : '';  // un « s » au pluriel
  const manque = ETAPES.findIndex((_, i) => i < NB_PRINCIPALES && !etapeBouclee(i));  // la première étape à finir (-1 : aucune)
  const tout = manque < 0;
  const nerd = `<div class="grotte"><h3>Tu te sens un peu nerd ?</h3><p>La piste continue à droite, dans la grotte. Au bout, une montagne. Rien d’obligatoire.</p></div>`;

  $('carte').innerHTML=`<article style="--pc:#FBEE86"><header><small><span>Arrivée</span></small><h2>${tout?'C’est super, tout est fait\u00a0!':nbGestes?'Un chocolat chaud':'Un chocolat tiède'}</h2><p>${tout?'Installe-toi, tu l’as mérité. ':''}${nbGestes?`${nbBouclees} étape${s(nbBouclees)} bouclée${s(nbBouclees)}, ${nbGestes} geste${s(nbGestes)} fait${s(nbGestes)}, ${etat.f} flocon${s(etat.f)} et ${etat.p} pub${s(etat.p)} au tapis.${bebesNes().length?` ${pluriel(bebesNes().length,'bébé')} au chaud.`:''}`:`Zéro geste, ${etat.f} flocon${s(etat.f)}. Belle descente. Et tes mots de passe, on en parle ?`}</p></header>
  <div class="corps">${tout?nerd:''}<div class="bilan">${essentiels.map(([t, k]) => `<button data-va="${parseInt(k)}" class="${estFait(k)?'ok':''}"><b>${t}</b><i>${estFait(k)?'Fait ✓':'Y aller'}</i></button>`).join('')}</div><div id="blocrdv">${blocRdv()}</div>${promesses.length?`<h3>Tu m’as fait ${promesses.length} promesse${s(promesses.length)}</h3><p>Je les ai notées. J’ai une très bonne mémoire, et de grands yeux.</p><p class="prom">${promesses.map(i=>`<button data-va="${i}">${ETAPES[i].t}</button>`).join('')}</p>`:''}${pli('Et après : la routine', `<p>Le grand rangement ne se refait pas. Ces huit gestes, une fois par trimestre, suffisent.</p><ul>${ROUTINE.map(r=>`<li>${r}</li>`).join('')}</ul>`)}${pli('Tu veux tout, dans le détail ?', '<p>Voici le guide complet à imprimer, en 13 étapes : <a href="guide/Le-grand-rangement-d-hiver.pdf">en couleur</a> ou <a href="guide/Le-grand-rangement-d-hiver_eco-encre.pdf">en éco-encre</a>.</p>')}
  ${tout?'':nerd}</div>
  <footer><button data-a="tour">Refaire un tour</button>${tout?'<button class="go" data-a="suite">Continuer à skier →</button>':`<button class="go" data-va="${manque}">Finir l’étape ${manque+1} →</button>`}</footer></article>`;
}

// La carte du sommet, au bout du niveau secret
function sommet() {
  const zones = ETAPES.filter((_, i) => estSecrete(i) && etapeBouclee(i)).length;
  $('carte').innerHTML=`<article style="--pc:#DDD1F3"><header><small><span>Le sommet</span></small><h2>${zones===8?'Tu as tout fait. Vraiment tout.':'Quelle vue !'}</h2><p>D’ici, les géants du Net ont l’air tout petits.</p></header>
  <div class="corps"><p class="note">${zones} zone${zones>1?'s':''} secrète${zones>1?'s':''} bouclée${zones>1?'s':''} sur 8.${zones===8?' Maintenant, éteins l’ordi et va dehors.':' Le reste t’attendra : la montagne ne bouge pas.'}</p></div>
  <footer><button data-a="chalet">Retour au chalet</button><button class="go" data-a="tour">Refaire un tour →</button></footer></article>`;
}

// La carte « À propos » : les outils, le PDF, les données, les sources, les remerciements.
// Les liens vers le PDF sont cachés dans l'aperçu privé et en local, où le PDF n'existe pas.
function infos() {
  fermer();
  carteOuverte = 99;
  const carte = $('carte');
  carte.hidden = false;
  carte.className = 'on';
  carte.innerHTML=`<article style="--pc:#FBD9C3"><header><small><span>Édition 2026-2027</span></small><h2>À propos du guide</h2><p>Tout a été vérifié en décembre 2026 et vaut pour cette saison. Le guide sera actualisé ensuite.</p></header>
  <div class="corps"><h3>Les outils</h3><p>Ceux <b>en gras</b> sont open source et utilisables gratuitement. Le signe † marque les exceptions : gratuits, mais pas entièrement open source (DuckDuckGo, Qwant, WizTree, TrueNAS).</p>${/claude/.test(location.hostname)||location.protocol==='file:'?'':'<h3>Le guide complet à imprimer</h3><p><a href="guide/Le-grand-rangement-d-hiver.pdf">En couleur</a> ou <a href="guide/Le-grand-rangement-d-hiver_eco-encre.pdf">en version éco-encre</a>, en PDF.</p>'}<h3>Tes données</h3><p>Tes coches sont enregistrées dans ce navigateur, sur cet appareil. Personne d’autre ne les voit.</p><h3>Sources</h3><ol>${SOURCES.map(s=>`<li>${s}</li>`).join('')}</ol><p>* Étude évaluée par les pairs. Les conseils sans source relèvent de l’usage courant.</p><h3>Open source</h3><p>Tout est public sur <a href="https://github.com/ArnGui/rangement-hiver" target="_blank" rel="noopener">GitHub</a> : le code sous licence MIT, les textes, les dessins et le guide sous licence CC BY-SA 4.0. Reprends, adapte, partage, en citant la source.</p><h3>Merci</h3><p>L’idée du monde en papier vient du <a href="https://github.com/andrewwoan/mr-pandas-psychologically-safe-portfolio" target="_blank" rel="noopener">portfolio de Mr. Panda</a>, d’Andrew Woan. Dessins et code sont originaux, avec Three.js et la police Atkinson Hyperlegible.</p><p class="signe">Jeu fait avec le <svg viewBox="0 0 24 24" role="img" aria-label="cœur"><path d="M12 21C4 15 2 10.500 3.500 7 5 3.500 9.500 3.500 12 7c2.500-3.500 7-3.500 8.500 0C22 10.500 20 15 12 21z" fill="#E5446D" stroke="#B3224F" stroke-width="1.800"/></svg> par Arnaud G. et Claude, évidemment.</p><p><button data-a="zero">Tout décocher et recommencer</button></p></div>
  <footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>`;
}

// Le vestiaire : acheter et porter des habits, prendre les skis ou la luge,
// voir la famille. Quand on achète un habit, la carte est redessinée sans
// bouger : on garde la position de défilement.
function vestiaire() {
  const carte = $('carte');
  const premiereFois = carteOuverte !== 98;  // on vient d'ouvrir le vestiaire (sinon on le redessine)
  const defilement = premiereFois ? 0 : carte.querySelector('.corps')?.scrollTop || 0;
  if (premiereFois) {
    fermer();
    carteOuverte = 98;
    carte.hidden = false;
    carte.className = 'on';
    blip(520, .08); blip(660, .1, .07);
  }

  // L'image d'un habit : le bâton tel quel, l'écharpe recolorée, ou la tête
  // de la chouette coiffée du bonnet (avec son écharpe actuelle).
  const image = (categorie, habit) => categorie === 's' ? dessin(habit[3]) :
    categorie === 'e' ? `<svg viewBox="0 0 170 70" aria-hidden="true">${ART.echarpe.s.split('#E5446D').join(habit[3])}</svg>` :
    `<svg class="tete" viewBox="30 -4 160 112" aria-hidden="true">${teindre(ART.hibou.s,habit[3],habitPorte('e')[3])}</svg>`;

  // Un rayon du vestiaire. Chaque habit dit s'il est porté, déjà acheté,
  // réservé à plus tard, ou son prix. « cher » le grise si on ne peut pas l'acheter.
  const rayon = categorie => `<h3>${HABITS[categorie].n}</h3><div class="rayon garde">${HABITS[categorie].l.map(habit => {
    const porte = habitPorte(categorie) === habit;
    const aMoi = !habit[2] || etat.a[categorie + habit[0]];  // gratuit, ou déjà acheté
    return `<button class="tuile${aMoi||soldeFlocons()>=habit[2]&&!(habit[4]>nbEtapesBouclees())?'':' cher'}" data-h="${categorie}:${habit[0]}" aria-pressed="${porte}">${image(categorie,habit)}<b>${habit[1]}</b><span>${porte?'Porté':aMoi?'À toi':habit[4]>nbEtapesBouclees()?`Après ${pluriel(habit[4],'étape')}`:ICONE_FLOCON+habit[2]}</span></button>`;
  }).join('')}</div>`;

  const famille = bebesNes();
  carte.innerHTML=`<article class="${premiereFois?'':'fixe'}" style="--pc:#F7C3D0"><header><small><span>Vestiaire</span><span class="nb bourse">${ICONE_FLOCON}${soldeFlocons()}</span></small><h2>Habiller la chouette</h2><p id="mot" role="status">Les flocons se méritent. Un geste coché en rapporte 5, une étape bouclée ${PRIME_ETAPE}.</p></header>
  <div class="corps">${rayon('b')}${rayon('e')}${rayon('s')}${aGagne('luge')?`<h3>Glisse</h3><p><button data-a="glisse">${etat.ski?'Prendre la luge':'Prendre les skis'}</button></p>`:''}
  <h3>Ta famille</h3>${famille.length?`<div class="rayon">${famille.map(i=>`<button class="tuile" data-nom="${i}">${dessin('bebe'+(i<0?2:i%5))}<b>${echapperHtml(prenomDuBebe(i)||'Sans prénom')}</b><span>${i<0?'Échauffement':nomEtape(i)}</span></button>`).join('')}</div>`:'<p>Personne pour l’instant. L’échauffement prend deux minutes, et un œuf attend.</p>'}</div>
  <footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>`;
  if (compteurOuvert()) carte.querySelector('.corps').insertAdjacentHTML('beforeend', `<h3>Surprises</h3><p>${nbSurprises()} sur ${NB_SURPRISES} trouvées. ${nbSurprises()<NB_SURPRISES?'Les autres sont cachées dans le décor. Clique partout.':'Toutes ! La chouette est jalouse de tes yeux.'}</p>`);
  carte.querySelector('.corps').scrollTop = defilement;
}

// Un clic sur un habit du vestiaire : l'acheter si besoin, puis le porter
function choisir(categorie, id) {
  const habit = HABITS[categorie].l.find(h => h[0] === id);
  const cle = categorie + id;  // ex. 'bnuit' pour le bonnet Nuit
  let message;

  if (habit[2] && !etat.a[cle]) {
    // Pas encore acheté. Réservé à plus tard ?
    if (habit[4] > nbEtapesBouclees()) {
      blip(196, .12);
      $('mot').textContent = `Ceux-là ne s’achètent pas comme ça : il faut ${pluriel(habit[4],'étape')} bouclée${habit[4]>1?'s':''}. Tu en as ${nbEtapesBouclees()}.`;
      return;
    }
    // Assez de flocons ?
    const manque = habit[2] - soldeFlocons();
    if (manque > 0) {
      blip(196, .12);
      $('mot').textContent = `Il te manque ${pluriel(manque,'flocon')}. ${manque>10?'Une étape bouclée, et c’est réglé.':manque>5?'Deux gestes cochés, et c’est réglé.':'Un geste coché, et c’est réglé.'}`;
      return;
    }
    // Acheté !
    etat.a[cle] = 1;
    etat.d += habit[2];
    message = 'Adopté ! Ça lui va bien.';
    [784, 988, 1319].forEach((f, i) => blip(f, .12, i * .07));
  } else blip(660, .08);

  etat.h[categorie] = id;
  // Des bâtons neufs, mais la chouette est en luge : elle remet ses skis pour les montrer
  if (categorie === 's' && aGagne('luge') && !etat.ski) {
    etat.ski = 1;
    message = 'Elle remet ses skis, pour qu’on voie les bâtons.';
  }
  equiper(); sauvegarder(); majPiste(); vestiaire();
  if (message) $('mot').textContent = message;
  $('carte').querySelector(`[data-h="${categorie}:${id}"]`)?.focus({preventScroll:true});  // garder le focus clavier sur l'habit
}

// La liste de toutes les étapes, ouverte depuis la barre du bas
function liste() {
  fermer();
  carteOuverte = 97;
  const carte = $('carte');
  carte.hidden = false;
  carte.className = 'on';
  carte.innerHTML=`<article style="--pc:#BFE3F3"><header><small><span>La piste</span></small><h2>Toutes les étapes</h2></header><div class="corps etapes">${ETAPES.map((e,i)=>estSecrete(i)&&!etat.secret?'':`<button data-va="${i}">${cubeEtape(etapeBouclee(i)?CHAPITRES[chapitreDe(i)][1]:nbGestesFaits(i)?CHAPITRES[chapitreDe(i)][2]:'#fff',numero(i))}<b>${e.t}</b><span>${etapeBouclee(i)?'Bouclée':nbGestesFaits(i)?`${nbGestesFaits(i)} / ${e.d.length}`:e.u?'≈ '+e.u:'Arrivée'}</span></button>`).join('')}</div><footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>`;
}

// Le berceau : une fenêtre pour choisir le prénom de chaque bébé
const PRENOMS = ['Jean-Michel', 'Noisette', 'Moufle', 'Raclette', 'Ginette', 'Pompon', 'Gérard', 'Cannelle', 'Tartiflette', 'Plume', 'Chaussette', 'Bernard', 'Mitaine', 'Reblochon', 'Marmotte', 'Suzette', 'Flocon', 'Croûton', 'Josiane', 'Biscotte'];

// Un prénom au hasard, parmi ceux qui ne sont pas déjà pris
const auHasard = () => {
  const libres = PRENOMS.filter(p => !Object.values(etat.noms).includes(p));
  return libres[Math.floor(Math.random() * libres.length)] || 'Mystère';
};

// Ouvre le berceau pour le bébé i (-1 : celui de l'œuf)
function nommer(i, apres) {
  const berceau = $('berceau');  // un élément <dialog> de la page
  if (berceau.open) return;
  const ancien = prenomDuBebe(i);
  const nbBebes = bebesNes().length;
  // \u00a0 est une espace insécable : le « ! » ne part pas seul à la ligne
  berceau.innerHTML=`<form method="dialog"><div class="nid">${dessin('bebe'+(i<0?2:i%5))}</div><h2>${ancien?'On change de prénom\u00a0?':nbBebes<2?'Ton premier bébé chouette\u00a0!':'Un petit nouveau\u00a0!'}</h2><label for="prenom">Comment tu l’appelles ?</label><div class="ligne"><input id="prenom" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${echapperHtml(ancien||auHasard())}"><button type="button" id="de">Un autre</button></div><div class="ligne fin"><button type="button" id="tard">${ancien?'Annuler':'Plus tard'}</button><button class="go" value="ok">C’est son prénom</button></div></form>`;

  const champ = $('prenom');
  const refermer = () => {
    berceau.close();
    berceau.innerHTML = '';
    touches.g = touches.d = touches.s = 0;  // relâcher les touches, au cas où
    if (carteOuverte === 98) vestiaire();
    $('jeu').focus({preventScroll:true});

    if (apres) apres();
  };

  // « Un autre » : nouveau prénom, et le bébé refait sa petite animation.
  // Lire getBoundingClientRect force le navigateur à oublier l'ancienne
  // animation, qui peut alors repartir de zéro.
  $('de').onclick = () => {
    champ.value = auHasard();
    blip(880 + Math.random() * 300, .07);
    const bebe = berceau.querySelector('.nid svg');
    bebe.style.animation = 'none';
    void bebe.getBoundingClientRect();
    bebe.style.animation = '';
  };
  $('tard').onclick = refermer;
  berceau.oncancel = e => { e.preventDefault(); refermer(); };  // touche Échap

  berceau.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const prenom = champ.value.trim();
    if (prenom) etat.noms[i] = prenom;
    sauvegarder();
    refermer();
    if (prenom) {
      bravo(ancien ? `Va pour ${prenom} !` : `Bienvenue, ${prenom} !`);
      [1568, 2093, 1760, 2349].forEach((f, q) => blip(f, .07, q * .08));
    }
  };

  touches.g = touches.d = touches.s = 0;

  // Vieux navigateurs sans fenêtre <dialog> : on se rabat sur prompt()
  if (!berceau.showModal) {
    const prenom = (prompt('Comment tu l’appelles ?', champ.value) || '').trim().slice(0, 14);
    berceau.innerHTML = '';
    if (prenom) { etat.noms[i] = prenom; sauvegarder(); }
    return;
  }

  berceau.showModal();
  // Avec une souris, le prénom est présélectionné pour être remplacé d'un coup.
  // Sur téléphone, on évite : le clavier masquerait la fenêtre.
  if (matchMedia('(pointer:fine)').matches) champ.select(); else berceau.querySelector('.go').focus();
  [1175, 1568, 1976].forEach((f, q) => blip(f, .1, q * .09));
}

// La chouette qui parle, en bas des cartes
let questionEnCours = null;  // la question posée par la chouette, en attente de réponse
let cochesRecentes = [];     // les cases cochées ces 6 dernières secondes (pour repérer la triche)
let sautees = 0;             // étapes dépassées sans y toucher

// La tête de la chouette, habillée ; ko : la version endormie
const teteChouette = (ko) => `<svg viewBox="0 0 220 232" aria-hidden="true">${ART[dessinHabille(ko?'dodo':'hibou')].s}</svg>`;

// La chouette pose une question avec deux réponses.
// siOui() est appelée si on répond oui, siNon() si on répond non.
// siNon(1) est appelée si la carte se ferme sans réponse : le 1 veut dire
// « en silence », la chouette ne commente pas.
function demander(texte, oui, non, siOui, siNon) {
  const bulle = $('hibou');
  if (!bulle) { siOui(); return; }  // pas de carte ouverte : on considère que c'est oui
  questionEnCours = { siNon };
  bulle.hidden = false;
  bulle.nextElementSibling.hidden = true;  // cacher les boutons du bas pendant la question
  bulle.innerHTML = `${teteChouette()}<div role="alertdialog" aria-label="La chouette te demande"><p>${texte}</p><button class="go" data-r="1">${oui}</button> <button data-r="0">${non}</button></div>`;
  bulle.onclick = e => {
    const bouton = e.target.closest('[data-r]');
    if (!bouton) return;
    questionEnCours = null;
    bulle.hidden = true;
    bulle.nextElementSibling.hidden = false;
    +bouton.dataset.r ? siOui() : siNon();
  };
  bulle.querySelector('button').focus({preventScroll:true});
  blip(300, .12); blip(240, .16, .12);  // « hou-hou »
}

// La chouette dit simplement quelque chose, sans attendre de réponse
function dire(texte) {
  const bulle = $('hibou');
  if (!bulle) return;
  bulle.hidden = false;
  bulle.innerHTML = `${teteChouette()}<div role="status"><p>${texte}</p></div>`;
  bulle.onclick = null;
}

// Décoche une liste de gestes de l'étape i, et reprend les flocons qu'ils avaient rapportés
function decocher(gestes, i) {
  for (const k of gestes) {
    delete etat.c[k];
    if (etat.o['g' + k]) {
      delete etat.o['g' + k];
      etat.f = Math.max(0, etat.f - floconsDuGeste(k));
    }
    const caseHtml = $('c' + k);
    if (caseHtml) caseHtml.checked = false;
  }
  sauvegarder(); majPiste(); pancarte(i); equiper();
}

// Ferme la carte ouverte. Une question en attente compte comme un « non » silencieux.
function fermer() {
  if (carteOuverte < 0) return;
  if (questionEnCours) {
    const q = questionEnCours;
    questionEnCours = null;
    q.siNon(1);
  }
  derniereFermee = carteOuverte;
  carteOuverte = -1;
  const carte = $('carte');
  carte.hidden = true;
  carte.className = '';
  $('jeu').focus({preventScroll:true});  // rendre le clavier au jeu
}

// Le petit message qui s'affiche puis disparaît (« +5 flocons »)
let minuteurBravo;
function bravo(texte, duree = 2200) {
  const bandeau = $('bravo');
  bandeau.hidden = true;
  // Espaces insécables devant ! ? : ; et après « +5 », à la française
  bandeau.textContent = texte.replace(/ ([!?:;])/g, '\u00a0$1').replace(/(\+\d+) /, '$1\u00a0');
  void bandeau.offsetWidth;  // force le navigateur à relancer l'animation d'apparition
  bandeau.hidden = false;
  clearTimeout(minuteurBravo);
  minuteurBravo = setTimeout(() => bandeau.hidden = true, duree);
}

// Le cœur des règles : ce qui se passe quand un geste est fait ou défait.
// Dans l'ordre : l'échauffement fait éclore l'œuf ; une étape bouclée
// demande un serment, et donne sa récompense ; trois gestes en quelques
// secondes font tiquer la chouette ; sinon, on encaisse.

// Remet la carte à jour. Une étape est redessinée ; dans une zone secrète,
// on corrige seulement la case, pour ne pas perdre le défilement.
function rafraichir(i, k) {
  if (carteOuverte !== i) return;
  if (!estSecrete(i)) return renduEtape(i, 1);
  const caseHtml = $('c' + k);
  if (!caseHtml) return;
  caseHtml.checked = !!etat.c[k];
  const lien = caseHtml.closest('label').nextElementSibling;
  if (etat.c[k] && lien && lien.matches('.faire')) lien.remove();
}

function defaire(k) {
  blip(330, .09);
  decocher([k], parseInt(k));
  rafraichir(parseInt(k), k);
}

function faire(k) {
  const i = parseInt(k);  // le numéro de l'étape : parseInt('4d1') donne 4
  etat.c[k] = 1;
  blip(660, .09);
  const maintenant = performance.now();
  cochesRecentes = cochesRecentes.filter(s => maintenant - s.t < 6000);
  cochesRecentes.push({ k, t: maintenant });

  // Valider le geste : donner les flocons (une seule fois par geste),
  // et honorer le rendez-vous.
  const valider = () => {
    let gagnes = 0;
    if (etat.c[k] && !etat.o['g' + k]) {
      etat.o['g' + k] = 1;
      etat.f += gagnes = floconsDuGeste(k);
    }
    if (etat.lien && etat.lien.k === k) delete etat.lien;
    if (etat.rdv && etat.rdv.k === k) {
      delete etat.rdv;
      bravo('Rendez-vous tenu ! +' + (gagnes || 5) + ' flocons');
    } else if (gagnes) bravo(`+${gagnes} flocons`, 1300);
    sauvegarder(); majPiste(); pancarte(i); equiper(); rafraichir(i, k);
  };

  // L'échauffement : l'œuf éclot, et on propose un prénom
  if (k === ECHAUFFEMENT) {
    valider();
    bravo('Il est né ! +5 flocons');
    [523, 784, 1047].forEach((f, q) => blip(f, .14, q * .08));
    if (!prenomDuBebe(-1)) setTimeout(() => etat.c[ECHAUFFEMENT] && nommer(-1), 1700);
    return;
  }

  // L'étape vient d'être bouclée ? La chouette demande un serment, une fois.
  // Si oui : prime de 20 flocons (une seule fois), récompense, bébé, fête.
  // Si non : le geste se décoche.
  // Dans les zones secrètes, pas de question : une case cochée reste cochée.
  const boucler = () => {
    etat.o['e' + i] = 1;
    delete etat.j[i];  // la promesse est tenue
    const prime = !etat.o['f' + i], lot = ETAPES[i].r;
    if (prime) { etat.o['f' + i] = 1; etat.f += PRIME_ETAPE; }
    const nouveau = lot && !aGagne(lot[0]);
    if (lot) etat.l[lot[0]] = 1;
    valider();
    sautees = 0;
    cochesRecentes = [];
    bravo(nouveau ? lot[1] : `${nomEtape(i)} bouclée !` + (prime ? ` +${PRIME_ETAPE} flocons` : ''), nouveau ? 3600 : 2200);
    // La carte se ferme toute seule : place au bébé, et à la piste
    setTimeout(() => carteOuverte === i && !questionEnCours && fermer(), 900);
    // Après l'étape 4, la chouette rappelle qu'on peut s'arrêter là
    const ensuite = i === 3 ? () => setTimeout(() => { bravo('Tu as fait l’essentiel. Tu peux t’arrêter là, ou continuer à skier.', 4200); occupe = temps + 4; }, 400) : null;
    if (!prenomDuBebe(i)) setTimeout(() => etapeBouclee(i) && nommer(i, ensuite), nouveau ? 3700 : 2300);
    else if (ensuite) setTimeout(ensuite, nouveau ? 3700 : 2300);
    [523, 659, 784, 1047].forEach((f, q) => blip(f, .16, q * .09));
    fete(i);
  };
  if (etapeBouclee(i) && !etat.o['e' + i]) return estSecrete(i) ? boucler() : demander(`Regarde-moi dans les yeux. ${ETAPES[i].c[1]}`, 'Oui, juré', 'Euh… non', boucler, enSilence => {
    decocher([k], i);
    if (enSilence) return;
    rafraichir(i, k);
    dire('Merci de ta franchise. Fais-le, puis reviens me voir.');
  });

  // Trois gestes en moins de 6 secondes : soupçon (une fois par étape)
  if (!estSecrete(i) && cochesRecentes.length > 2 && !etat.o['s' + i]) {
    const suspects = cochesRecentes.map(s => s.k);
    return demander('Trois gestes en quelques secondes. Soit tu vas très vite, soit tu me racontes des salades.', 'C’était déjà fait', 'Bon, j’avoue', () => {
      etat.o['s' + i] = 1;
      cochesRecentes = [];
      valider();
      dire('Alors chapeau. Je n’ai rien dit.');
    }, enSilence => {
      cochesRecentes = [];
      decocher(suspects, i);
      if (enSilence) return;
      rafraichir(i, k);
      dire('Personne ne regarde. Sauf moi. On reprend, un geste à la fois ?');
    });
  }

  valider();
}

// Les cases des zones secrètes
$('carte').addEventListener('change', ev => {
  const k = ev.target.dataset.k;
  if (!k) return;
  // Pendant une question, les cases sont bloquées : on annule le clic
  if (questionEnCours) { ev.target.checked = !ev.target.checked; return; }
  const bulle = $('hibou');
  if (bulle) bulle.hidden = true;
  ev.target.checked ? faire(k) : defaire(k);
});

// Bouton « Continuer » : la carte se ferme, la chouette attend. Si l'étape n'a pas été
// touchée, elle demande d'abord si on s'y met (une fois par étape).
// « Plus tard, promis » note une promesse et, la première fois, propose une date.
function partir() {
  const i = carteOuverte;
  // La carte se ferme, et la chouette attend sur place : c'est au joueur de repartir
  const repartir = () => { fermer(); bloque = false; };
  if (i < 0 || i >= NB_ETAPES || estChalet(i) || etapeBouclee(i) || etat.o['p' + i]) return repartir();

  const facultative = estSecrete(i);  // au niveau secret, on peut passer sans promettre
  if (facultative && nbGestesFaits(i)) return repartir();
  const k = gesteCourant(i);
  demander(nbGestesFaits(i) ? 'Tu as bien commencé. On finit une autre fois ?' : ETAPES[i].c[0], 'Je m’y mets', facultative ? 'Je passe' : 'Plus tard, promis',
    () => dire('Voilà. Un geste, et on en reparle.'),
    enSilence => {
      if (!facultative) { etat.j[i] = 1; etat.o['p' + i] = 1; pancarte(i); sauvegarder(); }
      if (enSilence) return;
      // Première promesse sans rendez-vous : la chouette propose une date
      if (!facultative) return proposer(k, repartir);
      if (!facultative) bravo('Promesse notée.');
      repartir();
    });
}

// Bouton « Plus tard » : la promesse est notée, et la chouette propose
// tout de suite un rappel dans l'agenda (ou « Sans rappel »).
function plusTard() {
  const i = carteOuverte;
  if (i < 0 || i >= NB_ETAPES || questionEnCours) return;
  etat.j[i] = 1;
  etat.o['p' + i] = 1;
  pancarte(i);
  sauvegarder();
  proposer(gesteCourant(i) || i + 'd0', () => { fermer(); bloque = false; });
}

// De retour d'un site officiel (onglet revenu au premier plan) :
// « Alors, c'est fait ? ». Seulement si la même carte est encore ouverte
// et qu'on est parti plus de 6 secondes.
function retourLien() {
  const lien = etat.lien;
  if (!lien || questionEnCours || !partieLancee || document.hidden || $('berceau').open) return;
  const i = parseInt(lien.k);
  if (etat.c[lien.k]) { delete etat.lien; return; }
  if (carteOuverte !== i || Date.now() - lien.t < 6000) return;
  delete etat.lien;
  sauvegarder();
  demander(`Te revoilà ! Alors, ${LIENS[lien.k][0]}, c’est fait ?`, 'Oui, c’est fait', 'Pas encore', () => faire(lien.k), enSilence => {
    if (!enSilence) dire('Pas grave. Le lien est toujours là, et moi aussi.');
  });
}
document.addEventListener('visibilitychange', () => setTimeout(retourLien, 350));

// ---- Un seul geste, un rendez-vous dans l'agenda ----
// Le fichier d'agenda (.ics) est fabriqué sur place, dans le navigateur :
// rien n'est envoyé nulle part.

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// « 20 h 30 », ou « 10 h » quand les minutes sont rondes
const heure = date => date.getHours() + ' h' + (date.getMinutes() ? ' ' + date.getMinutes() : '');

// Un moment dit en langage courant : « ce soir à 20 h 30 », « demain à 10 h », « samedi 27 à 10 h »
const quand = moment => {
  const date = new Date(moment), aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  // Nombre de jours d'écart (864e5 millisecondes = 1 jour ; le + .5 absorbe les changements d'heure)
  const ecart = Math.floor((new Date(date).setHours(0, 0, 0, 0) - aujourdhui) / 864e5 + .5);
  return (ecart === 0 ? (date.getHours() > 17 ? 'ce soir' : 'aujourd’hui') :
          ecart === 1 ? 'demain' :
          `${JOURS[date.getDay()]} ${date.getDate()}`) + ' à ' + heure(date);
};

// Trois créneaux à proposer, au moins une heure plus tard :
// le prochain 20 h 30, le prochain samedi 10 h, le prochain dimanche 17 h.
// Le Set retire les doublons, puis on les range dans l'ordre.
function creneaux() {
  const auPlusTot = Date.now() + 36e5;  // 36e5 millisecondes = 1 heure
  const prochain = (jour, h, mn = 0) => {  // jour : 0 dimanche ... 6 samedi, null : n'importe lequel
    const date = new Date();
    date.setHours(h, mn, 0, 0);
    while (date < auPlusTot || jour !== null && date.getDay() !== jour) date.setDate(date.getDate() + 1);
    return +date;
  };
  return [...new Set([prochain(null, 20, 30), prochain(6, 10), prochain(0, 17)])].sort((a, b) => a - b);
}

// « demain » devient « Demain »
const majuscule = texte => texte[0].toUpperCase() + texte.slice(1);

// Note le rendez-vous (geste k, au moment t). Si agenda est vrai, fait
// aussi télécharger le fichier .ics, au format iCalendar (RFC 5545).
function prendreRdv(k, t, agenda) {
  etat.rdv = { k, t };
  etat.j[parseInt(k)] = 1;
  sauvegarder();
  if (!agenda) return;

  const deuxChiffres = (n, l = 2) => String(n).padStart(l, '0');
  // Date à l'heure locale, au format du fichier : 20261221T203000
  const enLocal = d => `${d.getFullYear()}${deuxChiffres(d.getMonth()+1)}${deuxChiffres(d.getDate())}T${deuxChiffres(d.getHours())}${deuxChiffres(d.getMinutes())}00`;
  const maintenantUtc = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  // Dans ce format, les virgules, points-virgules et barres obliques inverses se protègent par une barre oblique inverse
  const proteger = s => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
  // Le format demande des lignes de 75 octets au plus : on replie les
  // lignes longues (retour à la ligne suivi d'une espace). On compte en
  // octets, car un « é » en prend deux.
  const replier = s => {
    const encodeur = new TextEncoder();
    let sortie = '', longueur = 0;
    for (const c of s) {
      const n = encodeur.encode(c).length;
      if (longueur + n > 72) { sortie += '\r\n '; longueur = 1; }
      sortie += c;
      longueur += n;
    }
    return sortie;
  };

  const site = 'https://rangement.arnaudguillard.com/';
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Le grand rangement d’hiver//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}-${k}@rangement.arnaudguillard.com`,  // identifiant unique du rendez-vous
    `DTSTAMP:${maintenantUtc}`,
    `DTSTART:${enLocal(new Date(t))}`,
    `DTEND:${enLocal(new Date(t+18e5))}`,                     // 30 minutes plus tard
    `SUMMARY:${proteger('Chouette : '+texteCourt(k))}`,
    `DESCRIPTION:${proteger('Un seul geste, et la famille mange. '+(LIENS[k]?LIENS[k][1]+' puis ':'')+site)}`,
    `URL:${site}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${proteger(texteCourt(k))}`, 'TRIGGER:-PT10M', 'END:VALARM',  // rappel 10 minutes avant
    'END:VEVENT', 'END:VCALENDAR',
  ].map(replier).join('\r\n') + '\r\n';

  // Le fichier .ics, pour les agendas qui n'ont pas de lien direct
  const telecharger = () => {
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    lien.download = 'rendez-vous-chouette.ics';
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 20000);  // libérer la mémoire après 20 s
  };

  // Ouvrir l'agenda directement, sans fichier, avec le rendez-vous déjà rempli
  const titre = 'Chouette : ' + texteCourt(k), texte = 'Un seul geste, et la famille mange. ' + (LIENS[k] ? LIENS[k][1] + ' puis ' : '') + site;
  const enUtc = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, '');
  const e = encodeURIComponent, fin = t + 18e5;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${e(titre)}&dates=${enUtc(t)}/${enUtc(fin)}&details=${e(texte)}`;
  const outlook = `https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=${e(titre)}&startdt=${e(new Date(t).toISOString())}&enddt=${e(new Date(fin).toISOString())}&body=${e(texte)}`;
  // On demande lequel, sur tous les appareils. (L'ouverture directe de l'agenda
  // d'un téléphone Android depuis une page web est bloquée par les navigateurs.)
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent);
  const fenetre = $('berceau');
  if (fenetre.open) return telecharger();
  // Sur Android, le fichier passe en premier : il s'ouvre dans l'agenda du téléphone, quel qu'il soit (Samsung, Proton...)
  const android = /Android/i.test(navigator.userAgent);
  const boutons = [`<a${android?'':' class="go"'} href="${google}" target="_blank" rel="noopener">Google Agenda</a>`, `<a href="${outlook}" target="_blank" rel="noopener">Outlook</a>`];
  const fichier = `<button value="ics"${android?' class="go"':''}>${iphone?'Calendrier de l’iPhone':android?'L’agenda de mon téléphone':'Un autre agenda (fichier)'}</button>`;
  fenetre.innerHTML = `<form method="dialog"><h2>Dans quel agenda\u00a0?</h2><p>${android?'Touche ensuite le fichier téléchargé, puis choisis ton agenda.':'Le rendez-vous est prêt, il reste à cliquer sur Enregistrer.'}</p><div class="choix col">${android?fichier+boutons.join(''):boutons.join('')+fichier}<button value="">Annuler</button></div></form>`;
  fenetre.onclose = () => { if (fenetre.returnValue === 'ics') telecharger(); fenetre.innerHTML = ''; fenetre.returnValue = ''; $('jeu').focus({preventScroll:true}); };
  fenetre.querySelectorAll('a').forEach(a => a.onclick = () => setTimeout(() => fenetre.close(), 50));
  fenetre.showModal();
}

// Le choix en cours sur la carte d'arrivée :
//   K les trois gestes proposés, k le geste choisi, C les créneaux, t le créneau choisi
let choixRdv = null;
const nouveauChoixRdv = () => {
  const K = gestesAProposer().slice(0, 3);
  return { K, k: K[0], C: creneaux(), t: creneaux()[0] };
};

// Le bloc « rendez-vous » de la carte d'arrivée. S'il y a déjà un
// rendez-vous à venir, on le rappelle ; sinon (ou si change est vrai),
// on propose d'en prendre un.
function blocRdv(change) {
  const rdv = etat.rdv;
  if (rdv && !etat.c[rdv.k] && !change && rdv.t > Date.now()) return `<div class="rdv"><h3>Ton rendez-vous</h3><p><b>${texteCourt(rdv.k)}</b>, ${quand(rdv.t)}.</p><p class="choix"><button data-rdv="agenda">Remettre dans l’agenda</button><button data-rdv="changer">Changer</button></p></div>`;
  // Nouveau tirage s'il n'y en a pas, ou si un des gestes proposés a été fait entre-temps
  if (!choixRdv || !choixRdv.K.length || choixRdv.K.some(k => etat.c[k])) choixRdv = nouveauChoixRdv();
  if (!choixRdv.K.length) return '';  // tout est fait : rien à proposer
  return `<div class="rdv"><h3>Un seul geste, pas dix</h3><p>Choisis-en un, et dis-moi quand. Le reste attendra.</p><div class="choix col" role="group" aria-label="Quel geste">${choixRdv.K.map(k=>`<button data-rk="${k}" aria-pressed="${k===choixRdv.k}">${texteCourt(k)}</button>`).join('')}</div><div class="choix" role="group" aria-label="Quand">${choixRdv.C.map(t=>`<button data-rt="${t}" aria-pressed="${t===choixRdv.t}">${majuscule(quand(t))}</button>`).join('')}</div><button class="go" data-rdv="prendre">Mettre dans mon agenda</button><p class="petit">Ouvre ton agenda avec le rendez-vous déjà rempli.</p></div>`;
}

// Un clic dans le bloc rendez-vous : choisir un geste (data-rk), un
// créneau (data-rt), ou un bouton d'action (data-rdv).
function clicRdv(bouton) {
  const donnees = bouton.dataset;
  let change = false;
  if (donnees.rk) choixRdv.k = donnees.rk;
  else if (donnees.rt) choixRdv.t = +donnees.rt;
  else if (donnees.rdv === 'prendre') {
    prendreRdv(choixRdv.k, choixRdv.t, 1);
    bravo('C’est noté. Je ne lâche rien.');
    [523, 659, 784].forEach((f, q) => blip(f, .14, q * .09));
    pancarte(parseInt(choixRdv.k));
  }
  else if (donnees.rdv === 'agenda') prendreRdv(etat.rdv.k, etat.rdv.t, 1);
  else change = true;  // « Changer »

  if (donnees.rk || donnees.rt) { change = true; blip(660, .07); }
  const bloc = $('blocrdv');
  bloc.innerHTML = blocRdv(change);
  if (donnees.rdv) bloc.parentNode.scrollTop = 0;
  // Remettre le focus clavier sur le bouton choisi (ou le premier bouton)
  (donnees.rk && bloc.querySelector(`[data-rk="${donnees.rk}"]`) || donnees.rt && bloc.querySelector(`[data-rt="${donnees.rt}"]`) || bloc.querySelector('button'))?.focus({preventScroll:true});
}

// Après un premier « Plus tard, promis » : la chouette propose trois créneaux
// pour le geste k, puis appelle suite().
function proposer(k, suite) {
  const bulle = $('hibou'), choix = creneaux();
  const clore = () => { questionEnCours = null; bulle.hidden = true; bulle.nextElementSibling.hidden = false; };
  questionEnCours = { siNon: () => {} };
  bulle.hidden = false;
  bulle.nextElementSibling.hidden = true;
  bulle.innerHTML=`${teteChouette()}<div role="alertdialog" class="dates" aria-label="Prendre rendez-vous"><p>Un « plus tard » sans date, c’est un « jamais ». ${texteCourt(k)}, quand ?</p>${choix.map(t=>`<button data-q="${t}">${majuscule(quand(t))}</button>`).join(' ')} <button data-q="0">Sans rappel</button></div>`;
  bulle.onclick = e => {
    const bouton = e.target.closest('[data-q]');
    if (!bouton) return;
    const moment = +bouton.dataset.q;  // 0 : « Sans rappel »
    clore();
    if (moment) {
      prendreRdv(k, moment, 1);
      bravo('C’est noté. Le rappel va dans ton agenda.', 2600);
    } else {
      etat.o.sansdate = 1;  // on ne redemandera plus
      bravo('Promesse notée. Mal, mais notée.');
    }
    suite();
  };
  bulle.querySelector('button').focus({preventScroll:true});
  blip(392, .12);
}

// Tous les clics dans les cartes passent par ici. Chaque bouton porte un
// attribut data-... qui dit ce qu'il fait.
// Quand on déroule un pli, la carte remonte pour montrer son texte
$('carte').addEventListener('click', ev => {
  const titre = ev.target.closest('summary');
  if (!titre) return;
  const pli = titre.parentElement, zone = pli.closest('.corps');
  requestAnimationFrame(() => {
    if (!pli.open || !zone) return;
    const ecart = pli.getBoundingClientRect().top - zone.getBoundingClientRect().top - 6;
    zone.scrollBy({ top: ecart, behavior: 'smooth' });
  });
});
let confirmeZero = 0;  // « Tout décocher » demande deux clics
$('carte').addEventListener('click', ev => {
  if (ev.target.closest('.geste .agir, .geste .cas summary')) {
    const fait = $('carte').querySelector('[data-fait]');
    if (fait) { liensOuverts.add(fait.dataset.fait); fait.classList.add('go'); }
  }
  const lien = ev.target.closest('[data-lien]');  // « Le faire maintenant » : on note l'heure du départ
  if (lien) { etat.lien = { k: lien.dataset.lien, t: Date.now() }; sauvegarder(); return; }
  const rdv = ev.target.closest('[data-rk],[data-rt],[data-rdv]');
  if (rdv) return clicRdv(rdv);
  const etape = ev.target.closest('[data-va]');
  if (etape) return aller(+etape.dataset.va);
  const habit = ev.target.closest('[data-h]');
  if (habit) return choisir(...habit.dataset.h.split(':'));
  const bebe = ev.target.closest('[data-nom]');
  if (bebe) return nommer(+bebe.dataset.nom);

  const geste = ev.target.closest('[data-fait],[data-defaire]');
  if (geste) {
    if (questionEnCours) return;
    return geste.dataset.fait ? faire(geste.dataset.fait) : defaire(geste.dataset.defaire);
  }

  const bouton = ev.target.closest('[data-a]');
  if (!bouton) return;
  const action = bouton.dataset.a;
  if (action === 'fermer') fermer();
  if (action === 'suite') {
    const auChalet = estChalet(carteOuverte);
    partir();
    if (auChalet) bravo('La grotte est juste à droite.', 2600);  // au joueur d'y aller
  }
  if (action === 'plustard') plusTard();
  if (action === 'passer') { etat.o.echp = etapeBouclee(0) ? 2 : 1; sauvegarder(); renduEtape(0, 1); }
  if (action === 'chalet') aller(NB_PRINCIPALES);
  if (action === 'tour') refaireTour();
  if (action === 'infos') infos();
  if (action === 'glisse') { chausser(); vestiaire(); }
  if (action === 'zero') {
    if (!confirmeZero) {
      confirmeZero = 1;
      bouton.textContent = 'Sûr ? Appuie encore pour tout effacer';
      return;
    }
    confirmeZero = 0;
    etat = partieVierge();
    equiper(); sauvegarder(); majPiste(); fermer(); aller(-1);
    for (let i = 0; i < NB_ETAPES; i++) pancarte(i);
  }
});

// Le niveau secret s'ouvre tout seul quand on entre dans la grotte : ses
// zones apparaissent dans la barre du bas, et le bonnet de nerd est offert.
function decouvrirSecret() {
  etat.secret = 1;
  ajouterBonnet();
  etat.h.b = 'nerd';
  equiper(); sauvegarder(); majPiste();
  bravo('Niveau secret ! Tu gagnes le bonnet de nerd.', 3600);
  [392, 494, 587, 784, 988].forEach((f, i) => blip(f, .18, i * .09));
}

// La barre du bas : un cube ou une flèche mène à une étape, le bouton du milieu ouvre la liste
$('piste').addEventListener('click', ev => {
  const bouton = ev.target.closest('button');
  if (!bouton) return;
  if ('liste' in bouton.dataset) return carteOuverte === 97 ? fermer() : liste();
  aller(+bouton.dataset.i);
});

// Les boutons du haut ouvrent ou referment leur carte
$('infos').onclick = () => carteOuverte === 99 ? fermer() : infos();
$('vest').onclick = () => carteOuverte === 98 ? fermer() : vestiaire();

// Passer des skis à la luge, et inversement
const chausser = () => { etat.ski = etat.ski ? 0 : 1; equiper(); sauvegarder(); };

// Écran « Te revoilà ! » : quand on revient, on reprend là où ça compte,
// sans relire l'introduction. Priorité : le rendez-vous, puis le site
// officiel laissé ouvert, puis l'étape commencée, puis la promesse, puis
// la première étape pas bouclée.
let etapeReprise = -1;
if (Object.values(etat.c).some(Boolean) || Object.keys(etat.vu).length) {
  const famille = bebesNes();
  const nbGestes = Object.values(etat.c).filter(Boolean).length;
  const joursAbsent = etat.la ? Math.floor((Date.now() - etat.la) / 864e5) : 0;
  const principales = [...ETAPES.keys()].slice(0, NB_PRINCIPALES);  // le niveau secret ne compte pas
  const enCours = principales.find(i => nbGestesFaits(i) && !etapeBouclee(i));
  const promise = principales.find(i => etat.j[i] && !etapeBouclee(i));
  const rdv = etat.rdv && !etat.c[etat.rdv.k] ? etat.rdv : null;
  // ?? veut dire « sinon, si c'est vide » : on prend la première valeur qui existe
  etapeReprise = rdv ? parseInt(rdv.k) : etat.lien && !etat.c[etat.lien.k] ? parseInt(etat.lien.k) : enCours ?? promise ?? principales.find(i => !etapeBouclee(i)) ?? -1;

  const prenoms = famille.map(prenomDuBebe).filter(Boolean);
  const qui = prenoms.length ? prenoms.slice(-2).join(' et ') : '';  // les deux derniers prénoms
  const absence = joursAbsent < 1 ? '' : joursAbsent < 2 ? 'Ça faisait un jour.' : joursAbsent < 30 ? `Ça faisait ${joursAbsent} jours.` : `${joursAbsent} jours sans nouvelles. J’ai compté.`;
  const attente = famille.length ? (qui ? `${echapperHtml(qui)} ${prenoms.length>1?'t’attendaient':'t’attendait'} dans la luge.` : `${famille.length>1?'Les petits t’attendaient':'Ton bébé t’attendait'} dans la luge.`) : 'La luge est encore vide, et l’œuf commence à avoir froid.';
  const prochainGeste = etapeReprise < 0 ? '' : rdv ? texteCourt(rdv.k) : texteCourt(gesteCourant(etapeReprise));

  const boite = $('accueil').firstElementChild;
  boite.classList.add('retour');
  // L'écran de retour : la famille, le bilan, l'étape à reprendre, les boutons, et le lien vers le PDF (repris tel quel)
  boite.innerHTML=`<h1>Te revoilà !</h1><p class="sous">${absence} ${attente}</p>${famille.length?`<div class="nichee">${famille.map(i=>`<span>${dessin('bebe'+(i<0?2:i%5))}<b>${echapperHtml(prenomDuBebe(i)||'à nommer')}</b></span>`).join('')}</div>`:''}
  <p>${pluriel(famille.length,'bébé')} à bord, ${pluriel(nbGestes,'geste')} fait${nbGestes>1?'s':''}, ${pluriel(soldeFlocons(),'flocon')} à dépenser.</p>
  ${etapeReprise<0?`<div class="reprise"><small>Tout est bouclé</small><h2>Il ne reste que la routine</h2><p>Huit gestes par trimestre, au bout de la piste. Le reste du temps, profite de la neige.</p></div>`:`<div class="reprise" style="--pc:${CHAPITRES[chapitreDe(etapeReprise)][2]}"><small>${rdv?(rdv.t>Date.now()?`Rendez-vous ${quand(rdv.t)}`:`On avait rendez-vous ${JOURS[new Date(rdv.t).getDay()]}`):enCours===etapeReprise?'Tu en étais là':promise===etapeReprise?'Tu m’avais promis':'La suite'} · ${estSecrete(etapeReprise)?nomEtape(etapeReprise):`étape ${etapeReprise+1} sur ${NB_PRINCIPALES}`} · ≈ ${ETAPES[etapeReprise].u}</small><h2>${ETAPES[etapeReprise].t}</h2><p>${rdv?'Le geste choisi':nbGestesFaits(etapeReprise)?'Prochain geste':'Premier geste'} : ${prochainGeste}</p></div>`}
  <div class="bas">${etapeReprise<0?'<button class="go" id="jouer">Chausser les skis</button>':`<button class="go" id="reprendre">Reprendre</button><button id="jouer">Juste skier</button>`}</div>
  ${boite.querySelector('.pdf').outerHTML}`;
  if (etapeReprise >= 0) $('reprendre').onclick = () => { $('jouer').onclick(); aller(etapeReprise); setTimeout(retourLien, 1200); };
}

// Le bouton « Jouer » : on quitte l'accueil et la partie commence.
// Sans 3D (vieil appareil), on ouvre directement la première étape.
$('jouer').onclick = () => {
  partieLancee = true;
  $('accueil').hidden = true;
  $('haut').hidden = $('piste').hidden = false;
  $('pad').className = '';
  majPiste();
  equiper();
  regler(etat.son ?? 0, true);  // reprendre le réglage du son
  $('jeu').focus();
  if (!GL) { ouvrir(0); }
};
$('pad').className = 'off';  // les boutons tactiles restent cachés tant qu'on n'a pas lancé la partie

// ---------- 5. Son ----------
//
// Tous les sons sont fabriqués en direct par le navigateur (Web Audio) :
// aucun fichier son n'est téléchargé. Le circuit ressemble à une table
// de mixage : chaque son passe par un réglage de volume (un « gain »),
// et tout finit dans « sortie », le volume général.

let lieuActuel = -1;  // le paysage où se trouve la chouette (chacun a son air)

let audio = null;     // le moteur audio du navigateur, créé au premier besoin
let sonActif = false;
let glisse = null;    // le bruit de glisse des skis (son volume et sa clarté)
let sortie = null;    // le volume général
let minuteurSon;

// Change un réglage en douceur plutôt que d'un coup (sinon : un « clic » désagréable).
// s : le temps de transition, en secondes.
const fondu = (parametre, valeur, s) => {
  const t = audio.currentTime;
  parametre.cancelScheduledValues(t);
  parametre.setTargetAtTime(valeur, t, s);
};

// Démarre le moteur audio. Les navigateurs exigent un geste de la
// personne (un clic) avant de produire du son : on ne l'appelle qu'après.
function allumer() {
  // iPhone : sans ça, le bouton silencieux coupe tout le son du jeu (iOS 17 et suivants)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  audio = new (window.AudioContext || window.webkitAudioContext)();
  sortie = audio.createGain();
  sortie.gain.value = 0;
  sortie.connect(audio.destination);

  // Le bruit de glisse : 3 secondes de souffle (des valeurs au hasard),
  // jouées en boucle. On fond la fin dans le début pour que la boucle
  // ne s'entende pas.
  const tampon = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const echantillons = tampon.getChannelData(0);
  const raccord = audio.sampleRate * .25;  // un quart de seconde de fondu
  for (let i = 0; i < echantillons.length; i++) echantillons[i] = Math.random() * 2 - 1;
  for (let i = 0; i < raccord; i++) {
    const t = i / raccord;
    echantillons[i] = echantillons[i] * Math.sqrt(t) + echantillons[echantillons.length - raccord + i | 0] * Math.sqrt(1 - t);
  }

  // Le souffle passe par un filtre (qui ne garde que les fréquences
  // autour de 1400 Hz) puis par son volume. Les deux suivront la vitesse.
  const source = audio.createBufferSource(), filtre = audio.createBiquadFilter(), volume = audio.createGain();
  source.buffer = tampon;
  source.loop = true;
  source.loopEnd = 3 - .25;
  filtre.type = 'bandpass';
  filtre.frequency.value = 1400;
  filtre.Q.value = .6;
  volume.gain.value = 0;
  source.connect(filtre).connect(volume).connect(sortie);
  source.start();
  glisse = { g: volume.gain, f: filtre.frequency };

  musique = audio.createGain();
  musique.gain.value = .8;
  musique.connect(sortie);
}

// Trois réglages, au choix : 0 musique et bruitages, 1 bruitages seuls, 2 muet
const MODES_SON = ['Musique', 'Bruitages', 'Muet'];
let modeSon = 2;

// Applique le réglage m. discret : sans le petit bip de confirmation.
function regler(m, discret) {
  modeSon = m;
  sonActif = m < 2;
  musiqueActive = m === 0;
  clearTimeout(minuteurSon);
  if (sonActif && !audio) try { allumer(); } catch (e) { sonActif = false; }  // navigateur sans son

  if (audio) {
    if (sonActif) {
      audio.resume();
      fondu(sortie.gain, 1, .15);
      if (!discret) blip(660, .12);
    } else {
      // Couper en douceur, puis mettre le moteur en pause pour économiser la batterie
      fondu(sortie.gain, 0, .12);
      minuteurSon = setTimeout(() => audio.suspend(), 700);
    }
    if (musiqueActive && sonActif) jouerAir(lieuActuel < 0 ? 0 : lieuActuel); else taireAir();
  }

  // Le bouton : une icône (note, haut-parleur, haut-parleur barré) et son nom
  $('son').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${['<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/>','<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M17 8.5a5 5 0 010 7"/>','<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>'][m]}</svg><span>${MODES_SON[m]}</span>`;
  $('son').setAttribute('aria-label', `Son : ${MODES_SON[m]}. Appuyer pour changer`);
  etat.son = m;
  sauvegarder();
}

// Safari met le son en pause (un appel, une autre appli) et refuse de le
// relancer sans un geste de la personne : on le relance au toucher suivant.
addEventListener('pointerdown', () => { if (audio && sonActif && audio.state !== 'running') audio.resume(); }, true);

// Un clic sur le bouton passe au réglage suivant. Après un clic de souris
// (e.detail > 0), on rend le clavier au jeu.
$('son').onclick = e => {
  regler((modeSon + 1) % 3);
  if (e.detail) $('jeu').focus({preventScroll:true});
};

// Onglet caché : silence. Onglet revenu : le son revient.
document.addEventListener('visibilitychange', () => {
  if (!audio || !sonActif) return;
  clearTimeout(minuteurSon);
  if (document.hidden) {
    fondu(sortie.gain, 0, .15);
    minuteurSon = setTimeout(() => audio.suspend(), 700);
  } else {
    audio.resume();
    fondu(sortie.gain, 1, .15);
  }
});

// La fanfare du salto : un arpège qui monte, des étincelles, et deux notes graves
// Un son qui glisse d'une fréquence à l'autre : miaou, sifflet, chute...
function glissando(f0, f1, d, t = 0, v = .12, forme = 'triangle') {
  if (!sonActif || !audio) return;
  const onde = audio.createOscillator(), volume = audio.createGain(), debut = audio.currentTime + t;
  onde.type = forme;
  onde.frequency.setValueAtTime(f0, debut);
  onde.frequency.exponentialRampToValueAtTime(f1, debut + d);
  volume.gain.setValueAtTime(.0001, debut);
  volume.gain.exponentialRampToValueAtTime(v, debut + Math.min(.04, d / 4));
  volume.gain.exponentialRampToValueAtTime(.0001, debut + d);
  onde.connect(volume).connect(sortie);
  onde.start(debut);
  onde.stop(debut + d + .02);
}

// Un bruit sourd qui s'éteint : le tonnerre, une télécabine qui s'écrase
function fracas(d, f, t = 0, v = .5) {
  if (!sonActif || !audio) return;
  const n = Math.floor(audio.sampleRate * d), tampon = audio.createBuffer(1, n, audio.sampleRate), voie = tampon.getChannelData(0);
  for (let i = 0; i < n; i++) voie[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const source = audio.createBufferSource(), filtre = audio.createBiquadFilter(), volume = audio.createGain();
  source.buffer = tampon;
  filtre.type = 'lowpass';
  filtre.frequency.value = f;
  volume.gain.value = v;
  source.connect(filtre).connect(volume).connect(sortie);
  source.start(audio.currentTime + t);
}
function sonSalto() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => blip(f, .2, i * .065));
  [2093, 2637, 3136].forEach((f, i) => blip(f, .32, .36 + i * .07));
  blip(262, .35, .33);
  blip(392, .35, .33);
}

// La musique : une boîte à musique jouée en direct, sur des airs de Noël
// du domaine public (Vive le vent, Mon beau sapin, Deck the Halls,
// We Wish You a Merry Christmas, Chtchedryk, Douce nuit...).
//
// Chaque air :
//   t  le tempo (temps par minute)        m  le nombre de temps par mesure
//   n  la mélodie : « note:durée », la durée en temps. E4 est le mi de la
//      4e octave, F#4 un fa dièse, R un silence.
//   a  les accords, un par mesure (C do majeur, F fa, G sol, E mi, a la mineur)
const AIRS = {
  vent:    { t: 176, m: 4, n: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4', a: 'C C C C F C G G C C C C F C G C' },
  sapin:   { t: 104, m: 3, n: 'C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1 G3:1 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:2', a: 'C C G C C C G C' },
  sombre:  { t: 112, m: 4, n: 'A3:1 E4:1 E4:1 D4:1 C4:1 B3:1 A3:1 G3:1 A3:1 B3:1 C4:1 D4:1 E4:3 R:1 A3:1 E4:1 E4:1 D4:1 C4:1 B3:1 A3:1 G3:1 A3:1 B3:1 C4:1 D4:1 E4:3 R:1', a: 'a a a E a a a E' },
  houx:    { t: 152, m: 4, n: 'G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2', a: 'C C G C C C G C G C G G C C F C' },
  voeux:   { t: 138, m: 3, n: 'C4:1 C4:.5 D4:.5 C4:.5 B3:.5 A3:1 A3:1 A3:1 D4:1 D4:.5 E4:.5 D4:.5 C4:.5 B3:1 G3:1 G3:1 E4:1 E4:.5 F4:.5 E4:.5 D4:.5 C4:1 A3:1 G3:.5 G3:.5 A3:1 D4:1 B3:1 C4:2 G3:1 C4:1 C4:1 C4:1 B3:2 B3:1 C4:1 B3:1 A3:1 G3:2 D4:1 E4:1 D4:1 C4:1 G4:1 G3:1 G3:.5 G3:.5 A3:1 D4:1 B3:1 C4:2 G3:1', a: 'C F G G C F G C C G F G C G G C' },
  cloches: { t: 170, m: 3, n: 'C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 E5:1 D5:.5 E5:.5 C5:1 E5:1 D5:.5 E5:.5 C5:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1', a: 'a G F E a G F E' },
  nuit:    { t: 96, m: 3, n: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:3 R:3', a: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
};

// L'air de chacun des huit paysages (dans l'ordre de LIEUX)
const PAR_LIEU = ['vent', 'sapin', 'sombre', 'houx', 'voeux', 'cloches', 'nuit', 'nuit', 'sombre', 'houx', 'sapin', 'nuit', 'cloches'];

// Position de chaque note dans la gamme, en demi-tons à partir de do
const DEMI_TONS = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

// La fréquence d'une note, en hertz. Le la de référence (A4, n° 69 dans
// la norme MIDI) vaut 440 Hz, et chaque demi-ton multiplie par 2^(1/12).
const frequence = note => {
  const m = /^([A-G]#?)(\d)$/.exec(note);  // 'F#4' donne m[1] = 'F#' et m[2] = '4'
  return 440 * 2 ** ((DEMI_TONS[m[1]] + 12 * (+m[2] + 1) - 69) / 12);
};

// Les notes de chaque accord : une basse, puis deux notes plus aiguës
const ACCORDS = { C: ['C3','E3','G3'], F: ['F2','A3','C4'], G: ['G2','B3','D4'], E: ['E2','G#3','B3'], a: ['A2','C4','E4'] };

// On prépare chaque air une fois pour toutes : la liste des notes avec
// leur instant de départ (en temps), la durée totale, la liste des accords.
for (const nom in AIRS) {
  const air = AIRS[nom];
  let instant = 0;
  air.notes = air.n.split(' ').map(x => {
    const [n, d] = x.split(':'), note = { n, d: +d, t: instant };
    instant += +d;
    return note;
  });
  air.long = instant;
  air.acc = air.a.split(' ');
}

let musique = null;       // le volume de la musique
let air = '';             // l'air en cours
let aGain = null;         // le volume propre à l'air en cours (pour passer d'un air à l'autre en fondu)
let prochain = 0;         // le prochain temps à programmer, compté depuis tour0
let tour0 = 0;            // l'instant où l'air a commencé
let musiqueActive = true;

// Une note de boîte à musique : trois ondes superposées (la note et deux
// harmoniques aiguës), qui s'éteignent vite. Le son d'une lame de métal.
//   f fréquence, t instant, d durée, v volume, g où brancher le son
function tinter(f, t, d, v, g) {
  for (const [multiple, poids, tenue] of [[1, 1, 1], [3, .22, .45], [6.1, .05, .2]]) {
    const onde = audio.createOscillator(), enveloppe = audio.createGain();
    onde.type = 'sine';
    onde.frequency.value = f * multiple;
    enveloppe.gain.setValueAtTime(.0001, t);
    enveloppe.gain.exponentialRampToValueAtTime(v * poids, t + .006);       // attaque très rapide
    enveloppe.gain.exponentialRampToValueAtTime(.0001, t + d * tenue);      // puis extinction
    onde.connect(enveloppe).connect(g);
    onde.start(t);
    onde.stop(t + d * tenue + .03);
  }
}

// Lance l'air du paysage l, en fondu avec le précédent
function jouerAir(l) {
  const nom = PAR_LIEU[l];
  if (!audio || !sonActif || !musiqueActive || nom === air) return;
  const t = audio.currentTime;
  if (aGain) {
    const ancien = aGain;
    fondu(ancien.gain, 0, .35);
    setTimeout(() => ancien.disconnect(), 2600);
  }
  air = nom;
  aGain = audio.createGain();
  aGain.gain.value = 0;
  aGain.connect(musique);
  fondu(aGain.gain, 1, .5);
  tour0 = t + .5;
  prochain = 0;
}

// Arrête la musique en douceur
function taireAir() {
  if (aGain) {
    const ancien = aGain;
    fondu(ancien.gain, 0, .2);
    setTimeout(() => ancien.disconnect(), 1500);
  }
  aGain = null;
  air = '';
}

// Le chef d'orchestre. Toutes les 120 millisecondes, il programme les notes
// des 0,6 secondes à venir. Programmer un peu en avance garde le rythme
// régulier, même si l'ordinateur a un coup de lenteur.
setInterval(() => {
  if (!audio || !air || !aGain || audio.state !== 'running' || document.hidden) return;
  const morceau = AIRS[air];
  const dureeTemps = 60 / morceau.t;  // durée d'un temps, en secondes
  const horizon = audio.currentTime + .6;
  // Trop de retard (onglet endormi, par exemple) : on repart du début
  if (tour0 + prochain * dureeTemps < audio.currentTime - 1) { tour0 = audio.currentTime + .1; prochain = 0; }

  // On avance par quarts de temps. La mélodie sonne deux octaves (×2)
  // au-dessus de l'accompagnement.
  while (tour0 + prochain * dureeTemps < horizon) {
    const position = prochain % morceau.long;  // où on en est dans l'air, qui tourne en boucle
    const t = tour0 + prochain * dureeTemps;
    for (const note of morceau.notes) if (Math.abs(note.t - position) < .01 && note.n !== 'R') tinter(frequence(note.n) * 2, t, Math.max(1.1, note.d * dureeTemps * 1.7), .17, aGain);
    // L'accompagnement, sur chaque temps : la basse au premier temps de la mesure, les deux autres notes ensuite
    if (position % 1 === 0) {
      const accord = ACCORDS[morceau.acc[Math.floor(position / morceau.m) % morceau.acc.length]];
      const tempsDansMesure = position % morceau.m;
      if (tempsDansMesure === 0) tinter(frequence(accord[0]), t, 1.5, .15, aGain);
      else for (const note of accord.slice(1)) tinter(frequence(note), t, .7, .045, aGain);
    }
    prochain += .25;
  }
}, 120);

// Un petit bip : le bruitage de base de toute l'interface.
//   f fréquence en hertz, d durée en secondes, t délai avant de jouer
function blip(f, d = .1, t = 0) {
  if (!sonActif || !audio) return;
  const onde = audio.createOscillator(), volume = audio.createGain(), debut = audio.currentTime + t;
  onde.type = 'triangle';
  onde.frequency.setValueAtTime(f, debut);
  volume.gain.setValueAtTime(.0001, debut);
  volume.gain.exponentialRampToValueAtTime(.12, debut + .01);
  volume.gain.exponentialRampToValueAtTime(.0001, debut + d);
  onde.connect(volume).connect(sortie);
  onde.start(debut);
  onde.stop(debut + d + .02);
}


// ---------- 6. Commandes (clavier, souris, écran tactile) ----------

// Les touches enfoncées : g gauche, d droite, s saut (1 = enfoncée)
const touches = { g: 0, d: 0, s: 0 };
let saut = 0;          // une impulsion de saut en attente (elle s'use en 0,14 s)
let bloque = false;    // vrai quand la chouette s'est arrêtée à une étape
let molette = 0;       // l'élan donné par la molette ou le pavé tactile

// Le clic vise-t-il un champ, un bouton ou un lien ? (alors la touche Espace leur appartient)
const surUnControle = e => /^(INPUT|BUTTON|SUMMARY|A)$/.test(e.target.tagName);

// Clavier : flèches ou D/Q (A pour les claviers anglais), Espace ou flèche
// haut pour sauter, L pour la luge, Échap pour fermer la carte.
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;  // laisser passer les raccourcis du navigateur
  const k = e.key.toLowerCase();
  if ($('berceau').open) return;
  if (!partieLancee) {
    if (k === 'enter' && !surUnControle(e)) ($('reprendre') || $('jouer')).click();
    return;
  }
  if (k === 'arrowright' || k === 'd') {
    touches.d = 1;
    if (!e.repeat) { bloque = false; avanceSeule = false; }
    e.preventDefault();
  }
  else if (k === 'arrowleft' || k === 'q' || k === 'a') {
    touches.g = 1;
    if (!e.repeat) { bloque = false; avanceSeule = false; }
    e.preventDefault();
  }
  else if ((k === ' ' && !surUnControle(e)) || k === 'arrowup' && !$('carte').contains(e.target)) {
    if (!e.repeat) saut = .14;
    touches.s = 1;
    e.preventDefault();
  }
  else if (k === 'l' && aGagne('luge')) {
    chausser();
    if (carteOuverte === 98) vestiaire();
  }
  else if (k === 't') boire();
  else if (k === 'escape') fermer();
  // Le raccourci caché : taper « nerd »
  tapees = (tapees + k).slice(-4);
  if (tapees === 'nerd' && !etat.secret) { bravo('Ah. Quelqu’un a lu le code source.', 1800); setTimeout(() => aller(NB_PRINCIPALES + 1), 1500); }
});
let tapees = '';

// Le thermos : une gorgée (touche T, ou le bouton), et la chouette file
// pendant 3 secondes. Puis il faut 9 secondes pour le remplir.
let elan = 0, recharge = 0;
function boire() {
  if (!aGagne('thermos') || recharge > 0) return;
  elan = 3;
  recharge = 12;
  bloque = false;
  [330, 440, 587].forEach((f, i) => blip(f, .1, i * .06));
  $('bT').disabled = true;
}
$('bT').onclick = () => { boire(); $('jeu').focus(); };

addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'arrowup') touches.s = 0;
  if (k === 'arrowright' || k === 'd') touches.d = 0;
  if (k === 'arrowleft' || k === 'q' || k === 'a') touches.g = 0;
});

// La fenêtre perd le focus : on relâche tout, sinon la chouette filerait toute seule
addEventListener('blur', () => { touches.g = touches.d = touches.s = 0; });

// Molette ou pavé tactile : on prend le sens du plus grand mouvement
$('jeu').addEventListener('wheel', e => {
  if (!partieLancee) return;
  e.preventDefault();
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  molette = borne(molette + delta * .012, -9, 9);
  bloque = false;
  avanceSeule = false;
}, { passive: false });

// Les boutons tactiles à l'écran : appuyer() tant que le doigt est posé, lacher() quand il part
const tenir = (id, appuyer, lacher) => {
  const bouton = $(id);
  bouton.addEventListener('pointerdown', e => {
    e.preventDefault();
    appuyer();
    bloque = false;
    avanceSeule = false;
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bouton.addEventListener(n, lacher);
  bouton.addEventListener('contextmenu', e => e.preventDefault());  // pas de menu sur appui long
};
tenir('bD', () => touches.d = 1, () => touches.d = 0);
tenir('bG', () => touches.g = 1, () => touches.g = 0);
tenir('bS', () => { saut = .14; touches.s = 1; }, () => touches.s = 0);

// Le doigt directement sur la piste : à droite on avance, à gauche on
// recule, et un glissé vers le haut fait sauter. Sauf si le doigt touche
// un objet du décor (une pancarte, par exemple).
let doigtPose = null;
$('jeu').addEventListener('pointerdown', e => {
  if (!partieLancee || toucher(e.clientX, e.clientY)) return;
  doigtPose = { y: e.clientY };
  e.clientX > innerWidth * .42 ? touches.d = 1 : touches.g = 1;
  bloque = false;
  avanceSeule = false;
});
addEventListener('pointermove', e => {
  if (doigtPose && doigtPose.y - e.clientY > 44) { saut = .14; doigtPose.y = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => {
  if (doigtPose) { doigtPose = null; touches.d = touches.g = 0; }
});

// ---------- 7. Monde en papier (décor 3D) ----------
//
// Le décor est dessiné avec Three.js, une bibliothèque libre de 3D pour
// le web. Le principe : des découpes de papier (les dessins SVG de art.js)
// posées debout sur une piste pliée, comme un livre animé. Les pièces sont
// couchées au loin et se relèvent quand la chouette approche.
//
// Vocabulaire de Three.js utilisé ici :
//   scène       tout ce qui existe dans le monde 3D
//   caméra      l'œil qui la regarde
//   maillage    (Mesh) une forme + un matériau : une découpe, le sol...
//   texture     une image collée sur une forme
//   groupe      (Group) un conteneur qui déplace plusieurs objets ensemble

// Le moteur de rendu. Sans WebGL (vieil appareil), GL reste vide et le jeu
// se joue avec les cartes seules. L'anticrénelage (bords lisses) coûte cher :
// on s'en passe sur les écrans très denses, où il ne se voit pas.
let GL = null;
try { GL = new THREE.WebGLRenderer({ canvas: $('jeu'), antialias: (devicePixelRatio || 1) < 1.75 }); } catch (e) {}

// Des fonctions installées par monde() une fois le décor construit.
// D'ici là, elles ne font rien (ou le minimum).
let toucher = () => false;   // le doigt touche-t-il un objet du décor ?
let fete = () => {};         // feu d'artifice quand une étape est bouclée
let refaireTour = () => aller(-1);  // retour au départ, pour un nouveau tour
let pancarte = () => {};     // redessine la pancarte d'une étape
let aller = i => { fermer(); ouvrir(borne(i, 0, NB_ETAPES)); };  // aller à l'étape i

// Signale aux tests (et à l'écran d'attente) que le jeu est prêt
const signalerPret = () => { document.body.dataset.pret = 1; };

if (GL) monde();
else {
  signalerPret();
  const message = document.createElement('p');
  message.textContent = 'Ton navigateur ne peut pas afficher la piste en 3D, mais toutes les étapes restent accessibles avec les cubes en bas.';
  message.style.cssText = 'position:fixed;top:70px;left:20px;max-width:340px;z-index:-1';
  document.body.append(message);
}

// Construit tout le décor, puis lance la boucle d'animation.
// (Cette fonction est longue : elle va jusqu'à la fin du fichier.)
function monde(){

// La qualité graphique : 0 pleine, puis de plus en plus légère (1, 2, 3).
// Elle baisse toute seule sur une machine lente, et s'en souvient pour la
// prochaine visite. FINESSE limite le nombre de pixels calculés par pixel
// d'écran. Jamais plus de 3,7 millions de pixels, même sur un écran 4K.
const CLE_QUALITE = 'grand-rangement-qualite', FINESSE = [2.5, 1.75, 1.25, .9];
let niveau = 0;
// À chaque visite, on retente un cran plus net : une lenteur passagère ne rend pas le jeu flou pour toujours.
try { niveau = borne((+localStorage.getItem(CLE_QUALITE) || 0) - 1, 0, 3); } catch (e) {}
const densite = () => Math.min(devicePixelRatio || 1, FINESSE[niveau], Math.sqrt(3.7e6 / (innerWidth * innerHeight || 1)));

GL.setPixelRatio(densite());
// Les ombres sont calculées à la demande (pas à chaque image), et adoucies
GL.shadowMap.autoUpdate = false;
GL.shadowMap.enabled = true;
GL.shadowMap.type = THREE.PCFSoftShadowMap;

// La scène, avec son ciel vert d'eau
const S = new THREE.Scene();
S.background = new THREE.Color('#CDEBEA');

// La caméra : un angle de vue étroit (34°), qui donne l'effet maquette
const cam = new THREE.PerspectiveCamera(34, 1, .1, 90);

// La lumière : une lumière ambiante bleutée partout, et un soleil chaud
// qui projette les ombres. Le soleil ne couvre qu'un rectangle de 40 × 31
// autour de la chouette (il la suit), pour garder des ombres nettes.
const amb = new THREE.AmbientLight('#eaf3ff', 2.55);
S.add(amb);
const sun = new THREE.DirectionalLight('#fff3df', 1.35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const zoneOmbre = sun.shadow.camera;
zoneOmbre.left = -20; zoneOmbre.right = 20; zoneOmbre.top = 16; zoneOmbre.bottom = -15; zoneOmbre.near = 1; zoneOmbre.far = 60;
sun.shadow.bias = -.0006;      // évite les rayures d'ombre sur les surfaces
sun.shadow.normalBias = .03;
sun.shadow.radius = 5;
S.add(sun, sun.target);

// Le papier : une petite image de grain (des gris au hasard, et quelques
// fibres), qui sera répétée sur toutes les surfaces.
const grain = document.createElement('canvas');
grain.width = grain.height = 256;
{
  const g = grain.getContext('2d'), image = g.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {  // 4 cases par pixel : rouge, vert, bleu, opacité
    const v = 215 + Math.random() * 40;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
    image.data[i + 3] = 60;
  }
  g.putImageData(image, 0, 0);
  g.globalAlpha = .10;
  g.strokeStyle = '#7a6a70';
  for (let i = 0; i < 90; i++) {  // 90 petites fibres
    const x = Math.random() * 256, y = Math.random() * 256, angle = Math.random() * 6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle) * 9, y + Math.sin(angle) * 9);
    g.stroke();
  }
}

// Transforme une image dessinée (canvas) en texture pour la 3D.
// repete : la texture se répète comme un papier peint.
const tex = (canvas, repete) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;  // reste nette vue de biais
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// Une feuille de cahier à grands carreaux (réglure Seyès) : des lignes
// fines tous les 32 pixels, des lignes épaisses tous les 128, puis le grain.
function seyes(fond, ligne, grosseLigne, marge) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = fond;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = ligne;
  g.lineWidth = 1.4;
  for (let y = 0; y < 16; y++) { g.beginPath(); g.moveTo(0, y * 32 + .5); g.lineTo(512, y * 32 + .5); g.stroke(); }

  g.strokeStyle = grosseLigne;
  g.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(0, i * 128 + 1); g.lineTo(512, i * 128 + 1);   // horizontale
    g.moveTo(i * 128 + 1, 0); g.lineTo(i * 128 + 1, 512);   // verticale
    g.stroke();
  }

  g.globalCompositeOperation = 'multiply';  // le grain assombrit sans couvrir
  g.fillStyle = g.createPattern(grain, 'repeat');
  g.fillRect(0, 0, 512, 512);
  return tex(c, true);
}

// Un matériau mat, qui réagit à la lumière (le plus simple et le moins cher)
const mat = (options) => new THREE.MeshLambertMaterial(options);

// Les découpes : chaque dessin SVG devient une texture, avec un liseré
// blanc tout autour (comme découpé aux ciseaux) et le grain du papier.
// Les dessins proches du joueur passent d'abord ; les autres se préparent
// pendant qu'il skie (voir la « file » plus bas).
const cache = {};   // les découpes déjà fabriquées, par nom
const file = [];    // les découpes en attente de fabrication
const polices = policesPretes.then(() => Promise.all([document.fonts.load('800 30px M'), document.fonts.load('700 20px N')])).catch(() => {});

// Résolution des textures : plus basse sur petit écran, pour la mémoire du téléphone
const petit = Math.min(innerWidth, innerHeight) < 600;
const NET = petit ? 1.5 : (devicePixelRatio || 1) > 1.4 ? 2 : 1.5;
const brouillon = [0, 1].map(() => document.createElement('canvas'));  // deux feuilles de brouillon réutilisées
let lance = false;  // la fabrication est-elle lancée ? (sinon, on met en file)

// Fabrique (ou retrouve) la découpe du dessin n.
// mod : une version modifiée, qu'on ne garde pas en cache.
function decoupe(n, mod) {
  if (cache[n] && !mod) return cache[n];
  const art = ART[n];
  const proche = /^(hibou|dodo|bebe)/.test(n);  // la chouette et les bébés, vus de près
  // Pixels par unité de dessin : moins pour les très grands dessins, plus pour la famille
  const k = art.w * art.h > 150000 ? (petit ? 1 : 1.25) : proche ? 2 : NET;
  const bord = 9;  // la place du liseré blanc
  const c = document.createElement('canvas');
  c.width = (art.w + bord * 2) * k;
  c.height = (art.h + bord * 2) * k;
  const t = tex(c);
  t.userData.px = c.width * c.height;  // pour mesurer la mémoire utilisée
  const o = { t, w: (art.w + bord * 2) / 100, h: (art.h + bord * 2) / 100, a: art };  // taille en mètres du jeu : 100 pixels = 1

  const faire = () => new Promise(fini => {
    const im = new Image();
    im.onerror = fini;
    im.onload = () => polices.then(() => {
      const g = c.getContext('2d'), W = art.w * k, H = art.h * k, [dessinSeul, masque] = brouillon;
      for (const z of brouillon) { z.width = c.width; z.height = c.height; }  // changer la taille efface aussi le brouillon

      // 1. Le dessin, et ses textes (écrits à part, avec les polices du site)
      const q = dessinSeul.getContext('2d');
      q.drawImage(im, bord * k, bord * k, W, H);
      q.textBaseline = 'alphabetic';
      for (const [texte, X, Y, taille, police, couleur, alignement] of art.t) {
        q.font = `${police==='M'?800:700} ${taille*k}px ${police},monospace`;
        q.fillStyle = couleur;
        q.textAlign = alignement;
        q.fillText(texte, (X + bord) * k, (Y + bord) * k);
      }

      // 2. Le liseré : on tamponne le dessin 16 fois tout autour (un cercle
      // de 6 unités), on peint le tout en blanc, puis on remet le dessin dessus.
      const rayon = 6 * k;
      for (let i = 0; i < 16; i++) { const angle = i / 16 * 6.2832; g.drawImage(dessinSeul, Math.cos(angle) * rayon, Math.sin(angle) * rayon); }
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(dessinSeul, 0, 0);

      // 3. Le grain, seulement là où il y a du papier
      const e = masque.getContext('2d');
      e.drawImage(c, 0, 0);
      e.globalCompositeOperation = 'source-in';
      e.fillStyle = e.createPattern(grain, 'repeat');
      e.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'multiply';
      g.drawImage(masque, 0, 0);
      g.globalCompositeOperation = 'source-over';

      // Envoyé tout de suite à la carte graphique (pas d'à-coup plus tard),
      // puis la copie en mémoire est libérée.
      t.needsUpdate = true;
      GL.initTexture(t);
      c.width = c.height = 0;
      fini();
    });
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${art.w*k}" height="${art.h*k}" viewBox="0 0 ${art.w} ${art.h}">${art.s}</svg>`);
  });

  if (lance) faire(); else file.push(o.tache = { faire, xs: [] });  // xs : où ce dessin est posé, pour trier la file
  // alphaTest : les pixels transparents ne sont pas dessinés du tout (moins cher que la vraie transparence)
  o.m = mat({ map: t, alphaTest: .5, side: THREE.DoubleSide });
  if (!mod) cache[n] = o;
  return o;
}

// Un rectangle portant la découpe n, à l'échelle e, ancré par le bas
const plan = (n, e = 1) => {
  const o = decoupe(n);
  const forme = new THREE.PlaneGeometry(o.w * e, o.h * e);
  forme.translate(0, o.h * e / 2 - .07 * e, 0);  // le bas du dessin au niveau du sol (un peu enfoncé)
  const m = new THREE.Mesh(forme, o.m);
  m.castShadow = m.receiveShadow = true;
  m.userData.h = o.h * e;
  m.userData.dessin = n;  // le nom du dessin, pour savoir sur quoi on clique
  return m;
};

// Les pièces montées sur charnière : couchées au loin, elles se lèvent
// quand on approche, avec un petit rebond.
const pieces = [];

// Deux découpes qui se chevauchent exactement à la même profondeur
// scintillent : la carte graphique ne sait pas laquelle passe devant.
// Cette fonction décale la profondeur z de quelques centimètres tant
// qu'une découpe déjà posée occupe la place.
const places = [];
function profondeurLibre(n, e, x, z) {
  const demi = ART[n].w * e / 200 + .4;  // la demi-largeur (100 unités de dessin = 1 m), avec une marge
  while (places.some(p => Math.abs(p.z - z) < .02 && Math.abs(p.x - x) < p.demi + demi)) z += .03;
  places.push({ x, z, demi });
  return z;
}

// Pose la découpe n à la position x (le long de la piste), z (la profondeur), à l'échelle e.
// Options : y décalage en hauteur, r rotation, s distance à laquelle elle se lève,
// fige toujours debout, raide la raideur du ressort.
function poser(n, x, z, e = 1, o = {}) {
  z = profondeurLibre(n, e, x, z);
  const m = plan(n, e), tache = cache[n].tache;
  if (tache) tache.xs.push(x);
  const g = new THREE.Group();
  g.position.set(x, sol(x) + (o.y || 0), z);
  g.add(m);
  if (o.r) g.rotation.y = o.r;
  S.add(g);
  // a : l'angle (couchée à -1,62 radian, soit presque 90°), v : sa vitesse, ph : un décalage pour qu'elles ne bougent pas toutes ensemble
  const q = { g, m, x, a: -1.62, v: 0, b: 0, seuil: (o.s ?? 8.5) + 2.6, ph: alea(0, 9), fige: o.fige, raide: o.raide || alea(55, 95) };
  q.arg = [n, z, e, o];  // de quoi la reposer au tour suivant
  pieces.push(q);
  if (o.fige) q.a = 0;
  return q;
}

// Le sol plié : de longues bandes qui suivent le relief, construites
// point par point (tous les 25 cm).
{
  const xs = [];
  for (let x = -26; x <= LONGUEUR_TOUR + 34; x += .25) xs.push(x);

  // Une bande de sol entre les profondeurs z1 et z2, dy au-dessus du sol.
  // On fabrique la forme à la main : des points (P), des coordonnées de
  // texture (U), et des triangles qui relient les points (I).
  const bande = (z1, z2, dy, m, uv) => {
    const P = [], U = [], I = [];
    xs.forEach((x, i) => {
      const y = sol(x) + dy;
      P.push(x, y, z1, x, y, z2);
      U.push(x / uv, z1 / uv, x / uv, z2 / uv);
      if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); }  // deux triangles par tranche
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const M = new THREE.Mesh(g, m);
    M.receiveShadow = true;
    S.add(M);
    return M;
  };

  bande(-6, 2.3, 0, mat({ map: seyes('#ffffff', '#e4f2f6', '#d3e9f1') }), 4);  // la neige, en papier de cahier
  bande(-.55, 1.0, .012, mat({ color: '#CBEAF8' }), 2);                        // la piste, bleu glacier
  // Les traits rouges de la marge : bords de piste et bord avant
  const trait = (z, l, dy, couleur) => bande(z - l / 2, z + l / 2, dy, mat({ color: couleur }), 1);
  trait(-.55, .055, .02, '#D9305F');
  trait(1.0, .055, .02, '#D9305F');
  trait(2.28, .07, .02, '#D9305F');

  // Les pointillés au milieu de la piste. Un seul objet « instancié »
  // dessine tous les tirets d'un coup : bien plus rapide que des centaines d'objets.
  {
    const g = new THREE.PlaneGeometry(.55, .07);
    g.rotateX(-Math.PI / 2);
    const n = Math.floor((LONGUEUR_TOUR + 44) / 1.4);
    const tirets = new THREE.InstancedMesh(g, mat({ color: '#ffffff' }), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const x = -10 + i * 1.4;
      o.position.set(x, sol(x) + .03, .22);
      o.rotation.z = Math.atan(pente(x));  // suivre la pente
      o.updateMatrix();
      tirets.setMatrixAt(i, o.matrix);
    }
    S.add(tirets);
  }

  // La tranche du sol, côté joueur : une couleur par chapitre (le 2e commence à l'entrée de la ville)
  const tranches = CHAPITRES.filter(c => c[3] < NB_ETAPES);
  const frontieres = [...tranches.map((c, n) => n ? xEtape(c[3]) - ECART_ETAPES / 2 - (n === 1 ? 4 : 0) : -26), LONGUEUR_TOUR - 16, LONGUEUR_TOUR + 34];
  for (let c = 0; c < frontieres.length - 1; c++) {
    const P = [], U = [], I = [];
    let i = 0;
    for (let x = frontieres[c]; x <= frontieres[c + 1] + .001; x += .25, i++) {
      const y = sol(x);
      P.push(x, y, 2.3, x, y - 26, 2.3);  // du sol jusqu'à 26 m plus bas
      U.push(x / 4, y / 4, x / 4, (y - 26) / 4);
      if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const couleur = new THREE.Color(tranches[c % tranches.length][1]).lerp(new THREE.Color('#fff'), .18).getStyle();  // la couleur du chapitre, un peu éclaircie
    S.add(new THREE.Mesh(g, mat({ map: seyes(couleur, '#ffffff30', '#ffffff55') })));
  }
}
// Dans la suite du décor, quelques lettres reviennent sans cesse :
//   x  position le long de la piste      z  profondeur (négatif = au fond)
//   e  échelle                            i  numéro d'étape
//   l  numéro du paysage (voir LIEUX)     m  un maillage (un objet 3D)
//   g  une forme (géométrie)              q  une pièce posée par poser()

// Le mur du fond : une immense feuille de cahier
const murT = seyes('#ffffff', '#dcebee', '#c6dade');
const mur = new THREE.Mesh(new THREE.PlaneGeometry(110, 70), mat({ map: murT }));
murT.repeat.set(27.5, 17.5);
mur.receiveShadow = true;
S.add(mur);

// Les paysages, dans l'ordre de la piste : [où il commence, numéro dans LIEUX].
// Chacun va avec ses étapes : le lac pour glisser sur le web, la grotte de
// glace pour les copies, la ville pour quitter Gmail, le marché pour
// l'argent, le village bien rangé pour l'ordi et les fichiers. Pour en déplacer un, changer
// cette liste suffit, puis lancer verifier.py.
const avant = i => xEtape(i) - ECART_ETAPES / 2;  // à mi-chemin, juste avant l'étape i
const PAYSAGES = [
  [-1e9, 0],              // la forêt          étape 1
  [avant(1), 1],          // le lac gelé       étapes 2 et 3
  [avant(3), 5],          // la grotte de glace étape 4 (les copies, au frais : du « cold storage »)
  [avant(4) - 4, 2],      // la ville          la halte, puis l'étape 5
  [avant(5), 0],          // la forêt          étapes 6 et 7
  [avant(7), 4],          // le marché         étape 8
  [avant(8), 3],          // le village        étapes 9 et 10
  [avant(10), 7],         // le refuge         le chalet
  [X_GROTTE, 8],          // la grotte         zones A et B
  [avant(13), 9],         // le camp de base   zone C, le pied de la montagne
  [avant(14), 10],        // la paroi          zones D à F
  [avant(17), 11],        // la mer de nuages  zones G et H
  [avant(19), 12],        // le sommet
];
const BORD = [...PAYSAGES.slice(1).map(p => p[0]), LONGUEUR_TOUR - 18];  // après le dernier, le tour suivant recommence
const rang = x => BORD.filter(b => x >= b).length;                       // combien de bords on a déjà passés
const paysage = r => PAYSAGES[r % PAYSAGES.length][1];
const lieu = x => paysage(rang(x));                                      // le paysage à la position x
// Couleur du ciel et de la lumière dans chaque paysage (on passe de l'une à l'autre en fondu)
const CIEL = ['#CDEBEA', '#D6E9FB', '#C4C0D0', '#FFE2BF', '#F2B4C4', '#5C9DB4', '#A5B6EA', '#5F68BC', '#4B3A78', '#F9C9A6', '#BCD4F6', '#8E9BE8', '#39418F'].map(c => new THREE.Color(c));
const LUM = ['#eaf3ff', '#f2f8ff', '#dedbe8', '#fff0dc', '#ffe4e2', '#c8e6f2', '#dfe3ff', '#c9cdfb', '#cdbcf5', '#ffe9d6', '#f0f5ff', '#e2e4ff', '#c4c9fb'].map(c => new THREE.Color(c));
const teinte = new THREE.Color();  // une couleur de travail, réutilisée à chaque image

// L'arrière-plan : montagnes, tours, maisons, roches. Toujours debout (fige),
// et marqué « fixe » pour ne jamais être déplacé.
const fond = (n, x, z, e, y = -.4) => { const q = poser(n, x, z, e, { fige: 1, y }); q.fixe = 1; };
for (let x = -24, i = 0; x < LONGUEUR_TOUR - 24; i++) {
  const l = lieu(x);
  if (l === 0) { fond(i % 3 === 1 ? 'mont2' : 'mont1', x, -5.75 + (i % 2) * .2, alea(.95, 1.3), -.6); x += 10; }    // forêt : grandes montagnes
  else if (l === 1) { fond(i % 2 ? 'mont1' : 'mont2', x, -5.85 + (i % 2) * .15, alea(.7, .95), -.5); x += 6.5; }   // lac : montagnes plus petites
  else if (l === 2) { fond(['tour1', 'tour2', 'tour3'][i % 3], x, -5.6 + (i % 3) * .32, alea(1.0, 1.5)); x += alea(2.7, 3.9); }  // ville des géants : des tours
  else if (l === 3) {                                                                                               // village : montagnes et maisons
    fond(i % 2 ? 'mont2' : 'mont1', x, -5.75 + (i % 2) * .2, alea(.85, 1.1), -.7);
    for (const d of [1, 4, 7]) fond(['maison2', 'maison1', 'maison3'][(i + d) % 3], x + d + alea(-.6, .6), -5.3, alea(.6, .78), -.1);
    x += 9.5;
  }
  else if (l === 4) { fond(['maison2', 'maison1', 'maison2', 'maison3'][i % 4], x, -5.4 + (i % 2) * .2, alea(.85, 1.15), -.1); x += 2.9; }  // marché : des maisons serrées
  else if (l === 5) { fond('roche', x, -5.85 + (i % 3) * .2, alea(1.1, 1.5), -.9); fond('stalac', x + 1.5, -4.3 + (i % 2) * .5, alea(1.0, 1.5), alea(5.6, 6.6)); x += 4.4; }  // grotte : roches et stalactites
  else if (l === 8) { fond(i % 2 ? 'baie' : 'roche', x, -5.6 + (i % 3) * .2, i % 2 ? alea(.95, 1.25) : alea(1.0, 1.3), i % 2 ? -.2 : -.9); fond('stalac', x + 1.2, -4.3 + (i % 2) * .5, alea(1.0, 1.5), alea(5.6, 6.6)); x += 3.4; }  // grotte aux serveurs
  else if (l === 10) { fond('falaise', x, -5.7 + (i % 3) * .25, alea(1.0, 1.4), -2.6); x += 4.6; }  // la paroi : des falaises serrées
  else if (l === 11) { fond('mont3', x, -5.9, alea(.8, 1.1), -3.4); fond('mernuage', x + 2, -5.1 + (i % 2) * .5, alea(.9, 1.2), -1.4); x += 5.6; }  // des pics qui dépassent des nuages
  else { fond(i % 3 === 1 ? 'mont1' : 'mont3', x, -5.8 + (i % 3) * .2, alea(1.1, 1.45), -.8); x += 6.4; }          // sommets et refuge
}

// Le ciel : nuages, soleil, étoiles, lune, fumée sur la ville, chauves-souris
// dans la grotte. Chacun flotte doucement (ph décale leur balancement).
const ciel = [];
for (let x = -14, i = 0; x < LONGUEUR_TOUR - 22; i++) {
  const l = lieu(x);
  const n = l === 2 ? 'smog' : l === 5 || l === 8 ? 'chauve' : l === 9 || l === 10 ? (i % 5 === 2 ? 'soleil' : 'nuage') : l > 5 ? (i % 16 === 5 ? 'lune' : 'etoile') : l === 4 ? (i % 3 ? 'etoile' : 'nuage') : i % 5 === 2 ? 'soleil' : 'nuage';
  const m = plan(n, n === 'etoile' ? alea(.5, .9) : alea(.75, 1.1));
  const X = x + alea(-1.5, 1.5);
  m.position.set(X, sol(x) + (l === 2 ? alea(5.2, 7.6) : l === 5 || l === 8 ? alea(3.6, 5) : alea(4.2, 7.6)), profondeurLibre(n, 1.1, X, l === 5 || l === 8 ? -3.6 : -4.9 + (i % 3) * .4));
  S.add(m);
  ciel.push({ m, y: m.position.y, ph: alea(0, 9), x: m.position.x });
  x += l === 5 || l === 8 ? 7 : l === 9 || l === 10 ? 6.5 : l > 5 ? 3.1 : l === 4 ? 4 : l === 2 ? 6.5 : 7.5;  // espacement selon le paysage
}
// Des aurores boréales, à moitié transparentes, vers la fin
for (const x of [X_CHALET - 5, X_CHALET + 7, X_ARRIVEE - 5, X_ARRIVEE + 9]) {
  const m = plan('aurore', 1.25);
  m.material = m.material.clone();
  m.material.transparent = true;
  m.material.opacity = .62;
  m.material.alphaTest = .2;
  m.castShadow = false;
  m.position.set(x, sol(x) + 5.4, profondeurLibre('aurore', 1.25, x, -5.55));
  S.add(m);
  ciel.push({ m, y: m.position.y, ph: x, x });
}

// Le premier plan : arbres, rochers, stands... semés au hasard selon le
// paysage, sauf juste devant les panneaux d'étape (pour qu'on les voie).
{
  // Ce qu'on sème dans chaque paysage, et l'écart entre deux objets [minimum, maximum]
  const SEME = [['fir1','fir3','fir1','fir2','fir3'], ['bouleau','bouleau','rocher','fir2','bouleau'], ['mort','camera','rocher','mort','camera'], ['maison1','maison2','maison3','fir2','neige'], ['stand','fir2','stand2','neige','fir1'], ['cristal','rocher','cristal','cristal','rocher'], ['fir2','rocher','fir2','fanion','rocher'], ['fir1','neige','fir2','rocher','fir3'], ['violet','champi','violet','rocher','champi'], ['fir2','rocher','tente','fir3','rocher'], ['rocher','fir2','rocher','rocher','fanion'], ['rocher','fanion','rocher','fir2','rocher'], ['rocher','fir2','rocher','fanion','rocher']];
  const PASX = [[.55,1.3], [1.5,2.7], [2.2,3.6], [1.6,2.3], [2.2,3.0], [1.5,2.6], [1.6,2.9], [1.2,2.2], [1.5,2.6], [2,3.2], [2.2,3.6], [2.4,3.8], [2,3.2]];
  let n = 0;
  for (let x = -18; x < LONGUEUR_TOUR - 21; n++) {
    const l = lieu(x);
    const i = Math.round((x - X_DEPART) / ECART_ETAPES);  // l'étape la plus proche
    const devantUnPanneau = i >= 0 && Math.abs(x - xEtape(i) - .6) < 4.4 || Math.abs(x - X_GEANTS - 2) < 3.4 || Math.abs(x - X_PANNEAU) < 2.6 || Math.abs(x - X_GROTTE - 1) < 5 || Math.abs(x - X_CHALET - 3) < 6;
    const enVille = l === 3 || l === 4;  // au village et au marché, les objets alternent dans l'ordre
    const z = enVille ? alea(-4.6, -3) : alea(-4.9, -1.9);
    const objet = SEME[l][enVille ? n % 5 : Math.floor(alea(0, 4.99))];
    if (!devantUnPanneau || z < -4.1) poser(objet, x, z, alea(.68, 1.02) * (l === 0 ? 1.12 : 1), { r: alea(-.14, .14) });
    x += alea(...PASX[l]);
  }

  // Deux petits objets au bord de la piste, côté joueur, entre chaque étape
  for (let i = 0; i <= NB_ETAPES; i++) for (const d of [6.5, 11.5]) if (xEtape(i) - ECART_ETAPES + d > 9) {
    const x = xEtape(i) - ECART_ETAPES + d + alea(-1, 1), l = lieu(x);
    poser(l === 5 ? 'cristal' : l === 8 ? 'champi' : l === 2 || alea() > .6 ? 'rocher' : 'fir2', x, 1.75, alea(.42, .6) * (l === 5 ? .8 : 1));
  }

  // La glace du lac : une forme en amande, plus large au milieu
  {
    const P = [], I = [];
    let i = 0;
    for (let x = xEtape(1) - 9; x <= xEtape(3) - 19; x += .5, i++) {
      const u = (x - xEtape(1) + 9) / (2 * ECART_ETAPES - 10);  // de 0 à 1 le long du lac
      const largeur = Math.min(1, Math.sin(Math.PI * u) * 3);
      const y = sol(x) + .015;
      P.push(x, y, -2.6 - 2.1 * largeur, x, y, -2.6 + 1.7 * largeur);
      if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat({ color: '#A9DDF2' }));
    m.receiveShadow = true;
    S.add(m);
  }

  // Les personnages et décors placés à la main
  poser('chat', 12.3, -1.1, .92); poser('renne', xEtape(1) - 8, -1.5, .85); poser('peche', xEtape(1) + 8.5, -2.9, 1.0); poser('peche', xEtape(2) + 7, -3.2, .85); poser('renard', xEtape(2) - 8, -1.4, .7);
  poser('affiche2', xEtape(4) + 9.5, -2.6, 1.05); poser('renne', xEtape(6) - 8, -1.5, .85); poser('renard', xEtape(6) + 8.5, -1.4, .7);
  poser('eglise', xEtape(8) + 9, -4.3, 1.15); poser('lampions', xEtape(7) + 8.5, -1.5, 1.0); poser('lampions', xEtape(7) - 8.5, -1.5, 1.0); poser('noel', xEtape(7) - 11, -2.9, 1.0); poser('neige', xEtape(7) - 6.4, -1.5, .95); poser('lampions', xEtape(9) - 8.5, -1.6, 1.0); poser('noel', xEtape(9) + 8, -3.1, .8);
  poser('margot', xEtape(7) + 13.6, -.95, .74);  // Margot se roule par terre à côté des churros
  poser('dormeuse', xEtape(8) + 7.9, -1.1, .74);  // Lia fait la sieste sur son plaid, au village
  // Le niveau secret : le camp de base, les cordes de la paroi, les bouquetins
  poser('tente', xEtape(13) - 7.5, -2.9, 1); poser('feu', xEtape(13) - 5.4, -1.5, .8); poser('tente', xEtape(13) + 9, -3, .85);
  for (const i of [14, 15, 16]) poser('corde', xEtape(i) + 11, -1.7, .95);
  poser('bouquetin', xEtape(14) - 8, -1.6, .8); poser('bouquetin', xEtape(16) - 8, -1.6, .9); poser('bouquetin', xEtape(18) + 9, -1.6, .75);
  // Devant la piste, dans les nuages : ils passent au premier plan
  for (let x = avant(17) + 2; x < avant(19); x += 7) poser('mernuage', x, 2.7, .55, { fige: 1, y: -1.75 });
  poser('sommet', X_ARRIVEE + 3, -1.5, 1.15);
  poser('renard', X_CHALET - 9, -1.4, .7); poser('chat', X_CHALET - 2.6, -1.5, .7);  // Casper est rentré au chaud
}

// Les grandes roues du marché (un pied fixe et une roue qui tourne) et le petit train
const roues = [];
for (const [x, e] of [[xEtape(7) + 4.6, 1.15]]) {
  poser('pied', x, -4.75, e * 1.05, { fige: 1, y: -.1 });
  const m = plan('roue', e);
  m.geometry = m.geometry.clone();
  m.geometry.center();  // pour tourner autour de son centre
  m.position.set(x, sol(x) + 3.25 * e, -4.55);
  S.add(m);
  roues.push({ m, x });
}
// Le train fait l'aller-retour entre a et b
const trains = [avant(8) + 3].map(a => {
  const m = plan('train', .62);
  m.geometry = m.geometry.clone();
  S.add(m);
  return { m, a, b: avant(10) - 1, x: a };
});
// Le chalet du départ, celui de l'arrivée, et le chocolat chaud
poser('chalet', 1.2, -2.6, .95); 
// L'arrivée : une arche, un grand chalet, une tasse, un sapin décoré...
poser('arche', X_CHALET - 5, -1.9, .95, { s: 14 }); poser('chalet', X_CHALET + 3.4, -3, 1.6, { s: 14 }); poser('tasse', X_CHALET + 1.1, -.95, 1.0, { raide: 70 }); poser('noel', X_CHALET + 7.6, -2.4, .85);
// ...et, juste à droite, l'entrée de la grotte. Le pilier passe devant la chouette : elle entre vraiment.
poser('croco', X_GROTTE - .7, -1.5, .7);  // Croco fait la sieste devant la grotte
poser('entree', X_GROTTE + 1, -2.3, 1, { fige: 1, y: -.2 }); poser('pilier', X_GROTTE + 3.4, 2, .95, { fige: 1, y: -1.2 });

// Les télécabines (une tous les 17 m) et leur câble rouge
const cabines = [];
for (let x = 8; x < LONGUEUR_TOUR - 8; x += 17) { const m = plan('cabine', .72); S.add(m); cabines.push({ m, x, ph: alea(0, 9) }); }
{
  const P = [];
  for (let x = -20; x < LONGUEUR_TOUR + 34; x += .5) P.push(new THREE.Vector3(x, hauteurCable(x), -3.55));
  S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), new THREE.LineBasicMaterial({ color: '#D9305F' })));
}

// Les haltes : à chaque étape, un grand dessin (s1, s2...) et une pancarte
// qui affiche l'avancement (« 2 / 5 », « bouclée ! »).
const TAILLE = { s1: 1, s2: .98, s3: .92, s4: .92, s5: .95, s6: .88, s7: .9, s8: .82, s10: .92, s11: .95, s12: .88 };  // échelle de chaque dessin (.95 sinon)
const haltes = [], drapeaux = [];

// Dessine (dans ART) la pancarte de l'étape i, selon son avancement
function pancarteDessin(i) {
  const e = ETAPES[i], ok = etapeBouclee(i), w = 270;
  // Les deux lignes de texte : [texte, x, y, taille, police, couleur, alignement]
  const t = [
    [nomEtape(i), 135, 46, 30, 'M', '#33162B', 'center'],
    [ok ? 'bouclée !' : !nbGestesFaits(i) && etat.j[i] ? 'promis…' : nbGestesFaits(i) + ' / ' + e.d.length, 135, 82, 26, 'N', ok ? '#0B5A53' : '#33162B', 'center'],
  ];
  // Un poteau (haut, pour dépasser de la luge) et une flèche, colorée quand l'étape est bouclée
  ART['pan' + i] = { w, h: 285, t, s: `<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M122 100h26v179h-26z" fill="#F5AE82"/><path d="M8 22q0-14 14-14h206l36 47-36 47H22q-14 0-14-14z" fill="${ok?CHAPITRES[chapitreDe(i)][1]:'#fff'}"/></g>` };
}
for (let i = 0; i < NB_ETAPES; i++) {
  if (estChalet(i)) continue;
  const x = xEtape(i);
  const { a, x: extra } = ETAPES[i], taille = TAILLE[a] || .95;  // le dessin, et le petit objet en plus
  const q = poser(a, x + 1.6, -1.15, taille, { s: 7.5, raide: 62 });
  haltes[i] = q;
  if (extra) poser(extra[0], x + 1.6 + cache[a].w * taille / 2 + .75, -.95, extra[1], { s: 8.5 });
  pancarteDessin(i);
  const p = poser('pan' + i, x - 2.9, -.95, .86, { s: 9 });
  drapeaux[i] = p;
}

// La vraie fonction pancarte() : redessine la pancarte de l'étape i, libère
// l'ancienne texture, et la fait sursauter (v += 3) pour attirer l'œil.
// « jumeau » : la copie de la pancarte au tour suivant.
pancarte = i => {
  if (!drapeaux[i]) return;  // le chalet et la ville n'en ont pas
  pancarteDessin(i);
  const o = decoupe('pan' + i, true);
  const ancien = drapeaux[i].m.material;
  drapeaux[i].m.material = o.m;
  ancien.map.dispose();
  ancien.dispose();
  if (drapeaux[i].jumeau) drapeaux[i].jumeau.m.material = o.m;
  drapeaux[i].v += 3;
};

// Les grands panneaux de début de chapitre, avec le nom du paysage
CHAPITRES.forEach(([nom, , , i], c) => {
  if (i >= NB_ETAPES) return;
  ART['ch' + c] = { w: 430, h: 300, t: [[nom.toUpperCase(), 215, 68, Math.min(52, Math.round(620 / nom.length)), 'M', '#33162B', 'center'], [LIEUX[lieu(xEtape(i))], 215, 103, 26, 'N', '#33162B', 'center']], s: `<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M60 110h24v184H60zM346 110h24v184h-24z" fill="#F5AE82"/><rect x="10" y="14" width="410" height="106" rx="14" fill="${CHAPITRES[c][1]}"/></g>` };
  poser('ch' + c, xEtape(i) - (c === 1 ? 6.4 : 8.6), -1.7, 1.05, { s: 9 });
});
// Le panneau à l'entrée de la ville
ART.fuck = { w: 430, h: 300, t: [['FUCK LES GÉANTS', 215, 64, 38, 'M', '#33162B', 'center'], ['du Net', 215, 103, 30, 'N', '#33162B', 'center']], s: `<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M60 110h24v184H60zM346 110h24v184h-24z" fill="#F5AE82"/><rect x="10" y="14" width="410" height="106" rx="14" fill="#FBEE86"/></g>` };
poser('fuck', X_PANNEAU, -1.7, 1.05, { s: 9 });
// La pancarte qui indique la grotte, entre le chalet et son entrée
ART.versgrotte = { w: 270, h: 210, t: [['La grotte', 128, 64, 30, 'M', '#33162B', 'center']], s: `<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M122 100h26v104h-26z" fill="#F5AE82"/><path d="M8 22q0-14 14-14h206l36 47-36 47H22q-14 0-14-14z" fill="#DDD1F3"/></g>` };
poser('versgrotte', X_GROTTE - 3.4, -.95, .86, { s: 9 });
// Les flocons à attraper (en sautant) et les pubs à renverser (en fonçant dedans).
// Les flocons flottent à trois hauteurs : 1,05, 1,75 ou 2,2 m. Pas de
// flocon une étape sur trois, pour ne pas lasser.
const flocons = [], pubs = [];
for (let i = 0; i <= NB_ETAPES; i++) {
  const x0 = xEtape(i) - ECART_ETAPES, a = i === 0 ? 11 : ECART_ETAPES * .27, b = ECART_ETAPES * .72;
  for (const j of i % 3 === 2 ? [] : i % 3 ? [2] : [1]) {
    const x = x0 + lerp(a, b, j / 4), m = plan('flocon', .62), h = j === 2 ? 2.2 : j % 2 ? 1.75 : 1.05;
    m.geometry = m.geometry.clone();
    m.geometry.center();
    m.position.set(x, sol(x) + h, .22);
    S.add(m);
    flocons.push({ m, x, y: sol(x) + h, pris: 0, ph: j });
  }
  // Une pub au milieu de la piste entre deux étapes (quatre dessins qui alternent)
  if (i > 0) {
    const x = x0 + ECART_ETAPES * (.62 + .1 * (i % 2));
    const q = poser('pub' + (i % 4 + 1), x, .1, .62, { s: 9, raide: 120 });
    q.pub = 1;
    q.ko = 0;
    pubs.push(q);
  }
}

// Les jumeaux : le début de la piste est recopié après l'arrivée (un tour
// plus loin et plus bas), pour que le tour suivant s'enchaîne sans coupure.
for (const p of pieces.filter(p => p.x < 27)) {
  const [n, z, e, o] = p.arg, t = poser(n, p.x + LONGUEUR_TOUR, z, e, o);
  t.ph = p.ph;
  t.raide = p.raide;
  p.jumeau = t;
}
for (const c of ciel.filter(c => c.x < 27)) {
  const m = c.m.clone();
  m.position.x += LONGUEUR_TOUR;
  m.position.y += DENIVELE_TOUR;
  S.add(m);
  ciel.push({ m, x: c.x + LONGUEUR_TOUR, y: c.y + DENIVELE_TOUR, ph: c.ph });
}
for (const f of flocons.filter(f => f.x < 27)) {
  const m = f.m.clone();
  m.position.x += LONGUEUR_TOUR;
  m.position.y += DENIVELE_TOUR;
  S.add(m);
  f.jumeau = { m, x: f.x + LONGUEUR_TOUR, y: f.y + DENIVELE_TOUR, pris: 0, ph: f.ph };
  flocons.push(f.jumeau);
}

// La chouette. H est l'ensemble qui se déplace (chouette et skis) ;
// corps est la partie qui se penche et fait des saltos.
const H = new THREE.Group(), corps = new THREE.Group();
H.add(corps);
S.add(H);
// La chouette éveillée (hib), endormie (dodo), ses deux skis, son écharpe, ses deux bâtons
const hib = plan('hibou', .78), dodo = plan('dodo', .78), skA = plan('skis', .62), skB = plan('skis', .62), ech = plan('echarpe', .62), bA = plan('baton', .6), bB = plan('baton', .6);
hib.position.set(0, .09, 0);
dodo.position.copy(hib.position);
dodo.visible = false;
skA.position.set(.12, -.06, .12);   // un ski devant,
skB.position.set(-.05, -.02, -.12); // l'autre derrière
// L'écharpe s'accroche par son bord droit, au milieu de sa hauteur (pour flotter au vent)
{
  const g = ech.geometry = ech.geometry.clone();
  g.computeBoundingBox();
  g.translate(-g.boundingBox.max.x, -(g.boundingBox.max.y + g.boundingBox.min.y) / 2, 0);
}
ech.position.set(-.2, .96, -.04);
bA.position.set(.58, .8, .1);
bB.position.set(-.58, .8, -.08);
corps.add(hib, dodo, ech, bA, bB);
H.add(skA, skB);

// Les équipements gagnés : la luge, le masque anti-pub, la cape
const luge = plan('luge', .66), masque = plan('masque', .78), cape = plan('cape', .95);
luge.position.set(.08, -.03, .13);
{
  const g = masque.geometry = masque.geometry.clone();
  g.center();
  masque.position.set(0, .985, .06);
  // La cape s'accroche par son coin en haut à droite
  const h = cape.geometry = cape.geometry.clone();
  h.computeBoundingBox();
  h.translate(-h.boundingBox.max.x + .12, -h.boundingBox.max.y + .1, 0);
  cape.position.set(-.05, .86, -.09);
}
corps.add(masque, cape);
H.add(luge);

// La vraie fonction equiper() : montre les équipements gagnés et habille la chouette
let enLuge = false;
equiper = () => {
  enLuge = aGagne('luge') && !etat.ski;
  luge.visible = enLuge;
  skA.visible = skB.visible = bA.visible = bB.visible = !enLuge;
  $('bT').hidden = !aGagne('thermos');
  masque.visible = aGagne('masque');
  cape.visible = aGagne('cape');

  // Bonnet et écharpe aux bonnes couleurs
  hib.material = decoupe(dessinHabille('hibou')).m;
  dodo.material = decoupe(dessinHabille('dodo')).m;
  const couleurEcharpe = habitPorte('e'), cleEcharpe = 'echarpe_' + couleurEcharpe[0];
  if (!ART[cleEcharpe]) ART[cleEcharpe] = { ...ART.echarpe, s: ART.echarpe.s.split('#E5446D').join(couleurEcharpe[3]) };
  ech.material = decoupe(cleEcharpe).m;

  // Les bâtons ne changent de forme que si le modèle a changé
  const s = habitPorte('s')[3];
  if (bA.userData.n !== s) for (const b of [bA, bB]) {
    const e = s === 'baton' ? .6 : .8, q = plan(s, e);
    b.userData.n = s;
    b.material = q.material;
    b.geometry = q.geometry;
    b.geometry.translate(0, -q.userData.h + (s === 'baton' ? .2 : .5), 0);  // tenus par le haut
  }
};
equiper();

// La famille : une à trois luges en bois tirées par la maman, un bébé par
// étape bouclée (7 par luge). PLACES : la position de chaque bébé dans la
// luge [en avant, en hauteur, en profondeur] ; 4 devant, 3 derrière, 1 tout en haut.
const PLACES = [[.62,.5,.03], [.14,.5,.042], [-.34,.5,.054], [-.82,.5,.066], [.38,.86,-.04], [-.1,.86,-.028], [-.58,.86,-.016], [-.1,1.2,-.1]];
// Une corde : un rectangle très fin, qu'on étire et qu'on tourne à chaque image
const corde = () => {
  const g = new THREE.PlaneGeometry(1, .045), m = new THREE.Mesh(g, mat({ color: '#B3224F' }));
  S.add(m);
  return m;
};
// Trois luges, une par groupe de 7 bébés : chacune n'apparaît que s'il le faut. d : sa distance derrière la maman.
const luges = [0, 1, 2].map(i => {
  const g = new THREE.Group(), m = plan('traineau', .7);
  m.position.z = .09;
  g.add(m);
  S.add(g);
  g.visible = !i;
  return { g, d: 2.75 + i * 2.65, r: 0, y: 0, corde: corde() };
});
const oeuf = plan('oeuf', .46);
S.add(oeuf);
// Les bébés possibles (l'œuf, puis un par étape). Cinq dessins qui
// alternent, chacun avec sa version yeux fermés (bebed). Chaque bébé :
//   la     est-il dans la luge ?            t   avancement de son arrivée (0 à 1)
//   clin   compte à rebours du clin d'œil   hop son petit saut quand on le touche
//   dx, dy d'où il arrive (sa halte)
const bebes = [-1, ...ETAPES.keys()].map(i => {
  const q = i < 0 ? 2 : i % 5, g = new THREE.Group(), e = plan('bebe' + q, .42), d = plan('bebed' + q, .42);
  d.visible = false;
  g.add(e, d);
  g.visible = false;
  S.add(g);
  return { g, e, d, i, la: false, t: 0, ph: i * 1.7, clin: (i + 1) % 4, hop: 0, px: 0, py: 0, dx: 0, dy: 0 };
});
let trace = [];        // le chemin récent de la maman [x, y], que les luges suivent (y compris dans les sauts)
let premier = true;    // premier passage : les bébés déjà nés apparaissent sans animation
let cote = 1;          // sens de marche de l'attelage : 1 vers la droite, -1 vers la gauche
let vire = 1;          // demi-tour en cours, de -1 à 1

// Hauteur de la luge à la position X : le sol, ou plus haut si la maman
// est passée là en sautant (on suit sa trace).
const hauteur = X => {
  let h = sol(X);
  for (let i = trace.length - 1; i > 0; i--) {
    const p = trace[i - 1], q = trace[i];
    if ((X - p[0]) * (X - q[0]) <= 0 && Math.abs(q[0] - p[0]) < 1) {  // X est entre ces deux points de la trace
      h = Math.max(h, lerp(p[1], q[1], (X - p[0]) / (q[0] - p[0] || 1)));
      break;
    }
  }
  return h;
};

// Des piaillements de bébé : n petits bips aigus
function piou(n = 1) {
  for (let i = 0; i < n; i++) { blip(1500 + Math.random() * 500, .06, i * .13); blip(2100 + Math.random() * 400, .07, i * .13 + .05); }
}

// Anime la famille à chaque image. dt : le temps écoulé depuis l'image précédente.
function famille(dt) {
  // Demi-tour : la luge repasse derrière la maman en pivotant comme une
  // carte qu'on retourne. c va de 1 (vers la droite) à -1 (vers la gauche).
  const s = H.userData.s || 1;
  if (s !== cote) { cote = s; trace = []; }
  vire = moinsDeMouvement ? cote : borne(vire + cote * dt / .65, -1, 1);
  const c = Math.sin(vire * Math.PI / 2);
  const k1 = Math.abs(c) < .06 ? .06 * cote : c;  // la largeur apparente (jamais tout à fait nulle)
  const saut = 1 - c * c;                          // la luge se soulève pendant le demi-tour

  // Mettre à jour la trace de la maman
  const f = trace[trace.length - 1], av = f ? (x - f[0]) * cote : 0;
  if (!f || Math.abs(av) > 1.2) trace = [[x, y]];  // téléportée : on repart de zéro
  else if (av > .04) trace.push([x, y]);
  else if (av < 0) while (trace.length && (trace[trace.length - 1][0] - x) * cote >= 0) trace.pop();  // elle recule : on efface
  if (trace.length > 400) trace.shift();

  // Qui est dans la luge ? Un nouveau bébé s'envole depuis sa halte jusqu'à sa place.
  // (On ne change rien pendant une question, pour ne pas spoiler la réponse.)
  if (!questionEnCours) {
    let k = etat.c[ECHAUFFEMENT] ? 0 : 1;  // la place 0 est celle de l'œuf
    for (const b of bebes) {
      const la = b.i < 0 ? !!etat.c[ECHAUFFEMENT] : etapeBouclee(b.i);
      if (la) {
        b.rang = k++;
        if (!b.la) {
          b.la = true;
          b.t = premier || b.i < 0 ? 1 : 0;
          b.eclot = !premier && b.i < 0;
          b.dx = xEtape(b.i) + 1.6;
          b.dy = sol(b.dx) + 2.6;
          if (!premier) setTimeout(() => piou(3), 500);
        }
      } else b.la = false;
      b.g.visible = la;
    }
    luges.forEach((l, n) => l.g.visible = l.corde.visible = !n || k > 7 * n);
    premier = false;
  }

  // Les luges et leurs cordes. Chaque luge suit le relief (r : son inclinaison)
  // et sa corde relie le point d'attache précédent (ax, ay) à son avant.
  let ax = x - .72 * c, ay = y + (enLuge ? .32 : .52);
  for (const l of luges) {
    const X = x - l.d * c, Y = hauteur(X) + .03 + saut * .22, zl = .3 - saut * .6, p = (hauteur(X + .7) - hauteur(X - .7)) / 1.4;
    l.x = X; l.y = Y;
    l.r += (Math.atan(p) - l.r) * Math.min(1, dt * 14);  // s'incliner progressivement
    l.z = zl;
    l.g.position.set(X, Y, zl);
    l.g.rotation.z = l.r;
    l.g.scale.x = k1;
    // L'avant de la luge (un peu de trigonométrie pour tenir compte de l'inclinaison)
    const u = 1.12 * c, bx = X + u * Math.cos(l.r) - .42 * Math.sin(l.r), by = Y + .42 * Math.cos(l.r) + u * Math.sin(l.r), w = Math.max(.01, Math.hypot(ax - bx, ay - by));
    l.corde.position.set((ax + bx) / 2, (ay + by) / 2, zl);
    l.corde.rotation.z = Math.atan2(ay - by, ax - bx);
    l.corde.scale.x = w;
    ax = X - 1.05 * c;  // la luge suivante s'attache à l'arrière de celle-ci
    ay = Y + .4;
  }

  const v1 = Math.abs(v), dort = v1 < .1 && carteOuverte < 0 && partieLancee;  // à l'arrêt, les petits s'endorment

  // L'œuf, à la première place, qui tremble de temps en temps
  {
    const l = luges[0], [u0, h, z] = PLACES[0], u = u0 * c;
    oeuf.visible = !etat.c[ECHAUFFEMENT];
    oeuf.scale.x = k1;
    oeuf.position.set(l.x + u * Math.cos(l.r) - h * Math.sin(l.r), l.y + h * Math.cos(l.r) + u * Math.sin(l.r), l.z + z);
    oeuf.rotation.z = l.r + (moinsDeMouvement ? 0 : Math.sin(temps * 17) * .13 * Math.max(0, Math.sin(temps * 1.1) - .55));
  }

  for (const b of bebes) {
    if (!b.la) continue;
    const l = luges[Math.floor(b.rang / 7)], [u0, h, z] = PLACES[b.rang % 7], u = u0 * c;
    // Les petits sautillent : beaucoup pendant un salto, un peu quand ça va vite
    const sa = moinsDeMouvement ? 0 : (salto > 0 || air ? Math.abs(Math.sin(temps * 11 + b.ph)) * .16 : v1 > 1 ? Math.abs(Math.sin(temps * 7 + b.ph)) * .05 : 0);
    const H1 = h + sa + (b.hop > 0 ? Math.sin(b.hop * Math.PI) * .5 : 0);
    const tx = l.x + u * Math.cos(l.r) - H1 * Math.sin(l.r), ty = l.y + H1 * Math.cos(l.r) + u * Math.sin(l.r);  // sa place dans la luge
    b.hop = Math.max(0, b.hop - dt * 2.2);
    if (b.eclot) { b.eclot = false; b.hop = 1; jeter(tx, ty + .4, .5, 20, ['#FBD9C3', '#fff', '#FBEE86'], 4); }  // éclats de coquille

    if (b.t < 1) {
      // En vol vers la luge : une parabole et un tour complet sur lui-même
      b.t = moinsDeMouvement ? 1 : Math.min(1, b.t + dt / 1.15);
      const t = doux(b.t);
      b.g.position.set(lerp(b.dx, tx, t), lerp(b.dy, ty, t) + Math.sin(Math.PI * t) * 1.9, l.z + z + (1 - t) * .5);
      b.g.rotation.z = -6.2832 * (1 - t);
      if (b.t === 1) { jeter(tx, ty + .4, .5, 8, ['#fff', '#F7C3D0'], 2.5); blip(260, .08); }
    }
    else {
      // Assis : il se balance doucement et se penche avec la vitesse
      b.g.scale.x = k1;
      b.g.position.set(tx, ty, l.z + z);
      b.g.rotation.z = l.r + (moinsDeMouvement ? 0 : Math.sin(temps * 2.3 + b.ph) * .05) + borne(-v * .012, -.1, .1);
    }
    // Clin d'œil toutes les 1,6 à 5 secondes (ou yeux fermés s'il dort)
    b.clin -= dt;
    if (b.clin < 0) b.clin = 1.6 + Math.random() * 3.4;
    const f = b.clin < .13 || dort;
    b.d.visible = f;
    b.e.visible = !f;
  }
}

// ---- Les surprises : des choses à toucher dans le décor ----
//
// Chaque dessin de cette liste réagit quand on le touche. La première fois,
// il rapporte 3 flocons. Une surprise reçoit :
//   o  l'objet touché (o.m le maillage, o.q la pièce du décor si c'en est une)
//   X, H  où il est, et sa hauteur
// et renvoie ce qu'il faut afficher (ou rien).
const secouer = o => { if (o.q) o.q.v += 4; };   // la pièce se balance sur sa charnière
const animations = [];                           // ce qui bouge en ce moment : des fonctions (dt) => encore ?
const reserve = nom => [0, 1, 2].map(() => { const m = plan(nom, nom === 'eclair' ? .8 : .42); m.visible = false; S.add(m); return m; });
const souris = reserve('souris'), oiseaux = reserve('oiseau'), eclairs = reserve('eclair');
const libre = liste => liste.find(m => !m.visible);

// Fait passer un dessin de la réserve : bouge(m, t) le déplace, t en secondes
function animer(m, duree, bouge) {
  if (!m) return;
  let t = 0;
  m.visible = true;
  bouge(m, 0);
  animations.push(dt => {
    t += dt;
    reveil = temps + .5;
    if (t < duree) { bouge(m, t); return true; }
    m.visible = false;
  });
}

// Un petit bond sur place, pour ce qui n'est pas sur charnière (nuages, lune...)
function gigoter(o) {
  if (o.bond) return;
  o.bond = 1;
  let t = 0;
  animations.push(dt => {
    t += dt;
    reveil = temps + .5;
    o.m.scale.setScalar(1 + Math.sin(Math.min(1, t / .5) * Math.PI) * .16);
    if (t < .5) return true;
    o.m.scale.setScalar(1);
    o.bond = 0;
  });
}

const auChoix = L => L[Math.floor(Math.random() * L.length)];
let dernierEclair = -9;
const SURPRISES = {
  chat: (o, X, H) => {
    secouer(o);
    glissando(520, 880, .16, 0, .14); glissando(880, 430, .34, .15, .14);  // miaou
    jeter(X, H, -1, 10, ['#E5446D', '#F7C3D0'], 3);
    return 'This is Casper !';
  },
  margot: (o, X, H) => {
    secouer(o);
    glissando(620, 1020, .14, 0, .14); glissando(1020, 520, .3, .13, .14);  // miaou, plus aigu que Casper
    jeter(X, H, -1, 10, ['#C9823F', '#EFC582', '#352A38'], 3);
    return 'Miaou Margot';
  },
  dormeuse: o => {
    gigoter(o);
    for (let i = 0; i < 6; i++) blip(i % 2 ? 98 : 110, .16, i * .15);  // elle ronronne
    return 'Ici c’est le coin de Lia';
  },
  croco: (o, X, H) => {
    secouer(o);
    glissando(190, 90, .3, 0, .14); blip(700, .04, .34); blip(620, .04, .42);  // un grognement, puis clac clac
    jeter(X, H, -1, 10, ['#8FA65A', '#F3E6CC'], 3);
    return 'C’est Croco !';
  },
  sapin: (o, X, H) => {
    secouer(o);
    jeter(X, H * .4 + sol(X) * .6 + 1, o.q.g.position.z + .3, 12, ['#fff', '#EAF6F8'], 2);
    blip(300, .07);
    // Un sapin sur quatre est habité, une fois toutes les 6 secondes
    const cle = Math.abs(Math.round(o.q.x * 10)) % 8, z = o.q.g.position.z + .25;
    if (cle > 1 || temps < (o.q.pause || 0)) return null;
    o.q.pause = temps + 6;
    const sens = X > x ? 1 : -1;  // on s'enfuit à l'opposé de la chouette
    if (cle) {
      glissando(1900, 2600, .07); glissando(2400, 3000, .07, .1);
      animer(libre(souris), 2.2, (m, t) => { const a = X + sens * t * 4.2; m.scale.x = sens; m.position.set(a, sol(a) + Math.abs(Math.sin(t * 22)) * .07, z + .4); });
      return 'Une souris !';
    }
    piou(3);
    animer(libre(oiseaux), 2.6, (m, t) => { m.scale.set(sens, 1 + Math.sin(t * 26) * .22, 1); m.position.set(X + sens * t * 3.4, H - .8 + t * 1.5 + t * t * .5, z + .4); });
    return 'Oups, il dormait.';
  },
  cabine: o => {
    const k = o.k;
    if (k.chute) return null;
    k.clics = (k.clics || 0) + 1;
    k.elan = Math.min(.62, (k.elan || 0) + .09);
    glissando(700 + k.clics * 60, 420, .12, 0, .07);
    if (k.clics < 8) return k.clics === 5 ? 'Doucement, ça grince…' : null;
    k.chute = { t: 0, y: 0, v: 0, sol: false };
    glissando(1500, 170, 1.05, 0, .1, 'sine');
    return 'Oh oh.';
  },
  smog: (o, X, H) => {
    gigoter(o);
    if (temps - dernierEclair < 1.2) return null;  // pas d'éclairs en rafale : un flash répété peut gêner
    dernierEclair = temps;
    animer(libre(eclairs), .45, (m, t) => { m.position.set(X, H - 3.4, o.m.position.z + .2); m.rotation.z = t > .2 ? .12 : 0; });
    fracas(1.1, 420, .12, .7);
    jeter(X, H - 3.2, -3, 12, ['#FBEE86', '#fff'], 4);
    return auChoix(['Il est de mauvaise humeur.', 'Le cloud est en colère.', 'Orage dans le cloud !']);
  },
  nuage: (o, X, H) => {
    gigoter(o);
    jeter(X, H - .9, o.m.position.z + .4, 16, ['#fff', '#DDF1F0'], 1.6);
    [1047, 1319].forEach((f, i) => blip(f, .09, i * .08));
    return null;
  },
  soleil: o => { gigoter(o); [523, 659, 784].forEach((f, i) => blip(f, .14, i * .09)); return 'Même en hiver, mets de la crème.'; },
  lune: o => { gigoter(o); [784, 659, 523].forEach((f, i) => blip(f, .3, i * .2)); return 'Chut. Casper dort.'; },
  etoile: (o, X, H) => {
    const { x: ex, y: ey } = o.m.position, m = o.m;
    if (o.bond) return null;
    o.bond = 1;
    let t = 0;
    glissando(2600, 900, .7, 0, .06, 'sine');
    animations.push(dt => {
      t += dt;
      reveil = temps + .5;
      if (t < .8) { m.position.x = ex + t * 7; m.position.y = ey - t * t * 5; m.rotation.z = -t * 9; return true; }
      if (t < 5) { m.scale.setScalar(.001); return true; }
      m.position.set(ex, ey, m.position.z); m.rotation.z = 0; m.scale.setScalar(1); o.bond = 0;
    });
    return 'Fais un vœu.';
  },
  chauve: o => {
    if (o.bond) return null;
    o.bond = 1;
    const m = o.m, { x: ex, y: ey } = m.position;
    let t = 0;
    for (let i = 0; i < 4; i++) glissando(3200, 2500, .05, i * .09, .05);
    animations.push(dt => {
      t += dt;
      reveil = temps + .5;
      const u = Math.min(1, t / 2.4), g = Math.sin(u * Math.PI);
      m.position.set(ex + Math.sin(t * 7) * 1.8 * g, ey + Math.sin(t * 11) * .9 * g, m.position.z);
      if (u < 1) return true;
      m.position.set(ex, ey, m.position.z);
      o.bond = 0;
    });
    return null;
  },
  renard: o => { secouer(o); glissando(700, 1150, .1); glissando(700, 1150, .1, .16); return 'Tu m’as pris pour Casper ?'; },
  renne: o => { secouer(o); [0, .14, .28, .42].forEach(t => { blip(2093, .1, t); blip(2637, .1, t); }); return 'Il connaît le Père Noël. Il ne dira rien.'; },
  neige: (o, X, H) => { secouer(o); jeter(X, H, -1, 14, ['#fff'], 3); blip(220, .1); return auChoix(['« J’ai froid au nez. »', '« Ferme la porte ! »', '« C’est ma carotte. »']); },
  baie: (o, X, H) => { o.m.scale.x = 1; for (let i = 0; i < 7; i++) blip(auChoix([880, 1175, 1568, 740]), .05, i * .07); jeter(X, H - 1.5, -4, 8, ['#8BE04A', '#6EC1E4'], 2); return auChoix(['Ping : 12 ms.', 'As-tu essayé d’éteindre et de rallumer ?', '418 : je suis une théière.']); },
  bouquetin: o => { secouer(o); glissando(330, 260, .3, 0, .12, 'sawtooth'); return 'Bêêê.'; },
  camera: (o, X, H) => { secouer(o); jeter(X + .5, H - .3, -1, 14, ['#fff'], 2); blip(180, .12); return 'Paf, de la neige sur l’objectif.'; },
  tasse: (o, X, H) => { secouer(o); glissando(240, 520, .25); jeter(X, H, -.6, 8, ['#fff', '#8A5A44'], 2.5); return 'Slurp.'; },
  eglise: () => {
    const h = new Date().getHours() % 12 || 12;  // elle sonne la vraie heure
    for (let i = 0; i < h; i++) { blip(392, .7, i * .55); blip(784, .4, i * .55); }
    return `Dong ! Il est ${new Date().getHours()} heures passées.`;
  },
  champi: o => { secouer(o); glissando(200, 640, .18); return null; },
  tour: o => { gigoter(o); glissando(180, 90, .3); return auChoix(['Elle t’a vu cliquer.', 'Ce clic a été enregistré.', 'Elle connaît ta pointure.']); },
  train: () => { for (const t of [0, .32]) { blip(622, .26, t); blip(784, .26, t); blip(932, .26, t); } return 'Tchou tchou !'; },
};

// Les trois sortes de sapins et le grand sapin décoré ont la même surprise, les tours aussi
const sorte = n => /^(fir|noel)/.test(n) ? 'sapin' : /^tour/.test(n) ? 'tour' : n;

// Ce que le doigt ou la souris touche : le dessin le plus proche, en
// ignorant les parties transparentes de sa découpe.
const viseur = new THREE.Raycaster(), loupe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
loupe.canvas.width = loupe.canvas.height = 1;
const plein = t => {
  try {
    const im = t.object.material.map.image, u = t.uv.x * im.width, v = (1 - t.uv.y) * im.height;
    loupe.clearRect(0, 0, 1, 1);
    loupe.drawImage(im, u, v, 1, 1, 0, 0, 1, 1);
    return loupe.getImageData(0, 0, 1, 1).data[3] > 100;
  } catch (e) { return true; }
};
function sousLeDoigt(X, Y) {
  viseur.setFromCamera({ x: X / innerWidth * 2 - 1, y: 1 - Y / innerHeight * 2 }, cam);
  const objets = [
    ...pieces.filter(q => q.a > -.5 && Math.abs(q.x - cx) < 24).map(q => ({ m: q.m, q })),
    ...ciel.filter(c => c.m.visible).map(c => { c.surprise ??= { m: c.m }; return c.surprise; }),
    ...cabines.filter(k => k.m.visible).map(k => ({ m: k.m, k })),
    ...trains.filter(t => t.m.visible).map(t => ({ m: t.m })),
  ];
  const touche = viseur.intersectObjects(objets.map(o => o.m), false).find(plein);
  return touche && objets.find(o => o.m === touche.object);
}

// Déclenche la surprise d'un objet, et la compte si elle est nouvelle
function declencher(o) {
  const nom = sorte(o.m.userData.dessin), boite = new THREE.Box3().setFromObject(o.m);
  const texte = SURPRISES[nom](o, (boite.min.x + boite.max.x) / 2, boite.max.y);
  reveil = temps + 1.5;
  if (texte) { bravo(texte); occupe = temps + 2; }
  if (etat.eg[nom]) return;
  etat.eg[nom] = 1;
  etat.f += 3;
  sauvegarder(); majPiste();
  // Pas de message : le compteur d'œufs grimpe et sautille, ça suffit
  const compteur = $('oeufs');
  compteur.classList.remove('hop');
  void compteur.offsetWidth;  // relancer l'animation
  compteur.classList.add('hop');
  [1319, 1568].forEach((f, k) => blip(f, .08, k * .07));
}

// Un sapin peut être juste sous le pouce qui fait avancer la chouette : il
// ne réagit donc qu'à une touche brève, et ne bloque jamais le mouvement.
let sapinVise = null;
function surprise(X, Y) {
  const o = sousLeDoigt(X, Y);
  if (!o || !SURPRISES[sorte(o.m.userData.dessin)]) return false;
  if (sorte(o.m.userData.dessin) !== 'sapin') { declencher(o); return true; }
  sapinVise = { o, t: performance.now() };
  return false;
}
addEventListener('pointerup', () => {
  if (sapinVise && performance.now() - sapinVise.t < 260) declencher(sapinVise.o);
  sapinVise = null;
});

// La vraie fonction toucher() : un bébé touché (au doigt ou à la souris)
// saute et dit son prénom. On cherche le bébé le plus proche du point
// touché, à l'écran, dans un rayon qui dépend du zoom.
toucher = (X, Y) => {
  const p = new THREE.Vector3();
  let m = null, dm = innerHeight / 2 / (Math.tan(17 * Math.PI / 180) * dist) * .5 + 6;
  for (const b of bebes) if (b.la && b.t >= 1) {
    p.copy(b.g.position);
    p.y += .45;
    p.project(cam);  // position 3D vers position à l'écran (de -1 à 1)
    const d = Math.hypot((p.x + 1) / 2 * innerWidth - X, (1 - p.y) / 2 * innerHeight - Y);
    if (d < dm) { dm = d; m = b; }
  }
  if (!m) return surprise(X, Y);
  m.hop = 1;
  reveil = temps + 1;
  piou(2);
  bravo(prenomDuBebe(m.i) || 'Sans prénom, pour l’instant');
  return true;
};

// La neige qui tombe (190 petits disques, aucun si on limite les
// animations) et les confettis de papier (170, recyclés en boucle).
// Les deux sont « instanciés » : un seul objet pour tous, bien plus rapide.
const disque = new THREE.CircleGeometry(.05, 6), nNeige = moinsDeMouvement ? 0 : 190;
const neige = new THREE.InstancedMesh(disque, new THREE.MeshBasicMaterial({ color: '#ffffff' }), Math.max(1, nNeige)), fl = [];
neige.frustumCulled = false;
neige.count = nNeige;
S.add(neige);
for (let i = 0; i < nNeige; i++) fl.push({ x: Math.random() * 40 - 20, y: Math.random() * 17 - 5, z: Math.random() * 8 - 5, s: .5 + Math.random() * 1.1, p: Math.random() * 9 });

const nC = 170, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.15, .11), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), nC), cf = [];
conf.frustumCulled = false;
S.add(conf);
for (let i = 0; i < nC; i++) { cf.push({ v: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, r: 0 }); conf.setColorAt(i, new THREE.Color('#fff')); }
let ic = 0;  // le prochain confetti à réutiliser
const col = new THREE.Color();

// Lance n confettis depuis (x, y, z), aux couleurs cs, avec une force f.
// v : la vie du confetti (de 1 à 0), a b c : sa vitesse, r : sa rotation.
function jeter(x, y, z, n, cs, f) {
  reveil = temps + 2.5;  // garder l'animation fluide le temps de la fête
  for (let i = 0; i < n; i++) {
    const c = cf[ic];
    Object.assign(c, { v: 1, x, y, z, a: (Math.random() - .5) * f, b: Math.random() * f * .9 + 1, c: (Math.random() - .4) * f * .4, r: Math.random() * 6 });
    conf.setColorAt(ic, col.set(cs[i % cs.length]));
    ic = (ic + 1) % nC;
  }
  conf.instanceColor.needsUpdate = true;
}
const CS = ['#E5446D', '#FBEE86', '#6EC1E4', '#2AA198', '#F5AE82'];  // les couleurs des chapitres

// La vraie fonction fete() : confettis et sursaut du panneau de l'étape i
fete = i => {
  const x = xEtape(i);
  jeter(x + .5, sol(x) + 3, .6, 70, CS, 7);
  haltes[i].v += 7;
  haltes[i].saute = 1;
};

// ---------- 8. Boucle (ce qui se passe à chaque image) ----------
//
// L'état de la chouette :
//   x, y     sa position                 v, vy   sa vitesse (avant, verticale)
//   air      est-elle en l'air ?          rot     son inclinaison
//   salto    l'angle qui reste à tourner pendant un salto (0 : pas de salto)
//   vrille   un salto a été lancé pendant ce saut
// Et la caméra :
//   cx, cy   le point qu'elle suit (en retard sur la chouette, pour la douceur)
//   dx, dy   son décalage                 dist    sa distance
// Et le temps :
//   t0       l'instant de l'image précédente    temps   le temps de jeu écoulé
//   cran     l'image de l'animation « papier » en cours (7 par seconde)
//   clin     compte à rebours du clin d'œil de la maman
let x = borne(etat.x, 3, X_ARRIVEE + 1.5), y = sol(x), v = 0, vy = 0, air = false, rot = 0, salto = 0, cx = x, cy = y, dx = 0, dy = 0, dist = 18, t0 = 0, temps = 0, cran = 0, clin = 2, vrille = 0;

// La vraie fonction aller() : téléporte la chouette juste avant l'étape i
// (-1 : au départ, et on oublie les étapes visitées), dans un nuage de neige.
aller = i => {
  lieuActuel = -1;
  x = i < 0 ? 5 : xEtape(i) - .9;
  y = sol(x);
  v = vy = 0;
  fermer();
  derniereFermee = -1;
  cx = x; cy = y;
  avanceSeule = false;
  molette = 0;
  bloque = true;
  if (i < 0) etat.vu = {};
  jeter(x, y + 1, .4, 24, ['#fff', '#BFE3F3'], 5);
};

// Adapter l'image à la taille de la fenêtre
function taille() {
  const w = innerWidth, h = innerHeight;
  GL.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
addEventListener('resize', taille);
taille();

// Fin d'un tour : on ramène discrètement tout le monde au début de la
// piste (un tour en arrière, un tour plus haut). Grâce aux jumeaux, rien
// ne saute à l'écran. Puis on remet à zéro ce qui doit l'être.
function boucler() {
  x -= LONGUEUR_TOUR; y -= DENIVELE_TOUR;
  for (const p of trace) { p[0] -= LONGUEUR_TOUR; p[1] -= DENIVELE_TOUR; }
  cx -= LONGUEUR_TOUR; cy -= DENIVELE_TOUR;
  for (const f of fl) f.x -= LONGUEUR_TOUR;
  for (const c of cf) { c.x -= LONGUEUR_TOUR; c.y -= DENIVELE_TOUR; }

  // Les pièces reprennent la pose de leur jumeau ; les autres se recouchent
  for (const p of pieces) {
    if (p.jumeau) { p.a = p.jumeau.a; p.v = p.jumeau.v; p.jumeau.a = -1.62; p.jumeau.v = 0; }
    else if (p.x < LONGUEUR_TOUR - 24 && !p.fige) { p.a = -1.62; p.v = 0; }
    if (p.pub) p.ko = 0;  // les pubs se relèvent (elles reviennent toujours...)
  }
  // Les flocons réapparaissent
  for (const f of flocons) if (f.x < LONGUEUR_TOUR - 24) f.pris = f.jumeau ? f.jumeau.pris : 0;
  for (const f of flocons) if (f.x > LONGUEUR_TOUR - 24) f.pris = 0;

  nouveauTour();
}

// « Refaire un tour », depuis le chalet : on repart du début
refaireTour = () => { aller(-1); nouveauTour(); bloque = false; };

function nouveauTour() {
  // Nouveau tour : les saltos récompensés et les arrêts repartent à zéro,
  // sauf aux étapes bouclées (et à la ville des géants), où on ne s'arrête plus.
  etat.sal = 0;
  etat.tour = (etat.tour || 1) + 1;
  const geantsVus = etat.vu[HALTE_GEANTS];
  etat.vu = { [HALTE_GEANTS]: geantsVus };
  let restantes = 0;
  for (let i = 0; i < NB_ETAPES; i++) if (etapeBouclee(i)) etat.vu[i] = 1; else if (i < NB_PRINCIPALES) { restantes++; delete etat.o['p' + i]; }
  lieuActuel = 0;
  bravo(restantes ? `Tour ${etat.tour} ! Je t’arrête là où il reste à faire.` : `Tour ${etat.tour}, tout est fait : profite !`);
  [392, 494, 587, 784].forEach((f, i) => blip(f, .2, i * .1));
  sauvegarder();
}

// Le tas de neige du départ : on ne peut partir à gauche (et faire le
// tour à l'envers) qu'après avoir atteint l'étape 7 une première fois.
// MUR : la position du tas, qu'on ne peut pas dépasser.
const VERROU = 6, tas = plan('tas', 1), MUR = 2.4;
tas.position.set(-.75, sol(-.75) - .12, .12);
S.add(tas);
let cogne = 0;  // pour ne pas répéter le message à chaque choc
// Une partie déjà avancée (d'avant l'arrivée du tas) est libérée d'office
if (etat.libre === undefined && ((etat.tour || 1) > 1 || x > xEtape(VERROU) - 3 || etat.vu[VERROU] || ETAPES.some((_, i) => i >= VERROU && etapeBouclee(i)))) etat.libre = 1;
function deneiger() { etat.libre = 1; sauvegarder(); }  // en silence : le joueur est loin du tas

// Marche arrière au début de la piste : l'inverse de boucler()
function reculer() {
  x += LONGUEUR_TOUR; y += DENIVELE_TOUR;
  for (const p of trace) { p[0] += LONGUEUR_TOUR; p[1] += DENIVELE_TOUR; }
  cx += LONGUEUR_TOUR; cy += DENIVELE_TOUR;
  for (const f of fl) f.x += LONGUEUR_TOUR;
  for (const c of cf) { c.x += LONGUEUR_TOUR; c.y += DENIVELE_TOUR; }
  // Les pièces de la fin de piste se dressent d'emblée (on arrive au milieu d'elles)
  for (const p of pieces) if (p.jumeau) { p.jumeau.a = p.a; p.jumeau.v = p.v; }
    else if (p.x > LONGUEUR_TOUR - 60 && p.x < LONGUEUR_TOUR - 24 && !p.fige && !p.ko) { p.a = 0; p.v = 0; }
  for (const f of flocons) if (f.jumeau) f.jumeau.pris = f.pris;
  etat.tour = Math.max(1, (etat.tour || 1) - 1);
  lieuActuel = lieu(x);
  sauvegarder();
}

// Une étape laissée derrière soi sans y toucher, et la famille a faim.
// Le message ne vient qu'une fois toutes les trois étapes ignorées, et
// seulement s'il y a des bébés. Personne ne meurt, promis.
let passe = Math.floor((x - 3.2 - X_DEPART) / ECART_ETAPES);  // la dernière étape dépassée
let affame = 0;  // à quel bébé c'est le tour d'avoir faim
let occupe = 0;  // jusqu'à quand le bandeau est occupé (pour ne pas l'écraser par le nom du paysage)
function faim() {
  const q = Math.floor((x - 3.2 - X_DEPART) / ECART_ETAPES);
  if (q === passe) return;
  const enAvancant = q === passe + 1 && v > 0;
  passe = q;
  if (!enAvancant || q < 0 || q >= NB_PRINCIPALES || etapeBouclee(q)) return;
  if (++sautees % 3) return;
  const nes = bebesNes();
  if (!nes.length) return;
  const i = nes[affame++ % nes.length], b = bebes.find(b => b.i === i), nom = prenomDuBebe(i);
  bravo(`Attention, ${nom||'ton bébé'} va mourir de faim si tu ne remplis pas les étapes !`, 4200);
  occupe = temps + 3.8;
  if (b) b.hop = 1;
  [988, 784, 587].forEach((f, k) => blip(f, .16, k * .15));
}

// Un petit pas de physique (dt : au plus 1/90 de seconde)
function pas(dt) {
  // 1. La direction voulue : les touches, sinon la molette, sinon l'avance automatique
  let ac = 0;
  const dir = (touches.d - touches.g) || (Math.abs(molette) > .3 ? Math.sign(molette) : 0) || (avanceSeule ? 1 : 0);
  if (partieLancee && !bloque) ac = dir * (air ? 7 : enLuge ? 18 : 15) * (elan > 0 ? 1.8 : 1);  // la luge accélère mieux
  molette *= Math.pow(.05, dt);  // l'élan de la molette s'éteint vite

  // 2. La pente pousse dans les descentes (sauf à l'arrêt complet : on ne glisse pas tout seul)
  if (!air) ac += -pente(x) * 5 * (Math.abs(v) > .4 || dir ? 1 : 0);

  // 3. La vitesse : accélération, frottement (fort quand on lâche tout), limites
  v += ac * dt;
  v *= Math.pow(dir && !bloque ? .42 : .045, dt);
  if (air && !dir) v *= 1;  // (en l'air, pas de frottement de plus)
  v = borne(v, -7.5, (enLuge ? 14 : 10.5) * (elan > 0 ? 1.45 : 1));
  elan -= dt;
  if (recharge > 0 && (recharge -= dt) <= 0) $('bT').disabled = false;
  if (Math.abs(v) < .05 && !dir) v = 0;

  // 4. Arrêt à chaque nouvelle halte. cible : là où on s'arrête.
  const i = Math.round((x - X_DEPART) / ECART_ETAPES), sx = xEtape(i);
  const id = x > X_GEANTS - 6 && x < X_GEANTS + 3 ? HALTE_GEANTS : i;
  const cible = id === HALTE_GEANTS ? X_GEANTS : i >= 0 && i <= NB_ETAPES ? sx - .9 : 1e9;
  if (partieLancee && i >= 0 && i <= NB_ETAPES && !etat.vu[id] && v > 0 && x < cible + .4) {
    // Une halte pas encore vue : on freine en approchant, on s'arrête, la carte s'ouvre
    const reste = cible - x;
    if (reste < 5) v = Math.min(v, Math.max(.0, reste * 2.4) + .25);
    if (reste < .12) { etat.vu[id] = 1; v = 0; avanceSeule = false; bloque = true; molette = 0; ouvrir(id); sauvegarder(); }
  }
  else if (partieLancee && carteOuverte < 90) {
    // Une halte déjà vue : la carte s'ouvre si on passe lentement devant, et se ferme quand on s'éloigne
    const pres = i >= 0 && i <= NB_ETAPES && Math.abs(x - cible) < 2.4;
    if (pres && derniereFermee !== id && Math.abs(v) < 2 && carteOuverte !== id) ouvrir(id);
    if (!pres && carteOuverte >= 0) {
      const s = carteOuverte;
      fermer();
      // Partie sans rien cocher : la chouette le note comme une promesse
      if (s < NB_PRINCIPALES && !nbGestesFaits(s) && !etat.o['p' + s]) {
        etat.j[s] = 1;
        etat.o['p' + s] = 1;
        pancarte(s);
        if (!bebesNes().length) bravo('Je te vois filer sans rien faire.');
      }
    }
    if (!pres) derniereFermee = -1;
  }
  if (partieLancee && carteOuverte >= 90 && Math.abs(v) > 2) fermer();  // vestiaire, liste ou infos : fermés si on file

  // 5. Avancer, et buter contre le tas de neige tant qu'il est là
  x += v * dt;
  cogne -= dt;
  if (!etat.libre || !etat.secret) {  // vers la gauche, on arriverait au sommet : pas avant d'avoir trouvé la grotte
    if (!etat.libre && Math.abs(x - xEtape(VERROU) + .9) < 1.2) deneiger();
    else if (x < MUR) {
      x = MUR;
      if (v < -1) {  // choc : petit rebond et gerbe de neige
        jeter(x - 1.3, y + .9, .5, 16, ['#fff', '#BFE3F3'], 4);
        blip(130, .1); blip(98, .16, .05);
        v = Math.min(2.2, -v * .45);
      } else v = Math.max(0, v);
      if (cogne <= 0) { cogne = 5; bravo('Trop de neige par ici ! La piste part à droite.'); }
    }
  }
  if (x > LONGUEUR_TOUR + 4) { etat.libre = 1; boucler(); } else if (x < 1.6 && etat.libre && etat.secret) reculer();
  if (partieLancee && !etat.secret && x > X_GROTTE - 1) { decouvrirSecret(); occupe = temps + 3.6; }

  // 6. Sauter. Au sol : un saut, plus haut si on arrive vite sur une bosse.
  // En l'air, assez haut : un salto.
  if (saut > 0) {
    saut -= dt;
    if (partieLancee && !air) { vy = 7.6 + Math.max(0, pente(x) * v) * .6; air = true; y += .02; saut = 0; blip(430, .12); blip(620, .1, .05); }
    else if (partieLancee && air && !salto && y - sol(x) > .55) { salto = 6.2832; vrille = 1; saut = 0; blip(880, .14); }  // 6,2832 = un tour complet (2π)
  }
  if (partieLancee) faim();

  // 7. En l'air : la gravité (la cape freine la chute si on garde Espace
  // appuyé) et l'atterrissage. Un salto réussi (presque fini à l'arrivée)
  // rapporte 1 flocon, trois fois par tour au plus.
  const s = sol(x);
  if (air) {
    vy -= 19 * dt;
    if (touches.s && vy < -1.7 && aGagne('cape')) vy = -1.7;
    y += vy * dt;
    if (y <= s) {
      y = s;
      air = false;
      if (vy < -3) { jeter(x, y + .1, .5, 9, ['#fff', '#BFE3F3'], 3); blip(150, .07); }
      vy = 0;
      if (vrille) {
        if (salto <= 1.2) {
          const gagne = (etat.sal = (etat.sal || 0) + 1) < 4;
          if (gagne) etat.f++;
          $('nF').textContent = soldeFlocons();
          bravo(gagne ? 'Salto ! +1 flocon' : 'Salto !');
          jeter(x, y + 1.2, .5, 26, CS, 6);
          sonSalto();
          if (bebes.some(b => b.la)) setTimeout(() => piou(4), 650);
        } else { blip(196, .16); blip(147, .24, .1); }  // salto raté : « bonk »
        vrille = 0;
        salto = 0;
      }
    }
  }
  else {
    // Au sol : on décolle tout seul si on passe vite le haut d'une bosse
    const vs = pente(x) * v;
    const s2 = sol(x + v * dt * 2);
    if (v > 5 && vs > 1.3 && s2 < s + vs * dt * 2 - .012) { air = true; vy = vs * 1.15; }
    y = s;
  }
  // De la poudreuse derrière soi, à grande vitesse
  if (!air && Math.abs(v) > 5.5 && Math.random() < dt * 16) jeter(x - Math.sign(v) * .8, y + .05, .4, 1, ['#fff'], 2.2);

  // 8. Attraper les flocons, renverser les pubs. Avec le masque anti-pub,
  // les pubs tombent de loin (4,2 m au lieu de 0,72) et ne ralentissent plus.
  for (const f of flocons) if (!f.pris && Math.abs(f.x - x) < .62 && Math.abs(f.y - (y + .85)) < .95) {
    f.pris = 1;
    etat.f++;
    $('nF').textContent = soldeFlocons();
    jeter(f.x, f.y, .4, 7, ['#fff', '#F7C3D0'], 3);
    blip(880 + Math.random() * 200, .09);
    sauvegarder();
  }
  for (const p of pubs) if (!p.ko && p.a > -.7 && Math.abs(p.x - x) < (aGagne('masque') ? 4.2 : .72) && y < p.g.position.y + (aGagne('masque') ? 9 : 1.25)) {
    p.ko = 1;
    p.v = -9;
    etat.p++;
    $('nP').textContent = etat.p;
    if (!aGagne('masque')) v *= .72;
    jeter(p.x, p.g.position.y + 1, .5, 16, CS, 5);
    blip(240, .1); blip(180, .14, .08);
    sauvegarder();
  }

  // 9. Nouveau paysage : son nom s'affiche, et sa musique commence
  const lx = lieu(x);
  if (partieLancee && lx !== lieuActuel) {
    if (lieuActuel >= 0 && temps > occupe) bravo(LIEUX[lx]);
    lieuActuel = lx;
    jouerAir(lx);
  }
  const ici = id === HALTE_GEANTS ? 3.5 : i;  // 3,5 : en ville, entre la 4e et la 5e étape
  if (ici !== etapeIci) { etapeIci = ici; if (partieLancee) majPiste(); }
}

// La qualité qui s'adapte à la machine
let reveil = 0;     // jusqu'à quand garder 60 images par seconde (après une fête, par exemple)
let pair = 0;       // compteur d'images, pour ne recalculer les ombres qu'une fois sur deux
let fige = false;   // la qualité est décidée : on ne mesure plus
let mes = { t: 0, n: 0 };  // la mesure en cours : temps total et nombre d'images
let depart = null;  // la qualité et la durée d'image avant d'alléger

// Applique le niveau de qualité n : moins de pixels, des ombres plus
// grossières (niveau 2), puis plus d'ombres du tout (niveau 3).
function regler3D(n) {
  niveau = n;
  GL.setPixelRatio(densite());
  const t = n > 1 ? 1024 : 2048;
  if (sun.shadow.mapSize.x !== t) {
    sun.shadow.mapSize.set(t, t);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  sun.castShadow = n < 3;
  taille();
  try { localStorage.setItem(CLE_QUALITE, n); } catch (e) {}
}

// Machine modeste : on allège par paliers jusqu'à retrouver de la fluidité
// (une image en moins de 22,5 ms, soit environ 45 images par seconde).
// Si rien n'y fait (écran à 30 Hz, mode économie d'énergie), c'est que la
// machine n'y est pour rien : on rend la belle image.
function mesurer(ms) {
  if (fige || ms > 250) return;  // une image de plus de 250 ms : un onglet en pause, pas une mesure
  mes.t += ms;
  if (++mes.n < 8 || mes.t < 1200) return;  // mesurer au moins 8 images et 1,2 seconde
  const m = mes.t / mes.n;
  mes = { t: 0, n: -6 };  // on ignore les 6 images suivantes, le temps que le changement prenne effet
  if (m < 22.5) { depart = null; return; }
  if (niveau < 3) {
    if (!depart) depart = { n: niveau, m };
    // Sauter les niveaux qui ne changeraient rien sur cet écran
    let k = niveau + 1;
    while (k < 2 && Math.min(devicePixelRatio || 1, FINESSE[k]) === Math.min(devicePixelRatio || 1, FINESSE[niveau])) k++;
    return regler3D(k);
  }
  fige = true;
  if (depart && m > depart.m * .88) regler3D(depart.n);  // pas mieux qu'au départ : on revient en arrière
}
if (niveau) regler3D(niveau);

// Appelée par le navigateur avant chaque rafraîchissement de l'écran
function image(ms) {
  requestAnimationFrame(image);
  // À l'arrêt, 30 images par seconde suffisent : la batterie dit merci
  const repos = Math.abs(v) < .05 && !air && !salto && Math.abs(vire) === 1 && temps > reveil;
  if (repos && ms - t0 < 30) return;
  const brut = ms - t0;
  t0 = ms;
  if (!repos && partieLancee && mes.n < 0) { mes.n++; mes.t = 0; }
  else if (!repos && partieLancee) mesurer(brut);
  avancer(Math.min(.05, brut / 1000 || 0));  // jamais plus de 50 ms d'un coup, même après une pause
}

const outil = new THREE.Object3D();  // un objet de travail pour calculer la position des instances

// Fait avancer le monde de dt secondes, puis dessine l'image.
// muet : calculer sans dessiner (utile aux tests).
function avancer(dt, muet) {
  temps += dt;
  for (let r = dt; r > 1e-5; r -= 1 / 90) pas(Math.min(r, 1 / 90));  // la physique par petits pas, pour rester précise
  etat.x = x;

  // Le papier est animé image par image, comme un petit film : 7 images
  // par seconde, pas plus. « change » dit si on passe à l'image suivante.
  const c8 = moinsDeMouvement ? 0 : Math.floor(temps * 7);
  const change = c8 !== cran;
  cran = c8;

  // Les pièces sur charnière : un ressort les relève quand on approche
  // (angle 0 : debout ; -1,62 : couchée). Trop loin, elles sont cachées.
  for (const p of pieces) {
    const d = p.x - cx;
    if (d < -28 || d > 30) { p.g.visible = false; continue; }
    p.g.visible = true;
    if (p.fige) continue;
    const but = p.ko ? -1.56 : (d < p.seuil ? 0 : -1.62);
    if (moinsDeMouvement) p.a = but;
    else {
      p.v += ((but - p.a) * p.raide - p.v * 7.5) * dt;  // un ressort amorti
      p.a += p.v * dt;
      if (p.a < -1.62) { p.a = -1.62; p.v *= -.25; }    // petit rebond sur le sol
    }
    p.g.rotation.x = p.a;
    p.m.visible = p.a > -1.55 || p.ko;
    if (change) { p.b = Math.sin(c8 * 1.7 + p.ph * 5) * .011; p.m.rotation.z = p.b; }  // léger tremblé de papier
  }
  for (let i = animations.length - 1; i >= 0; i--) if (!animations[i](dt)) animations.splice(i, 1);
  for (const m of ciel) {
    m.m.visible = Math.abs(m.x - cx) < 28;
    if (change && !(m.surprise && m.surprise.bond)) m.m.position.y = m.y + Math.sin(c8 * .13 + m.ph) * .12;
  }
  // Les télécabines avancent sur leur câble, et tournent en boucle autour de la caméra
  for (const k of cabines) {
    if (!moinsDeMouvement) k.x = (k.x + dt * .7) % LONGUEUR_TOUR;
    const X = cx + ((k.x - cx + LONGUEUR_TOUR * 1.5) % LONGUEUR_TOUR + LONGUEUR_TOUR) % LONGUEUR_TOUR - LONGUEUR_TOUR / 2;
    k.elan = Math.max(0, (k.elan || 0) - dt * .06);  // l'élan donné par les clics s'éteint
    const h = k.m.userData.h, a = moinsDeMouvement ? k.elan * .3 : Math.sin(temps * 1.1 + k.ph) * .03 + Math.sin(temps * 5) * k.elan;
    let baisse = 0, penche = a;
    if (k.chute) {
      // Décrochée : elle tombe, s'écrase dans la neige, puis revient toute neuve au bout de 12 secondes
      const c = k.chute, fond = hauteurCable(X) - h + .1 - sol(X) + .25;
      c.t += dt;
      reveil = temps + .5;
      if (!c.sol) {
        c.v += 14 * dt;
        c.y += c.v * dt;
        if (c.y >= fond) {
          c.y = fond; c.sol = true;
          fracas(.7, 900, 0, .8); blip(98, .3); blip(73, .4, .06);
          jeter(X, sol(X) + .4, -3.2, 34, ['#fff', '#EAF6F8', '#BFE3F3'], 6);
          bravo('Il n’y avait personne dedans. Promis.', 2600);
          occupe = temps + 2.6;
        }
      }
      baisse = c.y;
      penche = c.sol ? .3 : a + c.y * .06;
      if (c.sol && !moinsDeMouvement) k.x -= dt * .7;  // au sol, elle n'avance plus
      if (c.t > 12) { k.chute = null; k.clics = k.elan = 0; }
    }
    k.m.position.set(X + Math.sin(penche) * h, hauteurCable(X) - h + .1 + (1 - Math.cos(penche)) * h - baisse, -3.5);  // elle pend du câble : on tourne autour du haut
    k.m.rotation.z = penche;
    k.m.visible = Math.abs(X - cx) < 27 && lieu(X) !== 5 && lieu(X) !== 8;  // pas de télécabine dans la grotte
  }
  for (const r of roues) {
    r.m.visible = Math.abs(r.x - cx) < 30;
    if (!moinsDeMouvement) r.m.rotation.z = -temps * .22;
  }
  // Le train : il grandit en sortant de son tunnel et rapetisse en y rentrant
  for (const t of trains) {
    if (!moinsDeMouvement) t.x += dt * 2.1;
    if (t.x > t.b) t.x = t.a;
    const u = borne(Math.min(t.x - t.a, t.b - t.x) / 2, .001, 1);
    t.m.scale.setScalar(u);
    t.m.position.set(t.x, sol(t.x) + .02 + (change ? 0 : .0), -4.85);
    t.m.rotation.z = Math.atan(pente(t.x));
    t.m.visible = Math.abs(t.x - cx) < 28;
  }
  for (const f of flocons) {
    f.m.visible = !f.pris && Math.abs(f.x - cx) < 20;
    if (f.m.visible) {
      f.m.rotation.z = moinsDeMouvement ? 0 : temps * .6 + f.ph;
      f.m.position.y = f.y + (moinsDeMouvement ? 0 : Math.sin(temps * 2 + f.ph) * .08);
    }
  }

  // La chouette : position, inclinaison (la pente, ou le nez en l'air
  // pendant un saut), et le salto qui la fait tourner autour de son centre.
  H.position.set(x, y + .04, .3);
  const s0 = H.userData.s || 1;
  let ang = air ? borne(vy * .045, -.35, .35) * s0 : Math.atan(pente(x));
  if (salto > 0) { salto = Math.max(0, salto - dt * 9.5); }
  rot += (ang - rot) * Math.min(1, dt * 12);
  const tour = rot + (salto ? (6.2832 - salto) * s0 : 0);
  H.rotation.z = tour;
  if (salto) { H.position.x += .85 * Math.sin(tour); H.position.y += .85 * (1 - Math.cos(tour)); }

  // Le corps se penche avec la vitesse et respire un peu ; la cape flotte
  const vit = Math.abs(v) / 9;
  corps.rotation.z = -borne(Math.abs(v) * .022, 0, .2);
  corps.scale.y = 1 + (air ? .05 : -.03 * vit + (moinsDeMouvement ? 0 : Math.sin(temps * 2.2) * .012));
  corps.position.y = enLuge ? .4 : 0;
  cape.rotation.z = lerp(-.12, -.95, air ? 1 : Math.min(1, vit * 1.2)) + (moinsDeMouvement ? 0 : Math.sin(temps * 8) * .06);
  masque.visible = aGagne('masque');

  // Le sens : la chouette se retourne (en s'aplatissant) quand elle change de direction
  const sens = carteOuverte >= 0 ? 1 : v < -.4 ? -1 : v > .4 ? 1 : H.userData.s || 1;
  H.userData.s = sens;
  H.scale.x += (sens - H.scale.x) * Math.min(1, dt * 14);
  if (Math.abs(H.scale.x) < .05) H.scale.x = .05 * sens;

  // L'écharpe flotte au vent, les bâtons poussent quand on avance à vitesse moyenne
  ech.rotation.z = (moinsDeMouvement ? 0 : Math.sin(temps * 9) * (.06 + .12 * vit)) + lerp(1.05, .1, Math.min(1, vit * 1.5));
  const pousse = !air && vit > .15 && vit < .85 ? Math.sin(temps * 7) : 0;
  bA.rotation.z = -.12 - .5 * vit + pousse * .35;
  bB.rotation.z = -.2 - .55 * vit + pousse * .35;

  // Clin d'œil de la maman
  clin -= dt;
  if (clin < 0) clin = 2 + Math.random() * 3;
  dodo.visible = clin < .13;
  hib.visible = !dodo.visible;

  famille(dt);
  tas.visible = !etat.libre || !etat.secret;

  // Les confettis tombent en tournoyant ; ceux qui touchent le sol disparaissent (taille 0)
  const o = outil;
  cf.forEach((c, i) => {
    if (c.v) {
      c.b -= 8 * dt;     // gravité
      c.a *= .985;       // frottement de l'air
      c.x += c.a * dt;
      c.y += Math.max(c.b, -2.2) * dt;
      c.z += c.c * dt;
      c.r += dt * 6;
      if (c.y < sol(c.x) - .02) c.v = 0;
      o.position.set(c.x, c.y, c.z);
      o.rotation.set(c.r, c.r * .7, c.r * .4);
      o.scale.setScalar(1);
    } else o.scale.setScalar(0);
    o.updateMatrix();
    conf.setMatrixAt(i, o.matrix);
  });
  conf.instanceMatrix.needsUpdate = true;

  // La neige tombe, dérive, et remonte en haut quand elle sort de l'écran.
  // Elle tourne en boucle sur 40 m autour de la caméra.
  if (nNeige) {
    o.rotation.set(0, 0, 0);
    fl.forEach((f, i) => {
      f.y -= dt * f.s * .9;
      f.x += dt * (Math.sin(temps + f.p) * .3 - .2);
      if (f.y < -5.5) f.y += 17;
      const px = ((f.x - cx + 20) % 40 + 40) % 40 - 20 + cx;
      o.position.set(px, cy + f.y + 2, f.z);
      o.scale.setScalar(f.s);
      o.updateMatrix();
      neige.setMatrixAt(i, o.matrix);
    });
    neige.instanceMatrix.needsUpdate = true;
  }

  // La caméra. Sur un écran étroit (téléphone, ou fenêtre en hauteur), elle
  // recule pour tout montrer ; quand une carte est ouverte, elle se décale
  // pour laisser voir la chouette à côté de la carte. ppu : pixels par mètre.
  const w = innerWidth, h = innerHeight, haut = w <= 820 || w < h, tan = Math.tan(17 * Math.PI / 180);
  const but = haut ? Math.max(carteOuverte >= 0 || !partieLancee ? 20 : 15, Math.min(31, 9.6 / (2 * tan * w / h))) : 18;
  dist += (but - dist) * Math.min(1, dt * 3);
  const ppu = h / (2 * tan * dist);
  // Sur téléphone, le sol se pose sur le bord de la carte, quelle que soit sa hauteur
  const decalage = boite => borne(.635 - (boite.offsetTop + (boite.firstElementChild?.offsetTop ?? 0)) / h, .1, .5);
  let ox = partieLancee ? (haut ? .35 : luges[1].g.visible ? 1.2 : 2.1) * Math.sin(vire * Math.PI / 2) : (haut ? 0 : -w * .17 / ppu + 0), oy = 0;
  if (carteOuverte >= 0) {
    if (haut) { ox = 1.0; oy = -h * decalage($('carte')) / ppu; }
    else ox = .75 + Math.min(500, w * .46) / 2 / ppu;
  } else if (!partieLancee && haut) oy = -h * decalage($('accueil')) / ppu;
  // La caméra rejoint sa cible en douceur, et regarde un peu devant quand on va vite
  const e = moinsDeMouvement ? 1 : Math.min(1, dt * 3.4);
  dx += (ox + borne(v * .16, -1, 1.3) - dx) * e;
  dy += (oy - dy) * e;
  cx += (x - cx) * Math.min(1, dt * 9);
  cy += (y - cy) * Math.min(1, dt * (air ? 3 : 6));
  const px = cx + dx, py = cy + dy + 2.55;
  cam.position.set(px, py + 1.0, dist);
  cam.lookAt(px + borne(v * .03, -.3, .3), py - .1, 0);

  // Le mur du fond suit la caméra ; sa couleur et celle de la lumière
  // passent d'un paysage à l'autre sur 14 m.
  mur.position.set(px, py, -6.4);
  {
    const q = cx + 2;
    let l = rang(q - 7), m = rang(q + 7), t = 0;
    if (l !== m) t = doux((q - (BORD[l] - 7)) / 14);
    l = paysage(l);
    m = paysage(m);
    teinte.copy(CIEL[l]).lerp(CIEL[m], t);
    mur.material.color.copy(teinte);
    S.background.copy(teinte);
    amb.color.copy(LUM[l]).lerp(LUM[m], t);
  }
  murT.offset.set((px / 4) % 1, (py / 4) % 1);  // les carreaux défilent avec la caméra
  sun.position.set(cx + dx - 8, cy + 13, 17);
  sun.target.position.set(cx + dx, cy + 1.5, -1);
  sun.target.updateMatrixWorld();

  // Le son suit l'image : musique plus douce quand une carte est ouverte ;
  // la glisse monte avec la vitesse (fondu d'entrée court, de sortie plus
  // long), et s'éteint en l'air.
  if (musique) musique.gain.setTargetAtTime(carteOuverte >= 0 ? .5 : .8, audio.currentTime, .4);
  if (glisse) {
    const c = air || vit < .05 ? 0 : Math.min(1.3, vit) * .06;
    glisse.g.setTargetAtTime(c, audio.currentTime, c > glisse.g.value ? .18 : air ? .1 : .4);
    glisse.f.setTargetAtTime(900 + vit * 1700, audio.currentTime, .2);
  }

  // Dessiner. Les ombres ne sont recalculées qu'une image sur deux (et
  // aux 4 premières) : ça ne se voit pas, et ça soulage la carte graphique.
  if (!muet) {
    if (++pair % 2 || pair < 4) GL.shadowMap.needsUpdate = true;
    GL.render(S, cam);
  }
}

// La carte graphique peut « perdre » l'image (pilote qui plante, mise en
// veille) : on sauvegarde et on recharge la page.
$('jeu').addEventListener('webglcontextlost', e => e.preventDefault());
$('jeu').addEventListener('webglcontextrestored', () => { sauvegarder(); location.reload(); });

// Pour les tests : un point de l'écran où l'on touche vraiment le dessin n, ou null
function viser(n) {
  const b = new THREE.Box3(), p = new THREE.Vector3(), L = [];
  S.traverse(m => { if (m.userData.dessin === n && m.visible && Math.abs(b.setFromObject(m).getCenter(p).x - cx) < 9) L.push([m, b.clone()]); });
  for (const [m, { min, max }] of L) for (const u of [.5, .2, .8, .35, .65, .1, .9]) for (const v of [.5, .75, .3]) {
    p.set(lerp(min.x, max.x, u), lerp(min.y, max.y, v), max.z).project(cam);
    const X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight;
    if (X > 5 && X < innerWidth - 5 && Y > 70 && Y < innerHeight - 90 && sousLeDoigt(X, Y)?.m === m) return [X, Y];
  }
  return null;
}

// Une porte d'entrée pour les scripts de test (jeu/e5.py, e7.py...)
window.__jeu = { GL, S, niv: () => [niveau, GL.getPixelRatio(), fige], mesurer, avancer, places, cabines, surprises: () => Object.keys(SURPRISES), sousLeDoigt, declencher, viser, batons: [bA, bB], L: LONGUEUR_TOUR, airs: () => LIEUX.every((_, l) => AIRS[PAR_LIEU[l]] && CIEL[l] && LUM[l]), lieu: x => LIEUX[lieu(x)], X_GEANTS, sol, get x() { return x; }, T: touches, aller, poser: v0 => { x = v0; y = sol(x); cx = x; cy = y; }, v: () => v };

// Fabriquer les découpes : d'abord celles à moins de 36 m de la chouette
// (on attend qu'elles soient prêtes pour lancer le jeu), puis les autres,
// de la plus proche à la plus lointaine, quand le navigateur a un moment libre.
{
  const loin = t => t.xs.length ? Math.min(...t.xs.map(X => Math.abs(X - x))) : 0;
  const vite = file.filter(t => loin(t) < 36), reste = file.filter(t => !vite.includes(t));
  lance = true;
  const pause = () => new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 120 }) : setTimeout(ok, 30));
  Promise.all(vite.map(t => t.faire())).then(async () => {
    // En mode test (#test dans l'adresse), les tests font avancer le temps eux-mêmes
    if (!location.hash.includes('test')) { avancer(.001); requestAnimationFrame(ms => { t0 = ms; image(ms); signalerPret(); }); } else signalerPret();
    while (reste.length) {
      await pause();
      let k = 0;
      for (let i = 1; i < reste.length; i++) if (loin(reste[i]) < loin(reste[k])) k = i;
      await reste.splice(k, 1)[0].faire();
    }
    document.body.dataset.complet = 1;
  });
}
}  // fin de monde()

// Sauvegarde automatique toutes les 4 secondes, et en quittant la page
setInterval(() => { if (!document.hidden) sauvegarder(); }, 4000);

// Jeu ouvert dans deux onglets : celui qui dort reprend la partie de
// l'autre, au lieu de l'écraser. (On garde juste sa position sur la piste.)
addEventListener('storage', e => {
  if (e.key !== CLE_SAUVEGARDE || !e.newValue || !document.hidden) return;
  try {
    const X = etat.x;
    etat = Object.assign(partieVierge(), JSON.parse(e.newValue));
    etat.x = X;
    if (etat.secret) ajouterBonnet();
    if (partieLancee) { fermer(); majPiste(); equiper(); for (let i = 0; i < NB_ETAPES; i++) pancarte(i); }
  } catch (_) {}
});
addEventListener('pagehide', sauvegarder);

// Pour l'aperçu dans Claude : garder la partie quand le code est rechargé à chaud
window.claude?.hot?.snapshot?.(() => ({ etat, joue: partieLancee }));
}
