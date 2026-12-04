"""Giro 360° del depósito de fondo plano + posiciones en pantalla de los accesorios."""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import manzano3d as m
from _args import args

a = args(out="out/giro/g", frames=60)
scene = m.reset()
m.estudio()
BASE = math.radians(14)
root, grupos, puntos = m.tanque_plano(rot_z=BASE)
cam = m.camara(CAM_LOC := (5.0, -13.6, 2.8), (0, 0, 3.4), lens=38, fstop=5.6)
cam.data.dof.focus_distance = (Vector(CAM_LOC) - Vector((0, -m.R, 3))).length

N = a.frames
for f in range(1, N + 1):
    root.rotation_euler.z = BASE + 2 * math.pi * (f - 1) / N
    root.keyframe_insert("rotation_euler", index=2, frame=f)
for fc in root.animation_data.action.fcurves if hasattr(root.animation_data.action, "fcurves") else []:
    for k in fc.keyframe_points:
        k.interpolation = "LINEAR"

# Posiciones 2D de los accesorios por fotograma (0..1, origen arriba-izquierda)
hot = {k: [] for k in puntos}
for f in range(1, N + 1):
    scene.frame_set(f)
    mw = root.matrix_world
    for k, p in puntos.items():
        pw = mw @ Vector(p)
        c = world_to_camera_view(scene, cam, pw)
        radial = (mw.to_3x3() @ Vector((p[0], p[1], 0)))
        tocam = (cam.location - pw)
        vis = True if k == "techo" else (radial.length > 1e-6 and radial.normalized().dot(tocam.normalized()) > 0.25)
        hot[k].append([round(c.x, 4), round(1 - c.y, 4), 1 if vis else 0])
with open(os.path.join(os.path.dirname(a.out), "puntos.json"), "w") as fh:
    json.dump({"frames": N, "puntos": hot}, fh)

m.render_setup(a.w, a.h, a.samples, a.out, 1, N)
if a.only:
    scene.frame_set(a.only)
    scene.render.filepath = a.out + f"{a.only:04d}"
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("OK giro")
