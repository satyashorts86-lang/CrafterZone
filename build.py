import base64,os
F='/tmp/pf/'
css=[]
def ff(fam,pkg,w,name):
    for sub,rng in [('latin','U+0000-00FF,U+2000-206F,U+2190-21FF,U+25A0-25FF'),('cyrillic','U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116')]:
        p=f'{F}{pkg}/files/{name}-{sub}-{w}-normal.woff2'
        b=base64.b64encode(open(p,'rb').read()).decode()
        css.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{rng}}}")
ff('Pixelify Sans','fontsource-pixelify-sans-5.3.1','700','pixelify-sans')
ff('Pixelify Sans','fontsource-pixelify-sans-5.3.1','600','pixelify-sans')
for w in ['500','600','700']: ff('Rubik','fontsource-rubik-5.3.1',w,'rubik')
import sys
src=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')+'/'
game='\n'.join(open(src+f,encoding='utf-8').read() for f in sorted(os.listdir(src)) if f[0].isdigit() and f.endswith('.js'))
t=open(src+'index.tpl.html',encoding='utf-8').read()
t=t.replace('/*FONTS*/','\n'.join(css)).replace('/*THREE*/',open(src+'three.min.js',encoding='utf-8').read()).replace('/*GAME*/',game)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'web','index.html'),'w',encoding='utf-8').write(t)
print(len(t))
