"""Les textes du guide : les 14 étapes, et quelques listes communes.

C'est ici qu'on corrige un texte du guide (et donc du jeu, qui les reprend
via jeu/data.py). Petites conventions d'écriture :
  *texte*   en gras, pour les noms d'outils
  †         outil gratuit mais pas entièrement open source
  <sup>3</sup>  appel de la source n° 3 (voir SRC)
Les gestes « D'abord » de chaque étape sont corrigés par c2.py, qui a le dernier mot.
"""
# Chaque étape :
#   (titre, promesse, effort de 1 à 3, il te faut, [gestes « D'abord »],
#    [sections (lettre, titre, [gestes]) ou un mot-clé pour un contenu spécial], à savoir)
# titre, promesse, effort(1-3), il te faut, d'abord[], sections[(lettre,titre,items ou brut)]
E=[
("L'ESSENTIEL","Tes comptes sont fermés à clé, et tes fichiers existent en double.",2,"téléphone, papier, stylo, disque externe",[
"Installer *Bitwarden* : il retient tous les mots de passe à ta place",
"Le protéger par 5 ou 6 mots tirés au hasard, jamais utilisés ailleurs",
"Donner un mot de passe neuf et unique à chaque boîte mail",
"Installer *Ente Auth*, l'appli des codes à six chiffres, et y créer un compte",
"Activer la double authentification sur Bitwarden et sur chaque boîte mail"],[
("A","Le kit papier",["Écrire la phrase de Bitwarden, puis le mot de passe et la clé de récupération d'Ente Auth : sans eux, plus moyen d'entrer","Imprimer les codes de secours de ces comptes","Ranger le tout loin de l'ordi"]),
("B","Les appareils",["Installer les mises à jour, puis les rendre automatiques","Mettre un code d'au moins 6 chiffres sur le téléphone, ni date ni suite","Vérifier que « Localiser » est actif, et le tester depuis un autre appareil","Double authentification aussi pour Google, Apple et Microsoft, tant que tu y as un compte"]),
("C","Le filet",["Copier les fichiers importants sur un disque externe, puis le débrancher","Ouvrir trois fichiers depuis cette copie pour vérifier qu'elle marche"])],
"<b>Pourquoi le mail d'abord ?</b> Qui contrôle ta boîte peut réinitialiser tous tes autres mots de passe. Un simple code par SMS bloque déjà 96 % des hameçonnages de masse.<sup>1</sup>"),
("COMPTES ET MOTS DE PASSE","Un mot de passe par compte, et plus rien à retenir.",2,"Bitwarden et Ente Auth, installés",[
"Importer dans Bitwarden les mots de passe enregistrés dans le navigateur",
"Vérifier que tout y est, puis les effacer du navigateur",
"Supprimer le fichier d'export (.csv) et vider la corbeille",
"Remplacer les mots de passe réutilisés, ceux liés à l'argent en premier"],[
("A","Le double code, partout",["Banque, PayPal, gros sites marchands","Réseaux sociaux","Stockage en ligne et opérateur mobile","Choisir les clés d'accès (passkeys) là où elles existent, et les ranger dans Bitwarden"]),
("B","Les fuites",["Chercher tes adresses sur haveibeenpwned.com et changer les mots de passe touchés","Donner un mot de passe unique à impots.gouv.fr, Ameli et La Poste, qui ouvrent aussi FranceConnect"]),
("C","Les fils à couper",["Remplacer « Se connecter avec Google » ou « avec Facebook » par une adresse et un mot de passe","Retirer les applis tierces reliées à Google, Apple, Meta et Microsoft","Déconnecter les appareils anciens ou inconnus","Revoir ce que tes outils d'IA peuvent lire","Fermer les vieux comptes : chercher « bienvenue » dans tes mails","Désigner un contact de confiance en cas de décès (Google, Apple)"])],
"<b>Long vaut mieux que tordu.</b> Vise 15 caractères ou plus. Inutile de les changer à date fixe : seule une fuite le justifie.<sup>2</sup>"),
("ARGENT, IDENTITÉ, TRACES","Personne ne se sert sur ton compte ni de ton nom sans que tu le saches.",2,"l'appli de ta banque, tes derniers relevés",[
"Activer une alerte pour chaque paiement et chaque prélèvement",
"Si « la banque » appelle : raccrocher, et rappeler le numéro au dos de la carte",
"Mettre un filigrane sur toute copie de pièce d'identité : filigrane.beta.gouv.fr"],[
("A","Banque",["Demander une « liste blanche » : seuls les organismes choisis peuvent prélever<sup>9</sup>. Y ajouter chaque nouvel abonnement","Relire les mandats de prélèvement et les bénéficiaires de virement","Supprimer les cartes enregistrées chez les marchands occasionnels","Lister tes abonnements d'après tes relevés, et résilier l'inutile","Essayer un suivi de budget avec *Actual Budget*"]),
("B","Identité",["Vérifier les comptes ouverts à ton nom : impots.gouv.fr, Autres services, FICOBA","Convenir avec tes proches d'une question de contrôle, contre les faux appels à l'aide"]),
("C","Traces",["Google : couper l'historique de position, du web et de YouTube","Google et Meta : couper la publicité personnalisée","Chercher ton nom et ton numéro en ligne, et demander le retrait du superflu","Réseaux sociaux : revoir qui voit tes publications et ton numéro","Refuser que tes données servent à entraîner des IA","Récupérer tes données, puis fermer les comptes dont tu ne veux plus"])],
"<b>Ton IBAN circule peut-être déjà.</b> Le fichier national des comptes bancaires a été consulté illégalement début 2026."),
("L'ORDINATEUR","Une machine à jour, plus légère, illisible pour un voleur.",3,"du papier, une clé USB si tu veux tester Linux",[
"Vérifier ta version de Windows : touche Windows + R, puis taper winver",
"Si c'est Windows 10 : passer à Windows 11, à *Linux Mint*, ou s'inscrire aux mises à jour étendues, gratuites en Europe jusqu'au 12 octobre 2027 avec un compte Microsoft<sup>4</sup>",
"Activer le chiffrement du disque : BitLocker ou « Chiffrement de l'appareil » (Mac : FileVault)",
"Noter la clé de récupération sur papier, hors de l'ordi"],[
("A","Protéger",["Ouvrir Sécurité Windows et traiter chaque alerte","Lancer une analyse antivirus complète","La clé de récupération notée, mettre à jour le BIOS et les pilotes, ordi sur secteur","Verrouiller la session par code ou empreinte, au bout de 5 minutes"]),
("B","Nettoyer",["Désinstaller l'inutile, avec *Bulk Crap Uninstaller* pour les récalcitrants","Supprimer tout logiciel piraté : une source classique de vol de mots de passe","Couper les programmes inutiles au démarrage","Garder environ 15 % d'espace libre","Vérifier la santé des disques avec *CrystalDiskInfo*"]),
("C","Se libérer",["Installer *LibreOffice* et *VLC*","Couper l'identifiant publicitaire et les diagnostics facultatifs","Désactiver Recall s'il est présent","Revoir quelles applis accèdent au micro et à la caméra","Essayer *Linux Mint* depuis une clé USB, sans rien installer"])],
""),
("NAVIGATEUR ET BOX","Moins de pub, moins de pistage, et un Wi-Fi rien qu'à toi.",1,"le code au dos de la box",[
"Installer *Firefox*, y importer tes favoris et en faire le navigateur par défaut",
"Y ajouter *uBlock Origin*, et rien d'autre pour commencer",
"Changer le mot de passe d'administration de la box",
"Mettre en favoris banque, impôts et Ameli, pour ne plus y aller par un lien reçu"],[
("A","Navigateur",["Remplacer la recherche Google par DuckDuckGo† ou Qwant†","Protection contre le pistage sur « Stricte », et mode « HTTPS uniquement »","Retirer les notifications, positions, micros et caméras accordés à des sites","Supprimer les cartes bancaires enregistrées","Créer deux profils : travail et perso","Fermer les onglets « à lire un jour »","Télécharger un logiciel sur le site de son éditeur, jamais depuis une annonce"]),
("B","Box et objets connectés",["Wi-Fi en WPA2 ou WPA3, mot de passe long, WPS coupé","Redémarrer la box : c'est souvent là qu'elle se met à jour","Retirer les appareils inconnus","Créer un Wi-Fi invité pour les visites et les objets connectés","Changer les mots de passe d'usine : caméra, imprimante, enceinte","En déplacement, préférer le partage de connexion au Wi-Fi public"])],
"<b>Peu d'extensions, c'est mieux.</b> La moitié de celles signalées comme vulnérables étaient encore en ligne, non corrigées, deux ans plus tard.<sup>5</sup>"),
("LE SMARTPHONE","Un téléphone plus calme, qui en dit moins sur toi.",1,"juste ton téléphone",[
"iPhone : activer « Protection en cas de vol de l'appareil », dans Face ID et code",
"Android : activer « Protection contre le vol », dans Paramètres, Google",
"Couper les notifications de tout ce qui n'est pas un humain qui t'écrit",
"Vérifier puis supprimer les applis non ouvertes depuis trois mois"],[
("A","Protéger",["Vérifier que le modèle reçoit encore des mises à jour","Verrouillage automatique à 30 secondes ou 1 minute","Masquer le contenu des notifications sur l'écran verrouillé","Changer le code PIN d'origine de la SIM (code PUK sous la main)","Noter le numéro IMEI (taper *#06#) sur la fiche d'urgence"]),
("B","Alléger",["Position : « pendant l'utilisation » au maximum","Micro, caméra, contacts, photos : retirer l'accès au superflu","Refuser le suivi (iPhone) ou supprimer l'identifiant publicitaire (Android)","Empêcher les messageries d'enregistrer chaque image"]),
("C","Se libérer",["Installer *Signal* et proposer à deux proches d'y passer","Remplacer Google Maps par *CoMaps*, qui marche sans réseau","Android : chercher d'abord dans *F-Droid*, le magasin du logiciel libre","Sauvegarder les photos avec *Ente Photos*, 10 Go gratuits"])],
"<b>Le conseil de l'ANSSI</b>, l'agence française de cybersécurité : mettre à jour, redémarrer, désinstaller, limiter les autorisations.<sup>6</sup>"),
("CONSTRUIRE SES DOSSIERS","Chaque fichier a une place, et une seule.",1,"l'ordi, un quart d'heure de calme",[
"Créer un dossier principal et ses huit dossiers, comme sur le dessin",
"Les épingler dans l'Accès rapide (Mac : barre latérale du Finder)",
"Envoyer les téléchargements dans 00_A-TRIER, dans les réglages du navigateur",
"Vérifier que OneDrive ou iCloud ne déplace pas ton Bureau et tes Documents"],"PROJ",
"<b>Pas plus de trois niveaux.</b> Dans une étude sur 296 personnes, les fichiers étaient en moyenne à 3 dossiers de profondeur.<sup>7</sup> Au-delà, on se perd."),
("TRIER L'EXISTANT","Un bureau vide, et tes fichiers retrouvés en quelques secondes.",3,"la copie de l'étape 1, une bonne playlist",[
"Déplacer tout le Bureau dans 00_A-TRIER",
"Déplacer ce qui est en cours dans 30_PROJETS",
"Mettre en bloc dans 90_ARCHIVES ce qui dort depuis deux ans, sans l'ouvrir",
"S'arrêter quand 00_A-TRIER est vide, pas quand tout est parfait"],"TRI",
"<b>Le piège, c'est de vouloir tout classer.</b> Range ce qui vit, archive le reste en bloc."),
("PAPIERS ET PHOTOS","Plus de carton « à trier », et des souvenirs en lieu sûr.",3,"un scanner ou ton téléphone",[
"Mettre tous les papiers en attente dans une seule boîte",
"Numériser l'important avec *NAPS2*, qui rend le texte cherchable",
"Rassembler toutes les photos : téléphone, cartes, vieux disques",
"Vérifier qu'elles existent à deux endroits avant d'effacer quoi que ce soit"],"PAP",""),
("MAILS, AGENDA, NOTES","Une boîte qui respire, une seule liste, et Gmail derrière toi.",2,"tes identifiants, un peu de patience",[
"Ouvrir une boîte *Proton Mail* ou *Tuta* (1 Go gratuit)",
"Y faire suivre automatiquement les messages de l'ancienne",
"Archiver d'un coup tout ce qui a plus de trois mois",
"Créer trois libellés, pas un de plus : À faire, En attente, À lire"],[
("A","Adieu Gmail, en douceur",["Changer d'adresse d'abord à la banque, aux impôts, à Ameli et chez l'employeur","Prévenir tes proches, puis basculer le reste au fil de l'eau","Garder l'ancienne boîte ouverte et protégée : elle sert encore à récupérer des comptes"]),
("B","Ta boîte",["Vérifier qu'aucune règle de transfert inconnue n'y traîne","Se désabonner des newsletters jamais lues","Créer des adresses jetables pour les inscriptions, avec *SimpleLogin*","Couper les notifications de mail et choisir deux moments par jour"]),
("C","Agenda, notes, tâches",["Garder un seul agenda : *Proton Calendar* ou *Tuta Calendar*","Y mettre ce qui revient : impôts, assurances, contrôle technique","Rassembler tes notes éparpillées dans *Joplin*","Tenir une seule liste, dont trois tâches au plus par jour","Bloquer 15 minutes par semaine pour vider dossiers, mails et liste"])],
"<b>Pas de dossiers pour les mails.</b> Sur 345 personnes suivies, celles qui classaient ne retrouvaient pas mieux leurs messages que celles qui cherchaient.<sup>8</sup>"),
("SAUVEGARDER","Le disque lâche ? L'ordi est volé ? Tu râles, et tu restaures.",2,"deux disques externes",[
"Lister ce que tu ne peux pas te permettre de perdre",
"Installer *KopiaUI* et sauvegarder chaque jour sur un disque qui reste branché",
"Garder le mot de passe de Kopia dans Bitwarden et sur papier : il est vital",
"Restaurer un dossier entier, pour de vrai"],[
("","Le deuxième disque",["Le garder débranché, et le mettre à jour chaque trimestre","Y exporter Bitwarden, dans un fichier chiffré","Étiqueter chaque disque : contenu et date"]),
("","La copie ailleurs",["Déposer une copie chiffrée chez un proche ou en ligne","Noter où elle est sur la fiche d'urgence"])],
"<b>La règle 3-2-1 :</b> trois copies, sur deux supports, dont une ailleurs. Un dossier synchronisé n'est pas une sauvegarde : ce qui s'efface ici s'efface aussi là-bas."),
("AUTOMATISER","La machine s'en souvient, ta tête s'en libère.",2,"ce que tu as installé jusqu'ici",[],"AUTO",
"<b>À garder à la main :</b> supprimer, payer et tester une restauration. Une automatisation qui efface se trompe plus vite que toi."),
("PRÉPARER SON NAS","Ton nuage à toi, dans ton salon.",3,"un NAS, des disques, du temps. Étape facultative",[
"Choisir un système libre : *TrueNAS* ou *OpenMediaVault*",
"Y recréer les mêmes dossiers que sur l'ordi",
"Activer les instantanés, qui permettent de revenir en arrière",
"N'exposer aucune appli sur Internet : y accéder de loin par *WireGuard*"],[
("A","Les fondations",["Un compte par personne, le compte administrateur à part","Programmer les tests de disques et les alertes par mail","Le brancher sur un onduleur","Envoyer une copie chiffrée ailleurs, par exemple sur le NAS d'un proche"]),
("B","Une appli à la fois<sup>11</sup>",["*Immich* : les photos du téléphone arrivent seules","*Paperless-ngx* : les papiers se classent selon tes règles","*Nextcloud* : fichiers, agenda, contacts, notes","*Jellyfin* : films et musique","*Vaultwarden* en dernier, quand les sauvegardes ont fait leurs preuves"]),
("C","Le grand saut",["Faire tourner les deux en parallèle trois mois","Simuler une panne : tout retrouver sans le NAS","Alors seulement, résilier Google One, iCloud ou OneDrive"])],
"<b>Un NAS</b> est un petit serveur de fichiers, toujours allumé, chez toi. Tout ce qui précède marche sans lui, et il ne remplace pas la sauvegarde : c'est une copie sur les trois."),
("À SON COMPTE","Une activité en règle, et des clients bien gardés.",2,"des clients ou un site ; sinon, saute cette page",[
"Choisir une plateforme agréée pour les factures électroniques : savoir les recevoir est obligatoire depuis septembre 2026, les émettre le sera en septembre 2027<sup>15</sup>",
"Ranger devis, factures, contrats et cessions dans 20_TRAVAIL",
"Vérifier de vive voix tout changement de RIB annoncé par mail"],[
("A","Paperasse",["Créer des modèles : devis, facture, relance, livraison","Micro-entreprise : garder 10 ans le livre des recettes et ses justificatifs<sup>10</sup>","Supprimer les données de clients devenues inutiles"]),
("B","Site et nom de domaine",["Double authentification et renouvellement automatique chez le vendeur du domaine","Vérifier que le domaine est à ton nom, et verrouillé","WordPress : tout mettre à jour, supprimer l'inutilisé","Un seul compte administrateur, et une sauvegarde hors du serveur"]),
("C","Fichiers de travail",["Avoir deux copies vérifiées avant d'effacer un original","Séparer disque de travail et disque d'archive","Mettre une date d'expiration sur les liens de livraison","Vérifier les licences : « gratuit » veut parfois dire « usage personnel »"])],""),
]
# Les sections de l'étape « Trier l'existant » et de l'étape « Papiers et photos »
TRI=[("A","Alléger",["Repérer les plus gros dossiers avec WizTree† (Mac : *GrandPerspective*)","Supprimer installeurs et exports en double","Chercher les doublons avec *Czkawka*, et relire la liste avant de supprimer","Trier le reste par type, puis par date","Attendre 30 jours avant de vider la corbeille"]),
("B","Disques, clés et nuages",["Les numéroter, et tenir une liste : numéro, contenu, date","Récupérer tes fichiers chez Google (takeout.google.com), OneDrive et Dropbox","Supprimer les vieux liens de partage publics","Chiffrer les disques qui voyagent avec *VeraCrypt*","Chiffrer puis réinitialiser un appareil avant de le donner"])]
PAP=[("A","Papiers",["Télécharger les documents des espaces clients : paie, impôts, relevés","Garder les originaux des actes, diplômes et documents notariés","Broyer ceux dont la durée est passée","Noter dans l'agenda l'expiration de la carte d'identité et du passeport"]),
("B","Photos",["Récupérer celles de Google Photos (takeout.google.com) ou d'iCloud","Un dossier par année, puis un par événement : 2027-02_Neige-Aubrac","Installer *digiKam* pour trier et repérer les doublons","Garder une photo par scène, pas la rafale","Imprimer les 50 préférées de l'année"])]
# Quelques listes viennent de l'ancienne version du guide (riso/content.py), toujours utilisée :
# TOOLS outils, AUTO automatisations, ROUT la routine, PROJ le squelette de projet,
# NAMES exemples de noms de fichiers, KEEP durées de conservation, SRC les sources.
import importlib.util,pathlib
sp=importlib.util.spec_from_file_location('old',pathlib.Path(__file__).resolve().parents[1]/'riso/content.py'); old=importlib.util.module_from_spec(sp); sp.loader.exec_module(old)
TOOLS,AUTO,ROUT,PROJ,NAMES,KEEP,SRC=old.TOOLS,old.AUTO,old.ROUT,old.PROJ,old.NAMES,old.KEEP,old.SRC
