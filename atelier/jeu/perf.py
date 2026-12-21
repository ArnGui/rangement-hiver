import sys,json,time; sys.path.insert(0,'.')
from test import run
Q='''()=>{const g=__jeu.info(); const R={}; R.tex=g.memory.textures; R.geo=g.memory.geometries; return R}'''
def f(g):
    print('jouable ms',g.evaluate('Math.round(performance.now())')); g.wait_for_selector('body[data-complet]',state='attached',timeout=120000); print('complet ms',g.evaluate('Math.round(performance.now())')); g.click('#jouer')
    print(json.dumps(g.evaluate('''()=>{ const r=[]; const I=__jeu.GL.info; I.autoReset=false; let maxc=0,sum=0,n=0,tj=0; for(let x=5;x<440;x+=9){ __jeu.poser(x); for(let i=0;i<25;i++) __jeu.avancer(1/30,true); const t=performance.now(); for(let i=0;i<20;i++) __jeu.avancer(1/60,true); tj+=(performance.now()-t)/20; I.reset(); __jeu.avancer(1/60,false); maxc=Math.max(maxc,I.render.calls); sum+=I.render.calls; n++ }
     let px=0; const vus=new Set(); __jeu.S.traverse(o=>{ const t=o.material&&o.material.map; if(t&&!vus.has(t)){ vus.add(t); px+=(t.userData.px||0) } });
     return {appelsMoy:Math.round(sum/n),appelsMax:maxc,jsMs:+(tj/n).toFixed(3),textures:vus.size,MoTex:Math.round(px*4*1.33/1e6),triangles:I.render.triangles,objets:(()=>{let k=0;__jeu.S.traverse(()=>k++);return k})()} }''')))
    print('chargement ms',g.evaluate("Math.round(performance.now())"))
if len(sys.argv)>1: run(f,390,800,has_touch=True,is_mobile=True,device_scale_factor=3)
else: run(f)
