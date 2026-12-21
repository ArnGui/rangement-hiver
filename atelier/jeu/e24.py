import sys; sys.path.insert(0,'.')
from test import run
def f(g):
    g.click('#jouer'); print(g.evaluate('''()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true}); const K='grand-rangement-v1', s=JSON.parse(localStorage.getItem(K)); s.c={'0s1_1':1,'2d0':1}; s.f=77; s.noms={'-1':'Zoé'}; const n=JSON.stringify(s); localStorage.setItem(K,n); dispatchEvent(new StorageEvent('storage',{key:K,newValue:n})); return [document.getElementById('nF').textContent,document.getElementById('nG').textContent]}'''))
    g.wait_for_timeout(4500); print(g.evaluate("JSON.parse(localStorage.getItem('grand-rangement-v1')).noms"))
run(f)
