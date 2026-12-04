"""Retrato en estudio de un modelo: --modelo plano | conico."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import manzano3d as m
from _args import args

a = args(out="out/modelos/plano.png", w=1000, h=1250, samples=96)
scene = m.reset()
m.estudio()
if a.modelo == "conico":
    m.tanque_conico(rot_z=math.radians(10))
    m.camara((4.2, -11.5, 3.0), (0, 0, 3.4), lens=40, fstop=6.3, focus=12)
else:
    m.tanque_plano(rot_z=math.radians(14))
    m.camara((4.4, -12.0, 3.0), (0, 0, 3.5), lens=40, fstop=6.3, focus=12.5)
m.render_setup(a.w, a.h, a.samples, a.out)
bpy.ops.render.render(write_still=True)
print("OK modelo", a.modelo)
