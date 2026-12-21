"""Les dessins du guide PDF : une scène par étape, la couverture, la piste.

Chaque scène est construite sur une « dalle » de neige vue en perspective
isométrique (voir iso.py), sur laquelle on pose des objets : sapins,
ordinateur, coffre-fort, cartons... Les fonctions s1 à s14 dessinent les
scènes des étapes 1 à 14, dans l'ordre du guide.
"""
from iso import *
import random
# La chouette à skis, posée en (x, y, z), avec une petite ombre sous elle
def owlski(g,x,y,z,s=1,poles=True,**k):
    X,Yy=g.p(x+1.1,y+1.3,z); g.o.append(f'<ellipse cx="{X:.1f}" cy="{Yy+.8:.1f}" rx="8" ry="2.6" fill="#DCEFF2"/>'); owl2(g,X,Yy,.345*s/.62,**k)
# Des flocons semés au hasard, mais toujours les mêmes pour une même graine (seed)
def flakes(seed,n=26,w=182,h=80):
    r=random.Random(seed); return ''.join(f'<circle cx="{r.uniform(2,w-2):.1f}" cy="{r.uniform(2,h):.1f}" r="{r.uniform(.45,1.1):.2f}" fill="#fff"/>' for _ in range(n))
# Une tasse fumante
def mug(g,x,y,z,s=1):
    g.cyl(x,y,z,.62*s,1.15*s,W,R); g.ci('t',(x,y,z+1.15*s),.48*s,'#8A5238',w=.3); g.ci('t',(x-.12*s,y,z+1.17*s),.17*s,W,w=.25); g.ci('t',(x+.2*s,y+.1*s,z+1.17*s),.13*s,W,w=.25)
    for dx in (-.25,.2): X,Yy=g.p(x+dx*s,y,z+1.55*s); g.o.append(f'<path d="M{X} {Yy}q1.4 -1.4 0 -2.8t0 -2.8" fill="none" stroke="{W}" stroke-width="1" stroke-linecap="round"/>')
# La dalle de neige qui porte chaque scène : X × Yy unités, à l'échelle k.
# Elle est centrée sur la page, sauf si left est donné. Renvoie la feuille de dessin.
def slab(k=4.75,X=16,Yy=9,left=None,top=18):
    w=(X+Yy)*c30*k; l=(182-w)/2 if left is None else left; g=I(k,l+Yy*c30*k,top); g.box(0,0,-.55,X,Yy,.55,W,PB,PB); return g
# Un petit tas de neige (une ellipse blanc bleuté posée au sol)
def drift(g,x,y,a,b): g.ci('t',(x,y,0),a,'#EAF6F8',b,w=0)
# Étape 1 : L'essentiel
def s1():
    g=slab(); fir(g,1.6,1.5,0,1.15); fir(g,14.4,1.3,0,.95); drift(g,8,5.6,3.4,1.5)
    phone(g,11.4,2.6,0,1.0)
    g.ax((6.7,4,3.3),(6.7,4,4.4)); g.ax((9.3,4,3.3),(9.3,4,4.4)); P=[(6.7,4,4.2),(6.7,4,5.2)]+[(8+1.3*math.cos(math.radians(a)),4,5.2+1.3*math.sin(math.radians(a))) for a in range(180,-1,-12)]+[(9.3,4,4.2)]; g.tube(P,3.6,PB)
    g.box(5.9,3.1,0,4.2,1.8,3.3,Y,Y,Y,(W,W,W)); g.ci('l',(8,4.9,1.95),.42,R); g.pg([(7.82,4.9,1.8),(8.18,4.9,1.8),(8.32,4.9,.9),(7.68,4.9,.9)],R)
    disk(g,12.2,5.4,0,1.05); paper(g,1.2,4.6,0,2.6,3.4,6); paper(g,1.0,4.3,.35,2.6,3.4,6,Y); g.ax((2.3,6,.4),(2.3,6,.1)); 
    g.tag((1.6,5.6,.43),37,34,'KIT PAPIER','les secours,|loin de l’ordi','l','A',PB); g.tag((12.4,2.9,2.9),148,19,'APPAREILS','à jour et|verrouillés','r','B',PB); g.tag((13.6,6.6,.5),150,57,'FILET','une copie|débranchée','r','C',PB); owlski(g,4.4,6.3,0,.68); return g
