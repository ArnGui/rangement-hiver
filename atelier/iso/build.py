"""Fabrique le guide PDF, en deux versions : couleur et éco-encre.

Usage, depuis le dossier iso/ :
    python3 build.py

Le guide est d'abord écrit en HTML (une <section class="page"> par page A4),
avec ses styles. Puis un navigateur sans fenêtre (Playwright + Chromium)
l'ouvre, ajuste la mise en page (colonnes équilibrées, scènes à la bonne
taille) et l'imprime en PDF dans public/guide/, d'où le site le sert.

Les textes sont dans content.py et c2.py, les dessins dans scenes.py.
"""
# Les textes (content, c2), les dessins (scenes) et les polices (fonts)
import re,sys; from scenes import *; from content import *; from fonts import FONTS; import c2
# Les titres courts des étapes, pour le sommaire et la piste
N=["L'essentiel","Comptes, mots de passe","Argent, identité, traces","L'ordinateur","Navigateur et box","Le smartphone","Construire ses dossiers","Trier l'existant","Papiers et photos","Mails, agenda, notes","Sauvegarder","Automatiser","Préparer son NAS"]
# Le chapitre de l'étape i (de 1 à 14) : 0 Protéger, 1 Nettoyer, 2 Ranger, 3 Faire durer
def chap(i): return 0 if i<4 else 1 if i<7 else 2 if i<11 else 3
# La feuille de style du guide. Les tailles sont en millimètres (mm) et en points (pt),
# les unités de l'imprimé. __FOND__ sera remplacé par la couleur de fond de la version.
css=FONTS+'''
@page{size:210mm 297mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font:400 11pt/1.3 N;color:#33162B;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;break-after:page;background:__FOND__}
.full{position:absolute;inset:0;width:210mm;height:297mm}.sc{position:absolute;left:14mm;width:182mm;height:84mm;overflow:visible}
h1,h2,h3,.m{font-family:M;font-weight:800;color:#D9305F}h1{font-size:47pt;line-height:1.02;letter-spacing:-.01em;position:absolute;left:17mm;top:17mm}h2{font-size:25pt;line-height:1.05}
.hd{position:absolute;left:14mm;right:14mm;top:13mm}.chip{display:inline-block;font:800 10.5pt/1 M;padding:1.7mm 3mm 1.5mm;border-radius:1.6mm;border:.45mm solid #D9305F;color:#33162B;vertical-align:middle}.of{font:700 10.5pt/1 M;color:#D9305F;margin-left:3mm}
.pr{font-size:13pt;font-weight:600;margin-top:1.6mm;max-width:178mm}.meta{position:absolute;right:0;top:.6mm;text-align:right;font-size:10.5pt}.dot{display:inline-block;width:3.2mm;height:3.2mm;border-radius:50%;border:.45mm solid #D9305F;background:#fff;margin-left:.8mm;vertical-align:-.3mm}.dot.on{background:#D9305F}
.pan{position:absolute;left:12mm;right:12mm;bottom:23mm;background:#fff;border:.7mm solid #D9305F;border-radius:3.4mm;padding:4.6mm 5.4mm 3.6mm}
.need{font-size:10.5pt;margin-bottom:2.6mm}.need b{font-family:M;color:#D9305F;font-size:10pt}
.first{border-radius:2.4mm;padding:3.4mm 4.4mm 1.9mm;border:.45mm solid #D9305F;margin-bottom:3.4mm}.first .m{font-size:14pt;line-height:1;margin-bottom:2.4mm}.first .m span{font:600 10.5pt/1 N;color:#33162B;margin-left:2.4mm}.first li{font-size:12pt;font-weight:600;line-height:1.24}
ul.c{list-style:none}ul.c li{position:relative;padding-left:6.4mm;margin-bottom:1.55mm;break-inside:avoid}ul.c li::before{content:"";position:absolute;left:0;top:.55mm;width:3.7mm;height:3.7mm;border:.5mm solid #D9305F;border-radius:.9mm;background:#fff}.first ul.c li{padding-left:7.4mm;margin-bottom:1.7mm}.first ul.c li::before{width:4.4mm;height:4.4mm;top:.35mm}
.cols{columns:2;column-gap:7mm}.sec{margin-bottom:2.6mm}.sec h3{font-size:12pt;line-height:1.1;margin-bottom:1.7mm;break-after:avoid}.let{display:inline-block;width:5.6mm;height:5.6mm;border:.45mm solid #D9305F;border-radius:1.3mm;text-align:center;font:800 11pt/5mm M;color:#33162B;margin-right:1.8mm}
b.o{font-weight:700;color:#0B5A53}sup{font-size:7.4pt;line-height:0;color:#D9305F;font-weight:700}a{color:#B3224F;text-decoration:none}
.why{border-left:1mm solid #D9305F;padding:.4mm 0 .4mm 3.4mm;margin:1mm 0 1mm;font-size:11pt;max-width:172mm}
.ft{position:absolute;left:14mm;right:14mm;bottom:9.6mm;height:10mm;display:flex;align-items:center;justify-content:space-between}.ft span{font-size:9.6pt}.ft .m{font-size:11pt}
table{border-collapse:collapse;width:100%}th{font:800 10.5pt/1.1 M;color:#D9305F;text-align:left;padding:0 2mm 1.6mm 0;border-bottom:.6mm solid #D9305F}td{padding:1.45mm 2mm 1.4mm 0;border-bottom:.25mm solid #EFB9C8;vertical-align:top;line-height:1.22}
.bx{display:inline-block;width:3.8mm;height:3.8mm;border:.5mm solid #D9305F;border-radius:.9mm;vertical-align:-.6mm}.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:2.6mm;margin:1.6mm 0 3mm}.g4 div{border:.45mm solid #D9305F;border-radius:1.8mm;padding:2.4mm 2.6mm;line-height:1.2}.g4 b{font:800 11pt/1 M;display:block;margin-bottom:1.4mm}
.keep{columns:2;column-gap:8mm;margin:1mm 0 3mm}.keep div{display:flex;justify-content:space-between;gap:3mm;padding:.75mm 0;border-bottom:.25mm solid #EFB9C8;break-inside:avoid}.keep b{text-align:right}h3.k{font-size:12pt;margin:0 0 1.4mm}

.pan.big{overflow:hidden;top:14mm;bottom:20mm}.pan.big h2{margin-bottom:3mm}.lead{font-size:13.5pt;line-height:1.4}.pan.big td{padding:1.95mm 2mm 1.85mm 0}.pan.big .why{margin:2mm 0}.data{display:flex;align-items:center;gap:6mm;background:#FBEE86;border:.5mm solid #D9305F;border-radius:2.4mm;padding:3.4mm 6mm;margin:6mm 0}.data b{font:800 35pt/1 M;color:#D9305F;white-space:nowrap}
.ig li{margin:0 0 2.1mm 5mm}.src{padding-left:7mm;font-size:10.5pt;line-height:1.26}.src li{margin-bottom:.9mm}.fill td{height:9.4mm;vertical-align:bottom}.fill td:first-child{width:70mm}
.chip{border:0!important}.need2{font-size:11pt;margin-top:.8mm}
ul.c li::before,.bx{border:.3mm solid #7A5C70!important;border-radius:.7mm!important}sup{color:#33162B}
.p2{position:absolute;left:12mm;right:12mm;bottom:22.4mm;background:#fff;border-radius:4mm;overflow:hidden;display:grid;grid-template-columns:70mm 1fr}
.p2 .d{padding:6.4mm 5.4mm 5.4mm 7mm;display:flex;flex-direction:column}.dt{font:800 16pt/1 M;color:#B3224F}.of{color:#33162B!important}.dt span{display:block;font:400 11pt/1.25 N;color:#33162B;margin:1.8mm 0 3.6mm}
.p2 .d li{font-size:12pt;font-weight:600;line-height:1.24;margin-bottom:2.7mm;padding-left:7mm}.p2 .d li::before{width:4.1mm;height:4.1mm;top:.45mm}.p2 .d .n{margin-top:auto;padding-top:4mm;line-height:1.3}
.hd{z-index:2}.nb{white-space:nowrap}.dt span{text-wrap:balance}.d li,.q li,.q p,.n{text-wrap:pretty}.dk{width:100%}.dk th{color:#33162B;font-size:10pt}.dk td{height:8.6mm}.p2 .q{padding:6.4mm 4.6mm 1.6mm 8mm}.t{font:700 11.5pt/1.2 M;color:#33162B;margin-bottom:2mm}.q ul{margin-bottom:4.4mm}.q ul.c li{margin-bottom:1.5mm}.q p{margin-bottom:2mm}
.k2{display:inline-block;width:5.4mm;height:5.4mm;border-radius:1.2mm;font:800 10.5pt/5.5mm M;text-align:center;margin-right:2mm}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:2mm;margin-bottom:3mm}.g2 div{border-radius:1.8mm;padding:2.2mm 2.6mm;line-height:1.2}.g2 b{font:700 10.5pt/1 M;display:block;margin-bottom:1.2mm}
.ren div{display:grid;grid-template-columns:32mm 1fr;padding:1mm 0}.ren{margin-bottom:2mm}.kp{margin-bottom:4mm}.kp div{display:grid;grid-template-columns:38mm 1fr;padding:.62mm 0}.kp div:nth-child(odd){background:#FBEFEA}.kp span,.kp b{padding:0 2mm}
.pan.big{border:0;border-radius:4mm;padding:7mm 7.4mm}td{border-bottom-color:#E3D9DF}th{border-bottom-width:.4mm}.pan.big h3.k{color:#33162B}.data{border:0}.why{border:0;padding-left:0}.pan.big .why{margin:1.6mm 0}
'''
# Met en gras (classe o) les outils écrits entre *étoiles*, et empêche de couper
# les noms de dossiers (10_PERSO...) en fin de ligne. Le code *#06# est protégé.
def bo(t):
    t=re.sub(r'(\d\d_[A-Z-]+|2027-02_[\w-]+)',r'<span class="nb">\1</span>',t)
    return re.sub(r'\*([^*]+)\*',r'<b class="o">\1</b>',t.replace('*#06#','@@')).replace('@@','*#06#')
