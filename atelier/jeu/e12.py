import sys; sys.path.insert(0,'.')
from test import run
N=[5, 4, 3, 4, 4, 4, 4, 4, 4, 4, 4, 3, 4, 3]
def charge(g,k):
    import json
    c={f"{i}d{j}":1 for i in range(k) for j in range(N[i])}; o={f"e{i}":1 for i in range(k)}; o.update({'0d0':1,'4d1':1,'10d1':1})
    e=json.dumps(dict(x=9,c=c,f=3,p=1,vu={},j={},o=o,ski=0))
    g.add_init_script("localStorage.setItem('grand-rangement-v1',"+json.dumps(e)+")"); g.reload(); g.wait_for_selector('body[data-pret]',state='attached',timeout=60000)
def d(g):
    g.av(.6); g.screenshot(path='q0.png'); g.click('#jouer'); g.evaluate('__jeu.aller(2)'); g.av(1.2)
    for i in range(3):
        g.click(f'#c2d{i}')
        while g.evaluate("!!document.querySelector('#hibou [data-r]')&&!document.getElementById('hibou').hidden"): g.click('[data-r="1"]')
    g.av(.5); g.screenshot(path='q1.png'); g.av(1.6); g.screenshot(path='q2.png')
run(d)
def e(g):
    charge(g,5); g.click('#jouer'); g.evaluate('__jeu.poser(62);__jeu.T.d=1'); g.av(1.6); g.wait_for_timeout(300); g.screenshot(path='q3.png'); g.keyboard.press('Space'); g.av(.45); g.screenshot(path='q4.png')
run(e)
def f(g): charge(g,14); g.click('#jouer'); g.evaluate('__jeu.poser(250);__jeu.T.d=1'); g.av(1.7); g.wait_for_timeout(2500); g.screenshot(path='q5.png'); g.evaluate('__jeu.poser(446)'); g.av(2.2); g.wait_for_timeout(300); g.screenshot(path='q6.png'); print(g.evaluate('__jeu.x'))
run(f)
def m(g): charge(g,6); g.tap('#jouer'); g.evaluate('__jeu.poser(200);__jeu.T.d=1'); g.av(1.2); g.wait_for_timeout(2500); g.screenshot(path='qm.png')
run(m,390,800,has_touch=True,is_mobile=True)