# Étape 2 : Comptes et mots de passe
def s2():
    g=slab(); fir(g,14.3,1.4,0,1.1); fir(g,1.5,1.4,0,.8); drift(g,7,5,4,2)
    for i,(c,z) in enumerate(((PB,0.2),(Y,2.0),(W,3.8))):
        g.ax((4.6,2.2,z),(4.6,2.2,z+1.8)) if i<2 else None; g.box(4,1.6,z,5.4,3.6,.28,c,c,c)
        if i==2: g.rr('t',(4.3,1.9,z+.28),1.5,1.5,.3,O); g.ci('t',(5.05,2.45,z+.28),.4,W,w=.3); g.lf('t',(6.2,2,z+.28),[(0,.3),(2.6,.3)],.9); g.lf('t',(6.2,2,z+.28),[(0,.9),(1.9,.9)],.4); [g.ci('t',(4.8+j*.75,4.4,z+.28),.24,R,w=.3) for j in range(6)]
    g.tube([(11.9,6.6+.75*math.sin(a/12*6.283),.3) if False else (11.9+.8*math.cos(a/12*6.283),5.6+.8*math.sin(a/12*6.283),.25) for a in range(13)],2.4,Y); g.tube([(12.4,6.2,.25),(13.9,7.9,.25)],2.4,Y); g.tube([(13.5,7.45,.25),(12.9,7.9,.25)],2,Y)
    
    g.tag((9.2,3,4.05),146,20,'DOUBLE CODE','sur tout ce|qui compte','r','A',PB); g.tag((9.4,3,2.15),150,38,'FUITES','changer ce|qui a fuité','r','B',PB); g.tag((4,4.6,.35),37,34,'LES FILS','« Se connecter|avec Google »','l','C',PB); owlski(g,2.0,5.2,0,.62); return g
# Étape 3 : Argent, identité, traces
def s3():
    g=slab(); fir(g,1.5,1.4,0,1.1); fir(g,14.6,1.2,0,.85); drift(g,8,5,4,2)
    g.box(4.2,1.8,1.9,5.2,3.3,.22,R,R,R); g.rr('t',(4.6,2.3,2.12),1,.8,.15,Y,w=.3); g.lf('t',(4.6,4,2.12),[(0,0),(3.4,0)],.9,st=W); g.lf('t',(4.6,4.5,2.12),[(0,0),(2,0)],.6,st=W); g.ax((5,4.6,1.9),(5,4.6,.3)); g.ax((9.1,4.6,1.9),(9.1,4.6,.3)); g.box(4.2,1.8,.05,5.2,3.3,.22,W,W,W); g.rr('t',(4.5,2.1,.27),1.5,1.9,.12,PB,w=.3); g.ci('t',(5.25,2.85,.27),.42,W,w=.3); g.lf('t',(6.4,2.5,.27),[(0,0),(2.5,0)],.8); g.lf('t',(6.4,3.1,.27),[(0,0),(1.8,0)],.35)
    for (x,y,n) in ((11.6,2.6,5),(13.3,3.4,3),(11.9,4.6,2)):
        for i in range(n): g.cyl(x,y,i*.32,.75,.32,Y,Y)
    X,Yy=g.p(11.8,7,1.2); g.tube([(12.6,7.4,.2),(13.7,8.2,.2)],2.6,R); g.o.append(f'<circle cx="{g.p(12,6.9,.2)[0]}" cy="{g.p(12,6.9,.2)[1]}" r="5.4" fill="{PB}" stroke="{L}" stroke-width="1.3"/>'); a,b=g.p(12,6.9,.2); g.o.append(f'<ellipse cx="{a}" cy="{b}" rx="2.6" ry="1.5" fill="#fff" stroke="{L}" stroke-width=".5"/><circle cx="{a}" cy="{b}" r="1" fill="{L}"/>')
    
    g.tag((9.4,3,2.05),146,17,'BANQUE','alertes et|liste blanche','r','A',PB); g.tag((4.2,4.2,.2),37,37,'IDENTITÉ','un filigrane|partout','l','B',PB); g.tag((13.2,7,.3),152,58,'TRACES','ce qu’on sait|de toi','r','C',PB); owlski(g,2.0,5.4,0,.62); return g
