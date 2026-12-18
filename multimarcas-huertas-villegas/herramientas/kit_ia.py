#!/usr/bin/env python3
"""Prepara el kit para generar con IA las imágenes del escaparate, todas con el mismo estilo.

    python3 herramientas/kit_ia.py                 # crea dist/kit-imagenes-ia/ y dist/kit-imagenes-ia.zip
    python3 herramientas/kit_ia.py --tabla         # imprime la tabla de coches en Markdown (para PROMPTS_IA.md)

Por cada coche de data/coches.json crea una carpeta con sus dos fotos exteriores (01 delantera y 02 trasera) en JPG y su
prompt ya rellenado. El primer coche lleva el prompt "de referencia" (fija el estudio); el resto, el prompt que usa esa
referencia para salir idéntico. El color y los rasgos de cada coche están en herramientas/kit_ia_rasgos.json: al añadir
un coche al stock, añade su línea ahí y vuelve a ejecutar el script.
Las imágenes que devuelva la IA se meten con:  herramientas/recortar_coches.py --origen <carpeta>
"""
import argparse
import csv
import json
import zipfile
from pathlib import Path

from PIL import Image

R = Path(__file__).resolve().parent.parent
FONDO = "#E3E3DF"

COMPOSICION = (
    "pure side profile, exactly 90 degrees, the car facing LEFT, wheels perfectly horizontal and the tyres' contact "
    "line at the same height; camera at the car's mid-height with a long 85 mm lens look and no perspective distortion; "
    f"the whole car in frame, centred, filling about 80% of the image width; wide 3:2 landscape image; seamless flat light "
    f"grey ({FONDO}) studio background with no horizon line, no floor texture and no objects; soft, even, diffused studio "
    "light from above and the front with gentle highlights along the bodywork and clean reflections of a plain studio "
    "(no buildings, trees or sky); a single soft, subtle contact shadow directly under the tyres and nothing else on the floor"
)
LIMPIO = (
    "Spotless car, closed doors and windows, steering centred so the wheels look straight. No people, no text, no dealership "
    "signs, no watermark, no license plate characters (leave the plate area plain), no extra logos: only the car's own badges."
)

# 1.º coche: sin referencia de estilo; fija el estudio para todos los demás
PROMPT_REFERENCIA = f"""Professional automotive studio photograph of the car shown in the attached photos (images 1 and 2): a {{color}} {{nombre}} ({{anio}}), {{rasgos}}.
Reproduce THIS exact car faithfully: same body shape, paint colour, wheels, headlights, grille and trim as in the photos. Do not restyle, modernise or invent details; ignore the street, the building and the little logo in the corner of the photos.

Composition (fixed for the whole series of cars): {COMPOSICION}.
{LIMPIO}
"""

# resto: la imagen de referencia va primero y manda en el estilo; las fotos mandan en el coche
PROMPT_SERIE = f"""Image 1 is the STYLE REFERENCE of this series: copy its exact setup (camera angle and height, lens, framing, size and position of the car in the frame, lighting, background colour and contact shadow). Do NOT copy its car.
The other attached photos (images 2 and 3) show the car to portray: a {{color}} {{nombre}} ({{anio}}), {{rasgos}}. Reproduce THIS exact car faithfully: body shape, paint colour, wheels, headlights, grille and trim. Do not restyle, modernise or invent details; ignore the street, the building and the little logo in the corner of the photos.

Make a new image with exactly the same setup as image 1 ({COMPOSICION}), but with this car. Same lighting and same look as image 1.
{LIMPIO}
"""

