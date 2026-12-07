#!/usr/bin/env python3
"""Empaqueta la web en UN solo archivo HTML (CSS, JS, datos, tipografías e imágenes dentro) para
poder enseñarla sin servidor: se abre con doble clic o se manda como archivo.

    python3 herramientas/empaquetar.py            # → dist/huertas-demo.html

Para que pese menos, la galería usa las fotos de 540 px. Las páginas legales no van dentro.
"""
import base64
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parent.parent
MIME = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"}


def datos_uri(p: Path) -> str:
    return f"data:{MIME[p.suffix]};base64," + base64.b64encode(p.read_bytes()).decode()


def leer(rel):
    return (R / rel).read_text(encoding="utf-8")


html = leer("index.html")
css = leer("vendor/lenis.css") + "\n" + leer("css/estilos.css")
css = re.sub(r"url\(\.\./fonts/([\w.-]+)\)", lambda m: f"url({datos_uri(R / 'fonts' / m.group(1))})", css)

datos = json.loads(leer("data/coches.json"))
imgs = {}
for c in datos["coches"]:
    for i in range(1, c["fotos"] + 1):
        peque = datos_uri(R / f"img/coches/{c['id']}/{i:02d}-s.webp")
        imgs[f"img/coches/{c['id']}/{i:02d}-s.webp"] = peque

stock = leer("js/stock.js")
stock = stock.replace('const r = await fetch("data/coches.json");\n      datos = await r.json();', "datos = window.__DATOS;")
stock = stock.replace("const ruta = (c, n, peque) =>", "const ruta_ = (c, n, peque) =>", 1)
stock = stock.replace("  const nombre = (c) =>", "  const ruta = (c, n, p) => window.__r(ruta_(c, n, p));\n  const nombre = (c) =>", 1)
assert "window.__DATOS" in stock and "ruta_" in stock

app = leer("js/app.js")
for f in ("img/escenas/hero.webp", "img/escenas/revision.webp"):
    app = app.replace(f'"{f}"', json.dumps(datos_uri(R / f)))

js = "\n;\n".join([
    "window.__DATOS = " + json.dumps(datos, ensure_ascii=False) + ";\nwindow.__IMG = " + json.dumps(imgs)
    + r';window.__r = (p) => window.__IMG[p.replace(/(\d\d)\.webp$/, "$1-s.webp")] || p;',
    leer("vendor/gsap.min.js"), leer("vendor/ScrollTrigger.min.js"), leer("vendor/lenis.min.js"),
    leer("js/seq.js"), leer("js/financiacion.js"), stock, leer("js/formularios.js"), app,
])

# quitar enlaces a archivos externos y meterlo todo dentro
html = re.sub(r'<link rel="(preload|stylesheet)"[^>]*>\n?', "", html)
html = re.sub(r'<script src="[^"]+" defer></script>\n?', "", html)
for f in ("img/marca/logo-claro.webp", "img/marca/escudo.webp", "img/favicon.png", "img/apple-touch-icon.png"):
    html = html.replace(f'"{f}"', f'"{datos_uri(R / f)}"')
html = html.replace("</head>", f"<style>\n{css}\n</style>\n</head>", 1)
js = js.replace("</script", "<\\/script")
html = html.replace("</body>", f"<script>\n{js}\n</script>\n</body>", 1)

out = R / "dist" / "huertas-demo.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
print(out, f"{out.stat().st_size / 1e6:.1f} MB")