# Étape 4 : L'ordinateur
def s4():
    g=slab(4.55,16,9,None,24); fir(g,14.4,1.5,0,1.1); fir(g,1.3,1.3,0,.75); drift(g,8,5,4,2)
    g.box(4,2.2,0,6.4,4.2,.35,W,B,B); g.box(4.5,2.7,.35,3.2,1.6,.22,T,T,T); g.box(8.1,2.7,.35,1.7,1.5,.22,O,O,O); g.box(4.5,4.6,.35,5.3,1.3,.22,Y,Y,Y)
    for a in ((4.3,6.1),(10.1,6.1),(10.1,2.5)): g.ax((*a,.4),(*a,2.3))
    z=2.2; g.box(4,2.2,z,6.4,4.2,.22,W,B,B)
    for i in range(3):
        for j in range(9): g.rr('t',(4.35+j*.64,2.65+i*.6,z+.22),.5,.46,.09,PB,w=.25)
    g.rr('t',(6.2,4.7,z+.22),2,1.2,.15,W,w=.35)
    g.box(4,2.0,z+.9,6.4,.2,3.9,B,B,B); g.rr('l',(4.25,2.2,z+1.15),5.9,3.4,.25,Y,w=.35); [g.ci('l',(4.25+u,2.2,z+3.2),.17,K,.28,w=.1) for u in (2.2,3.7)]; g.lf('l',(7.2,2.2,z+2.5),[(-.5,0),(-.25,-.25),(0,-.33),(.25,-.25),(.5,0)],.9,st=K); g.ax((4.2,2.2,z+.25),(4.2,2.2,z+.95)); g.ax((10.2,2.2,z+.25),(10.2,2.2,z+.95))
    
    g.tag((10.4,2.1,5.6),142,10,'SE LIBÉRER','des logiciels|libres','r','C',Y); g.tag((4,5,2.3),37,27,'NETTOYER','moins de|programmes','l','B',Y); g.tag((4,5.6,.2),37,47,'PROTÉGER','disque chiffré,|clé sur papier','l','A',Y); owlski(g,12.0,5.0,0,.62); return g
# Étape 5 : Navigateur et box
def s5():
    g=slab(); fir(g,1.4,1.5,0,1.1); fir(g,14.7,1.1,0,.75); drift(g,6,4.8,3.6,1.8)
    g.box(3.4,2.2,.5,6.2,.22,4.4,W,W,W); g.rr('l',(3.4,2.42,4.0),6.2,.9,.12,O,w=.4); [g.ci('l',(3.9+i*.42,2.42,4.45),.14,(R,Y,T)[i],w=.25) for i in range(3)]; g.rr('l',(5.4,2.42,4.2),3.8,.5,.22,W,w=.3); g.rr('l',(3.8,2.42,2.4),2.5,1.3,.12,PB,w=.3); [g.lf('l',(6.7,2.42,3.4-i*.42),[(0,0),(2.4-(i%2)*.7,0)],.55) for i in range(4)]; g.rr('l',(3.8,2.42,.9),5.4,1.1,.12,PY,w=.3,dash='1.4 1'); g.lf('l',(4.3,2.42,1.45),[(0,-.3),(.6,.3)],.9); g.lf('l',(4.3,2.42,1.45),[(0,.3),(.6,-.3)],.9); g.lf('l',(5.4,2.42,1.45),[(0,0),(3.2,0)],.5)
    g.box(11.2,2.6,0,3.0,2.3,.8,W,T,T); [g.ci('l',(11.7+i*.5,4.9,.4),.14,(Y,W,R)[i],w=.25) for i in range(3)]; g.tube([(11.6,3,.8),(11.6,3,2.4)],1.4,W); g.tube([(13.8,3,.8),(13.8,3,2.4)],1.4,W); arcs(g,12.7,3.2,1.0)
    
    g.tag((3.4,2.4,3.2),37,31,'NAVIGATEUR','sans pub|ni pistage','l','A',Y); g.tag((14.2,3.6,.4),152,42,'BOX','un mot de|passe à toi','r','B',Y); owlski(g,5.2,5.4,0,.62); return g
# Étape 6 : Le smartphone
def s6():
    g=slab(); fir(g,14.5,1.4,0,1.1); fir(g,1.4,1.4,0,.8); drift(g,8,5,4,2)
    def lay(z,c,h=.22): g.box(4.6,1.7,z,6.4,3.4,h,c,c,c)
    lay(.1,R,.3); [g.ax((*q,.4),(*q,5.3)) for q in ((4.9,4.9),(10.7,4.9),(10.7,1.9))]
    lay(1.9,T); g.rr('t',(5,2.1,2.12),3,2.6,.2,W,w=.35); g.rr('t',(8.5,2.1,2.12),2.1,1.1,.15,Y,w=.35); g.rr('t',(8.5,3.5,2.12),1,1.2,.1,O,w=.35); g.lf('t',(5.4,2.6,2.12),[(0,0),(2,0)],.7); 
    lay(3.6,W); [g.rr('t',(5.1+i*1.15,2.1+j*1.05,3.82),.85,.8,.2,(R,B,Y,T,O,W,W,PB,R,Y,B,W)[i+j*5 if i+j*5<12 else 3],w=.3) for j in range(3) for i in range(5)]
    lay(5.3,PB,.14); g.lf('t',(5.4,2.5,5.44),[(0,1.6),(1.4,0)],.7,st=W); g.lf('t',(6.3,2.5,5.44),[(0,1.9),(1.7,0)],.7,st=W)
    
    g.tag((11,2.4,5.35),146,14,'PROTÉGER','antivol et|écran discret','r','A',Y); g.tag((11,2.6,3.7),150,31,'ALLÉGER','moins d’applis,|moins de bruit','r','B',Y); g.tag((4.6,4.6,2),37,36,'SE LIBÉRER','Signal, CoMaps','l','C',Y); owlski(g,2.2,5.2,0,.62); return g