ul=lambda x:'<ul class="c">'+''.join(f'<li>{bo(i)}</li>' for i in x)+'</ul>'
# Les sections « Pour aller plus loin » d'une étape, sur deux colonnes équilibrées (classe bal)
def secs(S,pc): return '<div class="cols bal">'+''.join(f'<div class="sec"><h3>'+(f'<span class="let" style="background:{pc}">{l}</span>' if l else '')+f'{t}</h3>{ul(x)}</div>' for l,t,x in S)+'</div>'
# Les contenus particuliers de certaines étapes (schémas, tableaux)
def special(k,pc):
    if k=='PROJ': return '<h3 class="k">Un projet, toujours le même squelette</h3><p>Un déménagement, un voyage, un mariage, un dossier à monter : dans 30_PROJETS, on copie les quatre mêmes sous-dossiers.</p><div class="g4">'+''.join(f'<div style="background:{c}"><b>{a}</b>{b}</div>' for (a,b),c in zip(PROJ,(PB,PY,PO,PT)))+'</div>'+ul(["Créer ce modèle vide dans 60_RESSOURCES, prêt à copier"])+names()
    if k=='TRI': return secs(TRI,pc)
    if k=='PAP': return secs(PAP,pc)+'<h3 class="k">Combien de temps garder ses papiers, au minimum<sup>12</sup></h3><div class="keep">'+''.join(f'<div><span>{a}</span><b>{b}</b></div>' for a,b in KEEP)+'</div>'
    if k=='AUTO': return '<table><tr><th></th><th>Ce qui tournera sans toi</th><th>Avec quoi</th><th>Rythme</th></tr>'+''.join(f'<tr><td style="width:7mm"><i class="bx"></i></td><td><b>{a}</b></td><td>{b}</td><td style="white-space:nowrap">{c}</td></tr>' for a,b,c in AUTO)+'</table>'
