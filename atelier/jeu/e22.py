import json
exec(open('e21.py').read().split("with sync_playwright()")[0].replace('8201','8211').replace('8202','8212'))
with sync_playwright() as q:
    b=q.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':900,'height':560}); er=[]
    g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('http://127.0.0.1:8211/index.html'); g.wait_for_selector('body[data-pret]',state='attached',timeout=90000); g.wait_for_timeout(700); g.screenshot(path='r0.png')
    g.click('#jouer'); g.keyboard.down('ArrowRight')
    for i in range(12): g.wait_for_timeout(1700); print(g.evaluate('[Math.round(__jeu.x),...__jeu.niv()]'))
    g.keyboard.up('ArrowRight'); g.wait_for_timeout(500); g.screenshot(path='r1.png')
    r=g.evaluate('''()=>{const f=(cout)=>{const L=[];for(let i=0;i<2000;i++){__jeu.mesurer(cout(__jeu.niv()));L.push(__jeu.niv()[0])}return [L.filter((x,i)=>x!==L[i-1]),__jeu.niv()[2]]};return f}''') if False else None
    # images par seconde au repos
    print('repos appels/s',g.evaluate("new Promise(ok=>{let n=0;const r=__jeu.GL.render.bind(__jeu.GL);__jeu.GL.render=(...a)=>{n++;r(...a)};setTimeout(()=>ok(n/3),3000)})"))
    # contexte graphique perdu puis rendu
    g.evaluate("(()=>{const e=__jeu.GL.getContext().getExtension('WEBGL_lose_context');e.loseContext();setTimeout(()=>e.restoreContext(),300)})()"); g.wait_for_timeout(1500); g.wait_for_selector('body[data-pret]',state='attached',timeout=60000); print('après perte :',g.inner_text('#accueil h1')); print(er)
    # sans WebGL
    b2=q.chromium.launch(args=['--disable-gpu','--disable-software-rasterizer','--disable-3d-apis']); h=b2.new_page(); h.on('pageerror',lambda e:er.append(str(e))); h.goto('http://127.0.0.1:8211/index.html'); h.wait_for_selector('body[data-pret]',state='attached',timeout=20000); h.click('#jouer'); h.click('#c0s1_1'); h.wait_for_timeout(2200); h.fill('#prenom','Zoé'); h.click('#berceau .go'); h.click('#vest'); h.click('#piste [data-i="3"]'); h.wait_for_timeout(700); h.screenshot(path='r2.png'); print('sans 3D :',h.inner_text('#carte h2'),er)
