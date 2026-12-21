import sys; sys.path.insert(0,'.')
from test import run
def f(g):
    p='A' if g.viewport_size['width']>800 else 'B'
    g.click('#jouer'); g.evaluate('__jeu.aller(5)'); g.av(1.2); g.wait_for_timeout(600); g.evaluate("document.querySelector('.corps').scrollTop=900"); g.screenshot(path=f'u{p}0.png'); g.click('.plus summary'); g.wait_for_timeout(300); g.click('.plus label >> nth=0'); g.wait_for_timeout(200); g.evaluate("document.querySelector('.plus').scrollIntoView()"); g.wait_for_timeout(200); g.screenshot(path=f'u{p}1.png'); print(g.inner_text('#suiteN'),g.inner_text('#nF')); g.evaluate('__jeu.aller(0)'); g.av(1); print(g.inner_text('.plus summary'))
run(f); run(f,390,800,has_touch=True,is_mobile=True)
