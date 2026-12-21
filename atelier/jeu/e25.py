import sys,json; sys.path.insert(0,'.')
from testweb import run
S="JSON.parse(localStorage.getItem('grand-rangement-v1'))"
def f(g):
    big=g.viewport_size['width']>800; p='A' if big else 'B'
    g.click('#jouer'); g.evaluate('__jeu.aller(0)'); g.av(1.2)
    g.click('[data-a=suite]'); g.wait_for_timeout(200); g.click('[data-r="0"]'); g.wait_for_timeout(400); g.screenshot(path=f'l{p}0.png'); print(g.inner_text('#hibou'))
    with g.expect_download() as d: g.click('#hibou [data-q]:not([data-q="0"])')
    t=open(d.value.path(),newline='').read()
    if big: print(t)
    print('lignes trop longues',[l for l in t.split('\r\n') if len(l.encode())>75]); g.evaluate('__jeu.aller(0)'); g.av(1); g.wait_for_timeout(300)
    # lien puis retour
    with g.context.expect_page() as n: g.click('[data-lien="0d3"]')
    print('ouvre',n.value.url); n.value.close(); g.evaluate("(()=>{Date.now=(o=>()=>o()+9000)(Date.now.bind(Date));document.dispatchEvent(new Event('visibilitychange'))})()"); g.wait_for_timeout(700); print(g.inner_text('#hibou')); g.screenshot(path=f'l{p}1.png'); g.click('[data-r="1"]'); g.wait_for_timeout(200); print('coché',g.is_checked('#c0d3'),'solde',g.inner_text('#nF'),g.inner_text('#bravo'))
    g.click('#c0s1_1'); print(g.inner_text('#bravo'),'solde',g.inner_text('#nF')); g.wait_for_timeout(2000); g.fill('#prenom','Gérard'); g.click('#berceau .go'); g.click('#c0d3'); print('décoché, solde',g.inner_text('#nF'))
    g.click('#vest'); g.click('[data-h="s:etoile"]'); print(g.inner_text('#mot')); g.wait_for_timeout(200)
    g.evaluate('__jeu.aller(14)'); g.av(1.2); g.wait_for_timeout(500); g.screenshot(path=f'l{p}2.png'); g.click('[data-rk]:nth-child(2)'); g.click('[data-rt]:nth-child(2)')
    with g.expect_download(): g.click('[data-rdv=prendre]')
    g.wait_for_timeout(400); g.screenshot(path=f'l{p}3.png'); g.reload(); g.wait_for_selector('body[data-pret]',state='attached'); g.wait_for_timeout(600); g.screenshot(path=f'l{p}4.png'); print(g.inner_text('.reprise'))
run(f); run(f,390,800,has_touch=True,is_mobile=True)
