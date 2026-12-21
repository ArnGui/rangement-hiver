"""Le petit moteur de dessin en perspective isométrique du guide PDF.

La perspective isométrique montre les objets de biais, en 3D, sans point de
fuite : les lignes parallèles restent parallèles. C'est le style des scènes
en haut de chaque page du guide (le bureau, la box, les dossiers...).

On décrit les objets en 3D (x, y, z, en unités du dessin), et la classe I
les projette sur la feuille en 2D, puis produit du SVG.
Les fonctions du bas (fir, owl, laptop...) dessinent les objets récurrents.
"""
import math
# Les couleurs du projet, partagées avec le jeu :
#   L rouge des traits, W blanc, B bleu, Y jaune, O orange, T vert sapin,
#   R rose, M vert d'eau (le fond), K prune (le texte).
#   Les versions pâles : PB bleu, PO orange, PT vert, PY jaune, PR rose.
L='#D9305F'; W='#FFFFFF'; B='#6EC1E4'; Y='#FBEE86'; O='#F5AE82'; T='#2AA198'; R='#E5446D'; M='#CDEBEA'; K='#33162B'; PB='#BFE3F3'; PO='#FBD9C3'; PT='#A9DBD5'; PY='#FDF7C4'; PR='#F7C3D0'
# cos(30°) et sin(30°) : les angles de la perspective isométrique
c30,s30=math.cos(math.pi/6),.5
# L'enveloppe convexe d'un nuage de points : le plus petit polygone qui les
# entoure tous, comme un élastique tendu autour (algorithme d'Andrew, 1979).
# Sert à dessiner le contour d'un cylindre.
def hull(P):
    P=sorted(set((round(a,3),round(b,3)) for a,b in P)); 
    def h(Q):
        o=[]
        for p in Q:
            while len(o)>1 and (o[-1][0]-o[-2][0])*(p[1]-o[-2][1])-(o[-1][1]-o[-2][1])*(p[0]-o[-2][0])<=0: o.pop()
            o.append(p)
        return o[:-1]
    return h(P)+h(P[::-1])
