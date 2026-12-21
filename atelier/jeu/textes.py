"""Les textes du jeu : les 10 étapes pour débutants, et le niveau secret.

C'est ici qu'on corrige un texte des étapes 1 à 10. Le guide PDF a ses propres
textes (dossier iso/) : à chaque édition, mettre à jour les deux.

Les zones du niveau secret, elles, reprennent les gestes du guide. On ne
recopie rien : on donne leur référence, voir SECRET plus bas.

Règles d'écriture : un geste à la fois, une phrase de 15 mots au plus,
un bouton seulement s'il y a quelque chose à ouvrir. Toujours dire ce qu'est
un outil, et à quoi il sert, avant de demander quoi que ce soit.
"""

# Le geste de deux minutes, avant l'étape 1 : il fait éclore l'œuf
ECHAUFFEMENT = ("Mets un code sur ton téléphone", "Au moins 6 chiffres. Pas ta date de naissance.")

# Chaque étape :
#   t titre, p promesse, u durée des gestes (estimation maison)
#   a dessin dans le décor (voir art.py), x objet en plus : [dessin, échelle]
#   g les gestes : (titre, phrase, bouton, à déplier)
#       bouton    : (texte, nom du site, adresse), ou None
#       à déplier : (titre, phrase, bouton...), pour un cas particulier ;
#                   ou une liste de ces cas, montrés côte à côte ; ou None
#   o où ça se passe, geste par geste : ordi, tel, deux (l'un ou l'autre), papier, ou None
#   k « en savoir plus » : (rang du geste concerné en partant de 0, question, réponse[, bouton])
#   r la récompense : (identifiant, message), ou None pour un simple bébé
#   c la chouette : (quand on part sans rien faire, avant de valider l'étape)
ETAPES = [
dict(t="Tes mots de passe", p="Un coffre-fort les retient à ta place. Toi, tu n'en retiens qu'un.", u="20 min", a="s1", x=["cle", .8],
 o=["deux", "deux", "papier", "deux"],
 g=[("Installe Bitwarden", "C'est un coffre-fort gratuit, qui retient tous tes mots de passe à ta place.", ("Installer Bitwarden", "Bitwarden", "https://bitwarden.com/download/"), None),
    ("Crée la clé du coffre", "Bitwarden demande un mot de passe. Prends cinq mots au hasard, écris-les sur papier.", None, None),
    ("Complète la feuille", "Ajoute le mot de passe de ta boîte mail, en secours. Range-la loin de l'ordi.", None, None),
    ("Range un premier mot de passe", "Connecte-toi à un site, et laisse Bitwarden l'enregistrer.", None, None)],
 k=[(0, "Pourquoi j'en aurais besoin ?", "Parce qu'on met souvent le même mot de passe partout. Un seul site piraté, et on l'essaie sur tous les autres. Avec un coffre-fort, chaque site a le sien, et tu n'as rien à retenir."),
    (1, "Cinq mots, c'est vraiment solide ?", "Oui, s'ils sont tirés au hasard et sans rapport entre eux. Long vaut mieux que tordu, et c'est plus facile à retenir."),
    (1, "Pourquoi une feuille en papier ?", "Si tu perds ces cinq mots, Bitwarden ne peut pas te la redonner. Et sur un nouvel appareil, il envoie un code à ta boîte mail. Sans le mot de passe du mail, tu restes dehors."),
    (1, "Et si Bitwarden se fait pirater ?", "Tes mots de passe y sont chiffrés, et tes cinq mots servent de clé. C'est pour ça qu'ils ne doivent servir nulle part ailleurs."),
    (0, "Autre choix : Proton Pass", "Gratuit et open source lui aussi, pratique si tu passes chez Proton à l'étape 5. Crée d'abord ton adresse Proton Mail, et inscris-toi avec elle. Avec ton adresse Gmail, tu ne pourrais plus relier Gmail ensuite.", ("Voir Proton Pass", "Proton Pass", "https://proton.me/fr/pass"))],
 r=("luge", "Tu gagnes la luge ! Elle file plus vite que les skis."),
 c=("Donc ton mot de passe reste le prénom du chat, suivi de 2019. D'accord.", "Les cinq mots et le mot de passe du mail sont sur papier, loin de l'ordi ?")),

dict(t="Ton navigateur", p="Moins de pubs, moins de pistage, en dix minutes.", u="10 min", a="s5", x=None,
 o=["deux", "ordi", "ordi", "deux"],
 g=[("Installe Firefox", "Pour aller sur Internet, comme Chrome, mais sans Google. C'est gratuit.", ("Télécharger Firefox", "Firefox", "https://www.firefox.com/fr/"), None),
    ("Récupère tes favoris", "Firefox te le propose au démarrage. Dis oui.", None, None),
    ("Ajoute uBlock Origin", "Il bloque les pubs. Tu n'as rien à régler.", ("Ajouter uBlock Origin", "uBlock Origin", "https://addons.mozilla.org/fr/firefox/addon/ublock-origin/"), None),
    ("Garde Firefox", "Quand il propose d'être ton navigateur par défaut, accepte.", None, None)],
 k=[(0, "C'est quoi le problème avec Chrome ?", "Chrome marche très bien. Mais il appartient à Google, qui vit de la pub, et il a viré uBlock Origin, l'un des meilleurs bloqueurs. Edge prend le même chemin. Firefox le garde."),
    (2, "On peut encore bloquer les pubs sur Chrome ?", "Oui, avec d'autres bloqueurs. Une étude de 2026 les trouve à peu près aussi efficaces. La vraie différence, c'est à qui tu confies ta navigation."),
    (2, "Et sur mon téléphone ?", "Sur Android, Firefox accepte aussi uBlock Origin. Sur iPhone, non.")],
 r=("masque", "Tu gagnes le masque anti-pub ! Les pubs tombent avant même que tu arrives."),
 c=("Tu vas continuer à fermer des pop-ups à la main. Courageux.", "Firefox s'ouvre bien quand tu cliques sur un lien ?")),

dict(t="Tes documents", p="Écrire, compter, présenter. Sans abonnement.", u="15 min", a="s15", x=None,
 o=["ordi", "ordi", "ordi"],
 g=[("Installe LibreOffice", "Comme Word et Excel, mais gratuit et sans compte. Le don est facultatif.", ("Télécharger LibreOffice", "LibreOffice", "https://www.libreoffice.org/download/"), None),
    ("Ouvre un vrai document", "Prends un de tes fichiers Word ou Excel, et ouvre-le avec.", None, None),
    ("Enregistre-le en .docx", "Comme ça, tout le monde pourra l'ouvrir.", None, None)],
 k=[(0, "Pourquoi pas Word ?", "Word marche très bien aussi. Mais il est souvent vendu par abonnement, et il appartient à Microsoft. Pour une lettre, un CV ou un budget, LibreOffice suffit."),
    (1, "Mes fichiers vont-ils s'ouvrir ?", "Presque toujours. Une mise en page compliquée peut bouger un peu. Travaille sur une copie, et garde l'original."),
    (2, "Je peux résilier Microsoft 365 ?", "Attends d'avoir récupéré tes fichiers sur OneDrive.")],
 r=("thermos", "Un thermos de chocolat ! Une gorgée, et tu accélères."),
 c=("Payer tous les mois pour écrire une liste de courses. Je ne juge pas. Si, un peu.", "Tu as ouvert un vrai fichier à toi, pas juste le logiciel ?")),

dict(t="Tes trois copies", p="L'ordi lâche ? Tu râles, et tu retrouves tout.", u="1 h", a="s11", x=None,
 o=["ordi", "ordi", "ordi", None],
 g=[("Rassemble ce qui compte", "Sur l'ordi, crée un dossier « À sauver ». Glisses-y tes photos et tes papiers.", None, None),
    ("Copie-le sur un disque", "Branche un disque externe et glisse le dossier dessus. Ouvre trois fichiers pour vérifier.", None, None),
    ("Débranche-le", "Un disque débranché ne craint ni virus ni fausse manip.", None, None),
    ("Mets une copie ailleurs", "Un second disque chez quelqu'un de confiance, par exemple.", None, None)],
 k=[(0, "Et les photos du téléphone ?", "Branche le téléphone à l'ordi avec son câble. Il s'ouvre comme une clé USB : copie le dossier DCIM."),
    (1, "Quel disque acheter ?", "Un disque externe USB de 1 To, vers 60 € en grande surface. Prends-en deux, pour la copie ailleurs."),
    (0, "Pourquoi trois ?", "L'original sur l'ordi, une copie chez toi, une copie ailleurs. Une panne, un vol ou un incendie n'emporte pas les trois d'un coup."),
    (1, "J'ai déjà iCloud ou Google Photos", "C'est pratique, mais ce que tu effaces sur le téléphone s'efface souvent aussi là-bas. Ça ne remplace pas une copie."),
    (3, "Chez quelqu'un, on peut tout lire ?", "Oui, sauf si le disque est chiffré. Choisis bien la personne, et laisse de côté les papiers sensibles.")],
 r=("cape", "Tu gagnes la cape ! Garde Espace appuyé pour planer."),
 c=("Un disque ne prévient pas avant de lâcher. Moi, je préviens.", "Le disque est débranché, et tu as ouvert trois fichiers dessus ?")),

dict(t="Adieu Gmail", p="On déménage en douceur, sans rien perdre.", u="40 min", a="s10", x=None,
 o=["deux", "ordi", "deux", None],
 g=[("Crée ton adresse Proton Mail", "Une boîte mail gratuite et sans pub. Note son mot de passe sur ta feuille.", ("Créer mon adresse", "Proton Mail", "https://proton.me/fr/mail"), ("Pas de Gmail ?", "Passe à l'étape suivante, ou crée ton adresse quand même.", None)),
    ("Relie Gmail", "Tes nouveaux mails arriveront tout seuls chez Proton.", ("Voir comment faire", "l'aide de Proton (en anglais)", "https://proton.me/support/switch-from-gmail-to-proton"), None),
    ("Préviens les importants", "Banque, impôts, Ameli, employeur. Le reste suivra.", None, None),
    ("Garde Gmail ouvert", "Il sert encore à récupérer tes vieux comptes.", None, None)],
 k=[(0, "Pourquoi quitter Gmail ?", "Il marche très bien. Mais Google vit de la pub, et ta boîte raconte toute ta vie. Proton vit des abonnements payants."),
    (0, "C'est vraiment gratuit ?", "Oui, avec 1 Go. Mais sans connexion pendant un an, Proton peut supprimer un compte gratuit."),
    (1, "Et la place, ça suffit ?", "L'import prend les mails récents, et s'arrête à 80 % de la place. Tu peux l'annuler et garder le lien. En gratuit, on relie une seule adresse Gmail."),
    (2, "Mes contacts restent chez Gmail, Google lit quand même ?", "Oui, leur côté reste chez Google. Mais plus le tien.")],
 r=None,
 c=("Tes milliers de mails non lus te disent à demain. Comme hier.", "Tu t'es envoyé un mail d'essai, et il est arrivé ?")),

dict(t="La double authentification", p="On te vole ton mot de passe ? Il ne suffit plus.", u="20 min", a="s2", x=None,
 o=["deux", "papier", "deux"],
 g=[("Protège ta boîte mail", "En plus du mot de passe, on te demandera un code. Choisis ta boîte :", None,
     [("Proton", "Proton n'envoie pas de SMS, il faut une appli de codes. Installe Ente Auth, note son mot de passe sur ta feuille, puis suis l'aide.", ("1. Installer Ente Auth", "Ente Auth", "https://ente.com/auth/"), ("2. Voir l'aide de Proton", "l'aide de Proton", "https://proton.me/fr/support/2fa-authenticator-app")),
      ("Google", "Un code par SMS suffit pour commencer. Google appelle ça « validation en deux étapes ».", ("Voir l'aide de Google", "l'aide de Google", "https://support.google.com/accounts/answer/185839?hl=fr")),
      ("Autre", "Ouvre les réglages de ta boîte, rubrique Sécurité. Cherche « double authentification » ou « validation en deux étapes », et choisis le SMS. Rien ? Cherche sur Internet le nom de ta boîte, suivi de « double authentification ».")]),
    ("Note les codes de secours", "Ajoute-les à ta feuille. Ils servent si tu perds ton téléphone.", None, None),
    ("Fais pareil ailleurs", "Ton ancienne boîte si tu l'as gardée, PayPal, puis tes réseaux sociaux.", None, None)],
 k=[(0, "Pourquoi le mail d'abord ?", "Avec ta boîte mail, on peut réinitialiser presque tous tes autres mots de passe."),
    (0, "Un SMS, ça suffit vraiment ?", "Selon une étude de Google, il bloque 96 % des hameçonnages de masse. Ce n'est pas parfait, mais c'est bien mieux que rien."),
    (2, "Mieux que le SMS : Ente Auth", "Une appli gratuite et open source, qui affiche des codes à six chiffres. Note d'abord son mot de passe et sa clé de récupération sur ta feuille.", ("Voir Ente Auth", "Ente Auth", "https://ente.com/auth/"))],
 r=None,
 c=("Une seule serrure, et la clé sous le paillasson.", "Les codes de secours sont sur la feuille, pas dans le téléphone ?")),

dict(t="Ton téléphone", p="Plus calme, et inutile pour un voleur.", u="20 min", a="s6", x=None,
 o=["tel", "tel", "tel"],
 g=[("Active l'antivol", "Dans Paramètres, cherche « vol ». Marche sur iPhone et Android.", None, None),
    ("Fais taire les applis", "Garde les notifications des humains. Coupe les autres.", None, None),
    ("Fais le ménage", "Supprime les applis non ouvertes depuis trois mois.", None, None)],
 k=[(0, "Où c'est sur iPhone ?", "Réglages, Face ID et code, puis « Protection en cas de vol de l'appareil »."),
    (0, "Où c'est sur Android ?", "Paramètres, Google, Tous les services, puis « Protection contre le vol ». Sur un Samsung récent : Sécurité et confidentialité, puis Protection de l'appareil perdu.", ("Voir l'aide de Google", "l'aide de Google", "https://support.google.com/android/answer/15146908?hl=fr")),
    (2, "Supprimer une appli, ça supprime mon compte ?", "Non. Vérifie quand même qu'elle ne garde rien d'important, comme des photos ou des billets.")],
 r=None,
 c=("Combien de notifications depuis le début de la piste ? Je demande, c'est tout.", "Tu as vraiment supprimé des applis, ou tu les as rangées dans un dossier ?")),

dict(t="Ton argent", p="Personne ne se sert sans que tu le saches.", u="15 min", a="s3", x=["loupe", .85],
 o=["tel", None, "deux"],
 g=[("Active les alertes", "Dans l'appli de ta banque : une alerte à chaque paiement.", None, None),
    ("Retiens ce réflexe", "« La banque » appelle ? Raccroche, et rappelle le numéro de ta carte.", None, None),
    ("Protège tes papiers", "Avant d'envoyer ta carte d'identité, écris dessus à qui elle est destinée.", ("Ouvrir Filigrane Facile", "Filigrane Facile", "https://filigrane.beta.gouv.fr/"), None)],
 k=[(0, "Et mon IBAN ?", "Seul, il ne donne pas accès à ton argent. Surveille quand même tes prélèvements : un fichier national de comptes a fuité début 2026."),
    (1, "La banque n'appelle jamais ?", "Si, parfois. Mais elle ne te demandera pas un code, ni de valider un paiement. Rappeler toi-même règle la question."),
    (2, "À quoi ça sert ?", "Si on vole la copie, elle est plus dure à réutiliser ailleurs. L'outil est public et gratuit.")],
 r=None,
 c=("Si quelqu'un paie avec ta carte ce soir, tu l'apprends quand ?", "L'alerte de paiement, tu l'as déjà vue s'afficher une fois ?")),

dict(t="Ton ordi", p="À jour, plus léger, tranquille.", u="40 min", a="s4", x=None,
 o=["ordi", "ordi", "ordi"],
 g=[("Installe les mises à jour", "Celles que tu repousses depuis trois semaines. Oui, celles-là.", None, None),
    ("Regarde ta version", "Touche Windows + R, puis tape winver. Sur Mac, passe.", None, ("J'ai Windows 10", "Passe à Windows 11 si ton ordi le permet. Sinon, inscris-toi aux mises à jour prolongées.", ("Voir comment faire", "Microsoft", "https://www.microsoft.com/fr-fr/windows/extended-security-updates"))),
    ("Fais le ménage", "Supprime les logiciels que tu n'ouvres jamais.", None, None)],
 k=[(0, "Pourquoi mettre à jour ?", "Une mise à jour bouche souvent des trous que des pirates connaissent déjà."),
    (1, "C'est grave, Windows 10 ?", "Microsoft ne le protège plus par défaut. En Europe, les mises à jour prolongées sont gratuites jusqu'au 12 octobre 2027, avec un compte Microsoft."),
    (2, "Il me faut un antivirus payant ?", "Non. Celui de Windows suffit si l'ordi est à jour.")],
 r=None,
 c=("Me le rappeler demain. Me le rappeler demain. Me le rappeler demain.", "L'ordi a redémarré, et il ne réclame plus rien ?")),

dict(t="Tes fichiers", p="Quatre dossiers, et un bureau qui respire.", u="20 min", a="s8", x=None,
 o=["ordi", "ordi", "ordi", "ordi"],
 g=[("Crée quatre dossiers", "À trier, Papiers, Photos, Archives.", None, None),
    ("Vide ton bureau", "Glisse tout dans « À trier ». Oui, tout.", None, None),
    ("Archive sans ouvrir", "Ce qui dort depuis deux ans va dans « Archives ».", None, None),
    ("Trie dix minutes", "Puis arrête-toi. Le reste attendra.", None, None)],
 k=[(0, "Pourquoi si peu de dossiers ?", "Plus il y en a, plus on hésite. Dans une étude sur 296 personnes, chaque niveau de plus ajoutait 2 secondes de recherche."),
    (3, "Je ne devrais pas tout classer ?", "Non. C'est le meilleur moyen d'abandonner. Range ce qui vit, archive le reste.")],
 r=None,
 c=("« Nouveau dossier (4) » te remercie de ta fidélité.", "Ton bureau est vide ? Vide, vide ?")),
]

