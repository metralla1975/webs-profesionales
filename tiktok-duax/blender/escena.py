"""Vídeo de TikTok de Duax (vertical, 30 fps, 520 fotogramas = 17,3 s).

Guion:
  1-53     primer plano de un móvil: una web vieja haciendo scroll
  54-63    golpe: el cristal se agrieta y tiembla la cámara
  64-190   el cristal estalla hacia la cámara (los trozos llevan la web vieja) y aparece la web nueva;
           la cámara se aleja y descubre el móvil flotando en un estudio oscuro
  190-300  el móvil se tumba y de la pantalla sale la tarta en 3D con cruasanes girando
  300-390  entran un portátil y otro móvil con webs del portafolio
  390-411  la cámara se mete dentro de la pantalla del portátil
  412-520  el logo de Duax se monta en 3D y aparece duax.es

Uso:
  python escena.py --out out/frames/f --w 720 --h 1280 --samples 20            (todo)
  python escena.py --out out/prueba/f --w 360 --h 640 --samples 8 --only 1,60,120
"""
import argparse
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Euler, Matrix, Vector  # noqa: E402

import duax3d as d  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("--out", default="out/frames/f")
p.add_argument("--w", type=int, default=720)
p.add_argument("--h", type=int, default=1280)
p.add_argument("--samples", type=int, default=20)
p.add_argument("--start", type=int, default=1)
p.add_argument("--end", type=int, default=520)
p.add_argument("--only", default="")
p.add_argument("--blend", default="")
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])

TEX = os.path.join(d.ROOT, "texturas")
PORT = os.path.join(d.ROOT, "portafolio")
random.seed(7)
scene = d.reset()
scene.frame_start, scene.frame_end = 1, 520


def key(o, f, loc=None, rot=None, sc=None, interp=None):
    if loc is not None:
        o.location = loc
        o.keyframe_insert("location", frame=f)
    if rot is not None:
        o.rotation_euler = rot
        o.keyframe_insert("rotation_euler", frame=f)
    if sc is not None:
        o.scale = (sc, sc, sc) if isinstance(sc, (int, float)) else sc
        o.keyframe_insert("scale", frame=f)
    if interp and o.animation_data and o.animation_data.action:
        for fc in fcurves(o):
            for kp in fc.keyframe_points:
                if int(kp.co.x) == f:
                    kp.interpolation = interp


def fcurves(o):
    act = o.animation_data.action
    if hasattr(act, "fcurves") and len(act.fcurves):
        return list(act.fcurves)
    out = []  # Blender 5: acciones por capas
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                out += list(bag.fcurves)
    return out


def visible(o, ranges):
    """ranges: lista de (desde, hasta) en que el objeto se ve."""
    objs = [o] + list(o.children_recursive)
    for ob in objs:
        ob.hide_render = True
        ob.keyframe_insert("hide_render", frame=1)
        for s, e in ranges:
            ob.hide_render = False
            ob.keyframe_insert("hide_render", frame=s)
            ob.hide_render = True
            ob.keyframe_insert("hide_render", frame=e + 1)
        for fc in fcurves(ob):
            if fc.data_path == "hide_render":
                for kp in fc.keyframe_points:
                    kp.interpolation = "CONSTANT"


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp(x, y, t):
    return [x[i] + (y[i] - x[i]) * t for i in range(len(x))]


# ------------------------------------------------------------------ mundo, suelo y luces
d.mundo_hdri(strength=0.35, fondo="#060608", rot=math.radians(200))
suelo = d.plano("suelo", 160, 160, mat=d.pbr_tile("hormigon", os.path.join(d.PH, "concrete_floor_02", "concrete_floor_02"),
                                                  scale=40, dark=0.22, rough_mult=0.55))
pared = d.plano("pared", 160, 30, loc=(0, 9, 8), mat=d.simple("pared", "#121216", rough=0.95))
pared.rotation_euler = (math.radians(90), 0, 0)
d.area("key", (-3.0, -3.5, 4.5), 3.0, 600, "#fff6ee", target=(0, 0, 0.9))
d.area("rim", (3.2, 2.6, 2.4), 1.6, 650, d.BERMELLON, target=(0, 0, 0.9))
d.area("rim2", (-3.4, 2.4, 1.2), 1.4, 380, "#6f7cff", target=(0, 0, 0.9))
d.area("charco", (0, 5.5, 6), 4.0, 900, d.BERMELLON, target=(0, 9, 3))  # mancha de luz naranja en la pared

