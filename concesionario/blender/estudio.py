"""estudio.py · Fotos de ejemplo del stock y giro 360° de cada coche de data/coches.json.
# (estudio.py ya no se usa: el stock lleva las fotos reales del cliente. Requiere un coches.json con "render".)

Para cada coche renderiza en <out>/<id>/:
  01..06.png  fotos de galería (3/4 delantero, lateral, 3/4 trasero, frontal, trasera alta, detalle rueda)
  360/01..NN.png  giro completo (NN = --frames, 24 por defecto)
Son imágenes de EJEMPLO para la demo: se sustituyen por las fotos reales del cliente (ver README).

Uso (desde concesionario/):
  ../bl/bin/python blender/estudio.py --out blender/render/estudio --w 1440 --h 960 --samples 20 --frames 24
  ../bl/bin/python blender/estudio.py --out /tmp/prueba --w 720 --h 480 --samples 10 --coche seat-leon-fr-2021 --only 1
     (--only N renderiza solo la foto N de galería, sin giro)
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import escena3d as E  # noqa: E402

sys_argv = sys.argv[:]
filtro = None
if "--coche" in sys_argv:
    i = sys_argv.index("--coche")
    filtro = sys_argv[i + 1]
    del sys.argv[i:i + 2]
w360 = None
if "--w360" in sys.argv:
    i = sys.argv.index("--w360")
    w360 = int(sys.argv[i + 1])
    del sys.argv[i:i + 2]
A = E.argumentos(w=1440, h=960, samples=20, frames=24, out=os.path.join(E.AQUI, "render", "estudio"))
datos = json.load(open(os.path.join(E.AQUI, "..", "data", "coches.json"), encoding="utf-8"))

VISTAS = [  # (posición cámara, objetivo, lente, f/)
    ((5.4, -4.7, 1.45), (0.1, 0, 0.68), 40, 8.0),
    ((0.0, -7.6, 1.05), (0.0, 0, 0.70), 40, 11.0),
    ((-5.4, -4.7, 1.6), (-0.1, 0, 0.72), 40, 8.0),
    ((7.4, 0.0, 1.25), (0.0, 0, 0.70), 45, 11.0),
    ((-4.6, 5.0, 2.6), (0.0, 0, 0.60), 38, 11.0),
    None,  # detalle de rueda, se calcula por coche
]


def escena(c):
    E.limpiar()
    E.render_setup(A.w, A.h, A.samples, A.frames, A.out)
    E.mundo_hdri("studio_small_09_2k.hdr", 0.9, rot_z=math.radians(30), fondo=(0.012, 0.012, 0.014),
                 fondo_fuerza=1.0)
    suelo = E.mat_simple("SueloEstudio", (0.035, 0.035, 0.038), rough=0.22, spec=0.6)
    E.plano("Suelo", (80, 80), mat=suelo)
    E.luz("Cenital", "AREA", (0, 0, 6.0), 1800, (1, 0.98, 0.95), tam=6.0, tam_y=2.5)
    E.luz("LateralA", "AREA", (3.5, -6.0, 2.8), 650, (1, 0.97, 0.93), rot=(math.radians(65), 0, math.radians(30)),
          tam=5.0, tam_y=1.2)
    E.luz("LateralB", "AREA", (-4.0, 6.0, 2.8), 450, (0.9, 0.95, 1.0),
          rot=(math.radians(-65), 0, math.radians(-30)), tam=5.0, tam_y=1.2)
    E.luz("Ambar", "AREA", (-6.0, -2.5, 1.2), 160, (1.0, 0.6, 0.2), rot=(0, math.radians(-80), math.radians(20)),
          tam=3.0)
    r = c["render"]
    info = E.coche("Coche", r["preset"], tuple(r["color"]), focos=False, faros_fuerza=6.0,
                   metal=0.25 if sum(r["color"]) > 1.5 else 0.55)
    obj = E.vacio("Objetivo", (0, 0, 0.7))
    cam = E.camara("Camara", (5, -5, 1.5), obj, 40, 8.0)
    return info, cam, obj


def foto(cam, obj, pos, tgt, lente, fst, destino):
    cam.location = pos
    obj.location = tgt
    cam.data.lens = lente
    cam.data.dof.aperture_fstop = fst
    sc = bpy.context.scene
    sc.render.filepath = destino
    bpy.ops.render.render(write_still=True)
    print("[render]", destino, flush=True)


for c in datos["coches"]:
    if filtro and c["id"] != filtro:
        continue
    carpeta = os.path.join(A.out, c["id"])
    os.makedirs(os.path.join(carpeta, "360"), exist_ok=True)
    info, cam, obj = escena(c)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = A.w, A.h
    lista = [int(x) for x in A.only.split(",")] if A.only else range(1, 7)
    for i in lista:
        d = os.path.join(carpeta, f"{i:02d}.png")
        if os.path.exists(d) and not A.only:
            continue
        v = VISTAS[i - 1]
        if v is None:
            xf, R = info["xf"], info["R"]
            v = ((xf + 1.9, -2.9, 0.55), (xf, -0.8, R), 60, 2.4)
        foto(cam, obj, *v, d)
    if A.only:
        continue
    # giro 360: la cámara queda fija y el coche gira sobre sí mismo
    if w360:
        sc.render.resolution_x, sc.render.resolution_y = w360, round(w360 * A.h / A.w)
    sc.cycles.samples = max(8, A.samples // 2)
    for n in range(A.frames):
        d = os.path.join(carpeta, "360", f"{n + 1:02d}.png")
        if os.path.exists(d):
            continue
        info["raiz"].rotation_euler = (0, 0, -2 * math.pi * n / A.frames)
        foto(cam, obj, (5.9, -5.1, 1.75), (0.0, 0, 0.62), 36, 11.0, d)
