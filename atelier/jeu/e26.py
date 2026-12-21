import sys,json; sys.path.insert(0,'.')
from test import run
def f(g):
    print(g.evaluate("1")); g.click('#jouer'); g.click('#infos'); g.wait_for_timeout(500); g.evaluate("document.querySelector('.signe').scrollIntoView({block:'center'})"); g.wait_for_timeout(200); g.screenshot(path='s0.png')
    g.evaluate('__jeu.aller(14)'); g.av(1); g.click('[data-rdv=prendre]'); g.wait_for_timeout(400); g.screenshot(path='s1.png')
run(f)
def faim(g):
    e=json.dumps(dict(x=20,c={'0s1_1':1},f=3,p=1,vu={str(i):1 for i in range(14)}|{'50':1},j={},o={'ech':1},ski=0,noms={'-1':'Gérard'},libre=1))
    g.add_init_script("if(!localStorage.zz){localStorage.zz=1;localStorage.setItem('grand-rangement-v1',"+json.dumps(e)+")}"); g.reload(); g.wait_for_selector('body[data-pret]',state='attached'); g.click('#jouer'); g.keyboard.down('ArrowRight'); v=[]; pr=False
    for i in range(560):
        g.av(.1); t=g.evaluate("document.getElementById('bravo').hidden?'':document.getElementById('bravo').textContent"); n='faim' in t
        if n and not pr: v.append(round(g.evaluate('__jeu.x')))
        pr=n; g.wait_for_timeout(1) if not n else g.wait_for_timeout(300)
        if g.evaluate('__jeu.x')>400: break
    print('famine à x =',v,'flocons gagnés sur le tour',int(g.inner_text('#nF'))-3)
run(faim)