# Le tableau « Nommer pour retrouver » : des noms de fichiers avant et après
def names(): return '<h3 class="k" style="margin-top:3mm">Nommer pour retrouver : la date d\'abord</h3><table><tr><th>Avant</th><th>Après</th></tr>'+''.join(f'<tr><td>{a}</td><td><b class="o">{b}</b></td></tr>' for a,b in NAMES)+'</table><p style="margin-top:1.6mm">Et plus jamais « final2 » : v01, v02, v03. Sans accents ni espaces.</p>'
# Une petite vignette : un bout de piste enneigée, avec la chouette dans la pose donnée
def vign(h,pose):
    g=I(2.1,0,0,.4)
    # (La ligne suivante ne fait rien, à cause du « if False » : c'est le vestige d'un essai.)
    for a,b,s in ((-9,-1,1.5),(-6.4,1.2,1.0),(7.6,-3.4,1.1),(10.4,-3.2,1.6)): fir(g,a-b/2,b-a/2-(-a if False else 0),0,s) if False else None
    out=['<path d="M-40 38Q8 31 46 34T96 33T150 32T240 38V60H-40Z" fill="#BFE3F3"/><path d="M-40 38Q8 31 46 34T96 33T150 32T240 38" fill="none" stroke="#D9305F" stroke-width=".5"/>']
    def put(f,x,y,k):
        q=I(k,x,y,.4); f(q); out.append(q.svg())
    for x,y,s in ((10,33.5,1.5),(22,34.5,1.0),(160,33.5,1.1),(172,35,1.55)): put(lambda q:fir(q,0,0,0,s*1.15),x,y,2.4)
    if pose==1: put(lambda q:house(q,0,0,0,1,PY),136,25,2.3)
    if pose==2: put(lambda q:mug(q,0,0,0,1.5),120,31,3.2)
    put(lambda q:owl2(q,72,33,.27),0,0,1)
    return f'<svg viewBox="0 0 182 42" style="position:absolute;left:0;right:0;bottom:0;width:100%;height:{h}mm;display:block;overflow:visible" preserveAspectRatio="xMidYMax meet">{"".join(out)}</svg>'