# Une feuille de dessin isométrique.
#   k : l'échelle (millimètres par unité), (ox, oy) : où placer l'origine sur la feuille,
#   w : l'épaisseur du trait, o : la liste des bouts de SVG déjà dessinés.
# Les méthodes renvoient la feuille elle-même, pour pouvoir enchaîner les appels.
class I:
    def __init__(s,k,ox,oy,w=.42): s.k,s.ox,s.oy,s.w,s.o=k,ox,oy,w,[]
        # Projette un point 3D (x, y, z) sur la feuille : la clé de toute la perspective
    def p(s,x,y,z=0): return (s.ox+(x-y)*c30*s.k, s.oy+(x+y)*s30*s.k-z*s.k)
        # Ajoute du SVG tel quel
    def raw(s,t): s.o.append(t); return s
        # Un polygone déjà en 2D, rempli de la couleur f
    def poly(s,P,f,w=None,st=L,op=1,dash=''): s.o.append('<path d="M'+'L'.join(f'{a:.2f} {b:.2f}' for a,b in P)+f'Z" fill="{f}" stroke="{st}" stroke-width="{s.w if w is None else w}" stroke-linejoin="round"'+(f' fill-opacity="{op}"' if op<1 else '')+(f' stroke-dasharray="{dash}"' if dash else '')+'/>'); return s
        # Un polygone en 3D
    def pg(s,P3,f,**k): return s.poly([s.p(*q) for q in P3],f,**k)
        # Une ligne brisée (en 3D, ou en 2D si flat est vrai)
    def ln(s,P3,w=None,dash='',st=L,flat=False): 
        P=P3 if flat else [s.p(*q) for q in P3]; s.o.append('<path d="M'+'L'.join(f'{a:.2f} {b:.2f}' for a,b in P)+f'" fill="none" stroke="{st}" stroke-width="{s.w if w is None else w}" stroke-linecap="round" stroke-linejoin="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>'); return s
        # Une ligne pointillée fine, de a à b
    def ax(s,a,b): return s.ln([a,b],.4,'1.6 1.3')
    # plans : t(dessus) u=x v=y ; l(face gauche, y fixe) u=x v=z ; r(face droite, x fixe) u=-y v=z
    def pl(s,f,x,y,z): return {'t':lambda u,v:(x+u,y+v,z),'l':lambda u,v:(x+u,y,z+v),'r':lambda u,v:(x,y-u,z+v)}[f]
        # Un rectangle aux coins arrondis posé sur un plan (f : 't', 'l' ou 'r')
    def rr(s,f,at,ww,hh,r,fill,**k):
        g=s.pl(f,*at); r=min(r,ww/2,hh/2); P=[]
        for cx,cy,a in ((ww-r,hh-r,0),(r,hh-r,90),(r,r,180),(ww-r,r,270)): P+=[g(cx+r*math.cos(math.radians(a+t)),cy+r*math.sin(math.radians(a+t))) for t in range(0,91,15)]
        return s.pg(P,fill,**k)
        # Un cercle (ou une ellipse si ry est donné) posé sur un plan
    def ci(s,f,at,r,fill,ry=None,**k): g=s.pl(f,*at); return s.pg([g(r*math.cos(i/40*2*math.pi),(ry or r)*math.sin(i/40*2*math.pi)) for i in range(40)],fill,**k)
        # Une ligne dessinée sur un plan
    def lf(s,f,at,P,w=None,dash='',st=L): g=s.pl(f,*at); return s.ln([g(*q) for q in P],w,dash,st)
    def box(s,x,y,z,a,b,h,t=W,l=W,r=W,st=None,ins=.14,rad=.22):
        """boite ; st=(dessus,gauche,droite) : autocollants arrondis facon cube"""
        X,Yy,Z=x+a,y+b,z+h; s.pg([(x,y,Z),(X,y,Z),(X,Yy,Z),(x,Yy,Z)],t); s.pg([(x,Yy,z),(X,Yy,z),(X,Yy,Z),(x,Yy,Z)],l); s.pg([(X,Yy,z),(X,y,z),(X,y,Z),(X,Yy,Z)],r)
        if st:
            i=ins
            if st[0]: s.rr('t',(x+i,y+i,Z),a-2*i,b-2*i,rad,st[0],w=s.w*.8)
            if st[1]: s.rr('l',(x+i,Yy,z+i),a-2*i,h-2*i,rad,st[1],w=s.w*.8)
            if st[2]: s.rr('r',(X,Yy-i,z+i),b-2*i,h-2*i,rad,st[2],w=s.w*.8)
        return s
        # Un cylindre : le contour du côté, puis le couvercle
    def cyl(s,x,y,z,r,h,t=W,side=W,f='t'):
        g0=s.pl(f,x,y,z); A=[g0(r*math.cos(i/48*2*math.pi),r*math.sin(i/48*2*math.pi)) for i in range(48)]; d={'t':(0,0,h),'l':(0,h,0),'r':(h,0,0)}[f]; Bq=[tuple(p+q for p,q in zip(a,d)) for a in A]
        s.poly(hull([s.p(*q) for q in A+Bq]),side); return s.pg(Bq,t)
        # Un tube : un trait épais, et un trait de couleur un peu plus fin par-dessus
    def tube(s,P3,w,fill,flat=False): s.ln(P3,w,flat=flat); return s.ln(P3,w-2*s.w,st=fill,flat=flat)
        # Un texte posé sur un plan, déformé pour suivre la perspective
    def tx(s,f,at,t,size,fill=L,anchor='middle',weight=700,fam='M'):
        X,Yy=s.p(*at); m={'l':(c30,s30,0,1),'r':(c30,-s30,0,1),'t':(c30,s30,-c30,s30)}[f]; s.o.append(f'<text transform="matrix({m[0]:.3f} {m[1]:.3f} {m[2]:.3f} {m[3]:.3f} {X:.2f} {Yy:.2f})" font-family="{fam}" font-weight="{weight}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{t}</text>'); return s
    # etiquette a crochet : pt = point 3D ou 2D, (x,y) = ancrage du texte
    def tag(s,pt,x,y,t,sub='',side='r',let='',col=Y,flat=False,size=3.7):
        a,b=pt if flat else s.p(*pt); n=len(sub.split('|')) if sub else 0; h=(5.6+n*3.9); d=1 if side=='r' else -1; ex=x-3*d
        s.ln([(a,b),(ex-3*d if abs(ex-a)>6 else ex,y),(ex,y)],.4,flat=True); s.o.append(f'<circle cx="{a:.2f}" cy="{b:.2f}" r=".8" fill="{L}"/>')
        s.ln([(ex+1.8*d,y-h/2),(ex,y-h/2),(ex,y+h/2),(ex+1.8*d,y+h/2)],.4,flat=True); an='start' if d>0 else 'end'; tx=x; yy=y-h/2+3.9
        if let:
            s.o.append(f'<rect x="{x if d>0 else x-5.2}" y="{yy-4}" width="5.2" height="5.2" rx="1.2" fill="{col}"/><text x="{(x if d>0 else x-5.2)+2.6}" y="{yy-.05}" font-family="M" font-weight="700" font-size="3.8" text-anchor="middle" fill="{K}">{let}</text>'); tx=x+6.8*d
        s.o.append(f'<text x="{tx}" y="{yy}" font-family="M" font-weight="700" font-size="{size}" fill="#B3224F" text-anchor="{an}">{t}</text>')
        for i,u in enumerate(sub.split('|') if sub else []): s.o.append(f'<text x="{x}" y="{yy+4.5+i*3.9}" font-family="N" font-size="{max(3.6,size)}" fill="{K}" text-anchor="{an}">{u}</text>')
        return s
        # Tout le dessin, en une seule chaîne SVG
    def svg(s): return ''.join(s.o)
