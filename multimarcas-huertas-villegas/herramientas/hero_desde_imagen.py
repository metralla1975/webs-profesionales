#!/usr/bin/env python3
"""Prepara el fondo del hero a partir de UNA sola imagen (la foto del coche en el escaparate oscuro).

    /tmp/sr/bin/python herramientas/hero_desde_imagen.py herramientas/fuentes/hero-showroom.jpg

1. La sube ×4 con Real-ESRGAN (herramientas/subir_resolucion.py): la imagen original suele ser de 1024 px y el hero ocupa toda la pantalla.
2. Mezcla un poco de la versión ampliada "a la antigua" (Lanczos) para que los bordes brillantes no queden como dibujados.
3. Le añade un grano muy fino: en un fondo casi negro, un degradado limpio se comprime en bandas visibles; el grano las rompe.
4. Escribe img/escenas/hero-portada.webp (2560 px de ancho). Es la única imagen: en escritorio va a pantalla completa y en tableta y móvil
   el CSS enseña solo la ventana donde está el coche (.hero__fondo en css/estilos.css).

Para otra foto: la misma orden con otra imagen. Conviene que el coche quede a la derecha y deje la izquierda oscura para el texto.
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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("imagen")
    ap.add_argument("--ancho", type=int, default=2560, help="ancho de la imagen final")
    ap.add_argument("--mezcla", type=float, default=0.8, help="parte de la imagen de superresolución (el resto, ampliación normal)")
    ap.add_argument("--grano", type=float, default=1.3, help="intensidad del grano (0 = sin grano)")
    ap.add_argument("--calidad", type=int, default=90, help="por debajo de 85 se notan bloques en las zonas oscuras")
    ap.add_argument("--destino", default=DESTINO)
    a = ap.parse_args()

    orig = Image.open(a.imagen).convert("RGB")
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