# Les huit dossiers de l'étape 7 : [nom, ce qu'on y range, couleur]
DR=[("00_A-TRIER","tout arrive ici",R),("10_PERSO","identité, santé, banque",O),("20_TRAVAIL","contrats, factures",Y),("30_PROJETS","un dossier chacun",T),("40_PHOTOS","par année",B),("50_LOISIRS","recettes, voyages",R),("60_RESSOURCES","modèles, guides",O),("90_ARCHIVES","fini, mais à garder",Y)]
# Étape 7 : Construire ses dossiers
def s7():
    g=slab(4.7,15,8,None,25); fir(g,1.4,1.3,0,1.0); fir(g,13.7,1.2,0,1.0); drift(g,8,5,4,2); 
    x0,y0=4.6,1.8; g.box(x0,y0,0,6.4,2.6,7.0,W,W,W); g.pg([(x0-.2,y0-.2,7),(x0+6.6,y0-.2,7),(x0+6.6,y0+2.8,7),(x0-.2,y0+2.8,7)],W); g.box(x0-.2,y0-.2,7,6.8,3.0,.35,W,W,W)
    for i,(n,d,c) in enumerate(DR):
        col,row=(0 if i<4 else 1),i%4; u=x0+.2+col*3.1; z=5.35-row*1.7; o=1.2 if i in (0,) else (.55 if i in (3,6) else .18)
        g.box(u,y0+2.6,z,2.9,o,1.45,PO if o>1 else c,c,c); 
        if o>1: g.box(u+.3,y0+2.75,z+1.1,2.3,.12,.75,W,W,W); g.box(u+.3,y0+3.1,z+1.0,2.3,.12,.7,PY,PY,PY); g.pg([(u,y0+2.6+o,z),(u+2.9,y0+2.6+o,z),(u+2.9,y0+2.6+o,z+1.45),(u,y0+2.6+o,z+1.45)],c)
        g.rr('l',(u+.95,y0+2.6+o,z+.35),1,.3,.15,W,w=.35); g.rr('l',(u+.6,y0+2.6+o,z+.8),1.7,.45,.06,W,w=.3); g.tx('l',(u+1.45,y0+2.6+o,z+.9),n[:2],2.1,K); a=(u,y0+2.6+o,z+.7) if col==0 else (u+2.9,y0+2.6+o,z+.7)
        if col==0: g.tag(a,42,12+row*17.5,n,d,'l',size=4.3)
        else: g.tag(a,140,12+row*17.5,n,d,'r',size=4.3)
    owlski(g,12.0,5.0,0,.62); return g
# Étape 8 : Trier l'existant
def s8():
    g=slab(); fir(g,1.4,1.2,0,.95); fir(g,14.7,1.1,0,.8); drift(g,8,5,4,2)
    carton(g,2.6,2.2,0,2.9,2.4,2.3,Y,((.3,.4,1,R),(1.5,.3,1,T),(.8,1.2,1,B))); carton(g,6.9,2.2,0,2.9,2.4,2.3,B,((.3,.4,1,W),(1.5,.4,1,W),(.8,1.2,1,W))); carton(g,11.2,2.2,0,2.9,2.4,2.3,O,((.7,.6,1.1,PB),)); 
    g.box(8.4,6.2,0,1,1,1,W,W,W,(R,R,R),.12,.15); g.box(9.8,7.1,0,1,1,1,W,W,W,(Y,Y,Y),.12,.15); g.box(9,6.4,1,1,1,1,W,W,W,(T,T,T),.12,.15)
    g.tag((2.6,3.6,1.2),37,29,'CE QUI VIT','dans|30_PROJETS','l'); g.tag((9.3,3.6,2.6),120,9,'CE QUI DORT','en bloc dans|90_ARCHIVES','r'); g.tag((14.1,3.4,1.2),154,40,'LE RESTE','corbeille,|30 jours','r'); owlski(g,2.2,6.2,0,.6); return g
