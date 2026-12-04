"""Depósito terminado en vista frontal ortográfica, a la misma escala que el plano SVG
de la web (viewBox 640x900, 85 px por metro, suelo en y=820, eje en x=300).
Fondo transparente: la imagen se coloca encima del plano y encaja línea a línea."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import manzano3d as m
from _args import args

a = args(out="out/plano/deposito.png", w=1280, h=1800, samples=96)
PX_M, VB_W, VB_H, SUELO_Y, EJE_X = 85, 640, 900, 820, 300

scene = m.reset()
m.estudio()
for name in ("suelo", "pared"):  # siguen reflejándose, pero no se ven
    o = bpy.data.objects[name]
    o.visible_camera = False
m.tanque_plano(rot_z=0.0)

cd = bpy.data.cameras.new("orto")
cd.type = "ORTHO"
cd.sensor_fit = "VERTICAL"
cd.ortho_scale = VB_H / PX_M
cam = bpy.data.objects.new("orto", cd)
scene.collection.objects.link(cam)
cam.location = ((VB_W / 2 - EJE_X) / PX_M, -30, (SUELO_Y - VB_H / 2) / PX_M)
cam.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = cam

# Luz frontal suave extra: en vista frontal las tiras laterales quedan muy de canto
m.area("frontal", (-2.5, -9, 4.5), 3.0, 700, color=(1, .97, .92), target=(0, 0, 3.4))

m.render_setup(a.w, a.h, a.samples, a.out)
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
print("OK plano_foto")
