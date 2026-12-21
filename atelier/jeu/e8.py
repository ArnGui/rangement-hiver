import sys; sys.path.insert(0,'.')
from testweb import run
def d(g):
    g.click('#jouer'); g.click('#son'); g.evaluate('__jeu.aller(0)'); g.av(1); print('étape',g.evaluate("document.querySelector('#carte h2').textContent")); g.click('#infos')
    L=g.evaluate("[...document.querySelectorAll('#carte a[href^=guide]')].map(a=>a.href)"); print(L,[g.request.get(u).status for u in L], g.request.get('http://127.0.0.1:8123/apercu.jpg').status)
run(d)
