import pathlib
import sys; sys.path.insert(0,'.')
from playwright.sync_api import sync_playwright
with sync_playwright() as q:
    b=q.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport={'width':500,'height':400}); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    g.add_init_script("""const C=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&!window.__an){window.__an=this.context.createAnalyser();__an.fftSize=32768;C.call(this,__an)}return C.call(this,d,...a)}""")
    g.goto((pathlib.Path(__file__).resolve().parent/'site/index.html').as_uri()+'#test'); g.wait_for_selector('body[data-pret]',timeout=60000,state='attached'); g.click('#jouer')
    M="()=>{const d=new Float32Array(32768);__an.getFloatTimeDomainData(d);let p=0,s=0;for(const v of d){p=Math.max(p,Math.abs(v));s+=v*v}const f=new Float32Array(16384);__an.getFloatFrequencyData(f);let k=0;for(let i=100;i<4000;i++)if(f[i]>f[k]||!k)k=i;return [p.toFixed(3),Math.sqrt(s/32768).toFixed(3),Math.round(k*__an.context.sampleRate/32768),__an.context.state]}"
    for n,x in (('foret',15),('lac',60),('ville',118),('village',200),('marche',243),('grotte',285),('nuit',340)):
        g.evaluate(f"__jeu.poser({x});for(let i=0;i<20;i++)__jeu.avancer(1/60,true)"); g.wait_for_timeout(3500); print(n,g.evaluate(M))
    g.click('#son'); g.wait_for_timeout(2500); print(g.evaluate("son.textContent"),g.evaluate(M)); g.click('#son'); print(g.evaluate("son.textContent"),er); b.close()