# ------------------------------------------------------------------ materiales
titanio = d.simple("titanio", "#2c2c33", rough=0.28, metal=0.95)
negro = d.simple("cristal_negro", "#030304", rough=0.05, coat=1.0)
aluminio = d.simple("aluminio", "#b9bcc2", rough=0.3, metal=1.0)
teclado = d.simple("teclado", "#16161a", rough=0.6)
scroll_vieja, scroll_obrador = [], []
mat_vieja = d.pantalla("web_vieja", os.path.join(TEX, "web-vieja.png"), 1.0, mapping=scroll_vieja)
mat_obrador = d.pantalla("web_obrador", os.path.join(TEX, "obrador-movil.png"), 1.0, mapping=scroll_obrador)
mat_lumi_movil = d.pantalla("lumiere_movil", os.path.join(PORT, "lumiere-movil.webp"), 1.0)
mat_lumi_pc = d.pantalla("lumiere_pc", os.path.join(PORT, "lumiere-portada.webp"), 1.0, glass=False)

# ------------------------------------------------------------------ móvil principal
SW, SH = 0.70, 1.52  # pantalla


def movil(name, pantalla_mat, scroll=None, img_h=None):
    root = d.vacio(name)
    d.caja(name + "_cuerpo", (0.78, 1.62, 0.085), mat=titanio, bevel=0.06, seg=6, parent=root)
    d.caja(name + "_frontal", (0.755, 1.595, 0.002), loc=(0, 0, 0.0425), mat=negro, bevel=0.055, seg=6, parent=root)
    scr = d.plano(name + "_pantalla", SW, SH, loc=(0, 0, 0.0445), mat=pantalla_mat, parent=root)
    if scroll is not None and img_h:
        vis = 900 * SH / SW / img_h  # parte visible de la textura
        mp = scroll[0]
        mp.inputs["Scale"].default_value = (1, vis, 1)
        mp.inputs["Location"].default_value = (0, 1 - vis, 0)
    return root, scr


m1, _ = movil("movil", mat_obrador, scroll_obrador, 2680)
ROT_DE_PIE = (math.radians(90), 0, 0)
key(m1, 1, loc=(0, 0, 1.2), rot=ROT_DE_PIE)
key(m1, 192, loc=(0, 0, 1.2), rot=ROT_DE_PIE)
key(m1, 236, loc=(0, 0.25, 0.4), rot=(math.radians(18), 0, math.radians(-8)))
key(m1, 520, loc=(0, 0.25, 0.4), rot=(math.radians(18), 0, math.radians(-8)))


def scroll_key(mp, f, frac, total_vis):
    mp.inputs["Location"].default_value = (0, (1 - total_vis) - frac, 0)
    mp.inputs["Location"].keyframe_insert("default_value", frame=f)


vis_ob = 900 * SH / SW / 2680
for f, fr in [(1, 0.0), (200, 0.0), (240, 0.10)]:
    scroll_key(scroll_obrador[0], f, fr, vis_ob)

# ------------------------------------------------------------------ cristal con la web vieja (se rompe)
vis_old = 900 * SH / SW / 2148
mv = scroll_vieja[0]
mv.inputs["Scale"].default_value = (1, vis_old, 1)
for f, fr in [(1, 0.0), (8, 0.0), (22, 0.05), (30, 0.055), (38, 0.055), (50, 0.09)]:
    scroll_key(mv, f, fr, vis_old)

IMP = Vector((0.11, 0.22))  # punto del golpe (coordenadas de la pantalla)


def clip(poly, pnt, nrm):
    """Recorta el polígono con el semiplano (x - pnt)·nrm <= 0."""
    out = []
    n = len(poly)
    for i in range(n):
        A, B = poly[i], poly[(i + 1) % n]
        da, db = (A - pnt).dot(nrm), (B - pnt).dot(nrm)
        if da <= 0:
            out.append(A)
        if (da < 0) != (db < 0) and abs(da - db) > 1e-12:
            out.append(A + (B - A) * (da / (da - db)))
    return out


