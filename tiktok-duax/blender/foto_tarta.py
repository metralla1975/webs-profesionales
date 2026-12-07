"""Foto de producto de la tarta para la web inventada de la pastelería (texturas/tarta-foto.png).
Uso: python foto_tarta.py [--samples 64]"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import duax3d as d  # noqa: E402

samples = int(sys.argv[sys.argv.index("--samples") + 1]) if "--samples" in sys.argv else 64
scene = d.reset()
d.mundo_hdri(strength=0.25, fondo="#e9dccb", rot=math.radians(40))
tarta = d.gltf("strawberry_chocolate_cake", "tarta", size=0.2)
tarta.rotation_euler = (0, 0, math.radians(25))
# mesa de mármol crema y fondo cálido
d.plano("mesa", 20, 20, mat=d.simple("mesa", "#d9c9b4", rough=0.3))
pared = d.plano("pared", 20, 10, loc=(0, 3, 2), mat=d.simple("pared", "#cdb59a", rough=0.9))
pared.rotation_euler = (math.radians(90), 0, 0)
for i, (x, y) in enumerate([(-0.42, -0.25), (0.45, 0.3)]):
    c = d.gltf("croissant", f"cruasan{i}", size=0.07)
    c.location = (x, y, 0)
    c.rotation_euler = (0, 0, math.radians(40 + i * 70))
d.area("key", (-2.2, -2.0, 2.4), 2.0, 380, "#fff3e2", target=(0, 0, 0.25))
d.area("rim", (1.8, 2.2, 1.8), 1.2, 300, "#ffd2a8", target=(0, 0, 0.3))
d.area("fill", (2.5, -2.5, 0.8), 2.5, 60, "#ffffff", target=(0, 0, 0.2))
cam = d.camara((0, -1.6, 0.75), (0, 0, 0.1), lens=50)
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 1.75
cam.data.dof.aperture_fstop = 2.8
d.render_setup(900, 1000, samples, os.path.join(d.ROOT, "texturas", "tarta-foto.png"))
bpy.ops.render.render(write_still=True)
print("OK foto tarta")
