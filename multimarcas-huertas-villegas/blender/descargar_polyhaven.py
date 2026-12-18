#!/usr/bin/env python3
"""Descarga los recursos CC0 de Poly Haven que usan las escenas.

Uso:  python3 blender/descargar_polyhaven.py
Guarda todo en blender/ph/ (ignorado por git).
La API devuelve 403 si no se envía User-Agent.
Si la red del entorno está limitada hay que permitir api.polyhaven.com y dl.polyhaven.org.
"""
import json, os, sys, urllib.request

UA = {"User-Agent": "ConcesionarioDemo/1.0 (render script)"}
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ph")

HDRIS = {"dikhololo_night": "2k", "modern_buildings_night": "2k", "garage": "2k", "studio_small_09": "2k"}
TEXTURAS = {"hangar_concrete_floor": "2k", "concrete_floor_02": "2k", "asphalt_02": "2k",
            "metal_plate": "1k", "rubber_tiles": "1k"}
MAPAS = ["Diffuse", "nor_gl", "Rough", "arm"]
MODELOS = {"tool_cart": "1k", "metal_tool_chest": "1k", "tire_pump": "1k", "combination_wrench": "1k",
           "hanging_industrial_lamp": "1k", "metal_jerrycan": "1k"}


def api(asset):
    req = urllib.request.Request(f"https://api.polyhaven.com/files/{asset}", headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def bajar(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=300) as r, open(dest + ".part", "wb") as f:
        while True:
            b = r.read(1 << 16)
            if not b:
                break
            f.write(b)
    os.replace(dest + ".part", dest)
    print("  ok", os.path.relpath(dest, BASE))


def main():
    for a, res in HDRIS.items():
        print("HDRI", a)
        bajar(api(a)["hdri"][res]["hdr"]["url"], os.path.join(BASE, "hdri", f"{a}_{res}.hdr"))
    for a, res in TEXTURAS.items():
        print("Textura", a)
        d = api(a)
        for m in MAPAS:
            if m in d and res in d[m]:
                f = d[m][res].get("jpg") or d[m][res].get("png")
                bajar(f["url"], os.path.join(BASE, "tex", a, os.path.basename(f["url"])))
    for a, res in MODELOS.items():
        print("Modelo", a)
        g = api(a)["gltf"][res]["gltf"]
        carpeta = os.path.join(BASE, "models", a)
        bajar(g["url"], os.path.join(carpeta, f"{a}.gltf"))
        for rel, inf in g["include"].items():
            bajar(inf["url"], os.path.join(carpeta, rel))


if __name__ == "__main__":
    sys.exit(main())