# Les pages du guide, dans l'ordre. page() en ajoute une, avec son pied de page et son numéro.
PG=[]
def page(h,foot=''): PG.append(f'<section class="page">{h}<div class="ft">{foot or "<span></span>"}<span class="m">{len(PG)+1}</span></div></section>')
PG.append(f'<section class="page">{cover()}<h1>LE GRAND<br>RANGEMENT<br>D\'HIVER</h1><p style="position:absolute;left:18mm;top:71mm;font:600 15.5pt/1.3 N;width:170mm">Reprendre le contrôle de sa vie numérique, en 13 étapes.<br><span style="font-weight:400;font-size:12.5pt">Édition 2026-2027, actualisée ensuite.</span></p><div class="chip" style="position:absolute;left:18mm;bottom:17mm;background:#FBEE86;font-size:14pt;padding:3mm 4.4mm 2.7mm">GRATUIT ET OPEN SOURCE</div><p style="position:absolute;right:17mm;bottom:17.6mm;font:600 12.5pt/1.25 N;text-align:right">À imprimer, à cocher,<br>à colorier, à partager.</p></section>')
# La page qui explique comment lire une étape
def anatomy():
    g=I(1,0,0,.45); g.o.append(f'<rect x="58" y="2" width="58" height="68" rx="1" fill="{M}" stroke="{L}" stroke-width=".9"/><rect x="62" y="6" width="26" height="4" rx=".8" fill="{L}"/><rect x="62" y="12" width="38" height="1.4" fill="{K}"/><rect x="61" y="36" width="52" height="30" rx="1.8" fill="#fff"/><path d="M62.8 36H81V66H62.8A1.8 1.8 0 0 1 61 64.2V37.8A1.8 1.8 0 0 1 62.8 36Z" fill="{PB}"/><rect x="63.5" y="39" width="10" height="1.8" fill="{L}"/>')
    for y in (44.5,49.5,54.5,59.5): g.o.append(f'<rect x="63.5" y="{y-1}" width="2" height="2" rx=".4" fill="#fff" stroke="{K}" stroke-width=".25"/><rect x="67" y="{y-.9}" width="11" height=".9" fill="{K}"/><rect x="67" y="{y+.7}" width="8" height=".9" fill="{K}"/>')
    for y in (40,53):
        g.o.append(f'<rect x="84.5" y="{y-1.3}" width="2.6" height="2.6" rx=".6" fill="{PB}"/><rect x="88.3" y="{y-.6}" width="12" height="1.2" fill="{K}"/>')
        for z in (3.6,6.2,8.8): g.o.append(f'<rect x="84.5" y="{y+z-.75}" width="1.5" height="1.5" rx=".3" fill="#fff" stroke="{K}" stroke-width=".25"/><rect x="87.3" y="{y+z-.4}" width="{22-z}" height=".8" fill="{K}"/>')
    h=I(1.75,80,17,.35); h.box(0,0,-.5,14,8,.5,W,PB,PB); fir(h,1.6,1.4,0,1.2); h.box(5.5,2.6,0,3.6,2,3,Y,Y,Y,(W,W,W)); a,b=h.p(4,6.4); owl2(h,a,b,.15); g.o.append(h.svg())
    g.tag((63,12.7),48,12,'LA PROMESSE','ce que tu y gagnes','l',flat=True); g.tag((64,45),48,46,'D’ABORD','si tu ne fais que ça,|c’est déjà bien','l',flat=True); g.tag((94,26),128,20,'LE DESSIN','les lettres renvoient|aux listes du dessous','r',flat=True); g.tag((106,60),128,54,'ENSUITE','le reste, un autre|soir, ou jamais','r',flat=True)
    return f'<svg viewBox="6 0 163 72" style="width:175mm;height:84mm;display:block;margin-top:2mm">{g.svg()}</svg>'