# ---------------- objets ----------------
# Un sapin en trois étages, posé en (x, y, z), à l'échelle s
def fir(g,x,y,z,s=1,c=T):
    g.box(x-.22*s,y-.22*s,z,.44*s,.44*s,.5*s,O,O,O)
    for i,(w,h) in enumerate(((2.0,.7),(1.5,.7),(1.0,.7),(.5,.6))):
        zz=z+(.5+i*.7)*s; g.box(x-w*s/2,y-w*s/2,zz,w*s,w*s,h*s,W if i==3 else c,c,c)
        if i<3: g.pg([(x-w*s/2,y+w*s/2,zz+h*s*.62),(x+w*s/2,y+w*s/2,zz+h*s*.62),(x+w*s/2,y+w*s/2,zz+h*s),(x-w*s/2,y+w*s/2,zz+h*s)],W,w=.3); g.pg([(x+w*s/2,y+w*s/2,zz+h*s*.62),(x+w*s/2,y-w*s/2,zz+h*s*.62),(x+w*s/2,y-w*s/2,zz+h*s),(x+w*s/2,y+w*s/2,zz+h*s)],W,w=.3); g.pg([(x-w*s/2,y-w*s/2,zz+h*s),(x+w*s/2,y-w*s/2,zz+h*s),(x+w*s/2,y+w*s/2,zz+h*s),(x-w*s/2,y+w*s/2,zz+h*s)],W)
# La chouette en perspective (wave : elle fait coucou)
def owl(g,x,y,z,s=1,wave=False):
    b=lambda *a,**k:g.box(x+a[0]*s,y+a[1]*s,z+a[2]*s,a[3]*s,a[4]*s,a[5]*s,*a[6:],**k); q=lambda f,at,r,c,ry=None,**k:g.ci(f,(x+at[0]*s,y+at[1]*s,z+at[2]*s),r*s,c,(ry*s if ry else None),**k)
    b(.35,1.5,0,.5,.5,.22,O,O,O); b(1.45,1.5,0,.5,.5,.22,O,O,O)
    b(-.35,.35,.7,.35,1.1,1.5,O,O,O); b(0,0,.2,2.3,1.8,2.1,O,O,O); g.rr('l',(x+.4*s,y+1.8*s,z+.32*s),1.5*s,1.55*s,.6*s,W,w=.35)
    for r in range(2):
        for c in range(3-r%2): u=x+(.72+c*.42+(r%2)*.21)*s; v=z+(1.25-r*.42)*s; g.ln([(u-.12*s,y+1.8*s,v+.06*s),(u,y+1.8*s,v-.08*s),(u+.12*s,y+1.8*s,v+.06*s)],.35)
    if wave: b(2.3,.45,1.6,.35,.9,1.6,O,O,O)
    else: b(2.3,.35,.7,.35,1.1,1.5,O,O,O)
    b(-.1,-.1,2.3,2.5,2.0,.45,R,R,R); b(.35,1.9,1.35,.55,.2,1.05,R,R,R); g.ln([(x+.35*s,y+2.1*s,z+1.6*s),(x+.9*s,y+2.1*s,z+1.6*s)],.3)
    b(0,0,2.75,2.3,1.8,1.7,O,O,O)
    for u in (.62,1.68): q('l',(u,1.8,3.62),.58,W); q('l',(u,1.8,3.62),.40,Y); q('l',(u+(.06 if u<1 else -.06),1.8,3.62),.23,K,w=.2); q('l',(u+.08,1.8,3.74),.07,W,w=0)
    b(.95,1.8,3.05,.4,.28,.34,Y,Y,Y)
    b(-.12,-.12,4.45,2.54,2.04,.42,W,W,W); b(.1,.1,4.87,2.1,1.6,.75,T,T,T); g.pg([(x+.1*s,y+1.7*s,z+5.1*s),(x+2.2*s,y+1.7*s,z+5.1*s),(x+2.2*s,y+1.7*s,z+5.32*s),(x+.1*s,y+1.7*s,z+5.32*s)],Y,w=.3); g.pg([(x+2.2*s,y+1.7*s,z+5.1*s),(x+2.2*s,y+.1*s,z+5.1*s),(x+2.2*s,y+.1*s,z+5.32*s),(x+2.2*s,y+1.7*s,z+5.32*s)],Y,w=.3); b(.78,.55,5.62,.72,.72,.62,Y,Y,Y)