# ---------- Le niveau secret ----------
# Chaque zone : titre, promesse, durée, dessin, il te faut,
#   d les gestes « D'abord », s les sections (titre, gestes), w à savoir, c la chouette.
# Un geste s'écrit avec sa place dans le guide (iso/c2.py), en comptant à partir de 0 :
#   '3d2'    étape 4 du guide, 3e geste « D'abord »
#   '3s0_1'  étape 4 du guide, 1re section, 2e geste
#   '3s0'    toute la section, sauf les gestes déjà pris ailleurs
#   ou bien, simplement, le texte d'un geste propre au jeu
SECRET = [
dict(t="La forteresse", p="Pour ceux qui ferment à double tour, puis vérifient.", u="2 h", a="s16", n="Bitwarden, ta feuille, le code au dos de la box",
 d=['0d3', '0d4', '1d0', '1d1', '1d2'],
 s=[("Finir les mots de passe", ['1d3', '1s0', '0s1_3']), ("Le kit papier", ['0s0']), ("Les fuites", ['1s1']), ("Les fils à couper", ['1s2']), ("La box", ['4d2', '4s1'])],
 w=1, c=("La box s'appelle encore « Livebox-A3F2 », je parie.", "Le fichier d'export est supprimé, corbeille comprise ?")),
dict(t="Ni vu ni connu", p="Ce qu'on sait de toi, en beaucoup moins.", u="1 h", a="s17", n="tes comptes, tes derniers relevés",
 d=['2s2_0', '2s2_1', '4s0_1'],
 s=[("Traces", ['2s2']), ("Navigateur", ['4d3', '4s0']), ("Banque", ['2s0']), ("Identité", ['2s1'])],
 w=4, c=("Google sait où tu étais mardi. Toi, tu t'en souviens ?", "L'historique est coupé, et l'ancien est effacé ?")),
dict(t="Le téléphone libre", p="Le même téléphone, mais il travaille pour toi.", u="45 min", a="s6", n="juste ton téléphone",
 d=['5s2_0', '5s2_1', '5s2_3', '0s1_2'],
 s=[("Protéger", ['5s0']), ("Alléger", ['5s1']), ("Aller plus loin", ['5s2'])],
 w=5, c=("Ton téléphone te remercie de le laisser tranquille. Enfin, son fabricant.", "Un proche au moins est passé sur Signal avec toi ?")),
dict(t="L'ordi de l'extrême", p="Illisible pour un voleur, et peut-être sans Windows.", u="2 h", a="s18", n="du papier, une clé USB pour tester Linux",
 d=['3d2', '3d3', '3s2_4'],
 s=[("Protéger", ['3s0']), ("Nettoyer", ['3s1']), ("Se libérer", ['3s2'])],
 w=None, c=("On te vole l'ordi dans le train, on lit tout. Voilà, c'est dit.", "La clé de récupération est sur papier, et pas seulement dans l'ordi chiffré ?")),
dict(t="L'archiviste", p="Chaque fichier a une place, et une seule.", u="un après-midi", a="s7", n="l'ordi, un scanner ou ton téléphone",
 d=['6d0', '6d1', '6d2', '6d3'],
 s=[("Un projet, toujours le même squelette", ['6s0']), ("Nommer pour retrouver", ['6s1']), ("Trier", ['7d1', '7s0']), ("Disques, clés et nuages", ['7s1']), ("Papiers", ['8d0', '8d1', '8s0']), ("Photos", ['8d2', '8d3', '8s1'])],
 w=6, i='PAP', c=("Dix ans de photos sur un seul téléphone. Et il est où, là, ton téléphone ?", "Les huit dossiers existent pour de vrai, là, sur ton ordi ?")),
dict(t="Le pilote automatique", p="La machine s'en souvient, ta tête s'en libère.", u="1 h 30", a="s12", n="deux disques externes",
 d=['10d1', '10d2', '10d3', '11d1'],
 s=[("Le deuxième disque", ['10s0']), ("La copie ailleurs", ['10s1']), ("En continu", ['11s0']), ("Quand ça arrive", ['11s1']), ("À date fixe", ['11s2']), ("Ta boîte mail", ['9d2', '9d3', '9s1']), ("Agenda, notes, tâches", ['9s2'])],
 w=11, c=("Tu vas donc y penser toi-même, tous les jours. Bon courage.", "Tu as restauré un dossier, ou tu supposes que ça marche ?")),
dict(t="Ton NAS", p="Ton nuage à toi, dans ton salon.", u="un week-end", a="s13", n="un NAS, des disques, du temps",
 d=['12d0', '12d1', '12d2', '12d3'],
 s=[("Les fondations", ['12s0']), ("Une appli à la fois", ['12s1']), ("Le grand saut", ['12s2'])],
 w=12, c=("Tu as le droit de passer. Mais j'ai vu comment tu regardais les disques.", "Aucune appli n'est ouverte sur Internet, tu as vérifié ?")),
dict(t="La cordée", p="Tu es équipé. Maintenant, fais monter quelqu'un avec toi.", u="1 h", a="s19", n="quelqu'un que tu aimes bien, et un café",
 d=["Choisir une personne : un parent, une amie, ce pote qui a le même mot de passe partout", "Installer Bitwarden avec elle. C'est elle qui clique, toi tu gardes les mains dans les poches", "Lui montrer Firefox et uBlock Origin sur son site préféré", "Prendre une date pour ses trois copies, et apporter le disque"],
 s=[("Ta fiche d'urgence, sur papier", ["Le numéro d'opposition de ta carte bancaire", "Le numéro de ton opérateur mobile, pour bloquer la ligne", "L'IMEI de ton téléphone : taper *#06# pour l'afficher", "L'endroit où se trouve ta copie hors de chez toi"]),
    ("Si un compte est piraté", ["Changer le mot de passe depuis un appareil sain", "Déconnecter toutes les sessions", "Vérifier qu'aucune règle ne transfère tes mails ailleurs", "Demander de l'aide sur 17cyber.gouv.fr, le service public"]),
    ("Si on te vole ou t'arnaque", ["Carte : faire opposition, puis contester. Tu as 13 mois pour un débit frauduleux", "Téléphone : le verrouiller à distance, bloquer la ligne, porter plainte", "SMS ou appel louche : le signaler au 33700"])],
 w=None, c=("Tu redescends sans avoir aidé personne. Je le note, tout là-haut.", "C'est bien la personne qui a cliqué, du début à la fin ?")),
]