page('<div class="pan big"><h2>À QUOI ÇA SERT ?</h2><p class="lead">Une bonne hygiène numérique, ça évite de se prendre la tête le jour où on perd son téléphone, où un mot de passe ne marche plus, où un disque dur lâche, où l\'ordi est volé. C\'est un peu chiant à mettre en place, mais c\'est important. Et une fois que c\'est fait, c\'est de la charge mentale en moins.</p><div class="data"><b>504<span style="font:inherit;color:inherit;letter-spacing:-.35em"> </span>810</b><span style="font-size:12pt">demandes d\'aide reçues en 2025 par la plateforme publique Cybermalveillance.gouv.fr. Dans 93 % des cas, des particuliers.<sup>13</sup></span></div><h3 class="k" style="font-size:15pt">Se libérer de Google et compagnie</h3><p style="font-size:12pt">Google, Apple, Meta, Amazon et Microsoft gardent nos mails, nos photos, nos contacts et nos trajets. C\'est pratique, et c\'est bien le piège : plus tout est chez eux, plus il est difficile d\'en partir. Ce guide aide à en sortir, un service à la fois.</p><h3 class="k" style="font-size:15pt;margin-top:6mm">Gratuit et open source</h3><p style="font-size:12pt">Open source, ça veut dire que le code est public. N\'importe qui peut vérifier ce que fait le logiciel, et si son éditeur change les règles, d\'autres peuvent reprendre le projet. Les outils <b class="o">en vert</b> sont open source et utilisables gratuitement. Les exceptions sont signalées par †.</p><h3 class="k" style="font-size:15pt;margin-top:6mm">Comment lire une page</h3>'+anatomy()+'</div>')
page(piste([n.replace("'","’") for n in N])+'<h2 style="position:absolute;left:15mm;top:14mm;font-size:30pt">LA PISTE</h2><p style="position:absolute;left:15mm;top:27.5mm;font:600 12.5pt/1.3 N;width:120mm">Une étape finie ? Colorie son cube. Aucun délai, aucun ordre imposé, sauf la 1 : c\'est elle qui protège le plus.</p>')
# La page « Quitter les géants ». Ces trois listes sont aussi lues par jeu/data.py :
# garder chacune sur une seule ligne, qui commence par son nom.
#   PRIO : tout de suite [outil, à la place de quoi, pourquoi, (inutilisé)]
#   G2 : ensuite [service, remplaçant, remarque]    G3 : quand tu veux [service, remplaçant, autre piste]
# Le signe † marque un outil gratuit mais pas entièrement open source.
PRIO=[("Bitwarden","à la place des mots de passe de Chrome","Le changement qui te protège le plus. Commence par lui.",PR),("Firefox + uBlock Origin","à la place de Chrome","Moins de pub, moins de pistage, sur tous les sites. Dix minutes.",PB),("Ente Auth","à la place de Google Authenticator","Un mot de passe volé ne suffit plus pour entrer chez toi.",PT),("LibreOffice","à la place de Google Docs, Word, Excel","Le plus facile. Seules les mises en page complexes bougent un peu.",PY)]
G2=[("Recherche Google","DuckDuckGo† ou Qwant†",""),("Gmail, Outlook","Proton Mail ou Tuta",""),("Google Photos, iCloud","Ente Photos","Immich"),("Sauvegarde iCloud, OneDrive","Kopia","Kopia, vers le NAS"),("WhatsApp, Messenger","Signal","")]
G3=[("Google Agenda","Proton Calendar ou Tuta Calendar","Nextcloud"),("Google Drive, OneDrive","Syncthing","Nextcloud"),("Google Keep, Notion","Joplin","Joplin, relié à Nextcloud"),("Google Maps","CoMaps",""),("Papiers dans un tiroir","NAPS2","Paperless-ngx"),("Films et musique en ligne","VLC","Jellyfin"),("Windows, pour aller plus loin","Linux Mint","")]
# Une ligne de tableau ; le remplaçant est en vert, sauf s'il porte un †
lig=lambda T:''.join(f'<tr><td>{a}</td><td>'+(b if "†" in b else f'<b class="o">{b}</b>')+f'</td><td>{c}</td></tr>' for a,b,c in T)
css+='.pr4{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin:2.4mm 0 5mm}.pr4 div{border-radius:2.4mm;padding:3.6mm 4.4mm 3.4mm;font-size:11.5pt;line-height:1.26}.pr4 b{font:800 15pt/1.05 M;color:#0B5A53;display:block;margin-bottom:1mm;letter-spacing:-.02em}.pr4 i{font-style:normal;font-weight:600;display:block;margin-bottom:1.2mm}.niv{font:800 13pt/1.1 M;color:#B3224F}.niv span{font:400 11pt/1.2 N;color:#33162B;margin-left:2.4mm}.pan.big .geants td{padding:1.15mm 2mm 1.1mm 0}.geants{margin:1.4mm 0 4.2mm}.geants td:nth-child(1){width:56mm}.geants td:nth-child(2){width:64mm}'
page('<div class="pan big"><h2>QUITTER LES GÉANTS</h2><p style="font-size:12pt;margin-bottom:3.6mm">Tout ne se vaut pas. Fais les quatre premiers : c\'est là que tu gagnes le plus. Le reste viendra, un service à la fois.</p><div class="niv">1. TOUT DE SUITE<span>gros effet, ou très facile</span></div><div class="pr4">'+''.join(f'<div style="background:{c}"><b>{a}</b><i>{o}</i>{w}</div>' for a,o,w,c in PRIO)+'</div><div class="niv">2. ENSUITE<span>ta vie privée, avec un peu de patience</span></div><table class="geants"><tr><th>À la place de</th><th>Dès maintenant</th><th>Plus tard, sur un NAS</th></tr>'+lig(G2)+'</table><div class="niv">3. QUAND TU VEUX<span>du confort, rien ne presse</span></div><table class="geants">'+lig(G3)+'</table><div class="why"><b>Gratuit, avec une limite :</b> 1 Go chez Proton Mail et Tuta, 10 Go chez Ente Photos. S\'y connecter au moins tous les six mois : sans visite, Tuta supprime les comptes gratuits, et Proton au bout d\'un an.</div><div class="why"><b>† Gratuit, mais pas entièrement open source :</b> DuckDuckGo, Qwant et WizTree (étape 8, payant pour un usage professionnel). TrueNAS (étape 13) a un code ouvert, mais ne publie plus sa chaîne de fabrication. Chez Proton et Tuta, les applis sont ouvertes, pas les serveurs.</div></div>')
# Une liste de gestes, avec la lettre de la section dans une pastille de couleur
def lst(S,pc): return ''.join('<div class="t">'+(f'<span class="k2" style="background:{pc}">{l}</span>' if l else '')+f'{t}</div>{ul(x)}' for l,t,x in S)
# Variante des contenus particuliers, pour la mise en page sur deux colonnes
def spec(k,pc):
    if k=='PAP': return lst(c2.PAP2,pc)+'<div class="t">Les garder combien de temps ?<sup>12</sup></div><div class="kp">'+''.join(f'<div><b>{a}</b><span>{v}</span></div>' for a,v in c2.KEEP2)+'</div>'
    return '<div class="t">Un projet, toujours le même squelette</div><p>Un déménagement, un voyage, un mariage : dans 30_PROJETS, on copie les quatre mêmes sous-dossiers.</p><div class="g2">'+''.join(f'<div style="background:{c}"><b>{a}</b>{v}</div>' for (a,v),c in zip(PROJ,(PB,PY,PO,PT)))+'</div>'+ul(["Créer ce modèle vide dans 60_RESSOURCES, prêt à copier"])+'<div class="t">Nommer pour retrouver : la date d\'abord</div><div class="ren">'+''.join(f'<div><span>{a}</span><b>{v}</b></div>' for a,v in NAMES)+'</div><p>Et plus jamais « final2 » : v01, v02, v03. Sans accents ni espaces.</p>'
