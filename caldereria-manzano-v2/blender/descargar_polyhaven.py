"""Descarga de Poly Haven (CC0) las texturas, el HDRI y los modelos de la escena de la mesa.
Uso: python3 descargar_polyhaven.py  -> los deja en blender/ph/"""
import json
import os
import urllib.request

DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ph")
TEX = ["oak_veneer_01"]
HDRI = ["small_workshop"]
MODELS = ["measuring_tape_01", "magnifying_glass_01", "office_notepads", "combination_wrench", "desk_lamp_arm_01"]


UA = {"User-Agent": "manzano-demo-blender/1.0"}


def _open(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA))


def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path):
        with _open(url) as r, open(path, "wb") as fh:
            fh.write(r.read())
    return path


def files(aid):
    with _open(f"https://api.polyhaven.com/files/{aid}") as r:
        return json.load(r)


for t in TEX:
    f = files(t)
    for k in ("Diffuse", "nor_gl", "Rough"):
        get(f[k]["2k"]["jpg"]["url"], f"{DST}/{t}/{t}_{k}.jpg")
for h in HDRI:
    get(files(h)["hdri"]["2k"]["hdr"]["url"], f"{DST}/{h}.hdr")
for mdl in MODELS:
    g = files(mdl)["gltf"]["1k"]["gltf"]
    base = f"{DST}/{mdl}"
    get(g["url"], f"{base}/{mdl}.gltf")
    for rel, inc in g.get("include", {}).items():
        get(inc["url"], f"{base}/{rel}")
print("OK", DST)
