import base64
import pathlib; A=str(pathlib.Path(__file__).resolve().parents[1]/'node_modules/@fontsource')+'/'
def face(f,p,w):
    s=''
    for sub,ur in (('latin-ext','U+0100-02FF,U+1E00-1EFF'),('latin','U+0000-00FF,U+0152-0153,U+2010-2027,U+20AC,U+2212')):
        b=base64.b64encode(open(f'{A}{p}/files/{p}-{sub}-{w}-normal.woff2','rb').read()).decode(); s+=f"@font-face{{font-family:'{f}';font-weight:{w};unicode-range:{ur};src:url(data:font/woff2;base64,{b})}}"
    return s
FONTS=face('M','atkinson-hyperlegible-mono',700)+face('M','atkinson-hyperlegible-mono',800)+''.join(face('N','atkinson-hyperlegible-next',w) for w in (400,600,700))
