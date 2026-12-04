"""Montaje pieza a pieza: fondo, virolas, techo, nivel, puerta y válvula.
El último fotograma coincide con el primero del giro."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector

import manzano3d as m
from _args import args

a = args(out="out/montaje/m", frames=96)
scene = m.reset()
m.estudio()
BASE = math.radians(14)
root, g, puntos = m.tanque_plano(rot_z=BASE)
N = a.frames
T = lambda t: max(1, round(1 + t * (N - 1)))  # fracción 0..1 -> fotograma


def entra(objs, t0, t1, offset):
    """Cada pieza aparece en t0 desplazada `offset` (local) y llega a su sitio en t1."""
    f0, f1 = T(t0), T(t1)
    for o in objs:
        dest = o.location.copy()
        o.hide_render = True
        o.keyframe_insert("hide_render", frame=1)
        o.keyframe_insert("hide_render", frame=max(1, f0 - 1))
        o.hide_render = False
        o.keyframe_insert("hide_render", frame=f0)
        o.location = dest + Vector(offset)
        o.keyframe_insert("location", frame=f0)
        o.location = dest
        o.keyframe_insert("location", frame=f1)


def radial(ang_deg, d):
    r = math.radians(ang_deg)
    return (math.sin(r) * d, -math.cos(r) * d, 0)


entra(g["fondo"], 0.02, 0.12, (0, 0, 2.5))
for i, piezas in enumerate(g["virolas"]):
    t0 = 0.10 + i * 0.10
    entra(piezas, t0, t0 + 0.13, (0, 0, 9))
entra(g["techo"], 0.52, 0.64, (0, 0, 7))
entra(g["nivel"], 0.64, 0.74, radial(-30, 1.6))
entra(g["puerta"], 0.70, 0.80, (0, -1.6, 0))
entra(g["valvula"], 0.76, 0.86, radial(24, 1.6))

# Cámara: arranca alta y abierta, termina en la pose del giro
target = bpy.data.objects.new("objetivo", None)
scene.collection.objects.link(target)
cam = m.camara((5.0, -13.6, 2.8), (0, 0, 3.4), lens=38, fstop=5.6)
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
cam.location = (9.5, -12.0, 7.5)
target.location = (0, 0, 1.6)
cam.keyframe_insert("location", frame=1)
target.keyframe_insert("location", frame=1)
cam.location = (5.0, -13.6, 2.8)
target.location = (0, 0, 3.4)
cam.keyframe_insert("location", frame=T(0.9))
target.keyframe_insert("location", frame=T(0.9))
cam.data.dof.focus_distance = (Vector((5.0, -13.6, 2.8)) - Vector((0, -m.R, 3))).length

m.render_setup(a.w, a.h, a.samples, a.out, 1, N)
if a.only:
    scene.frame_set(a.only)
    scene.render.filepath = a.out + f"{a.only:04d}"
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("OK montaje")
