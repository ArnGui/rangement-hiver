"""Fabrique les dessins du jeu (site/art.js) : des découpes de papier en SVG.

Usage, depuis le dossier jeu/ :
    python3 art.py

Chaque dessin est un petit morceau de SVG (le format des images vectorielles
du web), construit à partir de formes simples : rectangles, cercles,
ellipses et tracés libres. Le jeu les transforme ensuite en découpes de
papier avec un liseré blanc (voir decoupe() dans jeu.js).

Le script produit aussi deux fichiers pour vérifier d'un coup d'œil :
art.html (tous les dessins sur une page) et sa capture art.png.
Ne pas modifier site/art.js à la main : il serait écrasé.

Les coordonnées sont en pixels du dessin : x vers la droite, y vers le bas
(c'est la convention du SVG), et le point (0, 0) en haut à gauche.
"""
import sys
import json
import re
import pathlib

# Les couleurs et quelques outils sont partagés avec le guide (iso/iso.py)
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'iso'))
from iso import *
from iso import I as Iso

# Le trait standard : rouge (L), épais de 5, aux angles et bouts arrondis
S = f'stroke="{L}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'

# Tous les dessins, par nom : A['fir1'] = {w: largeur, h: hauteur, s: le SVG, t: les textes}
A = {}


# ---------- Les formes de base ----------
# Chacune renvoie un bout de SVG. f : la couleur de remplissage, s : le trait.

def r(x, y, w, h, f=W, q=9, s=S):
    """Un rectangle aux coins arrondis (q : le rayon des coins)."""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{q}" fill="{f}" {s}/>'


def c(x, y, q, f=W, s=S):
    """Un cercle de centre (x, y) et de rayon q."""
    return f'<circle cx="{x}" cy="{y}" r="{q}" fill="{f}" {s}/>'


def e(x, y, a, b, f=W, s=S):
    """Une ellipse de centre (x, y), de demi-largeur a et de demi-hauteur b."""
    return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" {s}/>'


def p(d, f='none', s=S):
    """Un tracé libre. d suit le langage des chemins SVG : M aller à,
    L ligne, H horizontale, V verticale, Q courbe, Z fermer la forme.
    Si le trait s contient déjà un remplissage, on n'en ajoute pas."""
    return f'<path d="{d}" {s}/>' if 'fill=' in s else f'<path d="{d}" fill="{f}" {s}/>'


def sh(d):
    """Une ombre : le tracé d, en prune très transparent."""
    return f'<path d="{d}" fill="#33162B" opacity=".10"/>'


def face(x, y, k=1):
    """Un visage souriant centré en (x, y), à l'échelle k : deux yeux, un sourire, deux joues roses."""
    return f'<ellipse cx="{x-22*k}" cy="{y}" rx="{5.5*k}" ry="{8.5*k}" fill="{K}"/><ellipse cx="{x+22*k}" cy="{y}" rx="{5.5*k}" ry="{8.5*k}" fill="{K}"/><path d="M{x-15*k} {y+15*k}Q{x} {y+31*k} {x+15*k} {y+15*k}" fill="none" stroke="{K}" stroke-width="{5*k}" stroke-linecap="round"/><ellipse cx="{x-38*k}" cy="{y+15*k}" rx="{8*k}" ry="{5*k}" fill="{PR}"/><ellipse cx="{x+38*k}" cy="{y+15*k}" rx="{8*k}" ry="{5*k}" fill="{PR}"/>'


def add(n, w, h, body, t=()):
    """Range le dessin n (largeur w, hauteur h, contenu SVG body) dans A.
    t : des textes à écrire par-dessus, avec les polices du jeu (voir TX)."""
    A[n] = dict(w=w, h=h, s=body, t=[list(x) for x in t])


# Un texte posé sur un dessin : (texte, x, y, taille, police, couleur, alignement).
# Police M (titres) ou N (texte courant).
TX = lambda t, x, y, s, f='M', col=K, a='center': (t, x, y, s, f, col, a)


# ---------- Les dessins ----------
# Chaque ligne add(...) ci-dessous fabrique un dessin. Les nombres sont des
# coordonnées : pour modifier un dessin, le plus simple est de changer une
# couleur, puis de relancer le script et de regarder art.png.

# Les sapins : un tronc, puis plusieurs étages de branches enneigées
def fir(n,w,h,f,tiers):
    b=r(w/2-13,h-44,26,40,O,3); H=(h-40)/tiers
    for i in range(tiers):
        k=tiers-1-i; y=h-40-(i+1)*H; hw=(w/2-10)*(1-i/(tiers+.6)); 
        b+=p(f'M{w/2-hw} {y+H}L{w/2-hw*.62} {y+6}H{w/2+hw*.62}L{w/2+hw} {y+H}Z',f)+p(f'M{w/2-hw*.80} {y+H*.42}L{w/2-hw*.62} {y+4}H{w/2+hw*.62}L{w/2+hw*.80} {y+H*.42}Q{w/2+hw*.55} {y+H*.72} {w/2+hw*.36} {y+H*.42}T{w/2-hw*.08} {y+H*.45}T{w/2-hw*.46} {y+H*.45}T{w/2-hw*.80} {y+H*.42}Z',W)
    add(n,w,h,b)
fir('fir1',190,330,T,4); fir('fir2',150,240,'#6EC1BB',3); fir('fir3',230,430,'#1F8A82',5)
add('mont1',900,430,p('M10 440L170 190L250 270L430 20L560 210L640 130L890 440Z',PB)+p('M430 20L340 145L385 135L415 178L452 128L490 165L510 137Z',W)+p('M170 190L128 256L160 246L182 276L212 232Z',W)+p('M640 130L588 190L622 184L648 214L690 193Z',W))
add('mont2',760,330,p('M10 340Q90 160 190 200T380 60Q470 10 540 130T750 340Z','#DDF1F0')+p('M150 260Q190 240 230 262M420 180Q460 158 505 184M560 270Q590 256 625 274'))
add('nuage',300,150,p('M60 130Q14 128 22 90Q30 58 66 66Q80 20 130 30Q168 6 200 44Q250 34 258 78Q292 88 276 116Q268 132 236 130Z',W)+face(140,80,.8))
add('soleil',230,230,''.join(f'<g transform="rotate({i*36} 115 115)">{p("M103 40Q115 -4 127 40Z",O)}</g>' for i in range(10))+c(115,115,72,Y)+face(115,105,1))
add('cabine',150,190,p('M75 6V52')+r(12,52,126,120,R,20)+r(26,70,44,48,PB,8)+r(80,70,44,48,PB,8)+p('M12 134H138'))
add('fanion',90,170,p('M16 165V10')+p('M18 14L82 36L18 60Z',R))
add('rocher',190,90,p('M8 86Q14 40 56 36Q84 6 120 26Q172 30 182 86Z',PB)+p('M40 44Q58 34 72 40Q96 8 120 28Q158 34 164 52Q130 44 112 58Q80 46 40 44Z',W))

# Les chalets
def chalet(n,w=430,h=390,porte=T):
    b=r(292,18,44,90,R,3)+p('M60 176L215 62L370 176Z',PY)+r(60,170,310,206,PY,4)+sh('M60 170H370V200Q210 230 60 200Z')+p('M12 186L215 38L418 186L392 214L215 88L38 214Z',W)+r(96,250,76,126,porte,8)+c(156,316,5,Y)+r(222,246,108,74,Y,8)+p('M276 246V320M222 283H330')+''.join(c(60+i*31,206+(10 if i%2 else 2)+0,8,(R,Y,B,O)[i%4]) for i in range(11))+p('M200 150a16 16 0 1 0 32 0a16 16 0 1 0 -32 0',PB)
    add(n,w,h,b)