# Une feuille de papier avec n lignes de texte
def paper(g,x,y,z,a,b,n=5,c=W,title=L):
    g.box(x,y,z,a,b,.08,c,c,c)
    g.lf('t',(x+.25,y,z+.08),[(0,.35),(a*.45,.35)],.9)
    for i in range(1,n): v=.35+i*(b-.7)/(n-1); g.lf('t',(x+.25,y,z+.08),[(0,v),(a-.5-(.6 if i%2 else 0),v)],.35)
# Un disque dur externe
def disk(g,x,y,z,s=1,c=B):
    g.box(x,y,z,1.7*s,2.4*s,.5*s,W,c,c); g.rr('t',(x+.12*s,y+.12*s,z+.5*s),1.46*s,2.16*s,.2*s,c,w=.35); g.ci('t',(x+.85*s,y+.95*s,z+.5*s),.6*s,W); g.ci('t',(x+.85*s,y+.95*s,z+.5*s),.17*s,R); g.ln([(x+1.3*s,y+1.95*s,z+.5*s),(x+.95*s,y+1.2*s,z+.5*s)],.7)
# Un téléphone (face : écran visible)
def phone(g,x,y,z,s=1,c=R,scr=PB,face=True):
    g.box(x,y,z,1.7*s,.3*s,3.2*s,c,c,c); g.rr('l',(x+.13*s,y+.3*s,z+.16*s),1.44*s,2.88*s,.18*s,scr,w=.35)
    if face:
        for u in (.55,1.15): g.ci('l',(x+u*s,y+.3*s,z+1.95*s),.09*s,K,.15*s,w=.1); g.ci('l',(x+(u+(-.22 if u<1 else .22))*s,y+.3*s,z+1.62*s),.12*s,PR,.08*s,w=0)
        g.lf('l',(x+.85*s,y+.3*s,z+1.6*s),[(-.24*s,0),(-.12*s,-.12*s),(0,-.16*s),(.12*s,-.12*s),(.24*s,0)],.5,st=K)
# Un ordinateur portable ouvert
def laptop(g,x,y,z,s=1,scr=Y,c=B,face=True):
    g.box(x,y,z,3.4*s,.18*s,2.2*s,c,c,c); g.rr('l',(x+.15*s,y+.18*s,z+.2*s),3.1*s,1.85*s,.14*s,scr,w=.35)
    if face:
        for u in (1.3,2.1): g.ci('l',(x+u*s,y+.18*s,z+1.3*s),.1*s,K,.17*s,w=.1)
        g.lf('l',(x+1.7*s,y+.18*s,z+.95*s),[(-.28*s,0),(-.14*s,-.14*s),(0,-.18*s),(.14*s,-.14*s),(.28*s,0)],.55,st=K)
    g.box(x,y+.18*s,z-.14*s,3.4*s,2.1*s,.18*s,W,c,c)
    for i in range(3):
        for j in range(8): g.rr('t',(x+(.25+j*.37)*s,y+(.42+i*.36)*s,z+.04*s),.29*s,.28*s,.05*s,PB,w=.22)
    g.rr('t',(x+1.2*s,y+1.6*s,z+.04*s),1*s,.5*s,.08*s,W,w=.3)