seeds = []
while len(seeds) < 64:
    r = 0.9 * random.random() ** 1.7
    ang = random.random() * math.tau
    s = IMP + Vector((math.cos(ang) * r * 0.8, math.sin(ang) * r))
    if abs(s.x) < SW / 2 and abs(s.y) < SH / 2:
        seeds.append(s)
for _ in range(10):
    seeds.append(Vector((random.uniform(-SW / 2, SW / 2), random.uniform(-SH / 2, SH / 2))))
rect = [Vector((-SW / 2, -SH / 2)), Vector((SW / 2, -SH / 2)), Vector((SW / 2, SH / 2)), Vector((-SW / 2, SH / 2))]

T_GLASS = 0.004
Z_GLASS = 0.0465
cristal = d.vacio("cristal", parent=m1)
trozos = []
for i, s in enumerate(seeds):
    poly = rect[:]
    for j, o in enumerate(seeds):
        if i != j:
            poly = clip(poly, (s + o) / 2, (o - s).normalized())
            if len(poly) < 3:
                break
    if len(poly) < 3:
        continue
    c = sum(poly, Vector((0, 0))) / len(poly)
    n = len(poly)
    verts = [(v.x - c.x, v.y - c.y, T_GLASS / 2) for v in poly] + [(v.x - c.x, v.y - c.y, -T_GLASS / 2) for v in poly]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    me = bpy.data.meshes.new(f"trozo{i}")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly_ in me.polygons:
        for li in poly_.loop_indices:
            vx, vy, _ = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((vx + c.x + SW / 2) / SW, (vy + c.y + SH / 2) / SH)
    me.materials.append(mat_vieja)
    ob = bpy.data.objects.new(f"trozo{i}", me)
    d.link(ob)
    ob.parent = cristal
    ob.location = (c.x, c.y, Z_GLASS)
    trozos.append((ob, c))

F_IMP, F_BOOM = 54, 64
for ob, c in trozos:
    rel = c - IMP
    dist = rel.length
    dirv = rel.normalized() if dist > 1e-4 else Vector((1, 0))
    crack = Vector((dirv.x * 0.004, dirv.y * 0.004, random.uniform(-0.004, 0.006)))
    crot = Vector((random.uniform(-0.05, 0.05), random.uniform(-0.05, 0.05), random.uniform(-0.03, 0.03)))
    # velocidad de la explosión (espacio local del móvil: +z va hacia la cámara)
    v = Vector((dirv.x * random.uniform(0.45, 1.2), dirv.y * random.uniform(0.45, 1.2), random.uniform(0.8, 2.3) * (1.25 - min(dist, 0.9))))
    w = Vector((random.uniform(-8, 8), random.uniform(-8, 8), random.uniform(-5, 5)))
    p0 = Vector((c.x, c.y, Z_GLASS))
    key(ob, 1, loc=p0, rot=(0, 0, 0))
    key(ob, F_IMP - 1, loc=p0, rot=(0, 0, 0))
    key(ob, F_IMP + 2, loc=p0 + crack * 1.6, rot=crot * 1.4)
    key(ob, F_IMP + 6, loc=p0 + crack, rot=crot)
    key(ob, F_BOOM, loc=p0 + crack, rot=crot)
    # explosión: rápida al principio y luego casi congelada (cámara lenta)
    for f in range(F_BOOM + 2, 205, 3):
        t = (f - F_BOOM) / 30.0
        tau = 0.55 * (1 - math.exp(-t * 4.0)) + 0.06 * t
        if f > 176:  # al final salen disparados para dejar paso
            tau += 0.9 * ((f - 176) / 30.0) ** 2
        pos = p0 + crack + v * tau
        key(ob, f, loc=pos, rot=crot + w * tau)
visible(cristal, [(1, 204)])

# anillo de luz cuando sale la tarta
anillo_mat = d.simple("anillo", "#000000", emit=d.BERMELLON, emit_str=0.0)
bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.008, location=(0, 0, 0.05))
anillo = bpy.context.object
anillo.name = "anillo"
anillo.data.materials.append(anillo_mat)
anillo.parent = m1
emis = anillo_mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
for f, e, s in [(1, 0, 0.1), (226, 0, 0.1), (232, 40, 0.6), (252, 18, 1.4), (275, 0, 1.9)]:
    emis.default_value = e
    emis.keyframe_insert("default_value", frame=f)
    key(anillo, f, sc=s)
