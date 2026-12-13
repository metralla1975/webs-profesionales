"""Genera demo-latur.html: la web entera en un solo archivo que se abre con doble clic."""
import base64, os, re, json
D = os.path.dirname(os.path.abspath(__file__)) + '/web/'
html = open(D + 'index.html').read()
mime = {'.hdr': 'application/octet-stream', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
        '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'}
assets = {}
for root, _, files in os.walk(D + 'assets'):
    for f in files:
        p = os.path.join(root, f); rel = os.path.relpath(p, D)
        if rel.startswith('assets/data/') or f.endswith('.md'): continue
        assets[rel] = [mime[os.path.splitext(f)[1]], base64.b64encode(open(p, 'rb').read()).decode()]
boot = ('<script>window.__BLOBS={};(()=>{const A=' + json.dumps(assets) + ';for(const k in A){const b=atob(A[k][1]),u=new Uint8Array(b.length);'
        'for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);window.__BLOBS[k]=URL.createObjectURL(new Blob([u],{type:A[k][0]}))}'
        'const s=document.createElement("style");s.textContent=".hero.static .stage{background-image:url("+window.__BLOBS["assets/poster.webp"]+")}";document.head.appendChild(s)})()</script>')
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + open(D + 'styles.css').read() + '\n</style>')
data = ''.join('<script>' + open(D + 'assets/data/' + f).read() + '</script>\n' for f in sorted(os.listdir(D + 'assets/data')))
html = html.replace('<main>', boot + '\n' + data + '<main>', 1)
for src in re.findall(r'<script src="([^"]+)"></script>', html):
    html = html.replace(f'<script src="{src}"></script>', '<script>\n' + open(D + src).read() + '\n</script>')
open(os.path.dirname(D[:-1]) + '/demo-latur.html', 'w').write(html)
print('ok', round(len(html) / 1e6, 1), 'MB')
