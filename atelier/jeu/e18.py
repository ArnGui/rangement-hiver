import sys,json; sys.path.insert(0,'.')
from test import run
s=open('e12.py').read(); exec(s[:s.index('def d(g)')])
def f(g):
    c={f"{i}d{j}":1 for i in range(14) for j in range(N[i])}; c['0s1_1']=1; o={f"e{i}":1 for i in range(14)}; o.update({'0d0':1,'4d1':1,'10d1':1,'ech':1})
    e=json.dumps(dict(x=9,c=c,f=130,p=3,vu={str(i):1 for i in range(14)},j={},o=o,ski=0,noms={'2':'Gérard'},libre=1))
    g.add_init_script("if(!localStorage.zz){localStorage.zz=1;localStorage.setItem('grand-rangement-v1',"+json.dumps(e)+")}"); g.reload(); g.wait_for_selector('body[data-pret]',state='attached',timeout=60000)
    big=g.viewport_size['width']>800; p='A' if big else 'B'
    g.wait_for_timeout(300); g.av(.3); g.screenshot(path=f'y{p}0.png'); g.click('#jouer'); g.click('#vest'); g.click('[data-h="b:nuit"]'); g.click('[data-h="s:sucre"]'); g.click('[data-nom="0"]'); g.wait_for_timeout(700); g.screenshot(path=f'y{p}1.png'); g.fill('#prenom','Josiane'); g.keyboard.press('Enter'); g.wait_for_timeout(200)
    print('famille',g.inner_text('[data-nom="0"]').split('\n')[0]); g.click('[data-a=fermer]'); g.evaluate('__jeu.poser(265);__jeu.T.d=1'); g.av(1.2); g.wait_for_timeout(300); g.evaluate('__jeu.T.d=0'); g.av(.02); g.screenshot(path=f'y{p}2.png')
    print(g.evaluate("document.getElementById('haut').offsetHeight"))
    if big:
        g.av(1); g.mouse.click(530,430)
        for x in range(200,900,15):
            g.mouse.click(x,470)
            t=g.inner_text('#bravo') if g.is_visible('#bravo') else ''
            if t in('Gérard','Josiane') : print('touché',t); break
    g.reload(); g.wait_for_selector('body[data-pret]',state='attached'); print(g.evaluate("(e=>[e.h,e.a,e.d,e.noms])(JSON.parse(localStorage.getItem('grand-rangement-v1')))"))
run(f); run(f,390,800,has_touch=True,is_mobile=True)