# Les pages de l'étape i : la scène en haut, puis le panneau des gestes
def etape(i):
    t,pr,ef,need,_,_,why=E[i-1]; first,S=c2.D[i]; why=c2.W.get(i,why); need=c2.NEED.get(i,need); bonus=i==14; c=R if bonus else CH[chap(i)][1]; pc=PR if bonus else CH[chap(i)][2]; nm='EN BONUS' if bonus else CH[chap(i)][0]
    h=f'<div class="hd"><span class="chip" style="background:{c};{"color:#fff;background:#B3224F" if bonus else ""}">{nm}</span><span class="of">{"facultatif" if bonus else f"étape {i} sur 13"}</span><div class="meta">Effort '+''.join(f'<i class="dot{" on" if ef>k else ""}"></i>' for k in range(3))+f'</div><h2 style="margin-top:2.6mm">{t}</h2><p class="pr">{pr}</p><p class="need2"><b>Il te faut :</b> {need}</p></div>'
    ext=f'<p style="margin-bottom:4.4mm">{why}</p>' if i==1 else '<div class="t">Mes disques</div><table class="dk"><tr><th style="width:18mm">N°</th><th>Contenu</th><th style="width:26mm">Mis à jour</th></tr>'+'<tr><td></td><td></td><td></td></tr>'*5+'</table>' if i==11 else ''
    l=f'<div class="d" style="background:{pc}"><div class="dt">D\'ABORD<span>si tu ne fais que ça,<br>c\'est déjà bien</span></div>{ul(first)}'+(f'<div class="n">{why}</div>' if why and i!=1 else '')+'</div>'
    ft='<span>Page facultative, pour les indépendants.</span>' if bonus else prog(i)+'<span>Étape finie ? Colorie son cube, page 3.</span>'
    page(h+scene(i)+f'<div class="p2 st">{l}<div class="q">{lst(S,pc) if isinstance(S,list) else spec(S,pc)}{ext}</div></div>',ft)