# Étape 9 : Papiers et photos
def s9():
    g=slab(); fir(g,14.5,1.3,0,1.05); fir(g,1.3,1.4,0,.75); drift(g,8,5,4,2)
    for i in range(4): paper(g,2.8+i*.12,2.4-i*.1,i*.5,3,3.8,7,(W,PY,W,PB)[i])
    for (x,y,h,c,c2) in ((7.4,2.2,0,B,T),(10.0,2.9,0,PY,O)):
        g.box(x,y,h,3,.18,3.6,W,W,W); g.rr('l',(x+.25,y+.18,h+.85),2.5,2.5,.1,c,w=.35); g.pg([(x+.25,y+.18,h+.95),(x+2.75,y+.18,h+.95),(x+2.75,y+.18,h+1.7),(x+2.0,y+.18,h+2.5),(x+1.4,y+.18,h+1.7),(x+1.0,y+.18,h+2.1),(x+.25,y+.18,h+1.4)],c2,w=.35); g.ci('l',(x+2.2,y+.18,h+2.85),.26,Y,w=.3)
    g.box(11.4,5.8,0,2.6,1.9,1.0,W,O,O); g.ci('t',(12.7,6.75,1.0),.6,B); g.ci('t',(12.7,6.75,1.0),.3,W); g.box(11.7,6,1.0,.6,.5,.2,R,R,R)
    g.tag((2.9,4.4,1.7),37,30,'PAPIERS','numériser,|garder, jeter','l','A',PO); g.tag((13,3,3),150,24,'PHOTOS','par année, en|double','r','B',PO); owlski(g,7.4,5.6,0,.62); return g
# Étape 10 : Mails, agenda, notes
def s10():
    g=slab(); fir(g,1.4,1.3,0,1.05); fir(g,14.6,1.1,0,.8); drift(g,8,5,4,2)
    for i,c in enumerate((T,Y,O)):
        z=i*1.35; g.box(2.8,2,z,3.8,3.2,.25,W,c,c); g.box(2.8,2,z,.2,3.2,.8,W,c,c); 
        if i==2: paper(g,3.3,2.2,z+.3,2.8,2.6,5)
        g.box(2.8,5.0,z,3.8,.2,.7,c,c,c); g.rr('l',(3.9,5.2,z+.14),1.6,.4,.06,W,w=.3)
        if i<2: [g.ln([(a,b,z+.8),(a,b,z+1.4)],.8) for a,b in ((6.5,2.2),(6.5,5.0),(2.9,5.0))]
    g.box(8.4,2.4,.4,3.8,.22,2.6,PY,PY,PY); g.lf('l',(8.4,2.62,.4),[(.05,2.5),(1.9,1.0),(3.75,2.5)],.5); g.ci('l',(10.3,2.62,1.4),.36,R)
    g.box(11.2,4.8,0,2.8,.9,2.7,W,W,W); g.rr('l',(11.2,5.7,2.0),2.8,.7,.05,R,w=.35); [g.rr('l',(11.45+i*.6,5.7,.3+j*.55),.42,.38,.05,(Y if (i,j)==(2,1) else PB),w=.25) for i in range(4) for j in range(3)]
    
    g.tag((2.8,4,3.3),37,28,'TA BOÎTE','trois libellés,|pas plus','l','B',PO); g.tag((12.2,2.5,2.5),146,17,'ADIEU GMAIL','en douceur','r','A',PO); g.tag((14,5.2,1.6),152,50,'AGENDA','et une seule|liste','r','C',PO); owlski(g,6.6,5.8,0,.62); return g
# Étape 11 : Sauvegarder
def s11():
    g=slab(); fir(g,14.8,1.0,0,.7); fir(g,1.2,1.3,0,.8); drift(g,8,5,4,2)
    laptop(g,2.2,2.6,.15,1.0); g.ax((5.8,4.2,.1),(7.6,4.2,.1)); disk(g,7.5,3.0,0,1.05); g.ax((9.5,4.2,.1),(11,4.2,.1)); house(g,11.0,2.2,0,.95,PY); 
    g.tag((2.3,3,2.0),37,30,'1. L’ORDI','la copie de|travail','l'); g.tag((8.4,3.4,.6),100,9,'2. UN DISQUE','chez toi, chaque jour','r'); g.tag((13.8,3.4,1),152,40,'3. AILLEURS','chez un proche|ou en ligne','r'); owlski(g,6.6,6.2,0,.58); return g
