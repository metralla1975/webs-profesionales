"""Cómo trabajamos: plano azul sobre una mesa de trabajo.
Las líneas se dibujan sobre el papel, llegan los útiles (escuadra, lápiz, regla, flexómetro,
lupa, llave), la cámara baja girando y del plano se levanta una maqueta del depósito a escala
1:20, primero como holograma y luego en acero.

Necesita los recursos de Poly Haven (descargar_polyhaven.py) y la textura del plano
(node plano_textura.js plano.svg ph/plano 45).
Uso: python mesa.py --out out/mesa/f --frames 160 [--only 80 --w 640 --h 360 --samples 16]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
import addon_utils
from mathutils import Vector

import manzano3d as m
from _args import args

a = args(out="out/mesa/f", frames=160, samples=28)
N = a.frames
PH = os.path.join(HERE, "ph")
T = lambda t: max(1, round(1 + t * (N - 1)))  # fracción 0..1 -> fotograma

scene = m.reset()
addon_utils.enable("io_scene_gltf2", default_set=True)

# ------------------------------------------------------------------ mundo (HDRI de taller)
w = bpy.data.worlds.new("taller")
scene.world = w
w.use_nodes = True
nt = w.node_tree
env = nt.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(os.path.join(PH, "small_workshop.hdr"))
mp = nt.nodes.new("ShaderNodeMapping")
mp.inputs["Rotation"].default_value = (0, 0, math.radians(120))
tc = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
nt.links.new(env.outputs["Color"], nt.nodes["Background"].inputs["Color"])
nt.nodes["Background"].inputs["Strength"].default_value = 0.7


# ------------------------------------------------------------------ materiales de la escena
def img_mat(name, base, scale=1.0, rough_mult=1.0):
    mt = bpy.data.materials.new(name)
    mt.use_nodes = True
    t = mt.node_tree
    b = t.nodes["Principled BSDF"]
    tc = t.nodes.new("ShaderNodeTexCoord")
    mp = t.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    t.links.new(tc.outputs["UV"], mp.inputs["Vector"])

    def tex(suffix, non_color=False):
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(f"{base}_{suffix}.jpg")
        if non_color:
            n.image.colorspace_settings.name = "Non-Color"
        t.links.new(mp.outputs["Vector"], n.inputs["Vector"])
        return n

    t.links.new(tex("Diffuse").outputs["Color"], b.inputs["Base Color"])
    r = tex("Rough", True)
    mm = t.nodes.new("ShaderNodeMath")
    mm.operation = "MULTIPLY"
    mm.inputs[1].default_value = rough_mult
    t.links.new(r.outputs["Color"], mm.inputs[0])
    t.links.new(mm.outputs["Value"], b.inputs["Roughness"])
    nm = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(tex("nor_gl", True).outputs["Color"], nm.inputs["Color"])
    t.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return mt


def simple(name, color, rough=0.5, metal=0.0, transmission=0.0, ior=1.45):
    mt = bpy.data.materials.new(name)
    mt.use_nodes = True
    b = mt.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["IOR"].default_value = ior
    return mt


MADERA = img_mat("Madera", os.path.join(PH, "oak_veneer_01", "oak_veneer_01"), scale=1.0, rough_mult=0.8)


def paper_mat():
    mt = bpy.data.materials.new("PlanoAzul")
    mt.use_nodes = True
    t = mt.node_tree
    b = t.nodes["Principled BSDF"]
    img = t.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(os.path.join(PH, "plano", "001.png"))
    img.image.source = "SEQUENCE"
    img.image_user.frame_duration = 45
    img.image_user.frame_start = 1
    img.image_user.frame_offset = 0
    img.image_user.use_auto_refresh = True
    img.interpolation = "Cubic"
    # el dibujo avanza durante el primer 30 % de la secuencia: se reescala el fotograma
    img.image_user.frame_duration = 45
    t.links.new(img.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.78
    # fibra del papel
    nz = t.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 900
    nz.inputs["Detail"].default_value = 4
    bump = t.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    t.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    t.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return mt, img


PAPEL, PAPEL_IMG = paper_mat()
AMARILLO_LAPIZ = simple("Lapiz", m.hex_rgb("#e9b52a"), 0.35)
MADERA_LAPIZ = simple("MaderaLapiz", m.hex_rgb("#d8b48a"), 0.6)
GRAFITO = simple("Grafito", (0.03, 0.03, 0.035, 1), 0.35, 0.6)
GOMA = simple("GomaBorrar", m.hex_rgb("#e48c95"), 0.7)
VIROLA = simple("Ferrula", (0.8, 0.8, 0.8, 1), 0.25, 1.0)
ACRILICO = simple("Acrilico", (0.75, 0.88, 0.95, 1), 0.05, 0.0, transmission=1.0, ior=1.49)
ACERO_REGLA = simple("AceroRegla", (0.75, 0.76, 0.78, 1), 0.28, 1.0)

# ------------------------------------------------------------------ mesa y papel
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.1, -0.02))
mesa = bpy.context.object
mesa.scale = (2.6, 1.6, 0.04)
bpy.ops.object.transform_apply(scale=True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.uv.cube_project(cube_size=1.0)
bpy.ops.object.mode_set(mode="OBJECT")
mesa.data.materials.append(MADERA)

PW, PHh = 0.594, 0.841  # A1
bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=84, size=1, location=(0, 0, 0.0008))
papel = bpy.context.object
papel.scale = (PW, PHh, 1)
bpy.ops.object.transform_apply(scale=True)
papel.rotation_euler.z = math.radians(-4)
papel.data.materials.append(PAPEL)
# ondulación suave del papel
tx = bpy.data.textures.new("ondas", "CLOUDS")
tx.noise_scale = 0.25
dm = papel.modifiers.new("ondas", "DISPLACE")
dm.texture = tx
dm.strength = 0.004
dm.mid_level = 0.0
for p in papel.data.polygons:
    p.use_smooth = True


def paper_xy(u, v, z=0.0):
    """u, v en 0..1 sobre el plano (origen abajo a la izquierda) -> coordenadas de mundo."""
    loc = Vector(((u - 0.5) * PW, (v - 0.5) * PHh, z))
    loc.rotate(papel.rotation_euler)
    return loc


# ------------------------------------------------------------------ útiles modelados
def lapiz():
    parts = []
    L = 0.165
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.0038, depth=L, rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.data.materials.append(AMARILLO_LAPIZ); parts.append(o)
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.0037, radius2=0.0008, depth=0.018,
                                    location=(L / 2 + 0.009, 0, 0), rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.data.materials.append(MADERA_LAPIZ); parts.append(o)
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.0009, radius2=0.0001, depth=0.004,
                                    location=(L / 2 + 0.0195, 0, 0), rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.data.materials.append(GRAFITO); parts.append(o)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.0039, depth=0.012, location=(-L / 2 - 0.006, 0, 0), rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.data.materials.append(VIROLA); parts.append(o)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.0037, depth=0.01, location=(-L / 2 - 0.016, 0, 0), rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.data.materials.append(GOMA); parts.append(o)
    root = bpy.data.objects.new("lapiz", None); scene.collection.objects.link(root)
    for o in parts:
        o.parent = root
        for poly in o.data.polygons:
            poly.use_smooth = o.data.materials[0] is not AMARILLO_LAPIZ
    return root


def escuadra():
    import bmesh
    me = bpy.data.meshes.new("escuadra")
    bm = bmesh.new()
    s, h = 0.25, 0.0022

    def tri(sz, off):
        return [Vector((off, off, 0)), Vector((sz - off * 1.8, off, 0)), Vector((off, sz - off * 1.8, 0))]
    outer = [bm.verts.new(v) for v in tri(s, 0)]
    inner = [bm.verts.new(v) for v in tri(s, 0.045)]
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((outer[i], outer[j], inner[j], inner[i]))
    ret = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in [e for e in ret["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += h
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("escuadra", me)
    scene.collection.objects.link(o)
    o.data.materials.append(ACRILICO)
    bev = o.modifiers.new("bisel", "BEVEL")
    bev.width = 0.0006
    bev.segments = 2
    return o


def regla():
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = (0.30, 0.028, 0.0012)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(ACERO_REGLA)
    o.name = "regla"
    root = bpy.data.objects.new("regla_root", None); scene.collection.objects.link(root)
    o.parent = root
    # marcas grabadas cada centímetro
    for k in range(31):
        ln = 0.008 if k % 5 else 0.013
        bpy.ops.mesh.primitive_cube_add(size=1, location=(-0.15 + k * 0.01, 0.014 - ln / 2, 0.00062))
        t = bpy.context.object
        t.scale = (0.0005, ln, 0.0001)
        t.data.materials.append(GRAFITO)
        t.parent = root
    return root


def importar(name, extra_rot=(0, 0, 0), scale=1.0):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, name, f"{name}.gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name + "_root", None)
    scene.collection.objects.link(root)
    inner = bpy.data.objects.new(name + "_rot", None)
    scene.collection.objects.link(inner)
    inner.parent = root
    inner.rotation_euler = extra_rot
    inner.scale = (scale, scale, scale)
    for o in new:
        if o.parent is None:
            o.parent = inner
    return root


# ------------------------------------------------------------------ llegada animada de cada útil
def llega(obj, dest, rot_z, t0, t1, desde, giro=0.0, alto=0.06):
    f0, f1 = T(t0), T(t1)
    obj.location = dest + Vector(desde) + Vector((0, 0, alto))
    obj.rotation_euler = (0, 0, rot_z + giro)
    obj.keyframe_insert("location", frame=f0)
    obj.keyframe_insert("rotation_euler", frame=f0)
    obj.location = dest
    obj.rotation_euler = (0, 0, rot_z)
    obj.keyframe_insert("location", frame=f1)
    obj.keyframe_insert("rotation_euler", frame=f1)
    for ob in [obj] + list(obj.children_recursive):
        ob.hide_render = True
        ob.keyframe_insert("hide_render", frame=1)
        if f0 > 1:
            ob.keyframe_insert("hide_render", frame=f0 - 1)
        ob.hide_render = False
        ob.keyframe_insert("hide_render", frame=f0)


flexo = importar("desk_lamp_arm_01")
flexo.location = (-0.62, 0.52, 0)
flexo.rotation_euler.z = math.radians(-35)

esc = escuadra()
llega(esc, paper_xy(0.06, 0.62, 0.0012), math.radians(-12), 0.22, 0.34, (-0.5, 0.25, 0), giro=0.4)
lap = lapiz()
llega(lap, paper_xy(0.30, 0.10, 0.0045), math.radians(28), 0.27, 0.40, (-0.45, -0.3, 0), giro=-2.5, alto=0.12)
reg = regla()
llega(reg, paper_xy(0.62, -0.02, 0.0010), math.radians(-4), 0.30, 0.42, (0.0, -0.5, 0), giro=0.2)
cinta = importar("measuring_tape_01")
llega(cinta, Vector((0.48, -0.22, 0)), math.radians(110), 0.34, 0.46, (0.5, -0.2, 0), giro=1.2, alto=0.18)
lupa = importar("magnifying_glass_01", extra_rot=(math.radians(-90), 0, 0))
llega(lupa, paper_xy(0.86, 0.86, 0.0), math.radians(-40), 0.38, 0.50, (0.4, 0.4, 0), giro=-0.8, alto=0.1)
llave = importar("combination_wrench")
llega(llave, Vector((0.55, 0.30, 0.006)), math.radians(70), 0.42, 0.54, (0.5, 0.3, 0), giro=0.9)

# ------------------------------------------------------------------ maqueta del depósito 1:20 con holograma
ESC = 0.05
TANK_POS = paper_xy(0.72, 0.42, 0.0012)
tanque, _, _ = m.tanque_plano("maqueta", loc=tuple(TANK_POS), rot_z=math.radians(-20))
tanque.scale = (ESC, ESC, ESC)
TOP = TANK_POS.z + 6.8 * ESC

f_g0, f_g1 = T(0.52), T(0.74)   # crece el holograma
f_s0, f_s1 = T(0.72), T(0.88)   # pasa a acero


def holo(mt):
    """Holograma -> acero, por altura, dentro del propio material."""
    t = mt.node_tree
    out = t.nodes["Material Output"]
    orig = out.inputs["Surface"].links[0].from_socket
    geo = t.nodes.new("ShaderNodeNewGeometry")
    sep = t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(geo.outputs["Position"], sep.inputs["Vector"])
    z = sep.outputs["Z"]

    def value(name, keys):
        v = t.nodes.new("ShaderNodeValue")
        v.label = name
        for f, val in keys:
            v.outputs[0].default_value = val
            v.outputs[0].keyframe_insert("default_value", frame=f)
        return v.outputs[0]

    def math_node(op, a_, b_):
        n = t.nodes.new("ShaderNodeMath")
        n.operation = op
        for i, x in enumerate((a_, b_)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                t.links.new(x, n.inputs[i])
        return n.outputs[0]

    def maprange(x, a0, a1, b0, b1):
        n = t.nodes.new("ShaderNodeMapRange")
        n.clamp = True
        t.links.new(x, n.inputs["Value"])
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = a0, a1
        n.inputs["To Min"].default_value, n.inputs["To Max"].default_value = b0, b1
        return n.outputs["Result"]

    cut = value("corte", [(1, TANK_POS.z - 0.01), (f_g0, TANK_POS.z - 0.01), (f_g1, TOP + 0.02)])
    scut = value("acero", [(1, TANK_POS.z - 0.01), (f_s0, TANK_POS.z - 0.01), (f_s1, TOP + 0.02)])
    d = math_node("SUBTRACT", cut, z)                 # >0 por debajo del corte
    visible = maprange(d, -0.0005, 0.0005, 0, 1)
    ring = maprange(math_node("ABSOLUTE", d, 0), 0.0, 0.003, 1, 0)
    sd = math_node("SUBTRACT", scut, z)
    steel = maprange(sd, -0.003, 0.003, 0, 1)
    sring = maprange(math_node("ABSOLUTE", sd, 0), 0.0, 0.002, 1, 0)

    wire = t.nodes.new("ShaderNodeWireframe")
    wire.use_pixel_size = True
    wire.inputs["Size"].default_value = 1.1
    lw = t.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    wfac = math_node("MAXIMUM", wire.outputs["Fac"], math_node("MULTIPLY", lw.outputs["Facing"], 0.12))
    em = t.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0.12, 0.55, 1.0, 1)
    em.inputs["Strength"].default_value = 2.2
    tr = t.nodes.new("ShaderNodeBsdfTransparent")
    tr2 = t.nodes.new("ShaderNodeBsdfTransparent")

    def mix(fac, s1, s2):
        n = t.nodes.new("ShaderNodeMixShader")
        t.links.new(fac, n.inputs[0])
        t.links.new(s1, n.inputs[1])
        t.links.new(s2, n.inputs[2])
        return n.outputs[0]

    holo_sh = mix(wfac, tr.outputs[0], em.outputs[0])
    surf = mix(steel, holo_sh, orig)
    re = t.nodes.new("ShaderNodeEmission")
    re.inputs["Color"].default_value = (1.0, 0.82, 0.25, 1)
    re.inputs["Strength"].default_value = 12.0
    surf = mix(math_node("MAXIMUM", ring, sring), surf, re.outputs[0])
    final = mix(visible, tr2.outputs[0], surf)
    t.links.new(final, out.inputs["Surface"])


done = set()
for ob in tanque.children_recursive:
    ob.hide_render = True
    ob.keyframe_insert("hide_render", frame=1)
    ob.keyframe_insert("hide_render", frame=f_g0 - 1)
    ob.hide_render = False
    ob.keyframe_insert("hide_render", frame=f_g0)
    if ob.type == "MESH":
        for mt in ob.data.materials:
            if mt and mt.name not in done:
                holo(mt)
                done.add(mt.name)

# luz del holograma sobre el papel
hl = bpy.data.lights.new("luz_holo", "POINT")
hl.color = (0.4, 0.75, 1.0)
hl.shadow_soft_size = 0.05
hlo = bpy.data.objects.new("luz_holo", hl)
scene.collection.objects.link(hlo)
hlo.location = TANK_POS + Vector((0, 0, 0.18))
for f, e in ((1, 0), (f_g0, 0), (f_g0 + 6, 6), (f_s1, 3), (f_s1 + 8, 0)):
    hl.energy = e
    hl.keyframe_insert("energy", frame=f)

# ------------------------------------------------------------------ luz del flexo
sp = bpy.data.lights.new("flexo", "SPOT")
sp.energy = 60
sp.color = (1.0, 0.85, 0.66)
sp.spot_size = math.radians(85)
sp.spot_blend = 0.6
sp.shadow_soft_size = 0.04
spo = bpy.data.objects.new("flexo_luz", sp)
scene.collection.objects.link(spo)
spo.location = (-0.38, 0.36, 0.62)
m.aim(spo, (0.05, -0.02, 0))
m.area("ventana", (1.6, -0.8, 1.4), 1.6, 120, color=(0.9, 0.95, 1.0), target=(0, 0, 0))

# ------------------------------------------------------------------ cámara
target = bpy.data.objects.new("objetivo", None)
scene.collection.objects.link(target)
cam = m.camara((0, -0.04, 1.5), (0, 0, 0), lens=35)
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
tank_mid = TANK_POS + Vector((0, 0, 0.16))
keys = [
    (1, (0.0, -0.06, 1.52), (0, 0.0, 0)),
    (T(0.30), (0.04, -0.10, 1.32), (0.02, 0.02, 0)),
    (T(0.55), (0.75, -0.80, 0.80), (0.12, 0.08, 0.02)),
    (T(0.80), tuple(tank_mid + Vector((0.52, -0.62, 0.10))), tuple(tank_mid)),
    (N, tuple(tank_mid + Vector((0.40, -0.50, 0.04))), tuple(tank_mid + Vector((0, 0, 0.005)))),
]
for f, cl, tl in keys:
    cam.location, target.location = cl, tl
    cam.keyframe_insert("location", frame=f)
    target.keyframe_insert("location", frame=f)
cam.data.dof.use_dof = True
cam.data.dof.focus_object = target
fs = cam.data.dof
for f, v in ((1, 11.0), (T(0.55), 5.6), (T(0.8), 2.8), (N, 2.4)):
    fs.aperture_fstop = v
    fs.keyframe_insert("aperture_fstop", frame=f)

# el dibujo del plano: las 45 imágenes se reparten en el primer 30 % de la secuencia;
# se crea una carpeta con un enlace por fotograma de render para que la secuencia vaya 1:1
seq = os.path.join(PH, "plano_seq")
os.makedirs(seq, exist_ok=True)
nd = T(0.30)
for f in range(1, N + 1):
    want = min(45, max(1, round(1 + (f - 1) * 44 / max(1, nd - 1))))
    dst = os.path.join(seq, f"{f:03d}.png")
    if os.path.lexists(dst):
        os.remove(dst)
    os.symlink(os.path.join(PH, "plano", f"{want:03d}.png"), dst)
PAPEL_IMG.image = bpy.data.images.load(os.path.join(seq, "001.png"))
PAPEL_IMG.image.source = "SEQUENCE"
PAPEL_IMG.image_user.frame_duration = N
PAPEL_IMG.image_user.frame_start = 1
PAPEL_IMG.image_user.frame_offset = 0

m.render_setup(a.w, a.h, a.samples, a.out, 1, N)
scene.cycles.max_bounces = 6
scene.cycles.transmission_bounces = 6
scene.cycles.transparent_max_bounces = 64
scene.view_settings.look = "AgX - Medium High Contrast"
if os.environ.get("DUMP"):
    scene.frame_set(1)
    for o in scene.objects:
        if o.type == "MESH":
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            d = max((bb[6] - bb[0]).length, 0)
            if d > 0.5: print("BIG", o.name, round(d, 2), o.parent.name if o.parent else None, [round(x, 2) for x in o.matrix_world.translation])
    sys.exit()
if a.only:
    scene.frame_set(a.only)
    scene.render.filepath = a.out + f"{a.only:04d}"
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("OK mesa")