visible(anillo, [(227, 280)])

# ------------------------------------------------------------------ la tarta sale de la pantalla
bpy.context.view_layer.update()
pant_centro = None


def centro_pantalla(f):
    scene.frame_set(f)
    return m1.matrix_world @ Vector((0, 0, 0.045))


c_tarta = centro_pantalla(240)
tarta = d.gltf("strawberry_chocolate_cake", "tarta", size=0.24)
tarta_rot = d.vacio("tarta_giro")
tarta.parent = tarta_rot
for f, z, s in [(1, 0.0, 0.001), (228, 0.0, 0.001), (246, 0.2, 1.12), (256, 0.12, 0.96), (266, 0.14, 1.0), (520, 0.14, 1.0)]:
    key(tarta_rot, f, loc=c_tarta + Vector((0, 0, z)), sc=s)
key(tarta, 228, rot=(0, 0, math.radians(-60)))
key(tarta, 520, rot=(0, 0, math.radians(150)))
visible(tarta_rot, [(229, 520)])
cruasanes = []
for k in range(3):
    cr = d.gltf("croissant", f"cruasan{k}", size=0.1)
    cruasanes.append(cr)
    a0 = k * math.tau / 3
    for f in range(240, 521, 4):
        t = (f - 240) / 30.0
        ang = a0 + t * 1.1
        rad = 0.62 * ease((f - 240) / 22)
        pos = c_tarta + Vector((math.cos(ang) * rad, math.sin(ang) * rad * 0.8, 0.25 + 0.12 * math.sin(t * 2 + k)))
        s = ease((f - 240) / 18)
        key(cr, f, loc=pos, rot=(math.radians(20 * math.sin(t + k)), math.radians(15), ang * 1.5), sc=max(s, 0.001))
    visible(cr, [(241, 520)])
luz_tarta = d.area("luz_tarta", c_tarta + Vector((0.4, -0.6, 1.6)), 0.8, 0, "#ffe6cc", target=c_tarta)
for f, e in [(1, 0), (228, 0), (246, 80), (520, 80)]:
    luz_tarta.data.energy = e
    luz_tarta.data.keyframe_insert("energy", frame=f)

# ------------------------------------------------------------------ portátil y segundo móvil (portafolio)
port = d.vacio("portatil")
d.caja("base", (2.0, 1.36, 0.05), loc=(0, 0, 0.025), mat=aluminio, bevel=0.02, parent=port)
d.caja("teclas", (1.75, 0.62, 0.004), loc=(0, 0.22, 0.051), mat=teclado, bevel=0.002, parent=port)
d.caja("trackpad", (0.7, 0.42, 0.002), loc=(0, -0.38, 0.051), mat=d.simple("trackpad", "#a7aab0", 0.35, 0.9), bevel=0.01, parent=port)
bisagra = d.vacio("bisagra", loc=(0, 0.68, 0.05), rot=(math.radians(-105), 0, 0), parent=port)
d.caja("tapa", (2.0, 1.32, 0.03), loc=(0, -0.66, -0.015), mat=aluminio, bevel=0.02, parent=bisagra)
d.caja("marco", (1.96, 1.28, 0.002), loc=(0, -0.66, -0.031), mat=negro, bevel=0.02, parent=bisagra)
pc_scr = d.plano("pantalla_pc", 1.86, 1.1625, loc=(0, -0.66, -0.0325), mat=mat_lumi_pc, parent=bisagra)
pc_scr.rotation_euler = (0, math.radians(180), math.radians(180))  # la pantalla mira hacia la cámara
for f, loc, rz in [(1, (7, 2.3, 0), -0.6), (300, (7, 2.3, 0), -0.6), (326, (0.05, 2.3, 0), 0.06), (520, (0.05, 2.3, 0), 0.06)]:
    key(port, f, loc=loc, rot=(0, 0, rz))
visible(port, [(300, 411)])

m2, _ = movil("movil2", mat_lumi_movil)
for f, loc, rz in [(1, (-6, -0.2, 1.0), 0.8), (316, (-6, -0.2, 1.0), 0.8), (342, (-1.02, 1.0, 1.0), 0.38), (411, (-1.04, 1.0, 1.04), 0.32)]:
    key(m2, f, loc=loc, rot=(math.radians(90), 0, rz))