LEEME = """KIT PARA GENERAR CON IA LAS IMÁGENES DEL ESCAPARATE · Multimarcas Huertas Villegas (propuesta de diseño)

Objetivo: 26 imágenes, una por coche, que parezcan hechas en el mismo estudio, con la misma cámara y la misma luz.
La web las recorta y las coloca en el escaparate; las fotos reales de cada coche siguen en su ficha.

CÓMO (todo en el MISMO chat o proyecto de tu generador, para que recuerde el estilo)

1. COCHE 1 (carpeta 01_kia-xceed-2024-4712): sube sus 2 fotos y pega su prompt.txt. Es el prompt "de referencia": fija el estudio.
   Genera 4 o 5 variantes y quédate con la mejor. Guárdala dos veces:
     - kia-xceed-2024-4712.png   (la imagen de ese coche)
     - _REFERENCIA.png           (la misma imagen: será la guía de todas las demás)

2. RESTO DE COCHES: en cada carpeta sube, en este orden, (1.º) _REFERENCIA.png y (2.º) las 2 fotos del coche; después pega su prompt.txt.
   Guarda el resultado con el nombre de la carpeta SIN el número y el guion bajo:
     02_volkswagen-golf-2017-4705  →  volkswagen-golf-2017-4705.png
   (la lista completa está en tabla.csv)

3. REVISA cada imagen antes de seguir; si falla algo, repite solo ese coche:
   - perfil exacto, mirando a la izquierda, las ruedas apoyadas en la misma línea que en la referencia
   - es EL MISMO coche que en las fotos (color, llantas, faros, parrilla; barras del techo, cabina de la Hilux...)
   - cuatro ruedas bien hechas, sin texto, sin matrícula con letras, sin logotipos raros ni firma
   - fondo gris liso, sin suelo ni horizonte, solo una sombra pequeña bajo las ruedas
   - el coche ocupa lo mismo del encuadre que en la referencia (≈ 80 % del ancho)

4. Pásame las imágenes (en varias tandas si quieres, con el nombre del coche en cada archivo, o en un zip). Las recorto, las coloco y listo.

Si tu generador se va desviando del estilo, vuelve a adjuntar _REFERENCIA.png y repite el coche.
Si puede exportar PNG con fondo transparente, mejor; si no, no pasa nada: el fondo gris liso se recorta solo.

AVISO IMPORTANTE
Son imágenes ILUSTRATIVAS generadas por IA: la web lo dice ("Imagen ilustrativa") y la ficha de cada coche mantiene sus fotos reales.
No retoques los coches para que parezcan mejores de lo que son (golpes, arañazos, llantas distintas): el comprador tiene que
reconocer el coche que va a ver.
"""


def nombre(c):
    return f"{c['marca']} {c['modelo']}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tabla", action="store_true", help="solo imprime la tabla en Markdown")
    ap.add_argument("--salida", default=str(R / "dist" / "kit-imagenes-ia"))
    A = ap.parse_args()
    coches = json.loads((R / "data/coches.json").read_text(encoding="utf-8"))["coches"]
    rasgos = json.loads((R / "herramientas/kit_ia_rasgos.json").read_text(encoding="utf-8"))
    faltan = [c["id"] for c in coches if c["id"] not in rasgos]
    if faltan:
        raise SystemExit("Faltan en herramientas/kit_ia_rasgos.json: " + ", ".join(faltan))

    if A.tabla:
        print("| Nº | Coche | Año | Color | Guardar como |")
        print("|---:|---|---:|---|---|")
        for k, c in enumerate(coches, 1):
            print(f"| {k} | {nombre(c)} {c['version']} | {c['anio']} | {rasgos[c['id']]['color']} | `{c['id']}.png` |")
        return

    out = Path(A.salida)
    (out / "coches").mkdir(parents=True, exist_ok=True)
    (out / "LEEME.txt").write_text(LEEME, encoding="utf-8")
    with open(out / "tabla.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["orden", "carpeta", "coche", "version", "anio", "color", "guardar_como"])
        for k, c in enumerate(coches, 1):
            w.writerow([k, f"{k:02d}_{c['id']}", nombre(c), c["version"], c["anio"], rasgos[c["id"]]["color"], f"{c['id']}.png"])
    for k, c in enumerate(coches, 1):
        d = out / "coches" / f"{k:02d}_{c['id']}"
        d.mkdir(exist_ok=True)
        for n in (1, 2):
            Image.open(R / f"img/coches/{c['id']}/{n:02d}.webp").convert("RGB").save(d / f"foto-{n}.jpg", quality=86)
        plantilla = PROMPT_REFERENCIA if k == 1 else PROMPT_SERIE
        r = rasgos[c["id"]]
        (d / "prompt.txt").write_text(plantilla.format(color=r["color"], nombre=nombre(c), anio=c["anio"], rasgos=r["rasgos"]), encoding="utf-8")
    zp = out.with_suffix(".zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.rglob("*")):
            if p.is_file():
                z.write(p, Path(out.name) / p.relative_to(out))
    print(f"{len(coches)} coches → {out}  ({zp.name}: {zp.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
