import sys; sys.path.insert(0,'.')
from test import run
def d(g):
    g.click('#jouer'); g.evaluate('__jeu.aller(2)'); g.av(1.2)
    for i in range(3):
        g.click(f'#c2d{i}')
        while g.evaluate("!!document.querySelector('#hibou [data-r]')&&!document.getElementById('hibou').hidden"): g.click('[data-r="1"]')
    print(g.inner_text('#bravo'),'| solde',g.inner_text('#nF')); g.wait_for_timeout(2600); print(g.inner_text('#berceau h2')); g.click('#de'); g.click('#tard'); print(g.evaluate("document.getElementById('berceau').open"))
run(d)
