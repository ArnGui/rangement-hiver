import sys; sys.path.insert(0,'.')
from test import run
def d(g):
    g.click('#jouer');  g.evaluate('__jeu.aller(14)'); g.av(1); g.click('[data-a=suite]'); g.av(2.6); g.screenshot(path='l1.png'); 
    X=[]
    for i in range(400):
        x=g.evaluate('__jeu.x')
        if x>449.7: break
        g.evaluate('__jeu.avancer(1/60,true)')
        if x>430 and i%1==0 and 'l2' not in X: g.screenshot(path='l2.png'); X.append('l2')
    g.evaluate('for(let i=0;i<60&&__jeu.x<451.7;i++)__jeu.avancer(1/60,true)'); g.evaluate('__jeu.avancer(1/240)'); a=g.evaluate('__jeu.x'); g.screenshot(path='l3.png')
    g.evaluate('for(let i=0;i<60&&__jeu.x>400;i++)__jeu.avancer(1/120,true)'); g.evaluate('__jeu.avancer(1/240)'); print(a,g.evaluate('__jeu.x'),g.evaluate("bravo.textContent")); g.screenshot(path='l4.png')
    g.av(9); print('arrêt tour 2',g.evaluate("(document.querySelector('#carte h2')||{}).textContent"),g.evaluate('__jeu.x'))
    # salto
    n=g.evaluate("+nF.textContent"); g.click('[data-a=fermer]'); g.evaluate("__jeu.poser(38);__jeu.T.d=1"); g.av(.7); g.keyboard.press('Space'); g.av(.2); g.keyboard.press('Space'); g.av(1.2); print('salto',g.evaluate("bravo.textContent"),g.evaluate("+nF.textContent")-n)
run(d)