# Les boutons « Le faire maintenant » du niveau secret : référence du geste, nom, site officiel
LIENS_SECRET = {
 '0d3': ("Ente Auth", "https://ente.com/auth/"),
 '1d0': ("le mode d'emploi", "https://bitwarden.com/help/import-data/"),
 '3s2_4': ("Linux Mint", "https://www.linuxmint.com/download.php"),
 '8d1': ("NAPS2", "https://www.naps2.com/"),
 '10d1': ("KopiaUI", "https://kopia.io/docs/installation/"),
 '11d1': ("UniGetUI", "https://devolutions.net/unigetui/"),
 '12d0': ("OpenMediaVault", "https://www.openmediavault.org/download.html"),
 '12d3': ("WireGuard", "https://www.wireguard.com/install/"),
}

# ---------- La conversion des parties commencées avant le 21 décembre 2026 ----------
# Ancien geste (jeu en 13 étapes) : les gestes des 10 étapes qu'il valide.
# Les gestes passés au niveau secret sont convertis tout seuls par data.py.
ANCIENS = {
 '0s1_1': ['0e'], '0d0': ['0d0', '0d3'], '0d1': ['0d1'], '0s0_0': ['0d2'],
 '4d0': ['1d0', '1d1', '1d3'], '4d1': ['1d2'], '3s2_0': ['2d0'],
 '10d0': ['3d0'], '0s2_0': ['3d1', '3d2'], '10s1_0': ['3d3'],
 '0d4': ['5d0'], '0s0_1': ['5d1'],
 '9d0': ['4d0'], '9d1': ['4d1'], '9s0_0': ['4d2'], '9s0_2': ['4d3'],
 '5d0': ['6d0'], '5d1': ['6d0'], '5d2': ['6d1'], '5d3': ['6d2'],
 '0s1_0': ['8d0'], '3d0': ['8d1'], '3s1_0': ['8d2'],
 '2d0': ['7d0'], '2d1': ['7d1'], '2d2': ['7d2'],
 '6d0': ['9d0'], '7d0': ['9d1'], '7d2': ['9d2'], '7d3': ['9d3'],
}
# Déjà couverts par les 10 étapes, ou reformulés : volontairement absents du niveau secret
# (« À son compte », l'étape 14 du guide, est trop particulière pour le jeu : elle reste dans le PDF)
COUVERTS = {'0d2', '0s2_1', '3d1', '9s0_1', '11d0', '11d2'}