# Étape 12 : Automatiser
def s12():
    g=slab(); fir(g,1.4,1.2,0,1.0); fir(g,14.6,1.0,0,.8)
    g.box(1.6,4.0,0,12.6,1.9,.9,PB,W,W); [g.ci('l',(2.2+i*1.27,5.9,.45),.3,Y,w=.35) for i in range(10)]
    g.box(2.2,4.4,.9,1.1,1.1,1.1,W,W,W,(W,W,W)); g.box(4.0,4.4,.9,1.1,1.1,1.1,W,W,W,(W,W,W))
    g.box(6.0,3.2,0,3.4,.8,4.4,T,T,T); g.box(6.0,3.2,3.0,3.4,3.4,1.9,W,T,T); g.box(6.0,5.9,0,.5,.7,3.0,T,T,T); g.box(8.9,5.9,0,.5,.7,3.0,T,T,T)
    a,b=g.p(7.7,6.6,3.95); 
    P=[]; 
    for i in range(16):
        r=.78 if i%2 else .56
        for d in (-6,6): q=math.radians(i*22.5+d); P.append((r*math.cos(q),r*math.sin(q)))
    f=g.pl('l',7.7,6.6,3.95); g.pg([f(*q) for q in P],Y); g.ci('l',(7.7,6.6,3.95),.26,W)
    for i,c in enumerate((R,O,B)): g.box(10.0+i*1.5,4.4,.9,1.1,1.1,1.1,W,W,W,(c,c,c),.12,.15)
    g.tube([(7.7,4,4.9),(7.7,4,6)],1.8,W); X,Yy=g.p(7.7,4,6.2); g.o.append(f'<path d="M{X} {Yy}q3 -2 0 -4t1 -4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>')
    mug(g,12.4,7.4,0,.8)
    g.tag((2.4,4.6,1.9),37,31,'ÇA ENTRE','fichiers, photos,|mails','l'); g.tag((9.4,4,4.2),142,16,'ÇA TOURNE','sans toi','r'); g.tag((14,5,1.6),154,45,'RANGÉ','tu n’y penses|plus','r'); owlski(g,2.6,6.5,0,.55); return g
# Étape 13 : Préparer son NAS
def s13():
    g=slab(4.55,16,9,None,24); fir(g,14.5,1.3,0,1.05); fir(g,1.3,1.3,0,.8); drift(g,8,5,4,2)
    g.box(4.6,1.8,0,5.2,3.4,3.6,W,T,T); [g.rr('l',(4.95,5.2,.3+i*.8),4.5,.66,.08,W,w=.35) for i in range(4)]
    for i,o in ((3,.3),(2,2.0),(1,.3),(0,1.1)):
        z=.36+i*.8; g.box(5.05,5.2,z,4.3,o,.54,PB,W,W); g.ci('l',(8.9,5.2+o,z+.27),.12,(R,Y,T,Y)[i],w=.25); g.rr('l',(5.4,5.2+o,z+.13),1.7,.26,.1,B,w=.3)
    [g.ax((*q,3.7),(*q,5)) for q in ((4.8,5.0),(9.6,5.0),(9.6,2.0))]; g.box(4.4,1.6,4.9,5.6,3.8,.35,W,W,W)
    for i,(c,x,y) in enumerate(((R,5.0,2.1),(Y,6.8,2.1),(B,8.5,2.1))): g.box(x,y,5.9,1.05,1.05,1.05,W,W,W,(c,c,c),.12,.15)
    
    g.tag((4.6,4.6,1.4),37,40,'FONDATIONS','quatre disques,|des alertes','l','A',PT); g.tag((9.6,2.4,6.6),142,8,'APPLICATIONS','une à la fois','r','B',PT); g.tag((10,2.4,5.0),142,24,'LE SAUT','trois mois en|parallèle','r','C',PT); owlski(g,11.6,4.8,0,.6); return g
# Étape 14 : À son compte
def s14():
    g=slab(); fir(g,1.5,1.3,0,1.05); fir(g,14.7,1.1,0,.8); drift(g,8,5.6,4,2)
    g.box(4.6,1.6,0,6.4,3.0,3.8,W,PY,PY); g.rr('l',(5.0,4.6,0),1.3,2.5,.06,T); g.rr('l',(6.8,4.6,.7),3.8,1.8,.1,PB); g.lf('l',(8.7,4.6,.7),[(0,0),(0,1.8)],.4)
    for i in range(8): u=4.6+i*.8; c=(R,W)[i%2]; g.pg([(u,4.6,3.5),(u+.8,4.6,3.5),(u+.8,5.8,2.7),(u,5.8,2.7)],c); g.pg([(u,5.8,2.7),(u+.8,5.8,2.7),(u+.8,5.8,2.35),(u,5.8,2.35)],c)
    g.box(4.5,1.5,3.8,6.6,3.2,.35,W,W,W); g.box(5.6,4.2,4.15,4.4,.2,1.1,Y,Y,Y); g.tx('l',(7.8,4.4,4.5),'OUVERT',3.0,L)
    paper(g,2.4,5.6,0,2,2.6,5); carton(g,11.8,4.6,0,2.2,1.9,1.5,O,((.3,.3,.8,B),(1.2,.4,.7,R))); 
    g.tag((2.6,6.6,.1),37,44,'PAPERASSE','factures,|contrats','l','A',PR); g.tag((10.8,4.6,4.6),140,14,'SITE','et nom de|domaine','r','B',PR); g.tag((14,5.4,1.1),154,46,'FICHIERS','deux copies,|toujours','r','C',PR); owlski(g,7.6,6.2,0,.56); return g
