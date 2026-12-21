import time
from playwright.sync_api import sync_playwright
import os,http.server,threading,functools
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d,port):
    v=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=d)); threading.Thread(target=v.serve_forever,daemon=True).start()
os.makedirs('/tmp/vieux',exist_ok=True)
for f in ('art.js','data.js','fonts.css','three.min.js'): os.system(f'cp site/{f} /tmp/vieux/')
# Version de référence : celle d'avant « chargement et fluidité » (commit bae76b2). Autre version : VIEUX=<commit> python3 e21.py
V=os.environ.get('VIEUX','9ff42ae')
for f in ('jeu.js','index.html'):
    if os.system(f'git show {V}:public/{f} > /tmp/vieux/{f}'): raise SystemExit(f'Version {V} introuvable dans git')
serve('site',8201); serve('/tmp/vieux',8202)
with sync_playwright() as q:
    b=q.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for nom,port in (('ancien',8202),('nouveau',8201)):
        for vw,vh in ((1280,720),(390,800)):
            c=b.new_context(viewport={'width':vw,'height':vh}); g=c.new_page(); s=c.new_cdp_session(g); s.send('Network.enable'); s.send('Network.emulateNetworkConditions',dict(offline=False,latency=80,downloadThroughput=1.2e6/8*8,uploadThroughput=5e5)); s.send('Emulation.setCPUThrottlingRate',{'rate':4})
            er=[]; g.on('pageerror',lambda e:er.append(str(e))); t=time.time(); g.goto(f'http://127.0.0.1:{port}/index.html#test',wait_until='commit')
            if nom=='nouveau': g.wait_for_selector('.logo'); g.wait_for_timeout(250); g.screenshot(path=f'c{vw}.png')
            g.wait_for_selector('body[data-pret]',state='attached',timeout=90000); fp=g.evaluate("(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime|0"); print(nom,vw,'premier affichage',fp,'jouable',round((time.time()-t)*1000),er); g.wait_for_timeout(900); g.screenshot(path=f'd{vw}.png')
            print('  polices',g.evaluate("document.fonts.check('800 30px M')")); c.close()
