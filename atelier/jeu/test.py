import pathlib
import sys,time
from playwright.sync_api import sync_playwright
def run(fn,vw=1280,vh=720,**k):
    with sync_playwright() as q:
        b=q.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        g=b.new_page(viewport={'width':vw,'height':vh},**k); er=[]
        g.on('console',lambda m:er.append(m.text) if m.type=='error' else None); g.on('pageerror',lambda e:er.append('PAGE '+str(e)))
        g.goto((pathlib.Path(__file__).resolve().parent/'site/index.html').as_uri()+'#test'); g.wait_for_selector('body[data-pret]',timeout=60000,state='attached')
        g.av=lambda s,g=g:g.evaluate('s=>{const n=Math.max(1,Math.round(s*60)); for(let i=0;i<n;i++) __jeu.avancer(1/60,i<n-1)}',s)
        fn(g); print('erreurs',er[:5]); b.close()
