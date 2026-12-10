#!/usr/bin/env python3
"""Aligera las fotos pequeñas del stock (`NN-s.webp`, 540 px), que son las que van dentro del archivo único y las que
usan las tarjetas de la lista. Cada una se vuelve a generar a partir de la foto grande (`NN.webp`), así que repetirlo no
acumula pérdida de calidad. Las fotos grandes no se tocan.

    python3 herramientas/optimizar_imagenes.py [--calidad 68]

Calidad 68 frente a 76: un 12 % menos de bytes por foto y la diferencia solo se nota ampliando al 300 %. Por debajo de 64
las fotos de coches (reflejos, llantas) empiezan a verse blandas. Necesita Pillow.
"""
import argparse
import json
from pathlib import Path

from PIL import Image

R = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--calidad", type=int, default=68)
    a = ap.parse_args()

    coches = json.loads((R / "data/coches.json").read_text(encoding="utf-8"))["coches"]
    antes = despues = n = 0
    for c in coches:
        for i in range(1, c["fotos"] + 1):
            grande = R / f"img/coches/{c['id']}/{i:02d}.webp"
            peque = R / f"img/coches/{c['id']}/{i:02d}-s.webp"
            antes += peque.stat().st_size if peque.exists() else 0
            im = Image.open(grande).convert("RGB")
            im.thumbnail((540, 540), Image.LANCZOS)
            im.save(peque, "WEBP", quality=a.calidad, method=6)
            despues += peque.stat().st_size
            n += 1
    print(f"{n} fotos pequeñas: {antes / 1e6:.2f} MB → {despues / 1e6:.2f} MB ({(1 - despues / antes) * 100:.0f} % menos)")


if __name__ == "__main__":
    main()