# Toutes les scènes, dans l'ordre des étapes
SC=[s1,s2,s3,s4,s5,s6,s7,s8,s9,s10,s11,s12,s13,s14]
# Le SVG complet de la scène de l'étape i (de 1 à 14), avec ses flocons
def scene(i): return f'<svg class="sc" viewBox="0 0 182 84">{flakes(i)}{SC[i-1]().svg()}</svg>'

# Un tube (raccourci)
def tube2(g,P,w,c): g.tube(P,w,c)
# La couverture du guide
def cover():
    g=I(8.2,105,122,.55); X,Yy=11.2,11.2
    g.box(0,0,-1.6,X,Yy,1.6,W,PB,PB); 
    for f,a,b in (('l',0,Yy),('r',X,Yy)):
        for i in range(6): u=.6+i*1.85; g.lf(f,(0 if f=='l' else X,Yy,-1.6),[(u,.3),(u+.9,.3)],.45,st=W)
    # colline en paliers
    g.box(0,0,0,7.4,4.6,1.0,W,PB,PB); fir(g,1.0,1.1,1.0,1.25); fir(g,1.4,3.2,1.0,.95)
    house(g,3.0,.6,1.0,1.18,PY,W,T)
    # guirlande
    for i in range(9): a,b=g.p(3.0+i*.44,4.35,3.55-.28*math.sin(i/8*math.pi)); g.o.append(f'<circle cx="{a:.1f}" cy="{b:.1f}" r="1" fill="{(R,Y,B,T)[i%4]}" stroke="{L}" stroke-width=".35"/>')
    fir(g,9.9,1.3,0,1.25); fir(g,9.0,3.0,0,.85)
    # piste
    t=[(4.4,4.7),(4.5,5.6),(7.6,6.0),(8.6,7.0),(6.6,8.2),(3.2,8.2),(2.2,9.4),(3.6,11.1)]
    def sm(P,n=10):
        o=[]
        for i in range(len(P)-1):
            p0,p1,p2,p3=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
            for q in range(n): u=q/n; o.append(tuple(.5*(2*b+(c_-a)*u+(2*a-5*b+4*c_-d)*u*u+(3*b-a-3*c_+d)*u**3) for a,b,c_,d in zip(p0,p1,p2,p3)))
        return o+[P[-1]]
    P=[(a,b,.02) for a,b in sm(t)]; g.tube(P,11,PB); g.ln(P,.6,'2.2 2.4',st=W)
    for i,(x,y) in enumerate(((3.5,5.3),(8.9,5.6),(5.2,7.3),(1.6,8.5))): g.ln([(x,y,0),(x,y,1.5)],.7); g.pg([(x,y,1.5),(x+.9,y,1.25),(x,y,.95)],(R,Y,T,O)[i])
    phone(g,9.3,8.4,0,.95);
    g.box(7.0,9.6,0,1.9,.25,1.35,O,O,O); g.box(7.1,9.85,.1,1.7,.1,1.45,W,W,W); g.box(7.0,9.95,0,1.9,.25,1.15,Y,Y,Y)
    mug(g,10.3,6.4,0,.85)
    X1,Y1=g.p(4.6,8.5); g.o.append(f'<ellipse cx="{X1}" cy="{Y1+1}" rx="21" ry="6" fill="#DCEFF2"/>'); owl2(g,X1,Y1,.86)
    g.tag((49,184),50,207,'13 ÉTAPES','à ton rythme','l',size=4.8,flat=True); g.tag((10.9,8.7,.4),152,211,'0 €','logiciels gratuits','r',size=4.8); g.tag((6.6,3.0,5.2),156,112,'CHEZ TOI','et pas chez Google','r',size=4.8); g.tag((10.3,6.4,1.1),182,158,'CHOCOLAT','','r',size=4.6) if False else None
    r=random.Random(3); fl=''.join(f'<circle cx="{r.uniform(12,198):.1f}" cy="{r.uniform(84,285):.1f}" r="{r.uniform(.6,1.5):.2f}" fill="#fff"/>' for _ in range(60))
    return f'<svg class="full" viewBox="0 0 210 297">{fl}<g transform="translate(-3 8) scale(1.03)">{g.svg()}</g></svg>'
