#!/usr/bin/env python3
"""Empaqueta la web en UN solo archivo HTML (CSS, JS, datos, tipografías e imágenes dentro) para
poder enseñarla sin servidor: se abre con doble clic o se manda como archivo.

    python3 herramientas/empaquetar.py            # → dist/huertas-demo.html

Para que abra rápido, el archivo va ordenado así:
  1. cabecera, CSS y la página entera (la portada se pinta enseguida; la foto de la portada va dentro del propio <img>);
  2. el código (JS) y los datos pequeños: el titular se anima y los menús funcionan sin esperar a las imágenes;
  3. las imágenes pesadas (fotos pequeñas del stock, recortes del escaparate y fotogramas 3D), cada una en el atributo
     value de su propio <data hidden id="d:ruta">: el navegador las lee, pero ni las ejecuta ni las analiza como JavaScript
     (y leer un atributo es ~40 % más rápido que leer el contenido de un <script type="text/plain">: medido con 10 MB).
     El código las pide por ruta (window.__IMG) cuando hacen falta, ya con todo el archivo leído.
Antes iban todas dentro de un único objeto JavaScript de 18 MB, que el navegador tenía que analizar entero antes de ejecutar
nada: en un móvil de gama media la portada tardaba unos 3 s en animarse.

Para que pese menos, la galería usa las fotos de 540 px. Las páginas legales no van dentro.
"""
import base64
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parent.parent
MIME = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"}


def b64(p: Path) -> str:
    return base64.b64encode(p.read_bytes()).decode()


def datos_uri(p: Path) -> str:
    return f"data:{MIME[p.suffix]};base64," + b64(p)


def leer(rel):
    return (R / rel).read_text(encoding="utf-8")


html = leer("index.html")
css = leer("css/estilos.css")
css = re.sub(r"url\(\.\./fonts/([\w.-]+)\)", lambda m: f"url({datos_uri(R / 'fonts' / m.group(1))})", css)

datos = json.loads(leer("data/coches.json"))
escaparate = json.loads(leer("data/escaparate.json"))
coches = datos["coches"]

# imágenes que van dentro, en el orden en que las necesita la página
rutas = []
rutas += [f"img/escaparate/{f.name}" for f in sorted((R / "img/escaparate").glob("*.webp"))]  # escaparate (js/escaparate.js, window.__IMG)
rutas += [f"img/coches/{c['id']}/01-s.webp" for c in coches]  # tarjetas de la lista
rutas += [f"img/revision/{f.name}" for f in sorted((R / "img/revision").glob("*.webp"))]  # secuencias 3D (js/app.js)
rutas += [f"img/coches/{c['id']}/{i:02d}-s.webp" for c in coches for i in range(2, c["fotos"] + 1)]  # resto de la galería de cada ficha
assert len(rutas) == len(set(rutas)), "ruta repetida"
for r in rutas:
    assert (R / r).exists(), f"falta {r}"

stock = leer("js/stock.js")
stock = stock.replace("const ruta = (c, n, peque) =>", "const ruta_ = (c, n, peque) =>", 1)
stock = stock.replace("  const nombre = (c) =>", "  const ruta = (c, n, p) => window.__r(ruta_(c, n, p));\n  const nombre = (c) =>", 1)
assert "ruta_" in stock and "window.__r(ruta_" in stock

app = leer("js/app.js")

# window.__IMG[ruta] devuelve la imagen como data: URI leyendo su <data> (si aún no se ha leído, undefined y el código usa la ruta)
acceso = (
    'window.__IMG = new Proxy({}, { get: (_, p) => { const e = typeof p === "string" && document.getElementById("d:" + p); return e ? "data:image/webp;base64," + e.getAttribute("value") : undefined; },'
    ' has: (_, p) => typeof p === "string" && !!document.getElementById("d:" + p) });'
    r'window.__r = (p) => window.__IMG[p.replace(/(\d\d)\.webp$/, "$1-s.webp")] || p;'
)
js = "\n;\n".join([
    "window.__DATOS = " + json.dumps(datos, ensure_ascii=False) + ";\nwindow.__ESC = " + json.dumps(escaparate) + ";\n" + acceso,
    leer("js/financiacion.js"), stock, leer("js/formularios.js"), leer("js/test.js"), leer("js/escaparate.js"), app,
])

# quitar enlaces a archivos externos y meterlo todo dentro
html = re.sub(r'<link rel="(preload|stylesheet)"[^>]*>\n?', "", html)
html = re.sub(r'<script src="[^"]+" defer></script>\n?', "", html)
for f in ("img/marca/logo-claro.webp", "img/marca/escudo-oscuro.webp", "img/favicon.png", "img/apple-touch-icon.png",
          "img/escenas/hero-portada.webp", "img/marca/escudo.webp",
          "img/coches/kia-xceed-2024-4712/01.webp"):
    html = html.replace(f'"{f}"', f'"{datos_uri(R / f)}"')
html = html.replace("</head>", f"<style>\n{css}\n</style>\n</head>", 1)
js = js.replace("</script", "<\\/script")
bloques = "".join(f'<data hidden id="d:{r}" value="{b64(R / r)}"></data>\n' for r in rutas)
html = html.replace("</body>", f"<script>\n{js}\n</script>\n{bloques}</body>", 1)

out = R / "dist" / "huertas-demo.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
print(out, f"{out.stat().st_size / 1e6:.1f} MB ({len(rutas)} imágenes dentro)")
