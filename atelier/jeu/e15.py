import sys; sys.path.insert(0,'.')
s=open('e12.py').read(); exec(s[:s.index('def d(g)')])
X=lambda g:round(g.evaluate('__jeu.x'),1)
M=lambda g:g.evaluate("[...document.querySelectorAll('div')].filter(e=>/neige|Tour/.test(e.textContent)&&!e.children.length).map(e=>e.textContent)")
def d(g):
    g.click('#jouer'); g.av(.5); g.screenshot(path='t0.png'); g.evaluate('__jeu.T.g=1'); g.av(1.2); print('bloqué',X(g),M(g)); g.screenshot(path='t1.png'); g.av(6); print('toujours bloqué',X(g))
    g.evaluate('__jeu.T.g=0;__jeu.aller(6)'); g.av(.3); print('étape 7',X(g),M(g)); g.screenshot(path='t2.png')
    g.evaluate('__jeu.aller(0)'); g.av(.5); g.keyboard.down('ArrowLeft'); q=X(g)
    for i in range(400):
        q=X(g); g.av(.05)
        if X(g)>q+50: break
        if X(g)<2.3 and i: g.screenshot(path='t3.png')
    print('passage',q,'->',X(g)); g.screenshot(path='t4.png'); g.av(4); print('plus loin',X(g)); g.screenshot(path='t5.png')
    g.keyboard.up('ArrowLeft'); g.keyboard.down('ArrowRight'); g.av(1); print('avant',X(g)); 
    for i in range(20):
        g.av(1)
        if X(g)<60: break
    print('retour avant',X(g),M(g)); g.keyboard.up('ArrowRight')
    g.reload(); g.wait_for_selector('body[data-pret]',state='attached'); print('rechargé',g.evaluate("JSON.parse(localStorage.getItem('grand-rangement-v1')).libre"))
run(d)
def anc(g):
    charge(g,8); g.click('#jouer'); g.evaluate('__jeu.aller(0)'); g.av(.5); g.keyboard.down('ArrowLeft'); g.av(6); print('ancienne partie avancée',X(g))
run(anc)
def deb(g):
    charge(g,3); g.click('#jouer'); g.evaluate('__jeu.aller(0)'); g.av(.5); g.keyboard.down('ArrowLeft'); g.av(6); print('partie peu avancée',X(g)); g.screenshot(path='t6.png')
run(deb)