# Un carton ouvert, avec ce qu'il contient (inn)
def carton(g,x,y,z,a,b,h,c=O,inn=()):
    g.pg([(x,y,z+h),(x+a,y,z+h),(x+a,y+b,z+h),(x,y+b,z+h)],PO); g.pg([(x,y,z+h),(x+a,y,z+h),(x+a,y,z+h*.55),(x,y,z+h*.55)],PO) if False else None
    for (u,v,q,t) in inn: g.box(x+u,y+v,z+h*.6,q,q,h*.4+q*.65,t,t,t)
    g.pg([(x,y+b,z),(x+a,y+b,z),(x+a,y+b,z+h),(x,y+b,z+h)],c); g.pg([(x+a,y+b,z),(x+a,y,z),(x+a,y,z+h),(x+a,y+b,z+h)],c); g.pg([(x,y+b,z+h),(x+a,y+b,z+h),(x+a,y+b+.55,z+h-.42),(x,y+b+.55,z+h-.42)],W); g.pg([(x+a,y+b,z+h),(x+a,y,z+h),(x+a+.55,y,z+h-.42),(x+a+.55,y+b,z+h-.42)],W)
# Une maison au toit enneigé
def house(g,x,y,z,s=1,wall=PB,roof=W,door=T,snow=True):
    a,b,h,e=3*s,3*s,1.9*s,1.6*s; g.pg([(x,y+b,z),(x+a,y+b,z),(x+a,y+b,z+h),(x+a/2,y+b,z+h+e),(x,y+b,z+h)],wall); g.pg([(x+a,y+b,z),(x+a,y,z),(x+a,y,z+h),(x+a,y+b,z+h)],wall)
    g.rr('l',(x+1.1*s,y+b,z),.8*s,1.25*s,.08*s,door); g.rr('r',(x+a,y+2.4*s,z+.65*s),.75*s,.75*s,.1*s,Y); g.rr('r',(x+a,y+1.25*s,z+.65*s),.75*s,.75*s,.1*s,Y); g.ci('l',(x+a/2,y+b,z+h+.55*s),.3*s,Y)
    o=.3*s
    k=e/(a/2); g.pg([(x+a/2,y+b+o,z+h+e),(x+a/2,y-o,z+h+e),(x+a+o,y-o,z+h-o*k),(x+a+o,y+b+o,z+h-o*k)],roof); g.pg([(x+a/2,y+b+o,z+h+e),(x+a+o,y+b+o,z+h-o*k),(x+a+o,y+b+o,z+h-o*k-.28*s),(x+a/2,y+b+o,z+h+e-.28*s),(x-o,y+b+o,z+h-o*k-.28*s),(x-o,y+b+o,z+h-o*k)],roof)
    g.pg([(x+a+o,y+b+o,z+h-o*k),(x+a+o,y-o,z+h-o*k),(x+a+o,y-o,z+h-o*k-.28*s),(x+a+o,y+b+o,z+h-o*k-.28*s)],roof)
    x1,x2,y1,y2=x+1.95*s,x+2.45*s,y+.7*s,y+1.2*s; rz=lambda u:z+h+e-k*(u-x-a/2); tp=z+4.35*s
    g.pg([(x1,y2,rz(x1)),(x2,y2,rz(x2)),(x2,y2,tp),(x1,y2,tp)],R); g.pg([(x2,y2,rz(x2)),(x2,y1,rz(x2)),(x2,y1,tp),(x2,y2,tp)],R); g.pg([(x1,y1,tp),(x2,y1,tp),(x2,y2,tp),(x1,y2,tp)],W)
    X,Yy=g.p((x1+x2)/2,(y1+y2)/2,tp+.12*s); q=g.k*s/8; g.o.append(f'<path d="M{X:.1f} {Yy:.1f}q{4*q:.1f} {-3*q:.1f} 0 {-7*q:.1f}t{2*q:.1f} {-7*q:.1f}t{-q:.1f} {-5*q:.1f}" fill="none" stroke="#fff" stroke-width="{2.4*q:.2f}" stroke-linecap="round"/>')
# Des arcs de couleur (un arc-en-ciel, un signal wifi...)
def arcs(g,x,y,z,n=3,c=(R,O,Y)):
    for i in range(n):
        r=.45+i*.45; P=[(x+r*math.cos(math.radians(a)),y,z+r*math.sin(math.radians(a))) for a in range(45,136,9)]; g.tube(P,1.5,c[i])