# Les 14 étapes, puis les pages de fin
for i in range(1,15): etape(i)
page('<div class="pan big"><h2>ET APRÈS : LA ROUTINE</h2><p style="font-size:12pt;margin-bottom:3mm">Le grand rangement ne se refait pas. Ces huit gestes, une fois par trimestre, suffisent.</p><table><tr><th>Date</th>'+'<th style="width:19mm;text-align:center">../..</th>'*4+'</tr>'+''.join(f'<tr><td>{x}</td>'+'<td style="text-align:center"><i class="bx"></i></td>'*4+'</tr>' for x in ROUT)+'</table><h2 style="margin-top:10mm">FICHE D\'URGENCE</h2><p style="font-size:12pt">À remplir à la main et à garder près de toi. Pas de mot de passe ici.</p><table class="fill"><tr><td>Opposition carte bancaire</td><td></td></tr><tr><td>Service client de l\'opérateur mobile</td><td></td></tr><tr><td>IMEI du téléphone (*#06#)</td><td></td></tr><tr><td>Où est la copie hors de chez moi</td><td></td></tr></table><ul class="ig" style="margin-top:5mm;font-size:11.5pt"><li><b>Compte piraté :</b> changer le mot de passe depuis un appareil sain, déconnecter toutes les sessions, vérifier les règles de transfert des mails.</li><li><b>Carte ou compte bancaire :</b> faire opposition, contester, porter plainte. Un débit frauduleux se conteste dans les 13 mois.<sup>12</sup></li><li><b>Téléphone volé :</b> le verrouiller à distance, bloquer la ligne, porter plainte avec l\'IMEI.</li><li><b>SMS ou appel frauduleux :</b> le signaler au 33700.</li><li><b>Dans le doute :</b> 17cyber.gouv.fr, le service public qui aide à comprendre et oriente.</li></ul>'+vign(36,2)+'</div>')
page('<div class="pan big"><h2>CE QU\'ON PEUT IGNORER</h2><p style="font-size:11.5pt;margin-bottom:2.4mm">Une étude a recensé 374 conseils de sécurité différents en ligne : plutôt clairs, mais trop nombreux et rarement hiérarchisés.<sup>14</sup> Alors, sans remords :</p><ul class="ig" style="font-size:11.5pt"><li><b>Le VPN permanent.</b> Il déplace la confiance vers son vendeur. En déplacement, le partage de connexion suffit.</li><li><b>Changer ses mots de passe tous les trois mois.</b> Le ministère de l\'Économie le conseille encore<sup>16</sup> ; la norme américaine demande de ne plus l\'imposer.<sup>2</sup></li><li><b>L\'antivirus payant.</b> Celui de Windows suffit si le système est à jour. 33 % des experts disent utiliser un antivirus, contre 73 % du grand public.<sup>3</sup></li><li><b>Les « nettoyeurs » et « boosters » de PC.</b> Gain faible, risque réel.</li><li><b>Bloctel.</b> Le service a fermé en août 2026 : le démarchage téléphonique est désormais interdit sans accord préalable.<sup>17</sup></li><li><b>L\'arborescence parfaite.</b> Une moyenne que tu tiens vaut mieux qu\'une parfaite que tu abandonnes.</li></ul><h2 style="margin-top:7mm">SOURCES</h2><ol class="src">'+''.join(f'<li>{re.sub("<span class=.er.>er</span>","er",s)}</li>' for s in SRC)+'</ol><p style="margin-top:2.6mm;font-size:10pt">* Étude évaluée par les pairs. Les conseils sans numéro relèvent de l\'usage courant. <b>Édition 2026-2027.</b> Tout a été vérifié en décembre 2026 et vaut pour cette saison ; le guide sera actualisé ensuite. D\'ici là, les menus et les offres peuvent bouger : un doute se vérifie sur le site de l\'éditeur. Police libre : Atkinson Hyperlegible, conçue pour la lisibilité par le Braille Institute. <b>Projet open source.</b> Textes, dessins et guide sous licence CC BY-SA 4.0, code sous licence MIT : github.com/ArnGui/rangement-hiver</p></div>')
# Typographie française : espaces insécables (\u00a0) entre un nombre et son unité,
# devant : ; ? ! » %, et après « ; apostrophes courbes
def tp(s):
    s=re.sub(r'(\d) (Go|ans|jours|mois|%)','\\1\u00a0\\2',s)
    return re.sub(r' ([:;?!»%])','\u00a0\\1',s.replace("'","’")).replace('« ','«\u00a0')
# Le document HTML complet, sur le fond bg. La typographie n'est appliquée qu'au texte,
# jamais à l'intérieur des balises.
def html(bg):
    return '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Le grand rangement d’hiver</title><style>'+css.replace('__FOND__',bg)+'</style>'+''.join(''.join(q if q.startswith('<') else tp(q) for q in re.split(r'(<[^>]+>)',p)) for p in PG)
