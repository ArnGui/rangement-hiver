/* =====================================================================
   LE GRAND RANGEMENT D'HIVER : le moteur du jeu
   =====================================================================

   Ce fichier fait tout ce qui bouge : les règles, le monde en 3D,
   le son et l'interface. Il ne contient ni les textes ni les dessins,
   qui viennent de deux autres fichiers chargés juste avant lui :
     - data.js  définit ETAPES (les 13 étapes et leurs gestes) ;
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
const NB_ETAPES = ETAPES.length;  // 13 étapes + le bonus
const ECART_ETAPES = 27;          // distance entre deux arrêts
const X_DEPART = 24;              // position du tout premier arrêt

// Les cinq chapitres : [nom, couleur vive, couleur pâle]
const CHAPITRES = [
  ['Protéger',    '#6EC1E4', '#BFE3F3'],
  ['Nettoyer',    '#FBEE86', '#FDF7C4'],
  ['Ranger',      '#F5AE82', '#FBD9C3'],
  ['Faire durer', '#2AA198', '#A9DBD5'],
  ['En bonus',    '#E5446D', '#F7C3D0'],
];

// À quel chapitre appartient l'étape n° i (en partant de 0) ?
// Étapes 0 à 2 : Protéger, 3 à 5 : Nettoyer, 6 à 9 : Ranger,
// 10 à 12 : Faire durer, au-delà : En bonus.
const chapitreDe = i =>
  i < 3 ? 0 :
  i < 6 ? 1 :
  i < 10 ? 2 :
  i < 13 ? 3 : 4;

// Position x de l'arrêt n° i sur la piste
const xEtape = i => X_DEPART + i * ECART_ETAPES;

const X_ARRIVEE = xEtape(NB_ETAPES);           // le chalet d'arrivée, après la dernière étape
const LONGUEUR_TOUR = X_ARRIVEE + 46;          // longueur d'un tour complet, avant que la piste boucle
const DENIVELE_TOUR = -1.7 * NB_ETAPES - 1.2;  // de combien on descend pendant un tour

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

const CLE_SAUVEGARDE = 'grand-rangement-v1';
let partieLancee = false;  // devient vrai quand on clique sur « Jouer »

// Une partie toute neuve. Signification des champs :
//   x     position sur la piste
//   c     cases cochées, par identifiant de geste ({'0d0': true, ...})
//   f     flocons gagnés            d     flocons dépensés
//   p     pubs renversées
//   vu    étapes déjà visitées
//   j     promesses (« Plus tard, promis »), par étape
//   o     récompenses déjà données, pour ne pas les donner deux fois
//   ski   1 si la personne préfère les skis à la luge
//   a     habits achetés            h     habits portés
//   noms  prénoms des bébés chouettes
//   la    date de la dernière visite
// D'autres champs s'ajoutent en cours de partie : rdv (le rendez-vous
// agenda), lien (le site officiel ouvert), tour, libre, sal, son.
const partieVierge = () => ({
  x: 5, c: {}, f: 0, p: 0, vu: {}, j: {}, o: {},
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

// Au chargement : reprendre la partie sauvegardée, s'il y en a une valide.
// Object.assign garde les champs de partieVierge que l'ancienne
// sauvegarde n'avait pas encore.
try {
  const sauvee = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE) || 'null');
  if (sauvee && sauvee.c) etat = Object.assign(etat, sauvee);
} catch (e) {}

// L'échauffement : un geste de deux minutes (code à 6 chiffres sur le
// téléphone), qui fait éclore l'œuf posé dans la luge dès le départ.
const ECHAUFFEMENT = '0s1_1';

// Les identifiants des gestes se lisent ainsi :
//   '4d1'   étape 4, geste « D'abord » n° 1
//   '4s2'   étape 4, geste « Pour aller plus loin » n° 2

// Combien de gestes « D'abord » sont cochés à l'étape i ?
const nbGestesFaits = i => ETAPES[i].d.filter((_, j) => etat.c[i + 'd' + j]).length;

// Une étape est bouclée quand tous ses gestes « D'abord » sont cochés.
const etapeBouclee = i => nbGestesFaits(i) === ETAPES[i].d.length;

// Combien de gestes « Pour aller plus loin » sont cochés à l'étape i ?
// (L'échauffement est rangé parmi eux, mais il ne compte pas.)
const nbBonusFaits = i => Object.keys(etat.c)
  .filter(k => etat.c[k] && k.startsWith(i + 's') && k !== ECHAUFFEMENT)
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

// garde-robe : bonnets et écharpes changent de couleur, les bâtons changent de dessin
const HABITS={b:{n:'Bonnet',l:[['sapin','Sapin',0,'#2AA198'],['nuit','Nuit',10,'#4A7FC9'],['braise','Braise',10,'#EE7B4F'],['prune','Prune',15,'#8C6FC4'],['reglisse','Réglisse',20,'#5B4356'],['miel','Miel',25,'#F2BC3A']]},
 e:{n:'Écharpe',l:[['baie','Baie',0,'#E5446D'],['menthe','Menthe',10,'#2AA198'],['ciel','Ciel',10,'#4A7FC9'],['soleil','Soleil',15,'#F2BC3A'],['lilas','Lilas',20,'#8C6FC4'],['corbeau','Corbeau',25,'#5B4356']]},
 s:{n:'Bâtons',l:[['','Classiques',0,'baton'],['crayon','Crayons',15,'bat_crayon'],['carotte','Carottes',20,'bat_carotte'],['coeur','Cœurs',25,'bat_coeur'],['sucre','Sucres d’orge',30,'bat_sucre',1],['etoile','Étoiles',40,'bat_etoile',3]]}};
const bouclees=()=>ETAPES.filter((_,i)=>etapeBouclee(i)).length, porte=g=>HABITS[g].l.find(h=>h[0]===etat.h[g])||HABITS[g].l[0];
const teint=(s,b,e)=>s.split('#2AA198').join('@b').split('#E5446D').join('@e').split('@b').join(b).split('@e').join(e);
const tenue=n=>{ const b=porte('b'), e=porte('e'), k=n+'_'+b[0]+'_'+e[0]; if(!ART[k]) ART[k]={...ART[n],s:teint(ART[n].s,b[3],e[3])}; return k };
const des=(n,vb)=>`<svg viewBox="${vb||`0 0 ${ART[n].w} ${ART[n].h}`}" aria-hidden="true">${ART[n].s}</svg>`;
const FLOC='<svg class="floc" viewBox="0 0 24 24" aria-hidden="true" stroke="#D9305F" stroke-width="2.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/></svg>';

// gestes qui comptent double : ils font gagner un équipement
const LOTS={
 '0d0':{n:'la luge',q:'Bitwarden est installé, et au moins un mot de passe est rangé dedans ?',t:'Tu gagnes la luge ! Elle file plus vite que les skis.',a:'luge'},
 '4d1':{n:'le masque anti-pub',q:'uBlock Origin est bien dans Firefox ? Son icône est là, en haut à droite ?',t:'Tu gagnes le masque anti-pub ! Les pubs tombent avant même que tu arrives.',a:'masque'},
 '10d1':{n:'la cape',q:'Kopia a vraiment fini une première sauvegarde ?',t:'Tu gagnes la cape ! Garde Espace appuyé pour planer.',a:'cape'}};
const a=k=>!!etat.c[k]; let equiper=()=>{};
const XG=X_DEPART+3*ECART_ETAPES-11, GEANT=50, LIEUX=['La forêt','Le lac gelé','La ville des géants','Le village bien rangé','Le marché de Noël','La grotte de glace','Les sommets','Le dernier refuge'];

// ---------- relief : une descente avec des bosses ----------
const bosses=[[1,.55],[2,.42],[1,.8],[2,.5],[3,.32],[1,.9],[2,.55],[1,.6],[2,.5],[3,.36],[1,.85],[2,.5],[1,.7],[2,.45],[1,.5]];
function sol(x){
  if(x>LONGUEUR_TOUR-20) return sol(x-LONGUEUR_TOUR)+DENIVELE_TOUR;
  const u=(x-X_DEPART)/ECART_ETAPES, i=Math.floor(u), t=(u-i), a=.21, b=.8, base=j=>-1.7*j;
  if(i<0) return 1.2*doux(borne(1-(x-9)/9,0,1));
  if(i>=NB_ETAPES) return base(NB_ETAPES);
  if(t<a) return base(i); if(t>b) return base(i+1);
  const s=(t-a)/(b-a), [n,h]=bosses[i%bosses.length];
  return lerp(base(i),base(i+1),doux(s))+h*Math.sin(s*Math.PI*2*n-Math.PI/2)*Math.sin(s*Math.PI)+h*Math.sin(s*Math.PI)*.6;
}
const pente=x=>(sol(x+.05)-sol(x-.05))/.1;

const cable0=x=>-1.7*(x-X_DEPART)/ECART_ETAPES+6.4+Math.sin(x*.24)*.12, cable=x=>x>LONGUEUR_TOUR-20?cable0(x-LONGUEUR_TOUR)+DENIVELE_TOUR:x>X_ARRIVEE?lerp(cable0(X_ARRIVEE),cable0(-20)+DENIVELE_TOUR,(x-X_ARRIVEE)/(LONGUEUR_TOUR-20-X_ARRIVEE)):cable0(x);

// ---------- interface ----------
let ouverte=-1, congedie=-1, auto=false;
const cube=(q,n)=>`<svg viewBox="0 0 32 36" aria-hidden="true"><g stroke="#D9305F" stroke-width="2" stroke-linejoin="round"><path d="M16 2l13 7v16l-13 8-13-8V9z" fill="${q}"/><path d="M3 9l13 8 13-8M16 17v16" fill="none"/></g><text x="16" y="13.8" text-anchor="middle" font-family="M,monospace" font-weight="800" font-size="12" fill="#33162B">${n}</text></svg>`;
function majPiste(){
  { const n=$('suiteN'); if(n&&ouverte>=0&&ouverte<NB_ETAPES) n.textContent=nbBonusFaits(ouverte)+' /'+n.textContent.split('/')[1] }
  const fl=s=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${s}"/></svg>`, dep=ici<0||ici>NB_ETAPES;
  $('piste').innerHTML=`<div class="cubes">${ETAPES.map((e,i)=>`<button data-i="${i}" class="${ici===i?'ici':''}" aria-label="Aller à : ${e.t}${etapeBouclee(i)?' (terminée)':''}" title="${e.t}">${cube(etapeBouclee(i)?CHAPITRES[chapitreDe(i)][1]:nbGestesFaits(i)?CHAPITRES[chapitreDe(i)][2]:'#fff',i<13?i+1:'+')}</button>`).join('')}</div>
  <div class="pas"><button data-i="${ici-1}" aria-label="Étape précédente" ${dep||!ici?'disabled':''}>${fl('M15 5l-7 7 7 7')}</button><button data-liste>${dep?'Départ':ici===NB_ETAPES?'Arrivée':ici===13?'Bonus':`Étape ${ici+1} sur 13`} ${fl('M5 15l7-7 7 7')}</button><button data-i="${dep?0:ici+1}" aria-label="Étape suivante" ${ici===NB_ETAPES?'disabled':''}>${fl('M9 5l7 7-7 7')}</button></div>`;
  $('nG').textContent=Object.values(etat.c).filter(Boolean).length; $('nF').textContent=soldeFlocons(); $('nP').textContent=etat.p;
}
let ici=-1;
// sites officiels, vérifiés en décembre 2026
const LIENS={'0d0':['Bitwarden','https://bitwarden.com/download/'],'0d3':['Ente Auth','https://ente.com/auth/'],'1d0':['le mode d’emploi','https://bitwarden.com/help/import-data/'],'2d2':['Filigrane Facile','https://filigrane.beta.gouv.fr/'],'3d1':['Linux Mint','https://www.linuxmint.com/download.php'],'4d0':['Firefox','https://www.firefox.com/fr/'],'4d1':['uBlock Origin','https://addons.mozilla.org/fr/firefox/addon/ublock-origin/'],'8d1':['NAPS2','https://www.naps2.com/'],'9d0':['Proton Mail','https://proton.me/fr/mail'],'10d1':['KopiaUI','https://kopia.io/docs/installation/'],'11d1':['UniGetUI','https://devolutions.net/unigetui/'],'12d0':['OpenMediaVault','https://www.openmediavault.org/download.html'],'12d3':['WireGuard','https://www.wireguard.com/install/']};
const coche=(id,t)=>`<label><input type="checkbox" id="c${id}" data-k="${id}" ${etat.c[id]?'checked':''}><span>${t}</span></label>${LIENS[id]&&!etat.c[id]?`<a class="faire" data-lien="${id}" href="${LIENS[id][1]}" target="_blank" rel="noopener">Le faire maintenant <i>ouvre ${LIENS[id][0]}</i></a>`:''}`;
// gestes courts, pour les rendez-vous
const COURT={'0s1_1':'Mettre un code à 6 chiffres sur le téléphone','0d0':'Installer Bitwarden','0d1':'Choisir la phrase secrète de Bitwarden','0d2':'Changer le mot de passe de mes boîtes mail','0d3':'Installer Ente Auth','0d4':'Activer la double authentification','4d0':'Installer Firefox','4d1':'Ajouter uBlock Origin à Firefox','10d1':'Lancer une première sauvegarde avec KopiaUI'};
const texte=k=>COURT[k]||ETAPES[parseInt(k)].d[+k.split('d')[1]].replace(/<[^>]+>/g,'').split(/ ?[?:,;(]/)[0];
const aFaire=()=>[ECHAUFFEMENT,'0d0','4d0','4d1','0d2','0d3','10d1','2d0','5d2','3d2','6d0',...ETAPES.slice(0,12).flatMap((e,i)=>e.d.map((_,q)=>i+'d'+q))].filter((k,q,T)=>!etat.c[k]&&T.indexOf(k)===q);
function ouvrir(i){
  if(ouverte===i) return; ouverte=i; etat.vu[i]=1; serie=[]; const z=$('carte'); z.hidden=false; z.className='on'; blip(520,.08); blip(780,.1,.07);
  if(i===NB_ETAPES) return arrivee(); if(i===GEANT) return geants();
  const e=ETAPES[i], [nom,,pale]=CHAPITRES[chapitreDe(i)], reste=e.s.reduce((a,s)=>a+s[1].length,0)-(i?0:1);
  z.innerHTML=`<article style="--pc:${pale}" aria-label="${e.t}"><header><small><span>${nom} · ${i<13?`étape ${i+1} sur 13`:'facultatif'}</span><span class="nb">≈ ${DUREES[i]}</span></small><h2>${e.t}</h2><p>${e.p}</p></header>
  <div class="corps">${i?'':`<div class="abord echauf">${des(etat.c[ECHAUFFEMENT]?'bebe2':'oeuf')}<div><h3>Échauffement <i>2 minutes</i></h3>${coche(ECHAUFFEMENT,e.s[1][1][1])}<p id="ech">${etat.c[ECHAUFFEMENT]?'L’œuf a éclos.':'Un œuf attend dans la luge. Ce geste le fait éclore.'}</p></div></div>`}<div class="abord"><h3>D’abord <i>si tu ne fais que ça, c’est déjà bien</i></h3>${e.d.map((t,j)=>coche(i+'d'+j,t)).join('')}</div>
  <p class="note"><strong>Il te faut :</strong> ${e.n}</p>${e.w?`<p class="note">${e.w}</p>`:''}
  <details class="plus" ${etapeBouclee(i)?'open':''}><summary><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg><span><b>Pour aller plus loin</b><i>${e.s.map(s=>s[0]).join(', ')}</i></span><em id="suiteN">${nbBonusFaits(i)} / ${reste}</em></summary>${e.s.map((s,a)=>`<h3>${s[0]}</h3>${s[1].map((t,j)=>i+'s'+a+'_'+j===ECHAUFFEMENT?'':coche(i+'s'+a+'_'+j,t)).join('')}`).join('')}${e.i?`<p class="note">${e.i}</p>`:''}</details></div>
  <div id="hibou" hidden></div><footer><button data-a="fermer">Fermer</button><button class="go" data-a="suite">${i<NB_ETAPES-1?'Halte suivante →':'Vers le chalet →'}</button></footer></article>`;
}
function geants(){
  const l=T=>T.map(([a,b])=>`<li>${a} : ${b.includes('†')?b:`<b>${b}</b>`}</li>`).join('');
  $('carte').innerHTML=`<article style="--pc:#D3D0DD"><header><small><span>La ville des géants</span></small><h2>Quitter les géants</h2><p>Ici, tout est gratuit, et tout te regarde. Tu ne fais que passer.</p></header>
  <div class="corps"><div class="abord"><h3>Tout de suite <i>gros effet, ou très facile</i></h3>${GEANTS.p.map(([t,o,w])=>`<p class="note"><b class="v">${t}</b>, ${o}. ${w}</p>`).join('')}</div><h3>Ensuite</h3><ul>${l(GEANTS.b)}</ul><h3>Quand tu veux</h3><ul>${l(GEANTS.c)}</ul></div>
  <footer><button data-a="fermer">Fermer</button><button class="go" data-a="suite">Traverser la ville →</button></footer></article>`;
}
function arrivee(){
  const g=Object.values(etat.c).filter(Boolean).length, f=ETAPES.filter((_,i)=>etapeBouclee(i)).length, pr=ETAPES.map((_,i)=>i).filter(i=>etat.j[i]&&!etapeBouclee(i)), s=n=>n>1?'s':'';
  $('carte').innerHTML=`<article style="--pc:#FBEE86"><header><small><span>Arrivée</span></small><h2>${g?'Un chocolat chaud':'Un chocolat tiède'}</h2><p>${g?`${f} étape${s(f)} bouclée${s(f)}, ${g} geste${s(g)} fait${s(g)}, ${etat.f} flocon${s(etat.f)} et ${etat.p} pub${s(etat.p)} au tapis.${bebesNes().length?` ${pluriel(bebesNes().length,'bébé')} au chaud.`:''}`:`Zéro geste, ${etat.f} flocon${s(etat.f)}. Belle descente. Et tes mots de passe, on en parle ?`}</p></header>
  <div class="corps"><div id="blocrdv">${blocRdv()}</div>${pr.length?`<h3>Tu m’as fait ${pr.length} promesse${s(pr.length)}</h3><p>Je les ai notées. J’ai une très bonne mémoire, et de grands yeux.</p><p class="prom">${pr.map(i=>`<button data-va="${i}">${ETAPES[i].t}</button>`).join('')}</p>`:''}<h3>Et après : la routine</h3><p>Le grand rangement ne se refait pas. Ces huit gestes, une fois par trimestre, suffisent.</p><ul>${ROUTINE.map(r=>`<li>${r}</li>`).join('')}</ul></div>
  <footer><button data-a="infos">Sources</button><button class="go" data-a="suite">Repartir pour un tour →</button></footer></article>`;
}
function infos(){
  fermer(); ouverte=99; const z=$('carte'); z.hidden=false; z.className='on';
  z.innerHTML=`<article style="--pc:#FBD9C3"><header><small><span>Édition 2026-2027</span></small><h2>À propos du guide</h2><p>Tout a été vérifié en décembre 2026 et vaut pour cette saison. Le guide sera actualisé ensuite.</p></header>
  <div class="corps"><h3>Les outils</h3><p>Ceux <b>en vert</b> sont open source et utilisables gratuitement. Le signe † marque les exceptions : gratuits, mais pas entièrement open source (DuckDuckGo, Qwant, WizTree, TrueNAS).</p>${/claude/.test(location.hostname)||location.protocol==='file:'?'':'<h3>Le guide à imprimer</h3><p><a href="guide/Le-grand-rangement-d-hiver.pdf">En couleur</a> ou <a href="guide/Le-grand-rangement-d-hiver_eco-encre.pdf">en version éco-encre</a>, en PDF.</p>'}<h3>Tes données</h3><p>Tes coches sont enregistrées dans ce navigateur, sur cet appareil. Personne d’autre ne les voit.</p><h3>Sources</h3><ol>${SOURCES.map(s=>`<li>${s}</li>`).join('')}</ol><p>* Étude évaluée par les pairs. Les conseils sans source relèvent de l’usage courant.</p><h3>Merci</h3><p>L’idée du monde en papier vient du <a href="https://github.com/andrewwoan/mr-pandas-psychologically-safe-portfolio" target="_blank" rel="noopener">portfolio de Mr. Panda</a>, d’Andrew Woan. Dessins et code sont originaux, avec Three.js et la police Atkinson Hyperlegible.</p><p class="signe">Jeu fait avec le <svg viewBox="0 0 24 24" role="img" aria-label="cœur"><path d="M12 21C4 15 2 10.500 3.500 7 5 3.500 9.500 3.500 12 7c2.500-3.500 7-3.500 8.500 0C22 10.500 20 15 12 21z" fill="#E5446D" stroke="#B3224F" stroke-width="1.800"/></svg> par Arnaud G. et Claude, évidemment.</p><p><button data-a="zero">Tout décocher et recommencer</button></p></div>
  <footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>`;
}
// vestiaire et famille
function vestiaire(){ const z=$('carte'), neufP=ouverte!==98, haut=neufP?0:z.querySelector('.corps')?.scrollTop||0; if(neufP){ fermer(); ouverte=98; z.hidden=false; z.className='on'; blip(520,.08); blip(660,.1,.07) }
  const img=(g,h)=>g==='s'?des(h[3]):g==='e'?`<svg viewBox="0 0 170 70" aria-hidden="true">${ART.echarpe.s.split('#E5446D').join(h[3])}</svg>`:`<svg class="tete" viewBox="30 -4 160 112" aria-hidden="true">${teint(ART.hibou.s,h[3],porte('e')[3])}</svg>`;
  const rayon=g=>`<h3>${HABITS[g].n}</h3><div class="rayon garde">${HABITS[g].l.map(h=>{ const mis=porte(g)===h, own=!h[2]||etat.a[g+h[0]]; return `<button class="tuile${own||soldeFlocons()>=h[2]&&!(h[4]>bouclees())?'':' cher'}" data-h="${g}:${h[0]}" aria-pressed="${mis}">${img(g,h)}<b>${h[1]}</b><span>${mis?'Porté':own?'À toi':h[4]>bouclees()?`Après ${pluriel(h[4],'étape')}`:FLOC+h[2]}</span></button>` }).join('')}</div>`;
  const P=bebesNes();
  z.innerHTML=`<article class="${neufP?'':'fixe'}" style="--pc:#F7C3D0"><header><small><span>Vestiaire</span><span class="nb bourse">${FLOC}${soldeFlocons()}</span></small><h2>Habiller la chouette</h2><p id="mot" role="status">Les flocons se méritent. Un geste coché en rapporte 5, une étape bouclée ${PRIME_ETAPE}.</p></header>
  <div class="corps">${rayon('b')}${rayon('e')}${rayon('s')}${a('0d0')?`<h3>Glisse</h3><p><button data-a="glisse">${etat.ski?'Prendre la luge':'Prendre les skis'}</button></p>`:''}
  <h3>Ta famille</h3>${P.length?`<div class="rayon">${P.map(i=>`<button class="tuile" data-nom="${i}">${des('bebe'+(i<0?2:i%5))}<b>${echapperHtml(prenomDuBebe(i)||'Sans prénom')}</b><span>${i<0?'Échauffement':i<13?'Étape '+(i+1):'Bonus'}</span></button>`).join('')}</div>`:'<p>Personne pour l’instant. L’échauffement de l’étape 1 prend deux minutes, et un œuf attend.</p>'}</div>
  <footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>`; z.querySelector('.corps').scrollTop=haut }
function choisir(g,id){ const h=HABITS[g].l.find(h=>h[0]===id), k=g+id; let mot;
  if(h[2]&&!etat.a[k]){ if(h[4]>bouclees()){ blip(196,.12); $('mot').textContent=`Ceux-là ne s’achètent pas comme ça : il faut ${pluriel(h[4],'étape')} bouclée${h[4]>1?'s':''}. Tu en as ${bouclees()}.`; return } const m=h[2]-soldeFlocons(); if(m>0){ blip(196,.12); $('mot').textContent=`Il te manque ${pluriel(m,'flocon')}. ${m>10?'Une étape bouclée, et c’est réglé.':m>5?'Deux gestes cochés, et c’est réglé.':'Un geste coché, et c’est réglé.'}`; return }
    etat.a[k]=1; etat.d+=h[2]; mot='Adopté ! Ça lui va bien.'; [784,988,1319].forEach((f,i)=>blip(f,.12,i*.07)) } else blip(660,.08);
  etat.h[g]=id; if(g==='s'&&a('0d0')&&!etat.ski){ etat.ski=1; mot='Elle remet ses skis, pour qu’on voie les bâtons.' }
  equiper(); sauvegarder(); majPiste(); vestiaire(); if(mot) $('mot').textContent=mot; $('carte').querySelector(`[data-h="${g}:${id}"]`)?.focus({preventScroll:true}) }
function liste(){ fermer(); ouverte=97; const z=$('carte'); z.hidden=false; z.className='on';
  z.innerHTML=`<article style="--pc:#BFE3F3"><header><small><span>La piste</span></small><h2>Toutes les étapes</h2></header><div class="corps etapes">${ETAPES.map((e,i)=>`<button data-va="${i}">${cube(etapeBouclee(i)?CHAPITRES[chapitreDe(i)][1]:nbGestesFaits(i)?CHAPITRES[chapitreDe(i)][2]:'#fff',i<13?i+1:'+')}<b>${e.t}</b><span>${etapeBouclee(i)?'Bouclée':nbGestesFaits(i)?`${nbGestesFaits(i)} / ${e.d.length}`:'≈ '+DUREES[i]}</span></button>`).join('')}</div><footer><button class="go" data-a="fermer">Retour à la piste</button></footer></article>` }

// berceau : on choisit le prénom de chaque bébé
const PRENOMS=['Jean-Michel','Noisette','Moufle','Raclette','Ginette','Pompon','Gérard','Cannelle','Tartiflette','Plume','Chaussette','Bernard','Mitaine','Reblochon','Marmotte','Suzette','Flocon','Croûton','Josiane','Biscotte'];
const auHasard=()=>{ const l=PRENOMS.filter(p=>!Object.values(etat.noms).includes(p)); return l[Math.floor(Math.random()*l.length)]||'Mystère' };
function nommer(i,apres){ const b=$('berceau'); if(b.open) return; const vieux=prenomDuBebe(i), n=bebesNes().length;
  b.innerHTML=`<form method="dialog"><div class="nid">${des('bebe'+(i<0?2:i%5))}</div><h2>${vieux?'On change de prénom\u00a0?':n<2?'Ton premier bébé chouette\u00a0!':'Un petit nouveau\u00a0!'}</h2><label for="prenom">Comment tu l’appelles ?</label><div class="ligne"><input id="prenom" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${echapperHtml(vieux||auHasard())}"><button type="button" id="de">Un autre</button></div><div class="ligne fin"><button type="button" id="tard">${vieux?'Annuler':'Plus tard'}</button><button class="go" value="ok">C’est son prénom</button></div></form>`;
  const c=$('prenom'), fin=()=>{ b.close(); b.innerHTML=''; T.g=T.d=T.s=0; if(ouverte===98) vestiaire(); $('jeu').focus({preventScroll:true}) };
  $('de').onclick=()=>{ c.value=auHasard(); blip(880+Math.random()*300,.07); const s=b.querySelector('.nid svg'); s.style.animation='none'; void s.getBoundingClientRect(); s.style.animation='' };
  $('tard').onclick=fin; b.oncancel=e=>{ e.preventDefault(); fin() };
  b.querySelector('form').onsubmit=e=>{ e.preventDefault(); const v=c.value.trim(); if(v) etat.noms[i]=v; sauvegarder(); fin(); if(v){ bravo(vieux?`Va pour ${v} !`:`Bienvenue, ${v} !`); [1568,2093,1760,2349].forEach((f,q)=>blip(f,.07,q*.08)) } };
  T.g=T.d=T.s=0; if(!b.showModal){ const v=(prompt('Comment tu l’appelles ?',c.value)||'').trim().slice(0,14); b.innerHTML=''; if(v){ etat.noms[i]=v; sauvegarder() } return }
  b.showModal(); if(matchMedia('(pointer:fine)').matches) c.select(); else b.querySelector('.go').focus(); [1175,1568,1976].forEach((f,q)=>blip(f,.1,q*.09)) }
let question=null, serie=[], sautees=0;   // sautees : étapes dépassées sans y toucher
const tete=(ko)=>`<svg viewBox="0 0 220 232" aria-hidden="true">${ART[tenue(ko?'dodo':'hibou')].s}</svg>`;
function demander(t,oui,non,siOui,siNon){ const h=$('hibou'); if(!h){ siOui(); return } question={siNon}; h.hidden=false; h.nextElementSibling.hidden=true;
  h.innerHTML=`${tete()}<div role="alertdialog" aria-label="La chouette te demande"><p>${t}</p><button class="go" data-r="1">${oui}</button> <button data-r="0">${non}</button></div>`;
  h.onclick=e=>{ const b=e.target.closest('[data-r]'); if(!b) return; question=null; h.hidden=true; h.nextElementSibling.hidden=false; +b.dataset.r?siOui():siNon() }; h.querySelector('button').focus({preventScroll:true}); blip(300,.12); blip(240,.16,.12); }
function dire(t){ const h=$('hibou'); if(!h) return; h.hidden=false; h.innerHTML=`${tete()}<div role="status"><p>${t}</p></div>`; h.onclick=null }
function decocher(ks,i){ for(const k of ks){ delete etat.c[k]; if(etat.o['g'+k]){ delete etat.o['g'+k]; etat.f=Math.max(0,etat.f-floconsDuGeste(k)) } const e=$('c'+k); if(e) e.checked=false } sauvegarder(); majPiste(); pancarte(i); equiper() }
function fermer(){ if(ouverte<0) return; if(question){ const q=question; question=null; q.siNon(1) } congedie=ouverte; ouverte=-1; const z=$('carte'); z.hidden=true; z.className=''; $('jeu').focus({preventScroll:true}); }
let tb; function bravo(t,duree=2200){ const b=$('bravo'); b.hidden=true; b.textContent=t.replace(/ ([!?:;])/g,'\u00a0$1').replace(/(\+\d+) /,'$1\u00a0'); void b.offsetWidth; b.hidden=false; clearTimeout(tb); tb=setTimeout(()=>b.hidden=true,duree); }
$('carte').addEventListener('change',ev=>{ const k=ev.target.dataset.k; if(!k) return; const i=parseInt(k), h=$('hibou'); if(h&&!question) h.hidden=true;
  if(question){ ev.target.checked=!ev.target.checked; return }
  if(!ev.target.checked){ blip(330,.09); if(k===ECHAUFFEMENT){ ev.target.closest('.echauf').firstElementChild.outerHTML=des('oeuf'); $('ech').textContent='Le bébé est retourné dans son œuf.' } return decocher([k],i) }
  etat.c[k]=1; blip(660,.09); const t=performance.now(); serie=serie.filter(s=>t-s.t<6000); serie.push({k,t});
  const fin=()=>{ let g=0; if(etat.c[k]&&!etat.o['g'+k]){ etat.o['g'+k]=1; etat.f+=g=floconsDuGeste(k) } if(etat.lien&&etat.lien.k===k) delete etat.lien; const lk=ev.target.closest('label').nextElementSibling; if(lk&&lk.matches('.faire')) lk.remove();
    if(etat.rdv&&etat.rdv.k===k){ delete etat.rdv; bravo('Rendez-vous tenu ! +'+(g||5)+' flocons') } else if(g) bravo(`+${g} flocons`,1300); sauvegarder(); majPiste(); pancarte(i); equiper() };
  if(k===ECHAUFFEMENT){ fin(); const im=ev.target.closest('.echauf'); im.firstElementChild.outerHTML=des('bebe2'); $('ech').textContent='L’œuf a éclos.'; etat.o.ech=1; sauvegarder(); bravo('L’œuf a éclos ! +5 flocons'); [523,784,1047].forEach((f,q)=>blip(f,.14,q*.08)); if(!prenomDuBebe(-1)) setTimeout(()=>etat.c[ECHAUFFEMENT]&&nommer(-1),1700); return }
  const boucle=()=>{ if(!etapeBouclee(i)||etat.o['e'+i]) return fin(); demander(`Avant de boucler l’étape, regarde-moi dans les yeux. ${CHOUETTE[i][1]}`,'Oui, juré','Euh… non',()=>{ etat.o['e'+i]=1; delete etat.j[i]; const prime=!etat.o['f'+i]; if(prime){ etat.o['f'+i]=1; etat.f+=PRIME_ETAPE } fin(); sautees=0; bravo((i<13?`Étape ${i+1} bouclée !`:'Bonus bouclé !')+(prime?` +${PRIME_ETAPE} flocons`:'')); if(!prenomDuBebe(i)) setTimeout(()=>etapeBouclee(i)&&nommer(i),2300); [523,659,784,1047].forEach((f,q)=>blip(f,.16,q*.09)); fete(i) },m=>{ decocher([k],i); if(!m) dire('Merci de ta franchise. La case t’attend, et moi aussi.') }) };
  const lot=LOTS[k];
  if(lot&&!etat.o[k]) return demander(lot.q,'Oui, promis','Pas encore',()=>{ etat.o[k]=1; serie=[]; fin(); bravo(lot.t); [392,523,659,784].forEach((f,q)=>blip(f,.18,q*.1)); fete(i); boucle() },m=>{ decocher([k],i); if(!m) dire(`Fais-le, puis reviens : il y a ${lot.n} à gagner.`) });
  if(etapeBouclee(i)&&!etat.o['e'+i]) return boucle();
  if(serie.length>2&&!etat.o['s'+i]){ const ks=serie.map(s=>s.k); return demander('Trois cases en quelques secondes. Soit tu vas très vite, soit tu me racontes des salades.','C’était déjà fait','Bon, j’avoue',()=>{ etat.o['s'+i]=1; fin(); dire('Alors chapeau. Je n’ai rien dit.') },m=>{ serie=[]; decocher(ks,i); if(!m) dire('Personne ne regarde. Sauf moi. On reprend, une case à la fois ?') }) }
  fin(); });
function partir(){ const i=ouverte, go=()=>{ fermer(); auto=true; bloque=false };
  if(i<0||i>=NB_ETAPES||nbGestesFaits(i)||etat.o['p'+i]) return go();
  const fac=i>11; demander(CHOUETTE[i][0],'Je m’y mets',fac?'Je passe':'Plus tard, promis',()=>dire('Voilà. Commence par la première case, elle est souvent la plus utile.'),m=>{ if(!fac){ etat.j[i]=1; etat.o['p'+i]=1; pancarte(i); sauvegarder() } if(m) return; if(!fac&&!(etat.rdv&&etat.rdv.t>Date.now())&&!etat.o.sansdate) return proposer(i?i+'d0':etat.c[ECHAUFFEMENT]?'0d0':ECHAUFFEMENT,go); if(!fac) bravo('Promesse notée.'); go() }) }
// de retour d'un site : « alors, c'est fait ? »
function retourLien(){ const l=etat.lien; if(!l||question||!partieLancee||document.hidden||$('berceau').open) return; const i=parseInt(l.k); if(etat.c[l.k]){ delete etat.lien; return } if(ouverte!==i||Date.now()-l.t<6000) return; delete etat.lien; sauvegarder();
  const oui=()=>{ const e=$('c'+l.k); if(e&&!e.checked) e.click() }; if(LOTS[l.k]&&!etat.o[l.k]) return oui();
  demander(`Te revoilà ! Alors, ${LIENS[l.k][0]}, c’est fait ?`,'Oui, c’est fait','Pas encore',oui,m=>{ if(!m) dire('Pas grave. Le lien est toujours là, et moi aussi.') }) }
document.addEventListener('visibilitychange',()=>setTimeout(retourLien,350));

// ---- un seul geste, un rendez-vous dans l'agenda (fichier .ics fabriqué sur place, rien n'est envoyé)
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'], heure=d=>d.getHours()+' h'+(d.getMinutes()?' '+d.getMinutes():''), quand=t=>{ const d=new Date(t), j0=new Date(); j0.setHours(0,0,0,0); const n=Math.floor((new Date(d).setHours(0,0,0,0)-j0)/864e5+.5); return (n===0?(d.getHours()>17?'ce soir':'aujourd’hui'):n===1?'demain':`${JOURS[d.getDay()]} ${d.getDate()}`)+' à '+heure(d) };
function creneaux(){ const m=Date.now()+36e5, le=(j,h,mn=0)=>{ const d=new Date(); d.setHours(h,mn,0,0); while(d<m||j!==null&&d.getDay()!==j) d.setDate(d.getDate()+1); return +d }; return [...new Set([le(null,20,30),le(6,10),le(0,17)])].sort((a,b)=>a-b) }
const maj1=t=>t[0].toUpperCase()+t.slice(1);
function prendreRdv(k,t,agenda){ etat.rdv={k,t}; etat.j[parseInt(k)]=1; sauvegarder(); if(!agenda) return;
  const z=(n,l=2)=>String(n).padStart(l,'0'), loc=d=>`${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}T${z(d.getHours())}${z(d.getMinutes())}00`, utc=new Date().toISOString().replace(/[-:]|\.\d+/g,''), prop=s=>s.replace(/\\/g,'\\\\').replace(/([,;])/g,'\\$1');
  const plie=s=>{ const E=new TextEncoder(); let o='', l=0; for(const c of s){ const n=E.encode(c).length; if(l+n>72){ o+='\r\n '; l=1 } o+=c; l+=n } return o };
  const site='https://rangement.arnaudguillard.com/', ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Le grand rangement d’hiver//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:${Date.now()}-${k}@rangement.arnaudguillard.com`,`DTSTAMP:${utc}`,`DTSTART:${loc(new Date(t))}`,`DTEND:${loc(new Date(t+18e5))}`,`SUMMARY:${prop('Chouette : '+texte(k))}`,`DESCRIPTION:${prop('Un seul geste, et la famille mange. '+(LIENS[k]?LIENS[k][1]+' puis ':'')+site)}`,`URL:${site}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${prop(texte(k))}`,'TRIGGER:-PT10M','END:VALARM','END:VEVENT','END:VCALENDAR'].map(plie).join('\r\n')+'\r\n';
  const l=document.createElement('a'); l.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})); l.download='rendez-vous-chouette.ics'; document.body.append(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(l.href),20000) }
let ch=null; const tirer=()=>{ const K=aFaire().slice(0,3); return {K,k:K[0],C:creneaux(),t:creneaux()[0]} };
function blocRdv(change){ const r=etat.rdv; if(r&&!etat.c[r.k]&&!change&&r.t>Date.now()) return `<div class="rdv"><h3>Ton rendez-vous</h3><p><b>${texte(r.k)}</b>, ${quand(r.t)}.</p><p class="choix"><button data-rdv="agenda">Remettre dans l’agenda</button><button data-rdv="changer">Changer</button></p></div>`;
  if(!ch||!ch.K.length||ch.K.some(k=>etat.c[k])) ch=tirer(); if(!ch.K.length) return '';
  return `<div class="rdv"><h3>Un seul geste, pas treize</h3><p>Choisis-en un, et dis-moi quand. Le reste attendra.</p><div class="choix col" role="group" aria-label="Quel geste">${ch.K.map(k=>`<button data-rk="${k}" aria-pressed="${k===ch.k}">${texte(k)}</button>`).join('')}</div><div class="choix" role="group" aria-label="Quand">${ch.C.map(t=>`<button data-rt="${t}" aria-pressed="${t===ch.t}">${maj1(quand(t))}</button>`).join('')}</div><button class="go" data-rdv="prendre">Mettre dans mon agenda</button><p class="petit">Télécharge un fichier .ics à ouvrir avec ton agenda. Rien n’est envoyé nulle part.</p></div>` }
function clicRdv(b){ const D=b.dataset; let change=false; if(D.rk) ch.k=D.rk; else if(D.rt) ch.t=+D.rt; else if(D.rdv==='prendre'){ prendreRdv(ch.k,ch.t,1); bravo('C’est noté. Je ne lâche rien.'); [523,659,784].forEach((f,q)=>blip(f,.14,q*.09)); pancarte(parseInt(ch.k)) } else if(D.rdv==='agenda') prendreRdv(etat.rdv.k,etat.rdv.t,1); else change=true;
  if(D.rk||D.rt){ change=true; blip(660,.07) } const z=$('blocrdv'); z.innerHTML=blocRdv(change); if(D.rdv) z.parentNode.scrollTop=0; (D.rk&&z.querySelector(`[data-rk="${D.rk}"]`)||D.rt&&z.querySelector(`[data-rt="${D.rt}"]`)||z.querySelector('button'))?.focus({preventScroll:true}) }
// « plus tard, promis » : la première fois, on demande quand
function proposer(k,suite){ const h=$('hibou'), C=creneaux(), clore=()=>{ question=null; h.hidden=true; h.nextElementSibling.hidden=false }; question={siNon:()=>{}}; h.hidden=false; h.nextElementSibling.hidden=true;
  h.innerHTML=`${tete()}<div role="alertdialog" aria-label="Prendre rendez-vous"><p>Un « plus tard » sans date, c’est un « jamais ». ${texte(k)}, quand ?</p>${C.map(t=>`<button data-q="${t}">${maj1(quand(t))}</button>`).join(' ')} <button data-q="0">Sans date</button></div>`;
  h.onclick=e=>{ const b=e.target.closest('[data-q]'); if(!b) return; const t=+b.dataset.q; clore(); if(t){ prendreRdv(k,t,1); bravo('C’est noté. Le rappel va dans ton agenda.',2600) } else { etat.o.sansdate=1; bravo('Promesse notée. Mal, mais notée.') } suite() }; h.querySelector('button').focus({preventScroll:true}); blip(392,.12) }
let zero=0;
$('carte').addEventListener('click',ev=>{ const li=ev.target.closest('[data-lien]'); if(li){ etat.lien={k:li.dataset.lien,t:Date.now()}; sauvegarder(); return } const rb=ev.target.closest('[data-rk],[data-rt],[data-rdv]'); if(rb) return clicRdv(rb); const w=ev.target.closest('[data-va]'); if(w) return aller(+w.dataset.va); const hb=ev.target.closest('[data-h]'); if(hb) return choisir(...hb.dataset.h.split(':')); const nm=ev.target.closest('[data-nom]'); if(nm) return nommer(+nm.dataset.nom); const b=ev.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a;
  if(a==='fermer') fermer(); if(a==='suite') partir(); if(a==='infos') infos(); if(a==='glisse'){ chausser(); vestiaire() }
  if(a==='zero'){ if(!zero){ zero=1; b.textContent='Sûr ? Appuie encore pour tout effacer'; return; } zero=0; etat=partieVierge(); equiper(); sauvegarder(); majPiste(); fermer(); aller(-1); for(let i=0;i<NB_ETAPES;i++) pancarte(i); } });
$('piste').addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return; if('liste' in b.dataset) return ouverte===97?fermer():liste(); aller(+b.dataset.i) });
$('infos').onclick=()=>ouverte===99?fermer():infos();
$('vest').onclick=()=>ouverte===98?fermer():vestiaire();
const chausser=()=>{ etat.ski=etat.ski?0:1; equiper(); sauvegarder() };
// retour : on reprend là où ça compte, sans relire l'introduction
let direct=-1;
if(Object.values(etat.c).some(Boolean)||Object.keys(etat.vu).length){
  const P=bebesNes(), g=Object.values(etat.c).filter(Boolean).length, j=etat.la?Math.floor((Date.now()-etat.la)/864e5):0, I=[...ETAPES.keys()].slice(0,13), cours=I.find(i=>nbGestesFaits(i)&&!etapeBouclee(i)), promis=I.find(i=>etat.j[i]&&!etapeBouclee(i)); const rv=etat.rdv&&!etat.c[etat.rdv.k]?etat.rdv:null; direct=rv?parseInt(rv.k):etat.lien&&!etat.c[etat.lien.k]?parseInt(etat.lien.k):cours??promis??I.find(i=>!etapeBouclee(i))??-1;
  const noms=P.map(prenomDuBebe).filter(Boolean), qui=noms.length?noms.slice(-2).join(' et '):'', temps=j<1?'':j<2?'Ça faisait un jour.':j<30?`Ça faisait ${j} jours.`:`${j} jours sans nouvelles. J’ai compté.`;
  const attend=P.length?(qui?`${echapperHtml(qui)} ${noms.length>1?'t’attendaient':'t’attendait'} dans la luge.`:`${P.length>1?'Les petits t’attendaient':'Ton bébé t’attendait'} dans la luge.`):'La luge est encore vide, et l’œuf commence à avoir froid.';
  const geste=direct<0?'':rv?texte(rv.k):ETAPES[direct].d.find((_,k)=>!etat.c[direct+'d'+k]);
  const box=$('accueil').firstElementChild; box.classList.add('retour');
  box.innerHTML=`<h1>Te revoilà !</h1><p class="sous">${temps} ${attend}</p>${P.length?`<div class="nichee">${P.map(i=>`<span>${des('bebe'+(i<0?2:i%5))}<b>${echapperHtml(prenomDuBebe(i)||'à nommer')}</b></span>`).join('')}</div>`:''}
  <p>${pluriel(P.length,'bébé')} à bord, ${pluriel(g,'geste')} fait${g>1?'s':''}, ${pluriel(soldeFlocons(),'flocon')} à dépenser.</p>
  ${direct<0?`<div class="reprise"><small>Tout est bouclé</small><h2>Il ne reste que la routine</h2><p>Huit gestes par trimestre, au bout de la piste. Le reste du temps, profite de la neige.</p></div>`:`<div class="reprise" style="--pc:${CHAPITRES[chapitreDe(direct)][2]}"><small>${rv?(rv.t>Date.now()?`Rendez-vous ${quand(rv.t)}`:`On avait rendez-vous ${JOURS[new Date(rv.t).getDay()]}`):cours===direct?'Tu en étais là':promis===direct?'Tu m’avais promis':'La suite'} · étape ${direct+1} sur 13 · ≈ ${DUREES[direct]}</small><h2>${ETAPES[direct].t}</h2><p>${rv?'Le geste choisi':nbGestesFaits(direct)?'Prochain geste':'Premier geste'} : ${geste}</p></div>`}
  <div class="bas">${direct<0?'<button class="go" id="jouer">Chausser les skis</button>':`<button class="go" id="reprendre">Reprendre l’étape ${direct+1}</button><button id="jouer">Juste skier</button>`}</div>
  ${box.querySelector('.pdf').outerHTML}`;
  if(direct>=0) $('reprendre').onclick=()=>{ $('jouer').onclick(); aller(direct); setTimeout(retourLien,1200) } }
$('jouer').onclick=()=>{ partieLancee=true; $('accueil').hidden=true; $('haut').hidden=$('piste').hidden=false; $('pad').className=''; majPiste(); equiper(); regler(etat.son??0,true); $('jeu').focus(); if(!GL){ ouvrir(0) } };
$('pad').className='off';

// ---------- son ----------
let ou=-1; // lieu où se trouve la chouette
let AC=null, son=false, glisse=null, sortie=null, ts;
const fondu=(p,v,s)=>{ const t=AC.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v,t,s) };
function allumer(){ AC=new (window.AudioContext||window.webkitAudioContext)(); sortie=AC.createGain(); sortie.gain.value=0; sortie.connect(AC.destination);
  // glisse des skis : un souffle filtré, dont le volume et la clarté suivent la vitesse
  const n=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate), d=n.getChannelData(0), q=AC.sampleRate*.25; for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; for(let i=0;i<q;i++){ const t=i/q; d[i]=d[i]*Math.sqrt(t)+d[d.length-q+i|0]*Math.sqrt(1-t) }
  const s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=n; s.loop=true; s.loopEnd=3-.25; f.type='bandpass'; f.frequency.value=1400; f.Q.value=.6; g.gain.value=0; s.connect(f).connect(g).connect(sortie); s.start(); glisse={g:g.gain,f:f.frequency}; musique=AC.createGain(); musique.gain.value=.8; musique.connect(sortie) }
// trois réglages : musique et bruitages, bruitages seuls, muet
const NOMS=['Musique','Bruitages','Muet']; let mode=2;
function regler(m,discret){ mode=m; son=m<2; musOk=m===0; clearTimeout(ts); if(son&&!AC) try{ allumer() }catch(e){ son=false }
  if(AC){ if(son){ AC.resume(); fondu(sortie.gain,1,.15); if(!discret) blip(660,.12) } else { fondu(sortie.gain,0,.12); ts=setTimeout(()=>AC.suspend(),700) } if(musOk&&son) jouerAir(ou<0?0:ou); else taireAir() }
  $('son').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${['<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/>','<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M17 8.5a5 5 0 010 7"/>','<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>'][m]}</svg><span>${NOMS[m]}</span>`; $('son').setAttribute('aria-label',`Son : ${NOMS[m]}. Appuyer pour changer`); etat.son=m; sauvegarder() }
$('son').onclick=e=>{ regler((mode+1)%3); if(e.detail) $('jeu').focus({preventScroll:true}) };
document.addEventListener('visibilitychange',()=>{ if(!AC||!son) return; clearTimeout(ts); if(document.hidden){ fondu(sortie.gain,0,.15); ts=setTimeout(()=>AC.suspend(),700) } else { AC.resume(); fondu(sortie.gain,1,.15) } });
function sonSalto(){ [523,659,784,1047,1319].forEach((f,i)=>blip(f,.2,i*.065)); [2093,2637,3136].forEach((f,i)=>blip(f,.32,.36+i*.07)); blip(262,.35,.33); blip(392,.35,.33) }
// musique : boîte à musique jouée en direct, sur des airs de Noël du domaine public
const AIRS={
 vent:{t:176,m:4,n:'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4',a:'C C C C F C G G C C C C F C G C'},
 sapin:{t:104,m:3,n:'C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1 G3:1 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:2',a:'C C G C C C G C'},
 sombre:{t:112,m:4,n:'A3:1 E4:1 E4:1 D4:1 C4:1 B3:1 A3:1 G3:1 A3:1 B3:1 C4:1 D4:1 E4:3 R:1 A3:1 E4:1 E4:1 D4:1 C4:1 B3:1 A3:1 G3:1 A3:1 B3:1 C4:1 D4:1 E4:3 R:1',a:'a a a E a a a E'},
 houx:{t:152,m:4,n:'G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2',a:'C C G C C C G C G C G G C C F C'},
 voeux:{t:138,m:3,n:'C4:1 C4:.5 D4:.5 C4:.5 B3:.5 A3:1 A3:1 A3:1 D4:1 D4:.5 E4:.5 D4:.5 C4:.5 B3:1 G3:1 G3:1 E4:1 E4:.5 F4:.5 E4:.5 D4:.5 C4:1 A3:1 G3:.5 G3:.5 A3:1 D4:1 B3:1 C4:2 G3:1 C4:1 C4:1 C4:1 B3:2 B3:1 C4:1 B3:1 A3:1 G3:2 D4:1 E4:1 D4:1 C4:1 G4:1 G3:1 G3:.5 G3:.5 A3:1 D4:1 B3:1 C4:2 G3:1',a:'C F G G C F G C C G F G C G G C'},
 cloches:{t:170,m:3,n:'C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 E5:1 D5:.5 E5:.5 C5:1 E5:1 D5:.5 E5:.5 C5:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1',a:'a G F E a G F E'},
 nuit:{t:96,m:3,n:'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:3 R:3',a:'C C C C G G C C F F C C F F C C G G C C C G C C'}};
const PAR_LIEU=['vent','sapin','sombre','houx','voeux','cloches','nuit','nuit'], DEMI={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11}, hz=n=>{ const m=/^([A-G]#?)(\d)$/.exec(n); return 440*2**((DEMI[m[1]]+12*(+m[2]+1)-69)/12) };
const ACC={C:['C3','E3','G3'],F:['F2','A3','C4'],G:['G2','B3','D4'],E:['E2','G#3','B3'],a:['A2','C4','E4']};
for(const k in AIRS){ const a=AIRS[k]; let t=0; a.notes=a.n.split(' ').map(x=>{ const [n,d]=x.split(':'), o={n,d:+d,t}; t+=+d; return o }); a.long=t; a.acc=a.a.split(' ') }
let musique=null, air='', aGain=null, prochain=0, tour0=0, musOk=true;
function tinter(f,t,d,v,g){ for(const [k,w,q] of [[1,1,1],[3,.22,.45],[6.1,.05,.2]]){ const o=AC.createOscillator(), e=AC.createGain(); o.type='sine'; o.frequency.value=f*k; e.gain.setValueAtTime(.0001,t); e.gain.exponentialRampToValueAtTime(v*w,t+.006); e.gain.exponentialRampToValueAtTime(.0001,t+d*q); o.connect(e).connect(g); o.start(t); o.stop(t+d*q+.03) } }
function jouerAir(l){ const k=PAR_LIEU[l]; if(!AC||!son||!musOk||k===air) return; const t=AC.currentTime; if(aGain){ const g=aGain; fondu(g.gain,0,.35); setTimeout(()=>g.disconnect(),2600) }
  air=k; aGain=AC.createGain(); aGain.gain.value=0; aGain.connect(musique); fondu(aGain.gain,1,.5); tour0=t+.5; prochain=0 }
function taireAir(){ if(aGain){ const g=aGain; fondu(g.gain,0,.2); setTimeout(()=>g.disconnect(),1500) } aGain=null; air='' }
setInterval(()=>{ if(!AC||!air||!aGain||AC.state!=='running'||document.hidden) return; const a=AIRS[air], b=60/a.t, fin=AC.currentTime+.6; if(tour0+prochain*b<AC.currentTime-1){ tour0=AC.currentTime+.1; prochain=0 }
  // la mélodie sonne deux octaves au-dessus de l'accompagnement ; tout est programmé un peu en avance
  while(tour0+prochain*b<fin){ const p=prochain%a.long, t=tour0+prochain*b; for(const n of a.notes) if(Math.abs(n.t-p)<.01&&n.n!=='R') tinter(hz(n.n)*2,t,Math.max(1.1,n.d*b*1.7),.17,aGain);
    if(p%1===0){ const c=ACC[a.acc[Math.floor(p/a.m)%a.acc.length]], q=p%a.m; if(q===0) tinter(hz(c[0]),t,1.5,.15,aGain); else for(const n of c.slice(1)) tinter(hz(n),t,.7,.045,aGain) }
    prochain+=.25 } },120);
function blip(f,d=.1,t=0){ if(!son||!AC) return; const o=AC.createOscillator(), g=AC.createGain(), q=AC.currentTime+t; o.type='triangle'; o.frequency.setValueAtTime(f,q); g.gain.setValueAtTime(.0001,q); g.gain.exponentialRampToValueAtTime(.12,q+.01); g.gain.exponentialRampToValueAtTime(.0001,q+d); o.connect(g).connect(sortie); o.start(q); o.stop(q+d+.02); }

// ---------- commandes ----------
const T={g:0,d:0,s:0}; let saut=0, bloque=false, molette=0;
const actif=e=>/^(INPUT|BUTTON|SUMMARY|A)$/.test(e.target.tagName);
addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return; const k=e.key.toLowerCase();
  if($('berceau').open) return;
  if(!partieLancee){ if(k==='enter'&&!actif(e)) ($('reprendre')||$('jouer')).click(); return; }
  if(k==='arrowright'||k==='d'){ T.d=1; if(!e.repeat){ bloque=false; auto=false } e.preventDefault(); }
  else if(k==='arrowleft'||k==='q'||k==='a'){ T.g=1; if(!e.repeat){ bloque=false; auto=false } e.preventDefault(); }
  else if((k===' '&&!actif(e))||k==='arrowup'&&!$('carte').contains(e.target)){ if(!e.repeat) saut=.14; T.s=1; e.preventDefault(); }
  else if(k==='l'&&a('0d0')){ chausser(); if(ouverte===98) vestiaire() }
  else if(k==='escape') fermer(); });
addEventListener('keyup',e=>{ const k=e.key.toLowerCase(); if(k===' '||k==='arrowup') T.s=0; if(k==='arrowright'||k==='d') T.d=0; if(k==='arrowleft'||k==='q'||k==='a') T.g=0; });
addEventListener('blur',()=>{T.g=T.d=T.s=0});
$('jeu').addEventListener('wheel',e=>{ if(!partieLancee) return; e.preventDefault(); const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY; molette=borne(molette+d*.012,-9,9); bloque=false; auto=false; },{passive:false});
const tenir=(id,f,g)=>{ const b=$(id); b.addEventListener('pointerdown',e=>{ e.preventDefault(); f(); bloque=false; auto=false; }); for(const n of ['pointerup','pointercancel','pointerleave']) b.addEventListener(n,g); b.addEventListener('contextmenu',e=>e.preventDefault()); };
tenir('bD',()=>T.d=1,()=>T.d=0); tenir('bG',()=>T.g=1,()=>T.g=0); tenir('bS',()=>{ saut=.14; T.s=1 },()=>T.s=0);
let doigt=null;
$('jeu').addEventListener('pointerdown',e=>{ if(!partieLancee||toucher(e.clientX,e.clientY)) return; doigt={y:e.clientY}; e.clientX>innerWidth*.42?T.d=1:T.g=1; bloque=false; auto=false; });
addEventListener('pointermove',e=>{ if(doigt&&doigt.y-e.clientY>44){ saut=.14; doigt.y=e.clientY } });
for(const n of ['pointerup','pointercancel']) addEventListener(n,()=>{ if(doigt){ doigt=null; T.d=T.g=0 } });

// ---------- monde en papier ----------
let GL=null; try{ GL=new THREE.WebGLRenderer({canvas:$('jeu'),antialias:(devicePixelRatio||1)<1.75}); }catch(e){}
let toucher=()=>false, fete=()=>{}, pancarte=()=>{}, aller=i=>{ fermer(); ouvrir(borne(i,0,NB_ETAPES)) };
const pret=()=>{ document.body.dataset.pret=1 };
if(GL) monde(); else { pret(); const p=document.createElement('p'); p.textContent='Ton navigateur ne peut pas afficher la piste en 3D, mais toutes les étapes restent accessibles avec les cubes en bas.'; p.style.cssText='position:fixed;top:70px;left:20px;max-width:340px;z-index:-1'; document.body.append(p); }

function monde(){
// qualité : 0 pleine, puis de plus en plus légère ; jamais plus de 3,7 millions de pixels, même en 4K
const CLQ='grand-rangement-qualite', FINESSE=[2,1.4,1,.75]; let niveau=0; try{ niveau=borne(+localStorage.getItem(CLQ)||0,0,3) }catch(e){}
const densite=()=>Math.min(devicePixelRatio||1,FINESSE[niveau],Math.sqrt(3.7e6/(innerWidth*innerHeight||1)));
GL.setPixelRatio(densite()); GL.shadowMap.autoUpdate=false; GL.shadowMap.enabled=true; GL.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(); S.background=new THREE.Color('#CDEBEA');
const cam=new THREE.PerspectiveCamera(34,1,.1,90);
const amb=new THREE.AmbientLight('#eaf3ff',2.55); S.add(amb);
const sun=new THREE.DirectionalLight('#fff3df',1.35); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-20; sc.right=20; sc.top=16; sc.bottom=-15; sc.near=1; sc.far=60; sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=5; S.add(sun,sun.target);

// papier : grain et lignes de cahier Seyès
const grain=document.createElement('canvas'); grain.width=grain.height=256; { const g=grain.getContext('2d'), d=g.createImageData(256,256); for(let i=0;i<d.data.length;i+=4){ const v=215+Math.random()*40; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=60 } g.putImageData(d,0,0); g.globalAlpha=.10; g.strokeStyle='#7a6a70'; for(let i=0;i<90;i++){ const x=Math.random()*256,y=Math.random()*256,a=Math.random()*6; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*9,y+Math.sin(a)*9); g.stroke() } }
const tex=(c,rep)=>{ const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; if(rep) t.wrapS=t.wrapT=THREE.RepeatWrapping; return t };
function seyes(fond,lig,gros,marge){ const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'); g.fillStyle=fond; g.fillRect(0,0,512,512);
  g.strokeStyle=lig; g.lineWidth=1.4; for(let y=0;y<16;y++){ g.beginPath(); g.moveTo(0,y*32+.5); g.lineTo(512,y*32+.5); g.stroke() }
  g.strokeStyle=gros; g.lineWidth=2.4; for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(0,i*128+1); g.lineTo(512,i*128+1); g.moveTo(i*128+1,0); g.lineTo(i*128+1,512); g.stroke() }
  g.globalCompositeOperation='multiply'; g.fillStyle=g.createPattern(grain,'repeat'); g.fillRect(0,0,512,512); return tex(c,true) }
const mat=(o)=>new THREE.MeshLambertMaterial(o);

// découpes : dessin SVG + liseré blanc + grain
// les dessins proches du joueur passent d'abord, les autres se préparent pendant qu'il skie
const cache={}, file=[], polices=policesPretes.then(()=>Promise.all([document.fonts.load('800 30px M'),document.fonts.load('700 20px N')])).catch(()=>{});
const petit=Math.min(innerWidth,innerHeight)<600, NET=petit?1.5:(devicePixelRatio||1)>1.4?2:1.5, brouillon=[0,1].map(()=>document.createElement('canvas')); let lance=false;
function decoupe(n,mod){ if(cache[n]&&!mod) return cache[n]; const a=ART[n], proche=/^(hibou|dodo|bebe)/.test(n), k=a.w*a.h>150000?(petit?1:1.25):proche?2:NET, b=9, c=document.createElement('canvas'); c.width=(a.w+b*2)*k; c.height=(a.h+b*2)*k; const t=tex(c); t.userData.px=c.width*c.height; const o={t,w:(a.w+b*2)/100,h:(a.h+b*2)/100,a};
  const faire=()=>new Promise(ok=>{ const im=new Image(); im.onerror=ok; im.onload=()=>polices.then(()=>{ const g=c.getContext('2d'), W=a.w*k, H=a.h*k, [s,m]=brouillon;
      for(const z of brouillon){ z.width=c.width; z.height=c.height } const q=s.getContext('2d'); q.drawImage(im,b*k,b*k,W,H);
      q.textBaseline='alphabetic'; for(const [x,X,Y,z,f,col,al] of a.t){ q.font=`${f==='M'?800:700} ${z*k}px ${f},monospace`; q.fillStyle=col; q.textAlign=al; q.fillText(x,(X+b)*k,(Y+b)*k) }
      const r=6*k; for(let i=0;i<16;i++){ const u=i/16*6.2832; g.drawImage(s,Math.cos(u)*r,Math.sin(u)*r) }
      g.globalCompositeOperation='source-in'; g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.globalCompositeOperation='source-over'; g.drawImage(s,0,0);
      const e=m.getContext('2d'); e.drawImage(c,0,0); e.globalCompositeOperation='source-in'; e.fillStyle=e.createPattern(grain,'repeat'); e.fillRect(0,0,c.width,c.height); g.globalCompositeOperation='multiply'; g.drawImage(m,0,0); g.globalCompositeOperation='source-over';
      // envoyé tout de suite à la carte graphique (pas d'à-coup plus tard), puis la copie en mémoire est libérée
      t.needsUpdate=true; GL.initTexture(t); c.width=c.height=0; ok() });
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w*k}" height="${a.h*k}" viewBox="0 0 ${a.w} ${a.h}">${a.s}</svg>`) });
  if(lance) faire(); else file.push(o.tache={faire,xs:[]});
  o.m=mat({map:t,alphaTest:.5,side:THREE.DoubleSide}); if(!mod) cache[n]=o; return o }
const plan=(n,e=1)=>{ const o=decoupe(n), g=new THREE.PlaneGeometry(o.w*e,o.h*e); g.translate(0,o.h*e/2-.07*e,0); const m=new THREE.Mesh(g,o.m); m.castShadow=m.receiveShadow=true; m.userData.h=o.h*e; return m };

// pièces montées sur charnière : couchées, elles se lèvent quand on approche
const pieces=[];
function poser(n,x,z,e=1,o={}){ const m=plan(n,e), tc=cache[n].tache; if(tc) tc.xs.push(x); const g=new THREE.Group(); g.position.set(x,sol(x)+(o.y||0),z); g.add(m); if(o.r) g.rotation.y=o.r; S.add(g); const q={g,m,x,a:-1.62,v:0,b:0,seuil:(o.s??8.5)+2.6,ph:alea(0,9),fige:o.fige,raide:o.raide||alea(55,95)}; q.arg=[n,z,e,o]; pieces.push(q); if(o.fige) q.a=0; return q }

// sol plié
{ const xs=[]; for(let x=-26;x<=LONGUEUR_TOUR+34;x+=.25) xs.push(x);
  const bande=(z1,z2,dy,m,uv)=>{ const P=[],U=[],I=[]; xs.forEach((x,i)=>{ const y=sol(x)+dy; P.push(x,y,z1,x,y,z2); U.push(x/uv,z1/uv,x/uv,z2/uv); if(i){ const k=i*2; I.push(k-2,k-1,k,k-1,k+1,k) } }); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); const M=new THREE.Mesh(g,m); M.receiveShadow=true; S.add(M); return M };
  bande(-6,2.3,0,mat({map:seyes('#ffffff','#e4f2f6','#d3e9f1')}),4);
  bande(-.55,1.0,.012,mat({color:'#CBEAF8'}),2);
  const trait=(z,l,dy,c)=>bande(z-l/2,z+l/2,dy,mat({color:c}),1); trait(-.55,.055,.02,'#D9305F'); trait(1.0,.055,.02,'#D9305F'); trait(2.28,.07,.02,'#D9305F');
  // pointillés de la piste
  { const g=new THREE.PlaneGeometry(.55,.07); g.rotateX(-Math.PI/2); const n=Math.floor((LONGUEUR_TOUR+44)/1.4), I=new THREE.InstancedMesh(g,mat({color:'#ffffff'}),n), o=new THREE.Object3D(); for(let i=0;i<n;i++){ const x=-10+i*1.4; o.position.set(x,sol(x)+.03,.22); o.rotation.z=Math.atan(pente(x)); o.updateMatrix(); I.setMatrixAt(i,o.matrix) } S.add(I) }
  // tranche colorée par chapitre
  const fr=[-26,xEtape(3)-ECART_ETAPES/2,xEtape(6)-ECART_ETAPES/2,xEtape(10)-ECART_ETAPES/2,xEtape(13)-ECART_ETAPES/2,LONGUEUR_TOUR-16,LONGUEUR_TOUR+34];
  for(let c=0;c<6;c++){ const P=[],U=[],I=[]; let i=0; for(let x=fr[c];x<=fr[c+1]+.001;x+=.25,i++){ const y=sol(x); P.push(x,y,2.3,x,y-26,2.3); U.push(x/4,y/4,x/4,(y-26)/4); if(i){ const k=i*2; I.push(k-2,k-1,k,k-1,k+1,k) } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); const q=new THREE.Color(CHAPITRES[c%5][1]).lerp(new THREE.Color('#fff'),.18).getStyle(); S.add(new THREE.Mesh(g,mat({map:seyes(q,'#ffffff30','#ffffff55')}))) }
}
// mur de cahier
const murT=seyes('#ffffff','#dcebee','#c6dade'); const mur=new THREE.Mesh(new THREE.PlaneGeometry(110,70),mat({map:murT})); murT.repeat.set(27.5,17.5); mur.receiveShadow=true; S.add(mur);
// lieux : la forêt au matin, la ville grise, le village doré, les sommets au crépuscule, la nuit au refuge
const BORD=[xEtape(1)-ECART_ETAPES/2,xEtape(3)-ECART_ETAPES/2-4,xEtape(6)-ECART_ETAPES/2,xEtape(8)-ECART_ETAPES/2,xEtape(10)-ECART_ETAPES/2,xEtape(11)-ECART_ETAPES/2,xEtape(13)-ECART_ETAPES/2,LONGUEUR_TOUR-18], rang=x=>BORD.filter(b=>x>=b).length, lieu=x=>rang(x)%8;
const CIEL=['#CDEBEA','#D6E9FB','#C4C0D0','#FFE2BF','#F2B4C4','#5C9DB4','#A5B6EA','#5F68BC'].map(c=>new THREE.Color(c)), LUM=['#eaf3ff','#f2f8ff','#dedbe8','#fff0dc','#ffe4e2','#c8e6f2','#dfe3ff','#c9cdfb'].map(c=>new THREE.Color(c)), teinte=new THREE.Color();
// décor
const fond=(n,x,z,e,y=-.4)=>{ const q=poser(n,x,z,e,{fige:1,y}); q.fixe=1 };
for(let x=-24,i=0;x<LONGUEUR_TOUR-24;i++){ const l=lieu(x);
  if(l===0){ fond(i%3===1?'mont2':'mont1',x,-5.75+(i%2)*.2,alea(.95,1.3),-.6); x+=10 }
  else if(l===1){ fond(i%2?'mont1':'mont2',x,-5.85+(i%2)*.15,alea(.7,.95),-.5); x+=6.5 }
  else if(l===2){ fond(['tour1','tour2','tour3'][i%3],x,-5.6+(i%3)*.32,alea(1.0,1.5)); x+=alea(2.7,3.9) }
  else if(l===3){ fond(i%2?'mont2':'mont1',x,-5.75+(i%2)*.2,alea(.85,1.1),-.7); for(const d of [1,4,7]) fond(['maison2','maison1','maison3'][(i+d)%3],x+d+alea(-.6,.6),-5.3,alea(.6,.78),-.1); x+=9.5 }
  else if(l===4){ fond(['maison2','maison1','maison2','maison3'][i%4],x,-5.4+(i%2)*.2,alea(.85,1.15),-.1); x+=2.9 }
  else if(l===5){ fond('roche',x,-5.85+(i%3)*.2,alea(1.1,1.5),-.9); fond('stalac',x+1.5,-4.3+(i%2)*.5,alea(1.0,1.5),alea(5.6,6.6)); x+=4.4 }
  else { fond(i%3===1?'mont1':'mont3',x,-5.8+(i%3)*.2,alea(1.1,1.45),-.8); x+=6.4 } }
const ciel=[]; for(let x=-14,i=0;x<LONGUEUR_TOUR-22;i++){ const l=lieu(x), n=l===2?'smog':l===5?'chauve':l>5?(i%16===5?'lune':'etoile'):l===4?(i%3?'etoile':'nuage'):i%5===2?'soleil':'nuage', m=plan(n,n==='etoile'?alea(.5,.9):alea(.75,1.1)); m.position.set(x+alea(-1.5,1.5),sol(x)+(l===2?alea(5.2,7.6):l===5?alea(3.6,5):alea(4.2,7.6)),l===5?-3.6:-4.9+(i%3)*.4); S.add(m); ciel.push({m,y:m.position.y,ph:alea(0,9),x:m.position.x}); x+=l===5?7:l>5?3.1:l===4?4:l===2?6.5:7.5 }
for(const x of [xEtape(13)-6,xEtape(13)+7,X_ARRIVEE-5,X_ARRIVEE+9]){ const m=plan('aurore',1.25); m.material=m.material.clone(); m.material.transparent=true; m.material.opacity=.62; m.material.alphaTest=.2; m.castShadow=false; m.position.set(x,sol(x)+5.4,-5.55); S.add(m); ciel.push({m,y:m.position.y,ph:x,x}) }
{ const SEME=[['fir1','fir3','fir1','fir2','fir3'],['bouleau','bouleau','rocher','fir2','bouleau'],['mort','camera','rocher','mort','camera'],['maison1','maison2','maison3','fir2','neige'],['stand','fir2','stand2','neige','fir1'],['cristal','rocher','cristal','cristal','rocher'],['fir2','rocher','fir2','fanion','rocher'],['fir1','neige','fir2','rocher','fir3']], PASX=[[.55,1.3],[1.5,2.7],[2.2,3.6],[1.6,2.3],[2.2,3.0],[1.5,2.6],[1.6,2.9],[1.2,2.2]]; let n=0;
  for(let x=-18;x<LONGUEUR_TOUR-21;n++){ const l=lieu(x), i=Math.round((x-X_DEPART)/ECART_ETAPES), pres=i>=0&&Math.abs(x-xEtape(i)-.6)<4.4||Math.abs(x-XG-2)<3.4, suite=l===3||l===4, z=suite?alea(-4.6,-3):alea(-4.9,-1.9), t=SEME[l][suite?n%5:Math.floor(alea(0,4.99))]; if(!pres||z<-4.1) poser(t,x,z,alea(.68,1.02)*(l===0?1.12:1),{r:alea(-.14,.14)}); x+=alea(...PASX[l]) }
  for(let i=0;i<=NB_ETAPES;i++) for(const d of [6.5,11.5]) if(xEtape(i)-ECART_ETAPES+d>9){ const x=xEtape(i)-ECART_ETAPES+d+alea(-1,1), l=lieu(x); poser(l===5?'cristal':l===2||alea()>.6?'rocher':'fir2',x,1.75,alea(.42,.6)*(l===5?.8:1)) }
  // glace du lac
  { const P=[],I=[]; let i=0; for(let x=xEtape(1)-9;x<=xEtape(3)-19;x+=.5,i++){ const u=(x-xEtape(1)+9)/(2*ECART_ETAPES-10), l=Math.min(1,Math.sin(Math.PI*u)*3), y=sol(x)+.015; P.push(x,y,-2.6-2.1*l,x,y,-2.6+1.7*l); if(i){ const k=i*2; I.push(k-2,k-1,k,k-1,k+1,k) } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); const m=new THREE.Mesh(g,mat({color:'#A9DDF2'})); m.receiveShadow=true; S.add(m) }
  poser('renard',14.5,-1.4,.72); poser('renne',xEtape(1)-8,-1.5,.85); poser('peche',xEtape(1)+8.5,-2.9,1.0); poser('peche',xEtape(2)+7,-3.2,.85); poser('renard',xEtape(2)-8,-1.4,.7);
  poser('affiche1',xEtape(3)+9,-2.6,1.05); poser('affiche2',xEtape(4)+9.5,-2.6,1.05); poser('affiche1',xEtape(5)-8,-3,.95);
  poser('eglise',xEtape(7)+9,-4.3,1.15); poser('lampions',xEtape(6)+8.5,-1.6,1.0); poser('lampions',xEtape(8)+8.5,-1.5,1.0); poser('lampions',xEtape(8)-8.5,-1.5,1.0); poser('noel',xEtape(9)-10,-2.9,1.0); poser('neige',xEtape(9)-6.6,-1.5,.95); poser('noel',xEtape(9)+8,-3.1,.8);
  poser('renne',xEtape(11)+9,-1.6,.8); poser('chalet',xEtape(12)+9.5,-3.2,.8); poser('renard',X_ARRIVEE-7,-1.4,.7) }
// grandes roues et petit train
const roues=[]; for(const [x,e] of [[xEtape(8)+4.6,1.15],[xEtape(9)+12.2,1]]){ poser('pied',x,-4.75,e*1.05,{fige:1,y:-.1}); const m=plan('roue',e); m.geometry=m.geometry.clone(); m.geometry.center(); m.position.set(x,sol(x)+3.25*e,-4.55); S.add(m); roues.push({m,x}) }
const trains=[xEtape(6)-ECART_ETAPES/2+3].map(a=>{ const m=plan('train',.62); m.geometry=m.geometry.clone(); S.add(m); return {m,a,b:xEtape(8)-ECART_ETAPES/2-1,x:a} });
poser('chalet',1.2,-2.6,.95); poser('chalet',X_ARRIVEE+3.6,-2.2,1.18); poser('tasse',X_ARRIVEE+.9,-.95,1.0,{raide:70});
// télécabines
const cabines=[]; for(let x=8;x<LONGUEUR_TOUR-8;x+=17){ const m=plan('cabine',.72); S.add(m); cabines.push({m,x,ph:alea(0,9)}) }
{ const P=[]; for(let x=-20;x<LONGUEUR_TOUR+34;x+=.5) P.push(new THREE.Vector3(x,cable(x),-3.55)); S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(P),new THREE.LineBasicMaterial({color:'#D9305F'}))) }

// haltes
const TAILLE=[1,.98,.92,.92,.95,.88,.9,.82,.92,.92,.95,.88,.95,.95], EXTRA={1:['cle',.8],2:['loupe',.85],4:['box',.75]}, haltes=[], drapeaux=[];
function pancarteDessin(i){ const e=ETAPES[i], ok=etapeBouclee(i), w=270, t=[[i<13?'Étape '+(i+1):'Bonus',135,46,30,'M','#33162B','center'],[ok?'bouclée !':!nbGestesFaits(i)&&etat.j[i]?'promis…':nbGestesFaits(i)+' / '+e.d.length,135,82,26,'N',ok?'#0B5A53':'#33162B','center']];
  ART['pan'+i]={w,h:210,t,s:`<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M122 100h26v104h-26z" fill="#F5AE82"/><path d="M8 22q0-14 14-14h206l36 47-36 47H22q-14 0-14-14z" fill="${ok?CHAPITRES[chapitreDe(i)][1]:'#fff'}"/></g>`} }
for(let i=0;i<NB_ETAPES;i++){ const x=xEtape(i), q=poser('s'+(i+1),x+1.6,-1.15,TAILLE[i],{s:7.5,raide:62}); haltes[i]=q; if(EXTRA[i]) poser(EXTRA[i][0],x+1.6+cache['s'+(i+1)].w*TAILLE[i]/2+.75,-.95,EXTRA[i][1],{s:8.5}); pancarteDessin(i); const p=poser('pan'+i,x-2.9,-.95,.86,{s:9}); drapeaux[i]=p }
pancarte=i=>{ pancarteDessin(i); const o=decoupe('pan'+i,true); const vieux=drapeaux[i].m.material; drapeaux[i].m.material=o.m; vieux.map.dispose(); vieux.dispose(); if(drapeaux[i].jumeau) drapeaux[i].jumeau.m.material=o.m; drapeaux[i].v+=3 };
[[0,'Protéger'],[3,'Nettoyer'],[6,'Ranger'],[10,'Faire durer'],[13,'En bonus']].forEach(([i,n],c)=>{ ART['ch'+c]={w:430,h:300,t:[[n.toUpperCase(),215,68,n.length>9?46:52,'M','#33162B','center'],[LIEUX[lieu(xEtape(i))],215,103,26,'N','#33162B','center']],s:`<g stroke="#D9305F" stroke-width="5" stroke-linejoin="round"><path d="M60 110h24v184H60zM346 110h24v184h-24z" fill="#F5AE82"/><rect x="10" y="14" width="410" height="106" rx="14" fill="${CHAPITRES[c][1]}"/></g>`}; poser('ch'+c,xEtape(i)-8.6,-1.7,1.05,{s:9}) });

// flocons à attraper et pubs à renverser
const flocons=[], pubs=[];
for(let i=0;i<=NB_ETAPES;i++){ const x0=xEtape(i)-ECART_ETAPES, a=i===0?11:ECART_ETAPES*.27, b=ECART_ETAPES*.72; for(const j of i%3===2?[]:i%3?[2]:[1]){ const x=x0+lerp(a,b,j/4), m=plan('flocon',.62), h=j===2?2.2:j%2?1.75:1.05; m.geometry=m.geometry.clone(); m.geometry.center(); m.position.set(x,sol(x)+h,.22); S.add(m); flocons.push({m,x,y:sol(x)+h,pris:0,ph:j}) }
  if(i>0){ const x=x0+ECART_ETAPES*(.62+.1*(i%2)); const q=poser('pub'+(i%4+1),x,.1,.62,{s:9,raide:120}); q.pub=1; q.ko=0; pubs.push(q) } }

// jumeaux : le début de la piste est recopié à la fin, pour que le tour s'enchaîne sans coupure
for(const p of pieces.filter(p=>p.x<27)){ const [n,z,e,o]=p.arg, t=poser(n,p.x+LONGUEUR_TOUR,z,e,o); t.ph=p.ph; t.raide=p.raide; p.jumeau=t }
for(const c of ciel.filter(c=>c.x<27)){ const m=c.m.clone(); m.position.x+=LONGUEUR_TOUR; m.position.y+=DENIVELE_TOUR; S.add(m); ciel.push({m,x:c.x+LONGUEUR_TOUR,y:c.y+DENIVELE_TOUR,ph:c.ph}) }
for(const f of flocons.filter(f=>f.x<27)){ const m=f.m.clone(); m.position.x+=LONGUEUR_TOUR; m.position.y+=DENIVELE_TOUR; S.add(m); f.jumeau={m,x:f.x+LONGUEUR_TOUR,y:f.y+DENIVELE_TOUR,pris:0,ph:f.ph}; flocons.push(f.jumeau) }

// chouette
const H=new THREE.Group(), corps=new THREE.Group(); H.add(corps); S.add(H);
const hib=plan('hibou',.78), dodo=plan('dodo',.78), skA=plan('skis',.62), skB=plan('skis',.62), ech=plan('echarpe',.62), bA=plan('baton',.6), bB=plan('baton',.6);
hib.position.set(0,.09,0); dodo.position.copy(hib.position); dodo.visible=false; skA.position.set(.12,-.06,.12); skB.position.set(-.05,-.02,-.12);
{ const g=ech.geometry=ech.geometry.clone(); g.computeBoundingBox(); g.translate(-g.boundingBox.max.x,-(g.boundingBox.max.y+g.boundingBox.min.y)/2,0) } ech.position.set(-.2,.96,-.04);
bA.position.set(.58,.8,.1); bB.position.set(-.58,.8,-.08);
corps.add(hib,dodo,ech,bA,bB); H.add(skA,skB);

const luge=plan('luge',.66), masque=plan('masque',.78), cape=plan('cape',.95); luge.position.set(.08,-.03,.13);
{ const g=masque.geometry=masque.geometry.clone(); g.center(); masque.position.set(0,.985,.06); const h=cape.geometry=cape.geometry.clone(); h.computeBoundingBox(); h.translate(-h.boundingBox.max.x+.12,-h.boundingBox.max.y+.1,0); cape.position.set(-.05,.86,-.09) } corps.add(masque,cape); H.add(luge);
let enLuge=false; equiper=()=>{ enLuge=a('0d0')&&!etat.ski; luge.visible=enLuge; skA.visible=skB.visible=bA.visible=bB.visible=!enLuge; masque.visible=a('4d1'); cape.visible=a('10d1');
  hib.material=decoupe(tenue('hibou')).m; dodo.material=decoupe(tenue('dodo')).m; const ce=porte('e'), ke='echarpe_'+ce[0]; if(!ART[ke]) ART[ke]={...ART.echarpe,s:ART.echarpe.s.split('#E5446D').join(ce[3])}; ech.material=decoupe(ke).m;
  const s=porte('s')[3]; if(bA.userData.n!==s) for(const b of [bA,bB]){ const e=s==='baton'?.6:.8, q=plan(s,e); b.userData.n=s; b.material=q.material; b.geometry=q.geometry; b.geometry.translate(0,-q.userData.h+(s==='baton'?.2:.5),0) } }; equiper();

// famille : une ou deux luges en bois tirées par la maman, un bébé par étape bouclée (7 par luge)
const PLACES=[[.62,.5,.03],[.14,.5,.03],[-.34,.5,.03],[-.82,.5,.03],[.38,.86,-.04],[-.1,.86,-.04],[-.58,.86,-.04],[-.1,1.2,-.1]];
const corde=()=>{ const g=new THREE.PlaneGeometry(1,.045), m=new THREE.Mesh(g,mat({color:'#B3224F'})); S.add(m); return m };
const luges=[0,1].map(i=>{ const g=new THREE.Group(), m=plan('traineau',.7); m.position.z=.09; g.add(m); S.add(g); g.visible=!i; return {g,d:2.75+i*2.65,r:0,y:0,corde:corde()} });
const oeuf=plan('oeuf',.46); S.add(oeuf);
const bebes=[-1,...ETAPES.keys()].map(i=>{ const q=i<0?2:i%5, g=new THREE.Group(), e=plan('bebe'+q,.42), d=plan('bebed'+q,.42); d.visible=false; g.add(e,d); g.visible=false; S.add(g); return {g,e,d,i,la:false,t:0,ph:i*1.7,clin:(i+1)%4,hop:0,px:0,py:0,dx:0,dy:0} });
let trace=[], premier=true, cote=1, vire=1;   // cote : sens de marche de l’attelage, vire : demi-tour en cours (de -1 à 1)
const hauteur=X=>{ let h=sol(X); for(let i=trace.length-1;i>0;i--){ const p=trace[i-1], q=trace[i]; if((X-p[0])*(X-q[0])<=0&&Math.abs(q[0]-p[0])<1){ h=Math.max(h,lerp(p[1],q[1],(X-p[0])/(q[0]-p[0]||1))); break } } return h };
function piou(n=1){ for(let i=0;i<n;i++){ blip(1500+Math.random()*500,.06,i*.13); blip(2100+Math.random()*400,.07,i*.13+.05) } }
function famille(dt){
  // demi-tour : la luge repasse derrière la maman en pivotant comme une carte
  const s=H.userData.s||1; if(s!==cote){ cote=s; trace=[] } vire=moinsDeMouvement?cote:borne(vire+cote*dt/.65,-1,1); const c=Math.sin(vire*Math.PI/2), k1=Math.abs(c)<.06?.06*cote:c, saut=1-c*c;
  const f=trace[trace.length-1], av=f?(x-f[0])*cote:0; if(!f||Math.abs(av)>1.2) trace=[[x,y]]; else if(av>.04) trace.push([x,y]); else if(av<0) while(trace.length&&(trace[trace.length-1][0]-x)*cote>=0) trace.pop(); if(trace.length>400) trace.shift();
  if(!question){ let k=etat.c[ECHAUFFEMENT]?0:1; for(const b of bebes){ const la=b.i<0?!!etat.c[ECHAUFFEMENT]:etapeBouclee(b.i); if(la){ b.rang=k++; if(!b.la){ b.la=true; b.t=premier||b.i<0?1:0; b.eclot=!premier&&b.i<0; b.dx=xEtape(b.i)+1.6; b.dy=sol(b.dx)+2.6; if(!premier) setTimeout(()=>piou(3),500) } } else b.la=false; b.g.visible=la } luges[1].g.visible=luges[1].corde.visible=k>7; premier=false }
  let ax=x-.72*c, ay=y+(enLuge?.32:.52);
  for(const l of luges){ const X=x-l.d*c, Y=hauteur(X)+.03+saut*.22, zl=.3-saut*.6, p=(hauteur(X+.7)-hauteur(X-.7))/1.4; l.x=X; l.y=Y; l.r+=(Math.atan(p)-l.r)*Math.min(1,dt*14); l.z=zl; l.g.position.set(X,Y,zl); l.g.rotation.z=l.r; l.g.scale.x=k1;
    const u=1.12*c, bx=X+u*Math.cos(l.r)-.42*Math.sin(l.r), by=Y+.42*Math.cos(l.r)+u*Math.sin(l.r), w=Math.max(.01,Math.hypot(ax-bx,ay-by)); l.corde.position.set((ax+bx)/2,(ay+by)/2,zl); l.corde.rotation.z=Math.atan2(ay-by,ax-bx); l.corde.scale.x=w; ax=X-1.05*c; ay=Y+.4 }
  const v1=Math.abs(v), dort=v1<.1&&ouverte<0&&partieLancee;
  { const l=luges[0], [u0,h,z]=PLACES[0], u=u0*c; oeuf.visible=!etat.c[ECHAUFFEMENT]; oeuf.scale.x=k1; oeuf.position.set(l.x+u*Math.cos(l.r)-h*Math.sin(l.r),l.y+h*Math.cos(l.r)+u*Math.sin(l.r),l.z+z); oeuf.rotation.z=l.r+(moinsDeMouvement?0:Math.sin(temps*17)*.13*Math.max(0,Math.sin(temps*1.1)-.55)) }
  for(const b of bebes){ if(!b.la) continue; const l=luges[b.rang>6?1:0], [u0,h,z]=PLACES[b.rang>6?b.rang-7:b.rang], u=u0*c, sa=moinsDeMouvement?0:(salto>0||air?Math.abs(Math.sin(temps*11+b.ph))*.16:v1>1?Math.abs(Math.sin(temps*7+b.ph))*.05:0), H1=h+sa+(b.hop>0?Math.sin(b.hop*Math.PI)*.5:0), tx=l.x+u*Math.cos(l.r)-H1*Math.sin(l.r), ty=l.y+H1*Math.cos(l.r)+u*Math.sin(l.r);
    b.hop=Math.max(0,b.hop-dt*2.2); if(b.eclot){ b.eclot=false; b.hop=1; jeter(tx,ty+.4,.5,20,['#FBD9C3','#fff','#FBEE86'],4) }
    if(b.t<1){ b.t=moinsDeMouvement?1:Math.min(1,b.t+dt/1.15); const t=doux(b.t); b.g.position.set(lerp(b.dx,tx,t),lerp(b.dy,ty,t)+Math.sin(Math.PI*t)*1.9,l.z+z+(1-t)*.5); b.g.rotation.z=-6.2832*(1-t); if(b.t===1){ jeter(tx,ty+.4,.5,8,['#fff','#F7C3D0'],2.5); blip(260,.08) } }
    else { b.g.scale.x=k1; b.g.position.set(tx,ty,l.z+z); b.g.rotation.z=l.r+(moinsDeMouvement?0:Math.sin(temps*2.3+b.ph)*.05)+borne(-v*.012,-.1,.1) }
    b.clin-=dt; if(b.clin<0) b.clin=1.6+Math.random()*3.4; const f=b.clin<.13||dort; b.d.visible=f; b.e.visible=!f }
}

// toucher un bébé : il saute et dit son prénom
toucher=(X,Y)=>{ const p=new THREE.Vector3(); let m=null, dm=innerHeight/2/(Math.tan(17*Math.PI/180)*dist)*.5+6; for(const b of bebes) if(b.la&&b.t>=1){ p.copy(b.g.position); p.y+=.45; p.project(cam); const d=Math.hypot((p.x+1)/2*innerWidth-X,(1-p.y)/2*innerHeight-Y); if(d<dm){ dm=d; m=b } } if(!m) return false; m.hop=1; reveil=temps+1; piou(2); bravo(prenomDuBebe(m.i)||'Sans prénom, pour l’instant'); return true };

// neige, poudreuse et confettis de papier
const disque=new THREE.CircleGeometry(.05,6), nNeige=moinsDeMouvement?0:190, neige=new THREE.InstancedMesh(disque,new THREE.MeshBasicMaterial({color:'#ffffff'}),Math.max(1,nNeige)), fl=[]; neige.frustumCulled=false; neige.count=nNeige; S.add(neige); for(let i=0;i<nNeige;i++) fl.push({x:Math.random()*40-20,y:Math.random()*17-5,z:Math.random()*8-5,s:.5+Math.random()*1.1,p:Math.random()*9});
const nC=170, conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.15,.11),new THREE.MeshBasicMaterial({color:'#fff',side:THREE.DoubleSide}),nC), cf=[]; conf.frustumCulled=false; S.add(conf); for(let i=0;i<nC;i++){ cf.push({v:0,x:0,y:0,z:0,a:0,b:0,c:0,r:0}); conf.setColorAt(i,new THREE.Color('#fff')) } let ic=0; const col=new THREE.Color();
function jeter(x,y,z,n,cs,f){ reveil=temps+2.5; for(let i=0;i<n;i++){ const c=cf[ic]; Object.assign(c,{v:1,x,y,z,a:(Math.random()-.5)*f,b:Math.random()*f*.9+1,c:(Math.random()-.4)*f*.4,r:Math.random()*6}); conf.setColorAt(ic,col.set(cs[i%cs.length])); ic=(ic+1)%nC } conf.instanceColor.needsUpdate=true }
const CS=['#E5446D','#FBEE86','#6EC1E4','#2AA198','#F5AE82'];
fete=i=>{ const x=xEtape(i); jeter(x+.5,sol(x)+3,.6,70,CS,7); haltes[i].v+=7; haltes[i].saute=1 };

// ---------- boucle ----------
let x=borne(etat.x,3,X_ARRIVEE+1.5), y=sol(x), v=0, vy=0, air=false, rot=0, salto=0, cx=x, cy=y, dx=0, dy=0, dist=18, t0=0, temps=0, cran=0, clin=2, vrille=0;
aller=i=>{ ou=-1; x=i<0?5:xEtape(i)-.9; y=sol(x); v=vy=0; fermer(); congedie=-1; cx=x; cy=y; auto=false; molette=0; bloque=true; if(i<0) etat.vu={}; jeter(x,y+1,.4,24,['#fff','#BFE3F3'],5) };
function taille(){ const w=innerWidth,h=innerHeight; GL.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix() } addEventListener('resize',taille); taille();
function boucler(){ x-=LONGUEUR_TOUR; y-=DENIVELE_TOUR; for(const p of trace){ p[0]-=LONGUEUR_TOUR; p[1]-=DENIVELE_TOUR } cx-=LONGUEUR_TOUR; cy-=DENIVELE_TOUR; for(const f of fl) f.x-=LONGUEUR_TOUR; for(const c of cf){ c.x-=LONGUEUR_TOUR; c.y-=DENIVELE_TOUR }
  for(const p of pieces){ if(p.jumeau){ p.a=p.jumeau.a; p.v=p.jumeau.v; p.jumeau.a=-1.62; p.jumeau.v=0 } else if(p.x<LONGUEUR_TOUR-24&&!p.fige){ p.a=-1.62; p.v=0 } if(p.pub) p.ko=0 }
  for(const f of flocons) if(f.x<LONGUEUR_TOUR-24) f.pris=f.jumeau?f.jumeau.pris:0; for(const f of flocons) if(f.x>LONGUEUR_TOUR-24) f.pris=0;
  etat.sal=0; etat.tour=(etat.tour||1)+1; const g=etat.vu[GEANT]; etat.vu={[GEANT]:g}; let r=0; for(let i=0;i<NB_ETAPES;i++) if(etapeBouclee(i)) etat.vu[i]=1; else { r++; delete etat.o['p'+i] }
  ou=0; bravo(r?`Tour ${etat.tour} ! Je t’arrête là où il reste à faire.`:`Tour ${etat.tour}, tout est fait : profite !`); [392,494,587,784].forEach((f,i)=>blip(f,.2,i*.1)); sauvegarder() }
// tas de neige du départ : on ne part à gauche qu'après avoir atteint l'étape 7 une première fois
const VERROU=6, tas=plan('tas',1), MUR=2.4; tas.position.set(-.75,sol(-.75)-.12,.12); S.add(tas); let cogne=0;
if(etat.libre===undefined&&((etat.tour||1)>1||x>xEtape(VERROU)-3||etat.vu[VERROU]||ETAPES.some((_,i)=>i>=VERROU&&etapeBouclee(i)))) etat.libre=1;
function deneiger(){ etat.libre=1; sauvegarder() }   // en silence : le joueur est loin du tas
function reculer(){ x+=LONGUEUR_TOUR; y+=DENIVELE_TOUR; for(const p of trace){ p[0]+=LONGUEUR_TOUR; p[1]+=DENIVELE_TOUR } cx+=LONGUEUR_TOUR; cy+=DENIVELE_TOUR; for(const f of fl) f.x+=LONGUEUR_TOUR; for(const c of cf){ c.x+=LONGUEUR_TOUR; c.y+=DENIVELE_TOUR }
  for(const p of pieces) if(p.jumeau){ p.jumeau.a=p.a; p.jumeau.v=p.v } else if(p.x>LONGUEUR_TOUR-60&&p.x<LONGUEUR_TOUR-24&&!p.fige&&!p.ko){ p.a=0; p.v=0 }
  for(const f of flocons) if(f.jumeau) f.jumeau.pris=f.pris;
  etat.tour=Math.max(1,(etat.tour||1)-1); ou=lieu(x); sauvegarder() }
// une étape laissée derrière soi, et la famille a faim
let passe=Math.floor((x-3.2-X_DEPART)/ECART_ETAPES), affame=0, occupe=0;
function faim(){ const q=Math.floor((x-3.2-X_DEPART)/ECART_ETAPES); if(q===passe) return; const suit=q===passe+1&&v>0; passe=q; if(!suit||q<0||q>11||etapeBouclee(q)) return; if(++sautees%3) return; const P=bebesNes(); if(!P.length) return;
  const i=P[affame++%P.length], b=bebes.find(b=>b.i===i), nom=prenomDuBebe(i); bravo(`Attention, ${nom||'ton bébé'} va mourir de faim si tu ne remplis pas les étapes !`,4200); occupe=temps+3.8; if(b) b.hop=1; [988,784,587].forEach((f,k)=>blip(f,.16,k*.15)) }
function pas(dt){
  let ac=0; const dir=(T.d-T.g)||(Math.abs(molette)>.3?Math.sign(molette):0)||(auto?1:0);
  if(partieLancee&&!bloque) ac=dir*(air?7:enLuge?18:15); molette*=Math.pow(.05,dt);
  if(!air) ac+=-pente(x)*5*(Math.abs(v)>.4||dir?1:0);
  v+=ac*dt; v*=Math.pow(dir&&!bloque?.42:.045,dt); if(air&&!dir) v*=1; v=borne(v,-7.5,enLuge?14:10.5); if(Math.abs(v)<.05&&!dir) v=0;
  // arrêt à chaque nouvelle halte
  const i=Math.round((x-X_DEPART)/ECART_ETAPES), sx=xEtape(i), id=x>XG-6&&x<XG+3?GEANT:i, cible=id===GEANT?XG:i>=0&&i<=NB_ETAPES?sx-.9:1e9;
  if(partieLancee&&i>=0&&i<=NB_ETAPES&&!etat.vu[id]&&v>0&&x<cible+.4){ const r=cible-x; if(r<5) v=Math.min(v,Math.max(.0,r*2.4)+.25); if(r<.12){ etat.vu[id]=1; v=0; auto=false; bloque=true; molette=0; ouvrir(id); sauvegarder() } }
  else if(partieLancee&&ouverte<90){ const pr=i>=0&&i<=NB_ETAPES&&Math.abs(x-cible)<2.4; if(pr&&congedie!==id&&Math.abs(v)<2&&ouverte!==id) ouvrir(id); if(!pr&&ouverte>=0){ const s=ouverte; fermer(); if(s<12&&!nbGestesFaits(s)&&!etat.o['p'+s]){ etat.j[s]=1; etat.o['p'+s]=1; pancarte(s); if(!bebesNes().length) bravo('Je te vois filer sans rien faire.') } } if(!pr) congedie=-1; }
  if(partieLancee&&ouverte>=90&&Math.abs(v)>2) fermer();
  x+=v*dt; cogne-=dt;
  if(!etat.libre){ if(Math.abs(x-xEtape(VERROU)+.9)<1.2) deneiger(); else if(x<MUR){ x=MUR; if(v<-1){ jeter(x-1.3,y+.9,.5,16,['#fff','#BFE3F3'],4); blip(130,.1); blip(98,.16,.05); v=Math.min(2.2,-v*.45) } else v=Math.max(0,v); if(cogne<=0){ cogne=5; bravo('Trop de neige par ici ! La piste part à droite.') } } }
  if(x>LONGUEUR_TOUR+4){ etat.libre=1; boucler() } else if(x<1.6&&etat.libre) reculer();
  if(saut>0){ saut-=dt; if(partieLancee&&!air){ vy=7.6+Math.max(0,pente(x)*v)*.6; air=true; y+=.02; saut=0; blip(430,.12); blip(620,.1,.05) } else if(partieLancee&&air&&!salto&&y-sol(x)>.55){ salto=6.2832; vrille=1; saut=0; blip(880,.14) } }
  if(partieLancee) faim();
  const s=sol(x);
  if(air){ vy-=19*dt; if(T.s&&vy<-1.7&&a('10d1')) vy=-1.7; y+=vy*dt; if(y<=s){ y=s; air=false; if(vy<-3){ jeter(x,y+.1,.5,9,['#fff','#BFE3F3'],3); blip(150,.07) } vy=0; if(vrille){ if(salto<=1.2){ const gs=(etat.sal=(etat.sal||0)+1)<4; if(gs) etat.f++; $('nF').textContent=soldeFlocons(); bravo(gs?'Salto ! +1 flocon':'Salto !'); jeter(x,y+1.2,.5,26,CS,6); sonSalto(); if(bebes.some(b=>b.la)) setTimeout(()=>piou(4),650) } else { blip(196,.16); blip(147,.24,.1) } vrille=0; salto=0 } } }
  else { const vs=pente(x)*v; const s2=sol(x+v*dt*2); if(v>5&&vs>1.3&&s2<s+vs*dt*2-.012){ air=true; vy=vs*1.15 } y=s }
  if(!air&&Math.abs(v)>5.5&&Math.random()<dt*16) jeter(x-Math.sign(v)*.8,y+.05,.4,1,['#fff'],2.2);
  // flocons, pubs
  for(const f of flocons) if(!f.pris&&Math.abs(f.x-x)<.62&&Math.abs(f.y-(y+.85))<.95){ f.pris=1; etat.f++; $('nF').textContent=soldeFlocons(); jeter(f.x,f.y,.4,7,['#fff','#F7C3D0'],3); blip(880+Math.random()*200,.09); sauvegarder() }
  for(const p of pubs) if(!p.ko&&p.a>-.7&&Math.abs(p.x-x)<(a('4d1')?4.2:.72)&&y<p.g.position.y+(a('4d1')?9:1.25)){ p.ko=1; p.v=-9; etat.p++; $('nP').textContent=etat.p; if(!a('4d1')) v*=.72; jeter(p.x,p.g.position.y+1,.5,16,CS,5); blip(240,.1); blip(180,.14,.08); sauvegarder() }
  const lx=lieu(x); if(partieLancee&&lx!==ou){ if(ou>=0&&temps>occupe) bravo(LIEUX[lx]); ou=lx; jouerAir(lx) }
  if(i!==ici){ ici=i; if(partieLancee) majPiste() }
}
let reveil=0, pair=0, fige=false, mes={t:0,n:0}, depart=null;   // mes : mesure en cours, depart : qualité et durée d'image avant d'alléger
function regler3D(n){ niveau=n; GL.setPixelRatio(densite()); const t=n>1?1024:2048; if(sun.shadow.mapSize.x!==t){ sun.shadow.mapSize.set(t,t); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null } } sun.castShadow=n<3; taille(); try{ localStorage.setItem(CLQ,n) }catch(e){} }
// machine modeste : on allège par paliers jusqu'à retrouver de la fluidité ; si rien n'y fait (écran à 30 Hz, mode éco), on rend la belle image
function mesurer(ms){ if(fige||ms>250) return; mes.t+=ms; if(++mes.n<8||mes.t<1200) return; const m=mes.t/mes.n; mes={t:0,n:-6};
  if(m<22.5){ depart=null; return }
  if(niveau<3){ if(!depart) depart={n:niveau,m}; let k=niveau+1; while(k<2&&Math.min(devicePixelRatio||1,FINESSE[k])===Math.min(devicePixelRatio||1,FINESSE[niveau])) k++; return regler3D(k) }
  fige=true; if(depart&&m>depart.m*.88) regler3D(depart.n) }
if(niveau) regler3D(niveau);
function image(ms){
  requestAnimationFrame(image);
  // à l'arrêt, 30 images par seconde suffisent : la batterie dit merci
  const repos=Math.abs(v)<.05&&!air&&!salto&&Math.abs(vire)===1&&temps>reveil; if(repos&&ms-t0<30) return;
  const brut=ms-t0; t0=ms; if(!repos&&partieLancee&&mes.n<0){ mes.n++; mes.t=0 } else if(!repos&&partieLancee) mesurer(brut);
  avancer(Math.min(.05,brut/1000||0));
}
const outil=new THREE.Object3D();
function avancer(dt,muet){
  temps+=dt; for(let r=dt;r>1e-5;r-=1/90) pas(Math.min(r,1/90)); etat.x=x;
  // papier animé image par image, comme un petit film
  const c8=moinsDeMouvement?0:Math.floor(temps*7); const change=c8!==cran; cran=c8;
  for(const p of pieces){ const d=p.x-cx; if(d<-28||d>30){ p.g.visible=false; continue } p.g.visible=true; if(p.fige) continue;
    const but=p.ko?-1.56:(d<p.seuil?0:-1.62); if(moinsDeMouvement) p.a=but; else { p.v+=((but-p.a)*p.raide-p.v*7.5)*dt; p.a+=p.v*dt; if(p.a<-1.62){ p.a=-1.62; p.v*=-.25 } } p.g.rotation.x=p.a; p.m.visible=p.a>-1.55||p.ko;
    if(change){ p.b=Math.sin(c8*1.7+p.ph*5)*.011; p.m.rotation.z=p.b } }
  for(const m of ciel){ m.m.visible=Math.abs(m.x-cx)<28; if(change) m.m.position.y=m.y+Math.sin(c8*.13+m.ph)*.12 }
  for(const k of cabines){ if(!moinsDeMouvement) k.x=(k.x+dt*.7)%LONGUEUR_TOUR; const X=cx+((k.x-cx+LONGUEUR_TOUR*1.5)%LONGUEUR_TOUR+LONGUEUR_TOUR)%LONGUEUR_TOUR-LONGUEUR_TOUR/2; k.m.position.set(X,cable(X)-k.m.userData.h+.1,-3.5); k.m.rotation.z=moinsDeMouvement?0:Math.sin(temps*1.1+k.ph)*.03; k.m.visible=Math.abs(X-cx)<27&&lieu(X)!==5 }
  for(const r of roues){ r.m.visible=Math.abs(r.x-cx)<30; if(!moinsDeMouvement) r.m.rotation.z=-temps*.22 }
  for(const t of trains){ if(!moinsDeMouvement) t.x+=dt*2.1; if(t.x>t.b) t.x=t.a; const u=borne(Math.min(t.x-t.a,t.b-t.x)/2,.001,1); t.m.scale.setScalar(u); t.m.position.set(t.x,sol(t.x)+.02+(change?0:.0),-4.85); t.m.rotation.z=Math.atan(pente(t.x)); t.m.visible=Math.abs(t.x-cx)<28 }
  for(const f of flocons){ f.m.visible=!f.pris&&Math.abs(f.x-cx)<20; if(f.m.visible){ f.m.rotation.z=moinsDeMouvement?0:temps*.6+f.ph; f.m.position.y=f.y+(moinsDeMouvement?0:Math.sin(temps*2+f.ph)*.08) } }
  // chouette
  H.position.set(x,y+.04,.3); const s0=H.userData.s||1; let ang=air?borne(vy*.045,-.35,.35)*s0:Math.atan(pente(x)); if(salto>0){ salto=Math.max(0,salto-dt*9.5); } rot+=(ang-rot)*Math.min(1,dt*12); const tour=rot+(salto?(6.2832-salto)*s0:0); H.rotation.z=tour; if(salto){ H.position.x+=.85*Math.sin(tour); H.position.y+=.85*(1-Math.cos(tour)) }
  const vit=Math.abs(v)/9; corps.rotation.z=-borne(Math.abs(v)*.022,0,.2); corps.scale.y=1+(air?.05:-.03*vit+(moinsDeMouvement?0:Math.sin(temps*2.2)*.012)); corps.position.y=enLuge?.4:0; cape.rotation.z=lerp(-.12,-.95,air?1:Math.min(1,vit*1.2))+(moinsDeMouvement?0:Math.sin(temps*8)*.06); masque.visible=a('4d1');
  const sens=ouverte>=0?1:v<-.4?-1:v>.4?1:H.userData.s||1; H.userData.s=sens; H.scale.x+=(sens-H.scale.x)*Math.min(1,dt*14); if(Math.abs(H.scale.x)<.05) H.scale.x=.05*sens;
  ech.rotation.z=(moinsDeMouvement?0:Math.sin(temps*9)*(.06+.12*vit))+lerp(1.05,.1,Math.min(1,vit*1.5)); const pou=!air&&vit>.15&&vit<.85?Math.sin(temps*7):0; bA.rotation.z=-.12-.5*vit+pou*.35; bB.rotation.z=-.2-.55*vit+pou*.35;
  clin-=dt; if(clin<0) clin=2+Math.random()*3; dodo.visible=clin<.13; hib.visible=!dodo.visible;
  famille(dt); tas.visible=!etat.libre;
  // confettis, neige
  const o=outil; cf.forEach((c,i)=>{ if(c.v){ c.b-=8*dt; c.a*=.985; c.x+=c.a*dt; c.y+=Math.max(c.b,-2.2)*dt; c.z+=c.c*dt; c.r+=dt*6; if(c.y<sol(c.x)-.02) c.v=0; o.position.set(c.x,c.y,c.z); o.rotation.set(c.r,c.r*.7,c.r*.4); o.scale.setScalar(1) } else o.scale.setScalar(0); o.updateMatrix(); conf.setMatrixAt(i,o.matrix) }); conf.instanceMatrix.needsUpdate=true;
  if(nNeige){ o.rotation.set(0,0,0); fl.forEach((f,i)=>{ f.y-=dt*f.s*.9; f.x+=dt*(Math.sin(temps+f.p)*.3-.2); if(f.y<-5.5) f.y+=17; const px=((f.x-cx+20)%40+40)%40-20+cx; o.position.set(px,cy+f.y+2,f.z); o.scale.setScalar(f.s); o.updateMatrix(); neige.setMatrixAt(i,o.matrix) }); neige.instanceMatrix.needsUpdate=true }
  // caméra
  const w=innerWidth,h=innerHeight, haut=w<=820||w<h, tan=Math.tan(17*Math.PI/180); const but=haut?Math.max(ouverte>=0||!partieLancee?20:15,Math.min(31,9.6/(2*tan*w/h))):18; dist+=(but-dist)*Math.min(1,dt*3); const ppu=h/(2*tan*dist);
  let ox=partieLancee?(haut?.35:luges[1].g.visible?1.2:2.1)*Math.sin(vire*Math.PI/2):(haut?0:-w*.17/ppu+0), oy=0; if(ouverte>=0){ if(haut){ ox=1.0; oy=-h*.315/ppu } else ox=.75+Math.min(500,w*.46)/2/ppu } else if(!partieLancee&&haut) oy=-h*.475/ppu;
  const e=moinsDeMouvement?1:Math.min(1,dt*3.4); dx+=(ox+borne(v*.16,-1,1.3)-dx)*e; dy+=(oy-dy)*e; cx+=(x-cx)*Math.min(1,dt*9); cy+=(y-cy)*Math.min(1,dt*(air?3:6));
  const px=cx+dx, py=cy+dy+2.55; cam.position.set(px,py+1.0,dist); cam.lookAt(px+borne(v*.03,-.3,.3),py-.1,0);
  mur.position.set(px,py,-6.4); { const q=cx+2; let l=rang(q-7), m=rang(q+7), t=0; if(l!==m) t=doux((q-(BORD[l]-7))/14); l%=8; m%=8; teinte.copy(CIEL[l]).lerp(CIEL[m],t); mur.material.color.copy(teinte); S.background.copy(teinte); amb.color.copy(LUM[l]).lerp(LUM[m],t) } murT.offset.set((px/4)%1,(py/4)%1);
  sun.position.set(cx+dx-8,cy+13,17); sun.target.position.set(cx+dx,cy+1.5,-1); sun.target.updateMatrixWorld();
  // fondu d'entrée doux, fondu de sortie plus long ; en l'air, la glisse s'éteint
  if(musique) musique.gain.setTargetAtTime(ouverte>=0?.5:.8,AC.currentTime,.4);
  if(glisse){ const c=air||vit<.05?0:Math.min(1.3,vit)*.06; glisse.g.setTargetAtTime(c,AC.currentTime,c>glisse.g.value?.18:air?.1:.4); glisse.f.setTargetAtTime(900+vit*1700,AC.currentTime,.2) }
  if(!muet){ if(++pair%2||pair<4) GL.shadowMap.needsUpdate=true; GL.render(S,cam) }
}
$('jeu').addEventListener('webglcontextlost',e=>e.preventDefault()); $('jeu').addEventListener('webglcontextrestored',()=>{ sauvegarder(); location.reload() });
window.__jeu={GL,S,niv:()=>[niveau,GL.getPixelRatio(),fige],mesurer,avancer,L:LONGUEUR_TOUR,sol,get x(){return x},T,aller,poser:v0=>{x=v0;y=sol(x);cx=x;cy=y},v:()=>v};
{ const loin=t=>t.xs.length?Math.min(...t.xs.map(X=>Math.abs(X-x))):0, vite=file.filter(t=>loin(t)<36), reste=file.filter(t=>!vite.includes(t)); lance=true;
  const pause=()=>new Promise(ok=>window.requestIdleCallback?requestIdleCallback(ok,{timeout:120}):setTimeout(ok,30));
  Promise.all(vite.map(t=>t.faire())).then(async()=>{ if(!location.hash.includes('test')){ avancer(.001); requestAnimationFrame(ms=>{ t0=ms; image(ms); pret() }) } else pret();
    while(reste.length){ await pause(); let k=0; for(let i=1;i<reste.length;i++) if(loin(reste[i])<loin(reste[k])) k=i; await reste.splice(k,1)[0].faire() } document.body.dataset.complet=1 }) }
}
setInterval(()=>{ if(!document.hidden) sauvegarder() },4000);
// jeu ouvert dans deux onglets : celui qui dort reprend la partie de l'autre, au lieu de l'écraser
addEventListener('storage',e=>{ if(e.key!==CLE_SAUVEGARDE||!e.newValue||!document.hidden) return; try{ const X=etat.x; etat=Object.assign(partieVierge(),JSON.parse(e.newValue)); etat.x=X; if(partieLancee){ fermer(); majPiste(); equiper(); for(let i=0;i<NB_ETAPES;i++) pancarte(i) } }catch(_){} });
 addEventListener('pagehide',sauvegarder);
window.claude?.hot?.snapshot?.(()=>({etat,joue:partieLancee}));
}