chalet('chalet')
add('tasse',210,230,p('M150 100Q206 100 200 146Q194 186 148 180','none',f'stroke="{R}" stroke-width="20" fill="none" stroke-linecap="round"')+p('M22 78H158V182Q158 222 118 222H62Q22 222 22 182Z',R)+e(90,78,68,20,W)+e(90,80,56,14,'#8A5A44')+c(72,78,11,W)+c(104,82,11,W)+p('M66 44Q54 28 66 14M104 44Q92 28 104 10',s='stroke="#fff" stroke-width="9" stroke-linecap="round"')+f'<g>{face(90,140,.9)}</g>')

# Les grands dessins des étapes (s1 à s14), un par halte, et ce qui va avec
add('s1',330,380,p('M95 170V110Q95 22 165 22T235 110V170','none',f'stroke="{L}" stroke-width="44" fill="none"')+p('M95 172V110Q95 22 165 22T235 110V172','none',f'stroke="{PB}" stroke-width="34" fill="none"')+r(30,160,270,206,W,30)+sh('M30 330H300V340Q300 366 270 366H60Q30 366 30 336Z')+r(52,182,226,162,PB,20)+p('M165 226a24 24 0 0 1 14 43L188 312H142L151 269a24 24 0 0 1 14 -43Z',R))
add('s2',400,320,r(20,86,330,216,B,24)+r(42,56,330,216,W,24)+r(64,82,80,70,O,14)+c(104,106,15,W)+p('M80 146Q104 122 128 146')+p('M168 98H330M168 130H280')+''.join(c(86+i*42,212,13,R) for i in range(6)))
add('cle',150,260,c(75,70,54,Y)+c(75,70,24,W)+p('M62 122H88V250H62Z',Y)+p('M88 196H122V220H88M88 234H112V250H88',Y))
add('s3',420,330,f'<g transform="rotate(-7 200 170)">{r(30,60,320,204,R,24)}{r(30,100,320,38,"#33162B",0)}{r(58,170,64,48,Y,8)}{p("M58 194H122M90 170V218")}{p("M160 236H300",s="stroke=\"#fff\" stroke-width=\"7\" stroke-linecap=\"round\"")}</g>'+''.join(e(330,300-i*22,58,17,Y) for i in range(5))+face(330,214,0.001))
add('loupe',180,250,p('M112 146L160 236','none',f'stroke="{L}" stroke-width="26" stroke-linecap="round"')+c(80,84,66,PB)+e(80,84,42,26,W)+c(80,84,15,T)+c(80,84,6,K))
add('s4',470,350,r(74,14,322,226,B,18)+r(94,34,282,186,Y,8)+face(235,112,1.5)+p('M34 244H436L462 316Q464 334 444 334H26Q6 334 8 316Z',W)+''.join(r(74+i*40,262,28,14,PB,4) for i in range(8))+''.join(r(66+i*42,286,30,14,PB,4) for i in range(8))+sh('M8 316H462Q464 334 444 334H26Q6 334 8 316Z'))
add('s5',430,350,r(20,14,390,322,W,20)+p('M20 74V34Q20 14 40 14H390Q410 14 410 34V74Z',O)+c(50,44,10,R)+c(80,44,10,Y)+c(110,44,10,T)+r(140,30,250,28,W,14)+r(46,100,160,110,PB,8)+p('M232 112H384M232 146H384M232 180H330')+f'<g>{r(46,232,338,82,PY,8,S+" stroke-dasharray=\"14 11\"")}</g>'+p('M190 250L240 296M240 250L190 296',s=f'stroke="{R}" stroke-width="15" stroke-linecap="round"'))
add('box',240,200,p('M46 110L30 18M194 110L210 18')+r(16,106,208,76,T,16)+''.join(c(50+i*30,144,7,Y) for i in range(4))+p('M92 78Q120 50 148 78M74 56Q120 14 166 56',s=f'stroke="{R}" stroke-width="9" stroke-linecap="round" fill="none"')+c(120,92,7,R))
add('s6',260,420,r(16,14,228,390,R,38)+r(34,48,192,316,PB,14)+c(130,384,9,W)+p('M104 32H156')+face(130,190,1.4)+''.join(r(52+i*56,284,42,42,q,11) for i,q in enumerate((Y,O,T))))
DR=[('00_A-TRIER',R),('40_PHOTOS',B),('10_PERSO',O),('50_LOISIRS',R),('20_TRAVAIL',Y),('60_RESSOURCES',O),('30_PROJETS',T),('90_ARCHIVES',Y)]
b=r(14,26,452,386,W,10)+r(4,8,472,28,W,8); t=[]
for i,(n,q) in enumerate(DR):
    x=34+(i%2)*210; y=52+(i//2)*88; b+=r(x,y,200,76,q,8)+r(x+16,y+12,168,28,W,5,f'stroke="{L}" stroke-width="3"')+p(f'M{x+76} {y+58}H{x+124}'); t.append(TX(n,x+100,y+33,19))
add('s7',480,430,b,t)
def carton(x,q,w=170): return p(f'M{x} 150L{x-26} 108H{x+50}L{x+w/2} 150Z',W)+p(f'M{x+w} 150L{x+w+26} 108H{x+w-50}L{x+w/2} 150Z',W)+r(x,150,w,140,q,4)+r(x+w/2-15,150,30,46,W,0,f'stroke="{L}" stroke-width="3"')
add('s8',640,310,r(78,70,70,80,B,8)+r(128,40,60,110,T,8)+r(268,80,60,70,W,8)+r(318,60,66,90,W,8)+r(488,76,74,74,PB,8)+carton(36,Y)+carton(240,B)+carton(444,O),[TX('ÇA VIT',121,250,30),TX('ÇA DORT',325,250,30),TX('LE RESTE',529,250,28)])
add('s9',520,350,''.join(f'<g transform="rotate({a} 130 {320-i*24})">{r(26,300-i*24,210,34,W,5)}{p(f"M50 {317-i*24}H{150+i*9}")}</g>' for i,a in enumerate((0,-2,3,-1,2)))+f'<g transform="rotate(-6 340 180)">{r(266,60,160,190,W,6)}{r(282,76,128,116,B,2)}{p("M282 192L322 134L352 168L376 146L410 192Z",W)}</g><g transform="rotate(8 420 230)">{r(350,130,152,186,W,6)}{r(366,146,120,110,Y,2)}{p("M366 256L404 196L432 232L452 210L486 256Z",O)}{c(458,174,12,R)}</g>')
add('s10',520,350,r(20,60,300,216,PY,14)+p('M22 72L170 186L318 72')+p('M24 268L132 158M316 268L208 158')+c(170,186,22,R)+r(330,120,174,212,W,12)+p('M330 170V132Q330 120 342 120H492Q504 120 504 132V170Z',R)+p('M370 104V134M464 104V134')+''.join(r(348+(i%4)*37,188+(i//4)*44,25,29,Y if i==6 else PB,4,f'stroke="{L}" stroke-width="3"') for i in range(12)))
add('s11',520,330,r(20,120,220,190,B,22)+c(130,205,66,W)+c(130,205,16,R)+p('M206 142L150 196',s=f'stroke="{L}" stroke-width="12" stroke-linecap="round"')+c(44,286,7,Y)+r(286,150,214,160,T,22)+c(393,222,54,W)+c(393,222,14,R)+p('M240 250Q264 280 286 250',s=S+' stroke-dasharray="12 11"')+p('M330 128Q392 60 456 128M356 146Q392 108 430 146',s=f'stroke="{R}" stroke-width="0"'),[TX('1',130,108,44),TX('2',393,138,44)])
gear=''.join(f'<g transform="rotate({i*45} 250 150)">{r(236,72,28,40,Y,6)}</g>' for i in range(8))
add('s12',560,360,r(120,40,270,230,T,22)+gear+c(250,150,54,Y)+c(250,150,20,W)+r(340,8,30,40,W,5)+r(10,262,540,40,W,18)+''.join(c(50+i*92,282,12,PB) for i in range(6))+p('M70 304V352M490 304V352')+r(24,196,66,66,W,8)+p('M40 218H74M40 238H64')+r(410,196,62,66,R,8)+r(484,196,58,66,Y,8))
add('s13',360,400,r(20,14,320,364,T,26)+''.join(r(44,48+i*66,272,52,PB,8)+c(286,74+i*66,8,(R,Y,Y,Y)[i])+p(f'M66 {74+i*66}H190') for i in range(4))+face(180,330,1.0)+p('M60 380V394M300 380V394'))
add('s14',500,400,r(50,120,400,264,PY,6)+r(90,220,150,164,T,8)+r(268,220,150,110,PB,8)+r(110,14,280,76,Y,12)+p('M150 90V120M350 90V120')+''.join(p(f'M{30+i*55} 120H{85+i*55}V180Q{57.5+i*55} 214 {30+i*55} 180Z',R if i%2==0 else W) for i in range(8)),[TX('OUVERT',250,68,44)])

# Les surprises : Casper le chat, la souris et l'oiseau des sapins, l'éclair
add('chat',230,220,p('M178 190Q226 186 214 138Q206 112 190 122Q202 138 190 156Q182 166 164 164Z',W)+p('M52 206Q34 130 92 112H140Q184 126 178 206Z',W)+p('M44 52L46 6L80 30H112L146 6L148 52Q156 112 96 116Q36 112 44 52Z',W,'')+p('M45 38L62 19L80 30H90Q91 47 80 53Q66 49 44 63Z','#B5ABA8','')+p('M148 38L130 19L112 30H103Q101 47 111 53Q128 49 149 65Z','#B5ABA8','')+p('M51 17L55 36L68 28ZM141 17L137 36L124 28Z',PR,'')+p('M44 52L46 6L80 30H112L146 6L148 52Q156 112 96 116Q36 112 44 52Z','none')+c(74,64,10,'#D9C04A')+c(118,64,10,'#D9C04A')+e(74,64,3.4,6.5,K,'')+e(118,64,3.4,6.5,K,'')+p('M90 79H102L96 87Z',PR,f'stroke="{L}" stroke-width="3" stroke-linejoin="round"')+p('M96 87Q88 98 80 92M96 87Q104 98 112 92')+p('M60 82L30 76M60 90L32 94M132 82L162 76M132 90L160 94',s=f'stroke="{L}" stroke-width="3" stroke-linecap="round"')+p('M84 206V176M118 206V176'))  # d'après une photo du vrai Casper
# Margot, écaille de tortue, sur le dos et les pattes en l'air, d'après une photo de la vraie Margot
NO,RX,CB='#352A38','#C9823F','#EFC582'
# Une patte potelée, repliée en l'air, avec ses coussinets roses. k : le sens, g : l'inclinaison
patte=lambda x,y,k,g:f'<g transform="translate({x} {y}) rotate({g}) scale({k} 1)">'+p('M-22 30Q-26 -6 -17 -38Q-15 -62 3 -62Q22 -62 21 -40Q20 -8 26 26Q24 46 2 46Q-22 46 -22 30Z',NO)+e(2,-42,8,6.5,'#E79A9A','')+c(-8,-52,3.4,'#E79A9A','')+c(2,-55,3.4,'#E79A9A','')+c(12,-52,3.4,'#E79A9A','')+'</g>'
add('margot',360,230,p('M300 192Q352 196 338 150Q330 128 316 138Q324 156 312 164Q300 168 284 166Z',NO)+patte(178,112,1,-14)+patte(284,118,-1,8)
 +p('M112 160Q122 100 190 98Q250 88 296 112Q330 138 312 184Q300 214 220 214H150Q106 212 112 160Z',NO)+p('M176 100Q206 92 232 95Q236 122 216 128Q206 118 196 134Q178 126 176 100Z',CB,'')+p('M236 95Q266 94 284 107Q280 126 262 122Q250 132 240 116Z',RX,'')+p('M190 156Q212 140 230 158Q222 180 202 172ZM256 150Q282 140 290 162Q274 182 256 168ZM146 188Q162 176 176 190Q170 206 150 202Z',RX,'')+p('M208 162Q218 156 224 162Q218 170 210 168Z',CB,'')
 +p('M112 160Q122 100 190 98Q250 88 296 112Q330 138 312 184Q300 214 220 214H150Q106 212 112 160Z','none')+patte(150,132,1,-34)+patte(252,130,-1,20)
 +'<g transform="translate(82 142) rotate(-158) scale(1.12) translate(-96 -62)">'+p('M44 52L46 6L80 30H112L146 6L148 52Q156 112 96 116Q36 112 44 52Z',NO)+p('M53 19L57 38L71 29ZM139 19L135 38L121 29Z','#D98C84','')+p('M94 31Q112 34 108 54Q99 62 94 50Q90 42 94 31Z',RX,'')+p('M52 88Q68 80 78 96Q74 110 62 104Q54 100 52 88Z',RX,'')+p('M84 100Q96 94 110 101Q104 112 94 112Q86 110 84 100Z',CB,'')+c(73,65,13,'#F0D24A')+c(119,65,13,'#F0D24A')+e(73,65,5,8.5,K,'')+e(119,65,5,8.5,K,'')+c(75.5,68,2,W,'')+c(121.5,68,2,W,'')+p('M90 80H102L96 88Z','#E79A9A','')+p('M96 88Q89 97 82 92M96 88Q103 97 110 92','none','stroke="#F7C3D0" stroke-width="3.500" fill="none" stroke-linecap="round"')+p('M56 84L30 79M56 91L32 96M136 84L162 79M136 91L160 96',s='stroke="#fff" stroke-width="3" stroke-linecap="round"')+'</g>')
# Lia, la dormeuse : tigrée et rousse, une patte tendue à chaussette blanche, sur son plaid. D'après une photo
GI,BR,PL='#DDA468','#7D5A44','#A65A6E'
add('dormeuse',400,220,p('M22 184Q60 168 120 176Q220 164 300 174Q362 170 384 188Q392 206 368 210H40Q12 208 22 184Z',PL)+p('M60 196Q120 186 180 196M220 192Q290 184 350 196','none','stroke="#8A4559" stroke-width="4" fill="none" stroke-linecap="round"')
 +p('M322 168Q384 176 380 132Q376 104 356 110Q344 118 356 130Q360 146 330 142Z',GI)+p('M371 122L354 126M377 144L359 142','none',f'stroke="{BR}" stroke-width="8" stroke-linecap="round"')
 +p('M112 184Q104 112 168 88Q240 62 302 94Q350 124 336 168Q330 188 300 188Z',GI)
 +p('M168 88Q240 62 302 94Q322 107 331 124Q300 112 284 124Q262 104 240 116Q216 96 196 112Q176 98 150 98Z',BR,'')+p('M204 104Q210 126 202 144M236 108Q246 130 238 150M272 112Q284 126 282 140','none',f'stroke="{BR}" stroke-width="10" fill="none" stroke-linecap="round"')
 +p('M150 150Q176 140 196 158Q190 178 164 178Q150 170 150 150Z','#F0CE9A','')
 +p('M112 184Q104 112 168 88Q240 62 302 94Q350 124 336 168Q330 188 300 188Z','none')
 +p('M252 188Q236 150 272 136Q316 130 326 166Q328 186 306 190H232Q218 188 222 178Q228 172 252 174Z',GI)+p('M284 146Q298 150 302 162M268 152Q280 156 284 168','none',f'stroke="{BR}" stroke-width="7" fill="none" stroke-linecap="round"')+p('M242 175Q222 172 222 180Q222 188 234 189.500H246Z',W,'')
 +p('M176 160Q130 164 60 172Q22 172 20 186Q22 200 52 199Q130 198 180 188Q202 172 176 160Z',GI)+p('M66 171.500Q24 172 22.500 186Q24 197.500 52 196.500L68 196Q60 184 66 171.500Z',W,'')+p('M30 180L38 182M29 189L38 189','none',f'stroke="{L}" stroke-width="3" stroke-linecap="round"')+p('M100 172L102 184M124 169L127 182','none',f'stroke="{BR}" stroke-width="7" stroke-linecap="round"')
 +'<g transform="translate(112 122) rotate(-24) scale(.98) translate(-96 -62)">'+p('M44 52L46 6L80 30H112L146 6L148 52Q156 112 96 116Q36 112 44 52Z',GI)+p('M46 48L48 10L80 31H112L144 10L146 48Q132 40 122 54Q110 42 96 58Q82 42 70 54Q60 40 46 48Z',BR,'')+p('M54 20L57 37L70 29ZM138 20L135 37L122 29Z','#E3A79B','')+p('M96 30V46M84 32L86 44M108 32L106 44','none','stroke="#4A3440" stroke-width="4.500" stroke-linecap="round"')+p('M96 74Q124 78 122 98Q110 113 96 113Q82 113 70 98Q68 78 96 74Z','#F0CE9A','')+p('M44 52L46 6L80 30H112L146 6L148 52Q156 112 96 116Q36 112 44 52Z','none')
 +p('M60 68Q72 78 84 70','none',f'stroke="{K}" stroke-width="5" fill="none" stroke-linecap="round"')+p('M108 70Q120 78 132 68','none',f'stroke="{K}" stroke-width="5" fill="none" stroke-linecap="round"')+p('M88 80H104L96 89Z','#E58C86',f'stroke="{L}" stroke-width="3" stroke-linejoin="round"')+p('M96 89Q89 99 82 94M96 89Q103 99 110 94')+p('M60 86L32 82M60 93L34 98M132 86L160 82M132 93L158 98',s='stroke="#fff" stroke-width="3" stroke-linecap="round"')+'</g>')
add('souris',150,80,p('M20 62Q-6 60 6 36',s=f'stroke="{L}" stroke-width="7" stroke-linecap="round" fill="none"')+p('M18 68Q18 26 70 26Q118 26 142 58Q140 70 120 70H26Z','#C9BFD0')+c(92,24,15,PR)+c(118,46,5,K,'')+c(142,58,6,R))
add('oiseau',170,130,p('M10 74L44 60L42 88Z',R)+p('M34 76Q40 34 90 36Q132 38 132 72Q130 106 84 106Q44 106 34 76Z',R)+p('M58 70Q74 10 116 4Q114 52 92 78Z','#B3224F')+p('M66 98Q88 74 126 84Q112 106 84 106Z',PO)+p('M130 62L158 70L130 78Z',Y)+c(110,60,6,K,''))
add('eclair',150,260,p('M92 6L18 142H70L44 254L136 104H82L118 6Z',Y))
# Croco, couché devant la grotte : la queue à gauche, le museau à droite
add('croco',400,190,p('M10 118Q60 128 104 92Q150 48 214 52Q262 56 280 92L286 150Q230 172 160 164Q70 158 10 118Z','#8FA65A')+''.join(p(f'M{x-11} {y+7}L{x} {y-13}L{x+12} {y+5}Z','#6F8743') for x,y in ((52,117),(80,103),(108,83),(138,63),(170,50),(204,46),(236,52)))+p('M150 162Q200 142 262 158Q220 172 150 162Z','#F3E6CC','')+p('M112 126Q146 112 160 140L158 172Q130 184 98 174Q92 160 112 152Z','#8FA65A')+p('M108 174V163M122 177V165M137 177V165','#8FA65A',f'stroke="{L}" stroke-width="4" fill="none" stroke-linecap="round"')+p('M206 134Q240 122 254 148L254 176Q224 188 190 178Q184 164 204 158Z','#8FA65A')+p('M202 178V167M217 181V169M233 180V169','#8FA65A',f'stroke="{L}" stroke-width="4" fill="none" stroke-linecap="round"')+p('M246 130Q300 168 384 138Q392 162 358 172Q290 186 250 160Z','#F3E6CC')+p('M236 96Q240 62 272 60Q286 46 302 62Q318 90 356 100Q394 108 390 132Q376 150 330 148Q276 150 250 138Q236 124 236 96Z','#8FA65A')+c(290,78,10,'#D9A441')+e(291,78,3.6,6.5,K,'')+c(294,75,2.4,W,'')+c(370,112,3.4,K,'')+c(382,117,3,K,'')+p('M268 138Q322 154 378 134','none')+c(272,110,8,PR,''))
# La cordée : une trousse de secours et une corde de montagne
add('s19',480,360,p('M150 96V56Q150 22 184 22H270Q304 22 304 56V96','none',f'stroke="{L}" stroke-width="24" fill="none"')+p('M150 96V56Q150 22 184 22H270Q304 22 304 56V96','none',f'stroke="{O}" stroke-width="12" fill="none"')+r(20,90,410,250,R,26)+p('M20 150H430','none')+c(225,220,66,W)+p('M225 262C184 232 180 206 192 194C206 182 220 190 225 204C230 190 244 182 258 194C270 206 266 232 225 262Z',R)+'<g>'+''.join(p(f'M{352+k*7} 150Q{452+k*5} {186+k*12} {372+k*9} 344','none',f'stroke="{L}" stroke-width="15" fill="none" stroke-linecap="round"')+p(f'M{352+k*7} 150Q{452+k*5} {186+k*12} {372+k*9} 344','none',f'stroke="{(Y,T,Y)[k]}" stroke-width="7" fill="none" stroke-linecap="round"') for k in range(3))+'</g>')
# Le chalet d'arrivée, et l'entrée de la grotte
add('arche',620,470,p('M40 460V110M580 460V110',s=f'stroke="{L}" stroke-width="30" stroke-linecap="round"')+p('M40 460V110M580 460V110',s=f'stroke="{O}" stroke-width="19" stroke-linecap="round"')+r(10,40,600,110,R,16)+p('M40 176Q310 236 580 176','none')+''.join(c(80+i*66,(186,200,208,211,208,200,186,180)[i]+4,13,(Y,B,O,T)[i%4]) for i in range(8)),[TX('ARRIVÉE',310,117,74)])
add('entree',900,780,p('M10 770Q20 420 130 330Q170 120 330 130Q440 10 590 90Q760 110 790 330Q880 440 890 770Z','#3F6E8A')+p('M330 130Q440 10 590 90Q650 98 700 150Q640 140 600 176Q540 130 480 170Q420 130 372 172Q350 150 330 130Z',W)+p('M240 770Q230 470 330 390Q440 300 560 370Q680 440 680 770Z','#2A1836')+p('M300 770Q300 520 380 450Q450 400 530 440Q620 500 620 770Z','#3E2A5C')+''.join(p(f'M{x} {y}l22 {h}l22 -{h}Z','#8FC9DD') for x,y,h in ((330,388,90),(400,352,130),(476,346,84),(548,368,120)))+p('M214 770L236 640L262 560L286 660L292 770Z','#8BE04A')+p('M640 770L652 650L684 540L712 640L724 770Z','#B79BF0')+r(262,226,384,80,'#2A1836',14),[TX('UN PEU NERD ?',454,282,44,'M','#8BE04A')])
add('pilier',300,880,p('M40 870Q10 600 70 420Q40 200 110 10H290V870Z','#33566E')+p('M96 300Q130 340 110 400M150 560Q200 600 180 680'))
# La grotte aux serveurs : des baies prises dans la glace, des champignons qui luisent
add('baie',260,520,r(20,20,220,480,'#3A2A57',12)+''.join(r(40,44+i*62,180,46,'#54407A',6)+c(62,67+i*62,6,('#8BE04A',Y,'#8BE04A',R)[i%4],'')+c(82,67+i*62,6,('#8BE04A','#8BE04A',B,'#8BE04A')[i%4],'')+p(f'M110 {67+i*62}H202') for i in range(7))+p('M20 40Q60 10 100 34Q150 4 190 32Q226 16 240 44V20Q240 6 226 6H34Q20 6 20 20Z',W)+p('M8 512L30 400L56 470L84 512ZM176 512L206 420L228 380L252 512Z',PB))
add('violet',260,300,p('M70 290L30 190L62 90L104 180L110 290Z','#C9B2F5')+p('M96 290L84 130L132 14L182 130L170 290Z','#A98FDC')+p('M160 290L172 200L212 130L236 210L214 290Z','#8BE04A')+p('M132 14V290M62 90L70 290M212 130L196 290'))
add('champi',200,210,p('M84 200Q78 140 88 100H116Q126 140 120 200Z',W)+p('M20 110Q30 20 102 20Q174 20 184 110Q102 134 20 110Z','#8BE04A')+c(70,72,13,W)+c(124,58,10,W)+c(146,90,8,W)+face(102,152,.6))
# Le camp de base, la paroi, la mer de nuages, le sommet
add('tente',360,250,p('M14 238L170 22L346 238Z',O)+p('M170 22L118 238H222Z','#5B4356')+p('M170 22L170 -2M14 238L-2 246M346 238L360 246')+p('M96 126L170 22L250 122Q214 140 196 108Q170 138 146 106Q126 140 96 126Z',W))
add('feu',170,190,p('M22 172L148 140M22 140L148 172',s=f'stroke="{L}" stroke-width="22" stroke-linecap="round"')+p('M22 172L148 140M22 140L148 172',s=f'stroke="{O}" stroke-width="12" stroke-linecap="round"')+p('M84 14Q136 70 124 116Q116 148 84 148Q48 148 44 112Q42 84 62 70Q66 90 78 90Q72 50 84 14Z','#EE7B4F')+p('M86 78Q108 104 100 126Q96 138 84 138Q68 136 68 118Q70 100 86 78Z',Y))
add('falaise',620,820,p('M10 812L46 560L20 470L90 330L70 210L190 120L250 20L380 60L470 180L450 280L560 400L540 540L612 812Z','#93AEDB')+p('M190 120L250 20L380 60L470 180Q430 200 410 168Q380 210 340 160Q310 200 280 150Q240 180 190 120Z',W)+p('M90 330L70 210L120 172Q136 230 118 262Q112 300 90 330ZM560 400L450 280L470 230Q520 290 520 330Z',W)+p('M200 300L260 360L240 440M380 330L340 420L390 500M180 560L250 600L230 700M430 600L400 690'))
add('corde',420,360,p('M20 350V120M210 350V80M400 350V30',s=f'stroke="{L}" stroke-width="15" stroke-linecap="round"')+p('M20 130Q110 190 210 90Q300 150 400 40','none',f'stroke="{L}" stroke-width="13" fill="none"')+p('M20 130Q110 190 210 90Q300 150 400 40','none',f'stroke="{Y}" stroke-width="6" fill="none"')+p('M210 80L268 104L210 128Z',R)+p('M400 30L340 52L400 78Z',T))
add('bouquetin',260,290,p('M50 150Q100 126 160 142L166 278H148L140 200H92L82 278H64Z','#B98A6A')+p('M150 150L168 84L206 74L236 108L206 128L180 172Z','#B98A6A')+p('M182 80Q150 10 88 18M196 74Q180 4 120 -4','none',f'stroke="{L}" stroke-width="17" fill="none" stroke-linecap="round"')+p('M182 80Q150 10 88 18M196 74Q180 4 120 -4','none',f'stroke="{PO}" stroke-width="8" fill="none" stroke-linecap="round"')+c(200,98,5,K,'')+p('M212 128L206 150L222 130Z',W))
add('mernuage',900,260,p('M10 250Q-10 170 70 160Q90 90 180 110Q230 30 330 80Q400 20 480 80Q570 40 620 110Q720 80 760 150Q880 140 890 250Z',W)+p('M150 180Q190 150 230 180M430 160Q480 126 530 160M680 200Q710 178 744 200'))
add('sommet',420,520,p('M210 420V30',s=f'stroke="{L}" stroke-width="17" stroke-linecap="round"')+p('M214 34L396 92L214 158Z','#8BE04A')+p('M60 510Q70 440 130 440Q150 390 210 396Q276 390 292 440Q356 444 362 510Z','#93AEDB')+p('M130 440Q150 390 210 396Q276 390 292 440Q250 460 210 440Q170 462 130 440Z',W),[TX('1337',276,108,34)])

# Les dessins de l'édition en 10 étapes : documents, bouclier, lunettes, terminal
add('s15',480,370,f'<g transform="rotate(-7 120 210)">{r(20,60,190,260,W,8)}{p("M46 104H150M46 138H184M46 172H184M46 206H160M46 240H184M46 274H120")}</g><g transform="rotate(6 360 210)">{r(270,60,190,260,W,8)}{"".join(r(290+j*52,92+i*42,46,34,(Y if i==0 else PB if (i+j)%2 else W),3,f'stroke="{L}" stroke-width="3"') for i in range(5) for j in range(3))}</g>'+r(140,120,200,240,W,10)+r(162,146,156,96,O,6)+p('M182 222V196H204V222M224 222V176H246V222M266 222V162H288V222',Y)+face(240,290,1))
add('s16',340,400,p('M170 16L316 64V190Q316 316 170 386Q24 316 24 190V64Z',PB)+p('M170 54L280 90V190Q280 286 170 342Q60 286 60 190V90Z',W)+p('M112 196L156 242L234 146','none',f'stroke="{T}" stroke-width="28" fill="none" stroke-linecap="round" stroke-linejoin="round"'))
add('s17',480,300,p('M96 130Q116 40 176 34H304Q364 40 384 130Z','#5B4356')+r(30,122,420,34,'#5B4356',17)+p('M196 34H284V70H196Z',R)+c(150,216,62,PB)+c(330,216,62,PB)+p('M212 206Q240 186 268 206')+p('M122 196L146 176M302 196L326 176',s='stroke="#fff" stroke-width="10" stroke-linecap="round"'))
add('s18',470,350,r(74,14,322,226,B,18)+r(94,34,282,186,'#33162B',8)+p('M120 78L152 104L120 130','none','stroke="#4FD36B" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"')+p('M168 132H216','none','stroke="#4FD36B" stroke-width="12" stroke-linecap="round"')+p('M34 244H436L462 316Q464 334 444 334H26Q6 334 8 316Z',W)+''.join(r(66+i*42,266,30,14,PB,4) for i in range(8))+''.join(r(66+i*42,290,30,14,PB,4) for i in range(8)))

# Les pubs intempestives, à renverser sur la piste
def pub(n,q,mot,sous): add(n,250,220,r(12,12,226,196,q,14)+p('M12 58V26Q12 12 26 12H224Q238 12 238 26V58Z',R)+p('M206 24L222 46M222 24L206 46',s='stroke="#fff" stroke-width="7" stroke-linecap="round"')+f'<path d="M70 164l22 9M180 164l-22 9" stroke="{K}" stroke-width="6" stroke-linecap="round"/><circle cx="88" cy="182" r="6" fill="{K}"/><circle cx="162" cy="182" r="6" fill="{K}"/><path d="M108 196Q125 184 142 196" stroke="{K}" stroke-width="5" fill="none" stroke-linecap="round"/>',[TX(mot,125,104,34),TX(sous,125,138,20,'N')])
pub('pub1',Y,'GAGNÉ !','clique vite ici'); pub('pub2',PO,'COOKIES ?','tout accepter'); pub('pub3',PB,'URGENT','ton colis attend'); pub('pub4',PR,'PROMO','plus que 2 min')

# Le flocon à attraper
add('flocon',110,110,''.join(f'<g transform="rotate({i*60} 55 55)">{p("M55 55V12M55 30L42 18M55 30L68 18",s=f"stroke=\"{L}\" stroke-width=\"17\" stroke-linecap=\"round\"")}</g>' for i in range(6))+''.join(f'<g transform="rotate({i*60} 55 55)">{p("M55 55V12M55 30L42 18M55 30L68 18",s="stroke=\"#fff\" stroke-width=\"9\" stroke-linecap=\"round\"")}</g>' for i in range(6)))

# La chouette : éveillée (hibou), endormie (dodo), ses skis, son écharpe, ses bâtons
for n,sl in (('hibou',False),('dodo',True)):
    g=Iso(1,0,0,5); owl2(g,110,214,2.75,1,ski=False,sleep=sl); add(n,220,232,g.svg())
add('skis',330,60,p('M10 40H262Q304 40 318 12',s=f'stroke="{L}" stroke-width="24" stroke-linecap="round"')+p('M10 40H262Q304 40 318 12',s=f'stroke="{R}" stroke-width="14" stroke-linecap="round"'))
add('baton',60,190,p('M30 12V176',s=f'stroke="{L}" stroke-width="9" stroke-linecap="round"')+e(30,160,20,8,Y)+r(20,6,20,38,T,8))
add('echarpe',170,70,p('M164 14Q120 2 84 22T10 26L18 60Q56 68 92 48T164 44Z',R)+p('M30 28L36 60M52 27L58 56',s='stroke="#fff" stroke-width="6"'))


# lieux : ville des géants, village, sommets
G1,G2,G3='#B9B5C8','#A39FB6','#D3D0DD'
def oeil(x,y,k=1): return e(x,y,44*k,27*k,W)+c(x,y,17*k,R)+c(x,y,7*k,K,'')
def fen(x,y,nx,ny,dx=38,dy=44,f=G3): return ''.join(r(x+i*dx,y+j*dy,22,26,Y if (i*7+j*5)%11==0 else f,3,f'stroke="{L}" stroke-width="3"') for i in range(nx) for j in range(ny))
add('tour1',240,620,p('M120 60V12')+c(120,12,8,R)+r(20,60,200,550,G1,8)+oeil(120,122,1.2)+fen(46,180,4,9))
add('tour2',320,480,r(16,70,288,400,G2,8)+r(60,20,200,54,G3,8)+r(44,100,232,120,K,10)+oeil(160,160,1.5)+fen(48,250,6,5))
add('tour3',200,540,p('M14 530V120L100 20L186 120V530Z',G3)+oeil(100,120,.9)+fen(38,180,3,8,48,42,G1))
add('smog',300,150,p('M60 130Q14 128 22 90Q30 58 66 66Q80 20 130 30Q168 6 200 44Q250 34 258 78Q292 88 276 116Q268 132 236 130Z',G3)+f'<circle cx="122" cy="80" r="6" fill="{K}"/><circle cx="160" cy="80" r="6" fill="{K}"/><path d="M126 106Q141 92 156 106" stroke="{K}" stroke-width="4.5" fill="none" stroke-linecap="round"/>')
add('camera',130,300,p('M40 290V70',s=f'stroke="{L}" stroke-width="16" stroke-linecap="round"')+f'<g transform="rotate(14 60 50)">{r(12,24,92,48,G3,10)}{c(98,48,18,K)}{c(98,48,7,R)}</g>')
add('affiche1',380,330,p('M80 170V320M300 170V320',s=f'stroke="{L}" stroke-width="16"')+r(12,12,356,180,W,8),[TX("C’EST GRATUIT",190,88,40),TX('le produit, c’est toi',190,140,27,'N')])
add('affiche2',380,330,p('M80 170V320M300 170V320',s=f'stroke="{L}" stroke-width="16"')+r(12,12,356,180,PR,8),[TX('RESTE ICI',190,88,46),TX('on a toutes tes photos',190,140,27,'N')])
add('mort',150,250,p('M75 240V120M75 160L32 104M75 140L120 82M75 120L62 50M48 126L18 126M104 104L132 112',s=f'stroke="{L}" stroke-width="13" stroke-linecap="round" fill="none"'))
def maison(n,w,h,mur,toit,porte):
    b=r(24,h*.42,w-48,h*.55,mur,4)+p(f'M8 {h*.46}L{w/2} 14L{w-8} {h*.46}Z',toit)+p(f'M{w*.2} {h*.33}L{w/2} 14L{w*.8} {h*.33}Q{w*.68} {h*.44} {w*.6} {h*.33}T{w*.4} {h*.34}T{w*.2} {h*.33}Z',W)+r(w*.42,h*.68,w*.17,h*.29,porte,6)
    b+=''.join(r(x,h*.55,w*.13,h*.13,Y,4) for x in (w*.17,w*.70))+p(f'M{w*.42} {h*.56}H{w*.59}')
    add(n,w,h,b)
maison('maison1',280,300,PO,R,T); maison('maison2',230,360,PB,T,R); maison('maison3',330,270,PY,O,B)
add('eglise',260,520,r(90,190,86,320,W,4)+p('M80 194L133 24L186 194Z',T)+p('M133 24V4M124 12H142')+c(133,236,24,PY)+p('M133 236V222M133 236H144')+r(176,340,74,170,W,4)+p('M168 344L212 280L258 344Z',R)+r(114,410,38,100,O,18)+r(200,390,26,44,PB,13))
add('neige',170,250,c(85,178,66,W)+c(85,78,46,W)+p('M52 50H118M62 48V10H108V48Z',R)+c(70,74,5,K,'')+c(100,74,5,K,'')+p('M84 84L118 92L84 98Z',O)+p('M46 112Q85 134 124 112',s=f'stroke="{T}" stroke-width="16" stroke-linecap="round" fill="none"')+c(85,160,6,R)+c(85,190,6,R))
add('lampions',560,300,p('M20 290V30M540 290V30',s=f'stroke="{L}" stroke-width="11" stroke-linecap="round"')+p('M20 40Q280 150 540 40','none')+''.join(e(70+i*70,(66,88,98,102,98,88,66)[i]+20,19,23,(R,Y,B,O,T,Y,R)[i]) for i in range(7)))
add('lune',200,200,p('M128 14A88 88 0 1 0 186 128A70 70 0 0 1 128 14Z',Y)+f'<circle cx="76" cy="102" r="6" fill="{K}"/><path d="M70 130Q88 144 104 130" stroke="{K}" stroke-width="5" fill="none" stroke-linecap="round"/>')
add('etoile',80,80,p('M40 6L49 30L74 32L54 48L61 73L40 58L19 73L26 48L6 32L31 30Z',Y))
add('mont3',760,620,p('M10 610L210 250L290 340L430 20L560 260L620 200L750 610Z','#A9C3EE')+p('M430 20L330 238L388 214L420 280L470 206L528 232L552 246Z',W)+p('M210 250L150 358L192 340L222 382L262 308Z',W))

# Les récompenses : la luge, le masque anti-pub, la cape
add('luge',340,120,p('M20 96H262Q318 96 318 50Q318 26 296 28','none',f'stroke="{L}" stroke-width="22" fill="none" stroke-linecap="round"')+p('M20 96H262Q318 96 318 50Q318 26 296 28','none',f'stroke="{T}" stroke-width="12" fill="none" stroke-linecap="round"')+r(70,56,16,40,O,3)+r(210,56,16,40,O,3)+r(26,36,250,24,O,9)+p('M50 48H250'))
add('masque',130,70,r(10,8,110,50,R,24)+r(20,16,90,34,B,17)+p('M36 40L52 24M50 42L62 30',s='stroke="#fff" stroke-width="6" stroke-linecap="round"'))
add('cape',150,170,p('M138 12Q92 6 70 40Q36 96 10 128Q30 136 40 152Q60 140 74 158Q92 138 112 152Q126 80 142 40Z',Y)+p('M96 44Q76 92 60 126M118 48Q108 96 100 124'))


# nouveaux lieux : lac gelé, marché de Noël, grotte de glace, aurore
add('bouleau',130,430,p('M56 424L60 20H78L82 424Z',W)+''.join(p(f'M{58+(i%2)*10} {60+i*44}H{70+(i%2)*8}',s=f'stroke="{K}" stroke-width="6" stroke-linecap="round"') for i in range(8))+p('M66 150L24 96M72 120L112 70M66 210L22 176',s=f'stroke="{L}" stroke-width="7" stroke-linecap="round" fill="none"')+c(22,92,14,PO)+c(112,64,16,PO)+c(18,172,12,PO))
add('renard',210,150,p('M20 96Q-2 60 34 44Q52 70 62 96Z',O)+p('M34 44Q44 52 48 64L24 66Z',W)+p('M56 72Q100 56 138 74L142 138H128L124 112H80L76 138H62Z',O)+p('M122 34L128 8L146 24H168L186 8L190 36Q192 66 158 84Q122 66 122 34Z',O)+p('M136 54Q158 70 180 54Q172 80 158 84Q142 80 136 54Z',W)+c(144,44,5,K,'')+c(170,44,5,K,'')+c(158,72,6,K,''))
add('renne',250,300,p('M66 150Q110 128 164 146L168 286H150L144 206H96L88 286H70Z','#D99A6C')+p('M160 150L176 86L212 82L228 112L200 128L188 176Z','#D99A6C')+p('M184 84L172 34M178 58L150 44M202 82L214 30M210 54L238 42',s=f'stroke="{L}" stroke-width="9" stroke-linecap="round" fill="none"')+c(198,100,5,K,'')+c(228,112,11,R)+p('M168 140Q184 160 204 146',s=f'stroke="{T}" stroke-width="15" stroke-linecap="round" fill="none"')+c(66,152,12,W))
add('peche',330,250,r(20,96,170,140,R,6)+p('M6 102L105 24L204 102Z',W)+r(74,150,56,86,Y,6)+p('M130 176H140')+e(262,226,56,14,B)+p('M204 160L262 116V222',s=f'stroke="{L}" stroke-width="6" stroke-linecap="round" fill="none"')+p('M262 200q16 10 0 22q-16 -10 0 -22Z',Y))
add('roue',460,460,''.join(f'<g transform="rotate({i*45} 230 230)">{p("M230 230V44")}</g>' for i in range(8))+f'<circle cx="230" cy="230" r="186" fill="none" {S}/><circle cx="230" cy="230" r="150" fill="none" {S}/>'+c(230,230,28,Y)+''.join(c(230+186*__import__("math").cos(i*.7854),230+186*__import__("math").sin(i*.7854),30,(R,Y,B,T)[i%4]) for i in range(8)))
add('pied',300,330,p('M150 14L40 320M150 14L260 320M84 200H216',s=f'stroke="{L}" stroke-width="17" stroke-linecap="round" fill="none"'))
add('stand',300,280,r(30,150,240,120,O,6)+p('M50 150V70M250 150V70',s=f'stroke="{L}" stroke-width="11"')+''.join(p(f'M{16+i*45} 30H{61+i*45}V82Q{38.5+i*45} 106 {16+i*45} 82Z',(T,W)[i%2]) for i in range(6))+c(82,134,16,R)+c(118,134,16,Y)+c(154,134,16,R)+r(184,112,54,38,PB,5),[TX('VIN CHAUD',150,220,34)])
add('stand2',300,280,r(30,150,240,120,B,6)+p('M50 150V70M250 150V70',s=f'stroke="{L}" stroke-width="11"')+''.join(p(f'M{16+i*45} 30H{61+i*45}V82Q{38.5+i*45} 106 {16+i*45} 82Z',(R,W)[i%2]) for i in range(6))+''.join(p(f'M{70+i*48} 148q-14 -26 0 -34q14 8 0 34Z',O) for i in range(4)),[TX('CHURROS',150,220,38)])
b=r(152,560,46,74,O,4)
for i,(hw,y0,y1) in enumerate(((165,400,570),(135,270,430),(102,150,300),(66,50,180))): b+=p(f'M{175-hw} {y1}L175 {y0-30}L{175+hw} {y1}Q175 {y1+34} {175-hw} {y1}Z',T)+''.join(c(175-hw*.62+k*hw*.62,y1-14+(k==1)*12,13,(R,Y,B)[(i+k)%3]) for k in range(3))
add('noel',350,640,b+p('M175 -2L187 28L220 31L195 52L203 84L175 66L147 84L155 52L130 31L163 28Z',Y))
add('train',760,210,p('M20 190H740',s=f'stroke="{L}" stroke-width="7"')+r(520,60,200,104,R,10)+r(520,18,82,60,R,6)+r(536,32,48,30,Y,4)+r(664,16,30,46,K,4)+p('M716 164L750 184H700Z',Y)+''.join(r(20+i*168,70,150,94,(T,B,O)[i],8)+r(40+i*168,88,44,34,Y,4)+r(104+i*168,88,44,34,Y,4) for i in range(3))+''.join(c(50+i*42,176,16,W) for i in range(16)))
add('stalac',420,330,p('M6 6H414L392 90L372 40L340 190L306 60L268 316L226 70L196 150L166 50L120 250L84 60L52 130Z','#8FC9DD')+p('M268 316L250 60M120 250L112 60M340 190L334 50'))
add('cristal',260,300,p('M70 290L30 190L62 90L104 180L110 290Z',PB)+p('M96 290L84 130L132 14L182 130L170 290Z','#8FD3E8')+p('M160 290L172 200L212 130L236 210L214 290Z',PR)+p('M132 14V290M62 90L70 290M212 130L196 290'))
add('roche',620,560,p('M10 550Q30 260 120 220Q150 60 260 90Q330 10 420 100Q540 120 560 300Q600 400 612 550Z','#5E93B0')+p('M150 270Q190 230 230 262M380 200Q420 170 466 204M280 380Q320 350 360 384'))
add('chauve',190,100,p('M95 40Q60 4 8 20Q30 40 26 66Q46 54 62 70Q78 60 95 86Q112 60 128 70Q144 54 164 66Q160 40 182 20Q130 4 95 40Z','#7C6FA8')+p('M78 34L82 14L95 26L108 14L112 34Q112 58 95 60Q78 58 78 34Z','#7C6FA8')+c(88,40,4,W,'')+c(102,40,4,W,''))
A['aurore']=dict(w=1000,h=330,t=[],s='<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7DF0C8"/><stop offset="1" stop-color="#9C8CF0"/></linearGradient></defs><path d="M10 270Q150 60 330 150T660 110Q850 40 990 100Q860 240 660 220T330 270Q150 290 10 270Z" fill="url(#g)"/><path d="M110 210Q200 130 330 186T660 150Q800 100 900 112" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".6"/>')


# luge en bois tirée par la maman, et bébés chouettes (bonnet et duvet de couleurs variées)
WO,WD='#E2A46C','#C98650'
add('traineau',340,130,p('M14 110H286Q330 110 330 66Q330 44 310 46','none',f'stroke="{L}" stroke-width="20" fill="none" stroke-linecap="round"')+p('M14 110H286Q330 110 330 66Q330 44 310 46','none',f'stroke="{WD}" stroke-width="11" fill="none" stroke-linecap="round"')+r(58,82,16,26,WD,2)+r(236,82,16,26,WD,2)+r(16,26,288,30,WO,8)+r(16,58,288,28,WO,8)+p('M40 41H96M150 41H214M70 72H140M190 72H262',s=f'stroke="{WD}" stroke-width="4" stroke-linecap="round"')+''.join(c(x,y,4,L,'') for x in (30,290) for y in (41,72)))
for i,(bon,duv) in enumerate(((R,'#FBD9C3'),(B,'#E9E4F5'),(Y,'#D9C3B0'),('#8C6FC4','#FBEBD0'),(T,'#F7C3D0'))):
    for n,src in (('bebe','hibou'),('bebed','dodo')):
        s=A[src]['s'].replace(T,'@@').replace(O,duv).replace('@@',bon); A[f'{n}{i}']=dict(w=220,h=232,s=s,t=[])

add('tas',430,330,p('M10 322Q4 262 58 250Q56 186 122 178Q136 104 206 108Q262 66 312 128Q372 136 372 208Q424 226 420 322Z',W)+p('M58 250Q92 236 122 254M206 108Q232 104 250 122M330 214Q352 200 372 208M150 300Q186 280 226 300M300 296Q330 278 366 294',s=f'stroke="{PB}" stroke-width="7" stroke-linecap="round" fill="none"')+f'<g transform="rotate(-5 206 190)">'+r(196,190,20,92,O,3)+r(84,140,244,88,Y,10)+'</g>',(TX('Fermé',206,176,30),TX('trop de neige',206,207,21)))


# œuf de l'échauffement, et bâtons de la boutique (90 x 190, poignée en haut)
add('oeuf',120,146,p('M60 8C88 8 108 58 108 90C108 122 88 138 60 138C32 138 12 122 12 90C12 58 32 8 60 8Z',PO)+c(44,62,8,R,'')+c(78,82,10,T,'')+c(42,104,9,Y,'')+c(74,42,5,B,'')+c(80,116,6,R,''))
def tige(f,extra=''): return p('M45 40V178',s=f'stroke="{L}" stroke-width="15" stroke-linecap="round"')+p('M45 40V178',s=f'stroke="{f}" stroke-width="7" stroke-linecap="round"')+extra+e(45,164,19,7,W)
add('bat_sucre',90,190,p('M34 178V44Q34 14 58 14Q80 16 78 42','none',f'stroke="{L}" stroke-width="25" stroke-linecap="round" fill="none"')+p('M34 178V44Q34 14 58 14Q80 16 78 42','none','stroke="#fff" stroke-width="15" stroke-linecap="round" fill="none"')+p('M27 58L41 48M27 84L41 74M27 110L41 100M27 136L41 126M27 162L41 152M46 26L40 12M70 26L78 14',s=f'stroke="{R}" stroke-width="8"'))
add('bat_crayon',90,190,r(29,38,32,104,Y,2)+p('M40 40V140M50 40V140',s=f'stroke="{O}" stroke-width="4"')+r(29,10,32,20,R,6)+r(29,28,32,13,PB,1)+p('M29 142H61L45 182Z',PO)+p('M39 166H51L45 182Z',K,''))
add('bat_carotte',90,190,p('M44 52Q24 30 30 10Q42 18 44 34Q46 10 58 4Q64 22 52 40Q64 26 76 28Q72 46 50 54Z',T)+p('M22 58Q46 44 68 58Q68 110 45 182Q22 112 22 58Z','#F2894A')+p('M26 78H42M50 98H64M31 118H44',s=f'stroke="{L}" stroke-width="4" stroke-linecap="round"'))
add('bat_etoile',90,190,tige('#8C6FC4',p('M45 4L56 30L84 32L62 50L70 77L45 62L20 77L28 50L6 32L34 30Z',Y)+c(37,42,3.5,K,'')+c(53,42,3.5,K,'')+p('M39 50Q45 56 51 50',s=f'stroke="{K}" stroke-width="3" stroke-linecap="round"')))
add('bat_coeur',90,190,tige('#fff',p('M45 78Q4 46 12 24Q22 4 45 24Q68 4 78 24Q86 46 45 78Z',R)+p('M26 28Q30 20 37 24',s='stroke="#fff" stroke-width="5" stroke-linecap="round"')))

# ---------- Les sorties ----------

# 1. site/art.js : une ligne par dessin, lue par le jeu
open('site/art.js', 'w').write('// Dessins en papier découpé : une ligne par découpe (w,h = taille ; s = SVG ; t = textes)\nconst ART={\n' + ',\n'.join(f'{json.dumps(k)}:{json.dumps(v,ensure_ascii=False)}' for k, v in A.items()) + '\n};\n')

# 2. art.html : une planche avec tous les dessins, réduits à 62 %, pour les vérifier
h = '<body style="background:#cdebea;margin:10px">' + ''.join(f'<svg width="{v["w"]*.62}" height="{v["h"]*.62}" viewBox="0 0 {v["w"]} {v["h"]}" style="margin:8px;overflow:visible">{v["s"]}' + ''.join(f'<text x="{t[1]}" y="{t[2]}" font-size="{t[3]}" text-anchor="middle" font-weight="800">{t[0]}</text>' for t in v['t']) + '</svg>' for v in A.values())
open('art.html', 'w').write(h)

# 3. art.png : la capture de cette planche, prise par un navigateur sans fenêtre (Playwright)
from playwright.sync_api import sync_playwright
with sync_playwright() as q:
    b = q.chromium.launch()
    g = b.new_page(viewport={'width': 1700, 'height': 1000})
    g.goto(pathlib.Path('art.html').resolve().as_uri())
    g.screenshot(path='art.png', full_page=True)
    b.close()
print(len(A))

# 4. Vérifier que chaque dessin est un SVG valide (une balise mal fermée casserait le jeu)
import xml.dom.minidom as X
for k, v in A.items():
    try:
        X.parseString('<svg>' + v['s'] + '</svg>')
    except Exception as x:
        print('INVALIDE', k, x)
