"""Recorrido de cámara por el pasillo de una bodega llena de depósitos Manzano."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import manzano3d as m
from _args import args

a = args(out="out/bodega/b", frames=80)
scene = m.reset()
LARGO = 34
m.nave(largo=LARGO, ancho=16, alto=9.5)
for i in range(6):
    y = 1.0 + i * 3.6
    m.tanque_plano(f"izq{i}", loc=(-4.2, y, 0), rot_z=math.radians(90))
    m.tanque_plano(f"der{i}", loc=(4.2, y, 0), rot_z=math.radians(-90))

# Rótulo en la pared del fondo
bpy.ops.object.text_add(location=(0, LARGO - 4.2, 5.2), rotation=(math.pi / 2, 0, 0))
t = bpy.context.object
t.data.body = "MANZANO"
t.data.align_x = "CENTER"
t.data.size = 1.6
t.data.extrude = 0.05
t.data.materials.append(m.mat("amarillo"))
bpy.ops.object.text_add(location=(0, LARGO - 4.2, 4.3), rotation=(math.pi / 2, 0, 0))
t2 = bpy.context.object
t2.data.body = "DESDE 1918"
t2.data.align_x = "CENTER"
t2.data.size = 0.45
t2.data.materials.append(m.mat("pared"))

target = bpy.data.objects.new("objetivo", None)
scene.collection.objects.link(target)
cam = m.camara((0, -7, 1.7), (0, 10, 3), lens=26)
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
N = a.frames
for f, cl, tl in ((1, (0.6, -7.5, 1.6), (-1.5, 10, 3.2)),
                  (N, (0, 8.5, 2.5), (0, LARGO, 4.9))):
    cam.location, target.location = cl, tl
    cam.keyframe_insert("location", frame=f)
    target.keyframe_insert("location", frame=f)

m.render_setup(a.w, a.h, a.samples, a.out, 1, N)
scene.cycles.max_bounces = 6
if a.only:
    scene.frame_set(a.only)
    scene.render.filepath = a.out + f"{a.only:04d}"
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("OK bodega")
