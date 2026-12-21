import time
from playwright.sync_api import sync_playwright
import os,http.server,threading,functools
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d,port):
    v=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=d)); threading.Thread(target=v.serve_forever,daemon=True).start()
os.makedirs('/tmp/vieux',exist_ok=True)
for f in ('art.js','data.js','fonts.css','three.min.js'): os.system(f'cp site/{f} /tmp/vieux/')
os.system('cp jeu_v7.js /tmp/vieux/jeu.js; cp index_v7.html /tmp/vieux/index.html')
serve('site',8221); serve('/tmp/vieux',8222)
SIM={'rapide 60 Hz':'()=>16.7','ecran 30 Hz bloque':'()=>33.3','petit portable (sauvé par la résolution)':'n=>[40,34,19,14][n]','très lent (ombres)':'n=>[60,60,50,30][n]'}
with sync_playwright() as q:
    b=q.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for dpr in (1,2):
        for nom,f in SIM.items():
            c=b.new_context(viewport={'width':500,'height':400},device_scale_factor=dpr); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto('http://127.0.0.1:8221/index.html#test'); g.wait_for_selector('body[data-pret]',state='attached',timeout=90000)
            print('densité',dpr,nom,g.evaluate("()=>{const f=%s,L=[__jeu.niv()[0]];for(let i=0;i<1500;i++){__jeu.mesurer(f(__jeu.niv()[0]));const n=__jeu.niv()[0];if(n!==L[L.length-1])L.push(n)}return L.join(' > ')}"%f),er); c.close()
