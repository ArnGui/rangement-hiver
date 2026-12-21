import sys; sys.path.insert(0,'.')
from test import run
Q="!!document.querySelector('#hibou [data-r]')&&!document.getElementById('hibou').hidden"
def tour(g):
    g.click('#jouer'); g.evaluate('__jeu.T.d=1'); g.av(6); g.evaluate('__jeu.T.d=0'); V=[]
    for i in range(18):
        t=g.evaluate("(document.querySelector('#carte h2')||{}).textContent+'|'+!document.getElementById('carte').hidden"); V.append(t)
        if 'chocolat' in t or 'false' in t: break
        if i==3: g.wait_for_timeout(700); g.screenshot(path='b1.png')
        k={0:'0d0',5:'4d1',11:'10d1'}.get(i)
        if k:
            g.click('#c'+k); g.click('[data-r="1"]')
        g.click('[data-a=suite]')
        if g.evaluate(Q): g.click('[data-r="0"]')
        if g.is_visible('[data-q="0"]'): g.click('[data-q="0"]')
        g.av(4)
        if i==11: g.evaluate("__jeu.T.d=1"); g.keyboard.down('Space'); g.av(.9); g.wait_for_timeout(300); g.screenshot(path='b2.png'); g.keyboard.up('Space'); g.evaluate("__jeu.T.d=0")
        if i==8: g.screenshot(path='b3.png')
        g.av(6)
        if g.evaluate("document.getElementById('carte').hidden"): 
            g.evaluate('__jeu.T.d=1'); g.av(5); g.evaluate('__jeu.T.d=0')
    print(V,len(V)); g.wait_for_timeout(2600); g.screenshot(path='b4.png'); print(g.evaluate("JSON.stringify([nG.textContent,nP.textContent])"))
    g.click('[data-va="1"]'); g.av(1.2); print('retour',g.evaluate("document.querySelector('#carte h2').textContent"))
    # aveu : la case se décoche
    g.click('#c1d0'); g.click('#c1d1'); g.click('#c1d2'); print(g.evaluate("document.querySelector('#hibou p').textContent")); g.click('[data-r="0"]'); print('après aveu',g.evaluate("nG.textContent"))
run(tour)
def m(g):
    g.av(.5); g.screenshot(path='m1.png'); g.tap('#jouer'); g.evaluate('__jeu.aller(0)'); g.av(1.5); g.tap('[data-a=suite]'); g.wait_for_timeout(700); g.screenshot(path='m2.png'); g.tap('[data-r="1"]'); g.tap('#c0d0'); g.tap('[data-r="1"]'); g.av(.5); g.wait_for_timeout(2400); g.tap('[data-a=fermer]'); g.evaluate('__jeu.poser(125);__jeu.T.d=1'); g.av(.7); g.wait_for_timeout(300); g.screenshot(path='m3.png'); print(g.evaluate('document.documentElement.scrollWidth'))
run(m,390,800,has_touch=True,is_mobile=True)
