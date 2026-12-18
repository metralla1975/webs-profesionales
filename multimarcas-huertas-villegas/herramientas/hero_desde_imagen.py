#!/usr/bin/env python3
"""Prepara el fondo del hero a partir de UNA sola imagen (el SUV rojo en el showroom blanco y luminoso).

    /tmp/sr/bin/python herramientas/hero_desde_imagen.py herramientas/fuentes/hero-showroom-luminoso.jpg --ampliar-izq 0.10

1. Si se pide (--ampliar-izq), amplía el muro de la izquierda reflejando las primeras columnas (y siguiendo la línea del zócalo): el coche queda más a la derecha y el texto
   tiene sitio sin tener que hacerlo más pequeño. El muro y el suelo son lisos y el empalme no se nota.
2. La sube ×4 con Real-ESRGAN (herramientas/subir_resolucion.py): la imagen original suele ser de 1024-1344 px y el hero ocupa toda la pantalla.
3. Mezcla un poco de la versión ampliada "a la antigua" (Lanczos) para que los bordes brillantes no queden como dibujados.
4. Le añade un grano muy fino: un degradado limpio (el muro, el suelo) se comprime en bandas visibles; el grano las rompe.
5. Escribe img/escenas/hero-portada.webp (2560 px de ancho). Es la única imagen: en escritorio va a pantalla completa y en tableta y móvil
   el CSS enseña solo la ventana donde está el coche (.hero__fondo en css/estilos.css).

Para otra foto: la misma orden con otra imagen. Conviene que el coche quede a la derecha y deje la izquierda despejada para el texto
(un muro liso). Si el alto de la imagen cambia, hay que actualizar width y height de la <img> del hero en index.html (la orden los imprime).
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from subir_resolucion import subir_x4  # noqa: E402

DESTINO = os.path.join(AQUI, "..", "img", "escenas")


def grano(img, sigma, semilla=7):
    """Ruido gaussiano monocromo (el mismo en R, G y B) y redondeo a 8 bits: hace de "dithering" en las zonas oscuras."""
    a = np.asarray(img, dtype=np.float32)
    r = np.random.default_rng(semilla).normal(0, sigma, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + r + 0.5, 0, 255).astype(np.uint8))


def pendiente_zocalo(a):
    """Inclinación (filas por columna) de la línea muro-suelo en la franja izquierda; 0 si no se ve una línea clara."""
    h, w = a.shape[:2]
    g = a.astype(np.float32).mean(2)
    y0, y1 = int(h * .45), int(h * .80)
    xs = np.arange(int(w * .02), int(w * .40), 8)
    ys = np.array([y0 + int(np.abs(np.diff(g[y0:y1, x:x + 8].mean(1))).argmax()) for x in xs])
    m, b = np.polyfit(xs, ys, 1)
    return float(m) if np.abs(ys - (m * xs + b)).mean() < 2 else 0.0


def ampliar_izquierda(img, fraccion):
    """Añade por la izquierda `fraccion` del ancho reflejando las primeras columnas (en un muro liso el empalme no se ve).
    Para que el zócalo (la línea entre el muro y el suelo) siga recto en vez de quebrarse en el empalme, cada columna reflejada se baja
    o se sube el doble de lo que se inclina esa línea; las filas que quedan vacías repiten el borde."""
    a = np.asarray(img)
    h, w = a.shape[:2]
    n = round(w * fraccion)
    k = np.arange(1, n + 1)
    desplaza = np.rint(-2 * pendiente_zocalo(a) * k).astype(int)
    filas = np.clip(np.arange(h)[:, None] - desplaza[None, :], 0, h - 1)
    ext = a[filas, k[None, :]][:, ::-1]
    return Image.fromarray(np.concatenate([ext, a], axis=1))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("imagen")
    ap.add_argument("--ampliar-izq", type=float, default=0, help="amplía el muro de la izquierda esa fracción del ancho (0.10 = un 10 %%)")
    ap.add_argument("--ancho", type=int, default=2560, help="ancho de la imagen final")
    ap.add_argument("--mezcla", type=float, default=0.8, help="parte de la imagen de superresolución (el resto, ampliación normal)")
    ap.add_argument("--grano", type=float, default=1.3, help="intensidad del grano (0 = sin grano)")
    ap.add_argument("--calidad", type=int, default=90, help="por debajo de 85 se notan bloques en las zonas oscuras")
    ap.add_argument("--destino", default=DESTINO)
    a = ap.parse_args()

    orig = Image.open(a.imagen).convert("RGB")
    if a.ampliar_izq > 0:
        orig = ampliar_izquierda(orig, a.ampliar_izq)
    sr = subir_x4(orig)
    clasica = orig.resize(sr.size, Image.LANCZOS)
    base = Image.blend(clasica, sr, a.mezcla)

    os.makedirs(a.destino, exist_ok=True)
    alto = round(base.height * a.ancho / base.width)
    img = base.resize((a.ancho, alto), Image.LANCZOS)
    if a.grano > 0:
        img = grano(img, a.grano)
    ruta = os.path.join(a.destino, "hero-portada.webp")
    img.save(ruta, "WEBP", quality=a.calidad, method=6)
    print(f"{os.path.normpath(ruta)}: {a.ancho}×{alto}, {os.path.getsize(ruta) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