BR='#E59A66'
# La chouette de face, en 2D, avec ou sans skis (sleep : endormie)
def owl2(g,X,Yy,s,flip=1,ski=True,sleep=False,wave=False):
    """chouette au trait, posee en (X,Yy) sur la page ; skis dans l'axe isometrique"""
    f=lambda P:[(X+a*flip*s,Yy+b*s) for a,b in P]
    def blob(P,c,w=None,smooth=True):
        Q=f(P); n=len(Q); d=f'M{(Q[0][0]+Q[-1][0])/2:.2f} {(Q[0][1]+Q[-1][1])/2:.2f}'
        for i in range(n): a=Q[i]; b=Q[(i+1)%n]; d+=f'Q{a[0]:.2f} {a[1]:.2f} {(a[0]+b[0])/2:.2f} {(a[1]+b[1])/2:.2f}'
        g.o.append(f'<path d="{d}Z" fill="{c}" stroke="{L}" stroke-width="{g.w if w is None else w}" stroke-linejoin="round"/>')
    def el(a,b,rx,ry,c,w=None): x,y=f([(a,b)])[0]; g.o.append(f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="{rx*s:.2f}" ry="{ry*s:.2f}" fill="{c}" stroke="{L}" stroke-width="{g.w if w is None else w}"/>')
    ln=lambda P,w=None,st=L:g.ln(f(P),w,st=st,flat=True)
    if ski:
        ln([(17,-24),(22,2)],1.0*1.1)
        for dx in (6,-9):
            P=[(dx+22,-11.7),(dx-20,9.6),(dx-25,10.6)]; g.tube(f(P),max(1.7,5*s),R,flat=True)
    blob([(13,-28),(22,-24),(25,-13),(17,-12),(12,-16)] if not wave else [(11,-24),(20,-38),(26,-42),(27,-35),(16,-14)],BR)
    if ski: blob([(12,-26),(24,-33),(36,-31),(37,-24),(26,-25),(13,-19)],R)
    blob([(-9,2),(-17,-3),(-19,-14),(-16,-25),(-18,-36),(-15,-47),(-6,-52),(6,-52),(15,-47),(18,-36),(16,-25),(19,-14),(17,-3),(9,2)],O)
    blob([(0,2),(-11,0),(-12.5,-12),(-8,-23),(0,-25),(8,-23),(12.5,-12),(11,0)],W)
    for r in range(3):
        for c in (-1,0,1): a=c*5.4; b=-14+r*4.8; ln([(a-1.6,b-.8),(a,b+.9),(a+1.6,b-.8)],.35)
    blob([(-13,-28),(-22,-24),(-25,-13),(-17,-11),(-12,-16)],BR)
    for q in (-1,1): el(q*6.9,-34.5,8.6,8.8,W)
    for q in (-1,1):
        if sleep: ln([(q*6.4-3.6,-34.5),(q*6.4-1.6,-32.6),(q*6.4+1.6,-32.6),(q*6.4+3.6,-34.5)],.7,K)
        else: el(q*6.3,-34.5,5.7,5.9,Y); el(q*5.9,-34.3,3.7,4,K,.1); el(q*5.9+1.3,-35.9,1.2,1.2,W,0)
    blob([(-2.8,-32.5),(2.8,-32.5),(0,-25.5)],BR)
    blob([(-16,-25),(0,-20.5),(16,-25),(17,-19),(0,-13.5),(-17,-19)],R)
    for a in (-9,-3,3,9): ln([(a,-21.2-abs(a)*.18),(a+.5,-16.6-abs(a)*.2)],.45,W)
    if not ski: blob([(-13,-20),(-6,-18),(-6.5,-4),(-13,-5)],R)
    blob([(-15,-41),(-14,-54),(-6,-62),(6,-62),(14,-54),(15,-41),(0,-46)],T)
    ln([(-12.6,-51.5),(0,-55),(12.6,-51.5)],max(.7,2.2*s),Y)
    blob([(-17,-41),(-16,-47.5),(0,-51.5),(16,-47.5),(17,-41),(0,-44.5)],W); el(0,-64.5,5,4.7,Y)
    for q in (-1,1): blob([(q*5-3.4,1.2),(q*5+3.4,1.2),(q*5+3,4),(q*5-3,4)],Y)
    if ski: ln([(-18,-18),(-25,8)],1.1); 