# ---------- L'impression ----------
# Des petits scripts exécutés dans le navigateur avant d'imprimer :
#   BAL  équilibre les deux colonnes de chaque section
#   NOTE ajoute une zone « NOTES » à lignes pointillées là où il reste de la place
#   SNOW retire les flocons qui tomberaient sur un texte (et les compte)
#   JS   ajuste la taille de chaque scène à la place disponible, et renvoie les marges restantes
from playwright.sync_api import sync_playwright
BAL='''()=>document.querySelectorAll('.bal').forEach(c=>{const S=[...c.children];const h0=c.offsetHeight;const mk=k=>{const d=document.createElement('div');d.style.cssText='display:grid;grid-template-columns:1fr 1fr;column-gap:7mm';const a=document.createElement('div'),b=document.createElement('div');S.forEach((s,i)=>(i<k?a:b).appendChild(s));d.append(a,b);c.style.columns='auto';c.replaceChildren(d);return c.offsetHeight};let best=[1e9,1];for(let k=1;k<S.length;k++){const h=mk(k);if(h<best[0])best=[h,k]}const pan=c.closest('.pan').getBoundingClientRect(),hd=c.closest('.page').querySelector('.hd').getBoundingClientRect();mk(best[1]);const p2=c.closest('.pan').getBoundingClientRect();if(p2.top-hd.bottom<66*3.78){c.style.columns='2';c.replaceChildren(...S)}})'''
NOTE='''()=>document.querySelectorAll('.pan.st').forEach(p=>{const hd=p.closest('.page').querySelector('.hd').getBoundingClientRect();let g=(p.getBoundingClientRect().top-hd.bottom)/3.78;const n=Math.floor((g-88-9)/8);if(n>=1){const d=document.createElement('div');d.innerHTML='<h3 style="font-size:11pt;margin-top:2mm">NOTES</h3>'+'<div style="height:8mm;border-bottom:.3mm dashed #E58CA5"></div>'.repeat(n);p.appendChild(d);d.style.marginBottom='2mm'}})'''
SNOW='''()=>{let n=0;document.querySelectorAll('.page').forEach(s=>{const T=[...s.querySelectorAll('svg text,.hd p,.hd h2,.page>p,.page>h1,.page>h2')].map(e=>e.getBoundingClientRect());s.querySelectorAll('circle').forEach(c=>{const f=(c.getAttribute('fill')||'').toLowerCase();if(!['#fff','#ffffff','white'].includes(f)||c.getAttribute('stroke'))return;const r=c.getBoundingClientRect();if(T.some(t=>r.right>t.left-4&&r.left<t.right+4&&r.bottom>t.top-3&&r.top<t.bottom+3)){c.remove();n++}})});return n}'''
JS='''()=>[...document.querySelectorAll('.page')].map((s,i)=>{const p=s.querySelector('.p2.st');const mm=v=>v/3.7795;if(!p){const q=s.querySelector('.pan.big');return q?(i+1)+'~'+mm(q.clientHeight-([...q.children].filter(e=>e.tagName!='svg').pop().getBoundingClientRect().bottom-q.getBoundingClientRect().top)).toFixed(0):i+1}
const hd=s.querySelector('.hd').getBoundingClientRect(),r=p.getBoundingClientRect(),t=s.getBoundingClientRect().top;const a=mm(hd.bottom-t),b=mm(r.top-t),sc=s.querySelector('.sc');const gap=b-a;let k=Math.min(i==10?.97:1.08,Math.max(.6,(gap+5)/80));sc.style.transformOrigin='50% 0';sc.style.transform='scale('+k+')';sc.style.top=(a+(gap-80*k)/2-1)+'mm';return (i+1)+':gap'+gap.toFixed(0)+' k'+k.toFixed(2)}).join('  ')'''
# Une page de navigateur au format A4 (794 × 1123 pixels à 96 par pouce), puis les deux versions.
# En éco-encre, le fond est blanc : les flocons blancs des courbes deviennent bleu pâle pour rester visibles.
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':794,'height':1123})
    import pathlib; SORTIE=pathlib.Path(__file__).resolve().parents[2]/'public/guide'  # les PDF servis par le site
    for bg,out in ((M,str(SORTIE/'Le-grand-rangement-d-hiver.pdf')),('#FFFFFF',str(SORTIE/'Le-grand-rangement-d-hiver_eco-encre.pdf'))):
        h=html(bg); h=re.sub(r'(<path d="M[^"]*q[^"]*t[^"]*t[^"]*" fill="none" stroke=")#fff',r'\1#BFE3F3',h) if bg!=M else h; open('doc.html','w').write(h); g.goto(pathlib.Path('doc.html').resolve().as_uri()); g.wait_for_timeout(500); r=g.evaluate(JS); print('flocons',g.evaluate(SNOW)); g.pdf(path=out,prefer_css_page_size=True,print_background=True,tagged=True)
    print(r); b.close()
# Le bilan dans le terminal : le nombre de cases à cocher du guide
n=sum(len(v[0])+(sum(len(x[2]) for x in v[1]) if isinstance(v[1],list) else 0) for v in c2.D.values())+sum(len(x[2]) for x in c2.PAP2)+1; print('cases',n); n0=sum(len(e[4])+(sum(len(x[2]) for x in e[5]) if isinstance(e[5],list) else 0) for e in E)+sum(len(x[2]) for x in TRI+PAP)+1; print('cases',n,'dont d abord',sum(len(e[4]) for e in E),'auto',len(AUTO))