# Les quatre chapitres : [nom, couleur vive, couleur pâle]
CH=[('PROTÉGER',B,PB),('NETTOYER',Y,PY),('RANGER',O,PO),('FAIRE DURER',T,PT)]
# La piste de ski du sommaire, avec les noms des étapes
def piste(names):
    """zigzag de quatre paliers, 13 cubes a colorier"""
    k=5.75; o=[]; n=0; gr=[3,3,4,3]; top=56; pit=52.5; lab=[]
    r=random.Random(5); fl=''.join(f'<circle cx="{r.uniform(12,198):.1f}" cy="{r.uniform(12,285):.1f}" r="{r.uniform(.5,1.2):.2f}" fill="#fff"/>' for _ in range(46))
    for i in range(4):
        LN,SH=15,4.6; al=i%2==0; cx=17+SH*c30*k if al else 17+LN*c30*k; g=I(k,cx,top+i*pit,.5); c=CH[i][1]
        X,Yy=(LN,SH) if al else (SH,LN); g.box(0,0,-1.0,X,Yy,1.0,W,c,c)
        q=lambda a,b,z=0:(a,b,z) if al else (b,a,z)
        P=[q(LN*t/20,3.1+.35*math.sin(t*.9),.02) for t in range(-0,21)]; g.tube(P,8.6,PB); g.ln(P,.5,'1.8 2',st=W)
        m=gr[i]; xs=[1.5+(LN-4.0)*j/(m-1) for j in range(m)] if m==4 else [2.2+(LN-5.0)*j/(m-1) for j in range(m)]
        if i==0: xs=[4.2,8.0,11.8]
        order=sorted(range(m)); 
        for j in order:
            x,y,_=q(xs[j],.35); num=n+j+1; g.box(x,y,0,1.9,1.9,1.9,W,W,W,(W,W,W),.17,.3); g.tx('l',(x+.95,y+1.9,.62),str(num),5.6,L); g.tx('r',(x+1.9,y+.95,.62),str(num),5.6,L)
            if j<m-1 and m==3: xx,yy,_=q(xs[j]+3.4,.9); fir(g,xx,yy,0,.62)
        if i==0: X1,Y1=g.p(1.7,3.4); owl2(g,X1,Y1,.40)
        if i==3: house(g,-.1,15.6,-.9,.85,PY) if False else None
        o.append(g.svg()); y0=top+i*pit+6; x0=133; t=f'<rect x="{x0}" y="{y0}" width="62" height="8.4" rx="2" fill="{c}" stroke="{L}" stroke-width=".5"/><text x="{x0+3.4}" y="{y0+5.9}" font-family="M" font-weight="800" font-size="4.9" fill="{K}">{CH[i][0]}</text>'
        for j in range(m): yy=y0+15.2+j*7.2; t+=f'<text x="{x0+8.4}" y="{yy}" font-family="M" font-weight="800" font-size="4.4" fill="{L}" text-anchor="end">{n+j+1}</text><text x="{x0+11.5}" y="{yy}" font-family="N" font-weight="600" font-size="4.35" fill="{K}">{names[n+j]}</text>'
        lab.append(t); n+=m
    g=I(5.6,108,256,.5); g.box(-1.6,-1.0,-.5,7.6,5.2,.5,W,PB,PB); fir(g,-.8,0,0,.8); house(g,0,.4,0,.95,PY); mug(g,4.9,2.6,0,.95); g.tag((5.2,2.6,.7),152,279,'ARRIVÉE','un chocolat chaud','r',size=4.4)
    return f'<svg class="full" viewBox="0 0 210 297">{fl}{"".join(o)}{g.svg()}{"".join(lab)}</svg>'
# La barre d'avancement en bas de page : où en est-on dans les étapes
def prog(i):
    """13 petits cubes : fait, en cours, a venir"""
    o=''; 
    for j in range(1,14):
        ch=0 if j<4 else 1 if j<7 else 2 if j<11 else 3; g=I(2.2,4.6+(j-1)*5.6+ch*2.2,1.6,.2); f=CH[ch][1] if j<=i else W; g.box(0,0,0,1.15,1.15,1.15,f,f,f); o+=g.svg()
        if j==i: x=4.6+(j-1)*5.6+ch*2.2; o+=f'<path d="M{x-1.4} -3.6h2.8l-1.4 1.8z" fill="{L}"/>'
    return f'<svg style="width:88mm;height:9mm;overflow:visible" viewBox="0 -2.5 88 9">{o}</svg>'