visible(m2, [(316, 411)])

# ------------------------------------------------------------------ logo de Duax en 3D (escena aparte en x = 50)
LX = 50.0
LS = 0.022  # unidades del SVG -> metros


def chevron(name, pts, mat, hw=3.9, depth=0.28):
    P = [Vector(pp) for pp in pts]
    n0 = (P[1] - P[0]).normalized()
    n1 = (P[2] - P[1]).normalized()
    perp0, perp1 = Vector((-n0.y, n0.x)), Vector((-n1.y, n1.x))
    mit = (perp0 + perp1).normalized()
    mlen = hw / mit.dot(perp0)
    outline = [P[0] + perp0 * hw, P[1] + mit * mlen, P[2] + perp1 * hw, P[2] - perp1 * hw, P[1] - mit * mlen, P[0] - perp0 * hw]
    pts3 = [((q.x - 50) * LS, (50 - q.y) * LS) for q in outline]
    nv = len(pts3)
    verts = [(x, -depth / 2, z) for x, z in pts3] + [(x, depth / 2, z) for x, z in pts3]
    faces = [list(range(nv)), list(range(2 * nv - 1, nv - 1, -1))] + [[k, (k + 1) % nv, nv + (k + 1) % nv, nv + k] for k in range(nv)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    d.link(o)
    o.data.materials.append(mat)
    bv = o.modifiers.new("bevel", "BEVEL")
    bv.width = 0.018
    bv.segments = 3
    bpy.context.view_layer.objects.active = o
    return o


naranja = d.simple("naranja", d.BERMELLON, rough=0.22, metal=0.35, emit=d.BERMELLON, emit_str=0.25, coat=0.6)
blanco = d.simple("blanco", d.PAPEL, rough=0.18, coat=0.8)
logo = d.vacio("logo", loc=(LX, 0, 1.62))
lam = chevron("lambda", [(26, 71.6), (50, 40.4), (74, 71.6)], naranja)
vee = chevron("uve", [(26, 28.4), (50, 59.6), (74, 28.4)], blanco)
lam.parent = logo
vee.parent = logo
vee.location.y = -0.02  # la V va delante, como en el logo
key(lam, 412, loc=(-2.4, 1.5, -2.0), rot=(0, math.radians(-200), math.radians(40)))
key(lam, 436, loc=(0, 0, 0), rot=(0, 0, 0))
key(vee, 412, loc=(2.4, -1.2, 2.2), rot=(math.radians(120), math.radians(180), 0))
key(vee, 436, loc=(0, -0.02, 0), rot=(0, 0, 0))
for o in (lam, vee):
    for fc in fcurves(o):
        for kp in fc.keyframe_points:
            kp.interpolation = "EXPO"
            kp.easing = "EASE_OUT"
key(logo, 412, rot=(0, 0, math.radians(-25)))
key(logo, 436, rot=(0, 0, math.radians(8)), sc=1.0)
key(logo, 440, sc=1.06)
key(logo, 446, sc=1.0)
key(logo, 520, rot=(0, 0, math.radians(-10)))

# texto 3D duax.es
cu = bpy.data.curves.new("web", "FONT")
cu.body = "duax.es"
cu.font = bpy.data.fonts.load("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf")
cu.size = 0.36
cu.extrude = 0.03
cu.bevel_depth = 0.006
cu.align_x = "CENTER"
txt = bpy.data.objects.new("web", cu)
d.link(txt)
txt.data.materials.append(blanco)
txt.data.materials.append(naranja)
for f, z, s in [(1, 0.2, 0.001), (444, 0.55, 0.001), (458, 0.7, 1.0), (520, 0.72, 1.0)]:
    key(txt, f, loc=(LX, -0.25, z), rot=(math.radians(90), 0, 0), sc=s)
visible(logo, [(412, 520)])
visible(txt, [(412, 520)])
d.area("logo_key", (LX - 2.5, -3.5, 4.0), 3.0, 380, "#ffffff", target=(LX, 0, 1.5))
d.area("logo_rim", (LX + 2.0, 2.0, 3.0), 2.0, 900, d.BERMELLON, target=(LX, 0, 1.6))
d.area("logo_rim2", (LX - 2.6, 1.8, 0.8), 1.5, 600, "#7b86ff", target=(LX, 0, 1.4))
d.area("logo_charco", (LX, 5.0, 6.0), 4.0, 1100, d.BERMELLON, target=(LX, 9, 2.5))
destello = d.area("destello", (LX, -1.2, 1.75), 0.6, 0, "#ffd0bf", target=(LX, 0, 1.75))
for f, e in [(1, 0), (434, 0), (437, 900), (446, 0)]:
    destello.data.energy = e
    destello.data.keyframe_insert("energy", frame=f)

# ------------------------------------------------------------------ cámara
cam = d.camara((0, -1.72, 1.2), (0, 0, 1.2), lens=50)
cam.data.sensor_fit = "VERTICAL"
cam.data.sensor_height = 36
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 4.0
tgt = d.vacio("cam_objetivo", loc=(0, 0, 1.2))
foco = cam.constraints.new("TRACK_TO")
foco.target = tgt
foco.track_axis = "TRACK_NEGATIVE_Z"
foco.up_axis = "UP_Y"
cam.data.dof.focus_object = tgt

CAM = [  # (fotograma, posición, objetivo)
    (1, (0.0, -1.72, 1.21), (0, 0, 1.21)),
    (53, (0.0, -1.70, 1.20), (0, 0, 1.20)),
    (70, (0.0, -1.95, 1.2), (0, 0, 1.2)),
    (110, (0.7, -3.4, 1.55), (0, 0, 1.15)),
    (190, (1.5, -4.5, 1.85), (0, 0, 1.1)),
    (236, (0.25, -2.9, 2.0), (0, 0.25, 0.62)),
    (300, (-0.5, -2.7, 1.55), (0, 0.25, 0.6)),
    (345, (0.2, -6.2, 2.45), (-0.15, 0.9, 0.62)),
    (388, (0.3, -5.9, 2.25), (-0.12, 1.0, 0.66)),
    (412, (50.0, -5.6, 1.55), (50, 0, 1.55)),
    (520, (50.0, -5.0, 1.5), (50, 0, 1.5)),
]
for f, pos, t in CAM:
    key(cam, f, loc=pos)
    key(tgt, f, loc=t)

# empujón dentro de la pantalla del portátil (390-411)
scene.frame_set(395)
M = pc_scr.matrix_world
centro_pc = M @ Vector((0, 0, 0))
normal_pc = (M.to_3x3() @ Vector((0, 0, 1))).normalized()
key(cam, 392, loc=(0.45, -5.95, 2.24))
key(tgt, 392, loc=tuple(centro_pc))
key(cam, 411, loc=tuple(centro_pc + normal_pc * 0.06))
key(tgt, 411, loc=tuple(centro_pc))
for o in (cam, tgt):
    for fc in fcurves(o):
        for kp in fc.keyframe_points:
            if int(kp.co.x) in (392, 411):
                kp.interpolation = "EXPO"
                kp.easing = "EASE_IN"
            if int(kp.co.x) == 411:
                kp.interpolation = "CONSTANT"
# temblor del golpe (sobre el objetivo, para que tiemble la imagen)
rnd = random.Random(3)
for f in range(F_IMP, F_IMP + 12):
    amp = 0.03 * (1 - (f - F_IMP) / 12)
    scene.frame_set(f)
    base = Vector(tgt.location)
    tgt.location = base + Vector((rnd.uniform(-amp, amp), 0, rnd.uniform(-amp, amp)))
    tgt.keyframe_insert("location", frame=f)
scene.frame_set(1)

# ------------------------------------------------------------------ render
d.render_setup(a.w, a.h, a.samples, a.out, start=a.start, end=a.end, blur=True)
scene.render.motion_blur_shutter = 0.4
if a.blend:
    bpy.ops.wm.save_as_mainfile(filepath=a.blend)
if a.only:
    for f in [int(x) for x in a.only.split(",")]:
        scene.frame_set(f)
        scene.render.filepath = f"{a.out}{f:04d}.png"
        bpy.ops.render.render(write_still=True)
        print("OK", f, flush=True)
else:
    bpy.ops.render.render(animation=True)
print("OK escena")
