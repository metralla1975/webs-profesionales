"""
Depósito de bodega Manzano (fondo plano, techo abombado, nivel rojo).
Modelado 100 % por código con la API de Blender (bpy) y renderizado con Cycles.

Uso:
  python deposito.py --out render.png [--w 1600 --h 900 --samples 96]
"""
import argparse
import math
import sys

import bpy
from mathutils import Vector

# ---------------------------------------------------------------- argumentos
argv = sys.argv[1:]
p = argparse.ArgumentParser()
p.add_argument("--out", default="render.png")
p.add_argument("--w", type=int, default=1600)
p.add_argument("--h", type=int, default=900)
p.add_argument("--samples", type=int, default=96)
args = p.parse_args(argv)

# ---------------------------------------------------------------- escena vacía
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Medidas del depósito (metros)
R = 1.25          # radio
H = 5.2           # altura del cuerpo cilíndrico
ZB = 0.45         # altura del zócalo de obra
DOME = 0.35       # flecha del techo abombado


def hex_rgb(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)


# ---------------------------------------------------------------- materiales
def mat_inox(name="Inox", rough=0.16, brushed=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.78, 0.79, 0.81, 1)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = rough
    if brushed:
        # Satinado vertical: ruido estirado en Z que modula la rugosidad
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (140, 140, 1.5)
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 4.0
        nz.inputs["Detail"].default_value = 8.0
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = rough * 0.6
        mr.inputs["To Max"].default_value = rough * 1.6
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.04
        nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def mat_simple(name, color, rough=0.5, metal=0.0, emit=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = emit
        b.inputs["Emission Strength"].default_value = emit_str
    return m


INOX = mat_inox()
INOX_PULIDO = mat_inox("InoxPulido", rough=0.08, brushed=False)
ROJO = mat_simple("NivelRojo", hex_rgb("#c8161d"), rough=0.35)
GOMA = mat_simple("Goma", (0.02, 0.02, 0.02, 1), rough=0.6)
ZOCALO = mat_simple("Zocalo", hex_rgb("#121217"), rough=0.75)
SUELO = mat_simple("Suelo", hex_rgb("#1d1d26"), rough=0.18)
PARED = mat_simple("Pared", hex_rgb("#16161d"), rough=0.9)


def link(obj, mat):
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


# ---------------------------------------------------------------- primitivas
def cyl(r, depth, loc, rot=(0, 0, 0), mat=INOX, verts=128, name="cyl"):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth,
                                        location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return link(o, mat)


def torus(R_, r, loc, rot=(0, 0, 0), mat=INOX, name="tor"):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_, minor_radius=r, location=loc,
                                     rotation=rot, major_segments=160, minor_segments=16)
    o = bpy.context.object
    o.name = name
    return link(o, mat)


def box(size, loc, mat, name="box"):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    o.name = name
    o.data.materials.append(mat)
    return o


def autosmooth(o, angle=40):
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        pass
    o.select_set(False)


# ---------------------------------------------------------------- depósito
def deposito(x=0.0, y=0.0, rot_z=math.radians(14)):
    parts = []
    z0 = ZB
    # Cuerpo
    body = cyl(R, H, (0, 0, z0 + H / 2), name="cuerpo")
    parts.append(body)

    # Techo abombado: esfera aplanada (solo media superior)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=48, radius=R,
                                         location=(0, 0, z0 + H))
    dome = bpy.context.object
    dome.scale = (1, 1, DOME / R)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in dome.data.vertices:
        v.select = v.co.z < -1e-4
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="VERT")
    bpy.ops.object.mode_set(mode="OBJECT")
    link(dome, INOX)
    parts.append(dome)

    # Bocas superiores
    parts.append(cyl(0.28, 0.22, (0, 0, z0 + H + DOME + 0.05), name="boca_sup"))
    parts.append(cyl(0.31, 0.04, (0, 0, z0 + H + DOME + 0.16), mat=INOX_PULIDO))
    parts.append(cyl(0.07, 0.25, (0.55, 0.3, z0 + H + DOME * 0.7), name="venteo"))

    # Cordones de soldadura entre virolas
    n_vir = 4
    for i in range(1, n_vir):
        parts.append(torus(R + 0.002, 0.006, (0, 0, z0 + H * i / n_vir), name=f"cordon{i}"))
    parts.append(torus(R, 0.018, (0, 0, z0 + H), name="cordon_techo"))
    parts.append(torus(R + 0.01, 0.025, (0, 0, z0 + 0.02), name="cordon_base"))

    # Nivel rojo vertical, desplazado a un lado del frente
    ang = math.radians(-28)
    gx, gy = math.sin(ang) * (R + 0.09), -math.cos(ang) * (R + 0.09)
    parts.append(cyl(0.022, H - 0.5, (gx, gy, z0 + H / 2 + 0.1), mat=ROJO, verts=24, name="nivel"))
    for zz in (z0 + 0.35, z0 + H - 0.1):
        bx, by = math.sin(ang) * (R + 0.04), -math.cos(ang) * (R + 0.04)
        parts.append(cyl(0.018, 0.12, (bx, by, zz), rot=(math.pi / 2, 0, ang),
                         mat=INOX_PULIDO, verts=24))
    # marcas de graduación sobre el nivel
    for k in range(14):
        zz = z0 + 0.6 + k * (H - 1.1) / 13
        cyl(0.03, 0.006, (gx, gy, zz), mat=INOX_PULIDO, verts=24)

    # Boca de hombre inferior frontal (puerta ovalada simplificada a circular)
    dz = z0 + 0.62
    door_r = 0.27
    parts.append(cyl(door_r + 0.04, 0.06, (0, -R - 0.01, dz), rot=(math.pi / 2, 0, 0),
                     mat=INOX_PULIDO, name="marco_puerta"))
    parts.append(cyl(door_r, 0.05, (0, -R - 0.05, dz), rot=(math.pi / 2, 0, 0),
                     mat=INOX_PULIDO, name="puerta"))
    parts.append(torus(door_r * 0.55, 0.018, (0, -R - 0.09, dz), rot=(math.pi / 2, 0, 0),
                       mat=INOX_PULIDO, name="volante"))
    for a in range(0, 360, 90):
        r_ = math.radians(a)
        cyl(0.008, door_r * 1.05, (math.cos(r_) * door_r * 0.27, -R - 0.09,
                                   dz + math.sin(r_) * door_r * 0.27),
            rot=(0, math.pi / 2 - r_, 0), mat=INOX_PULIDO, verts=12)

    # Válvula de mariposa de vaciado (lateral derecha baja)
    va = math.radians(32)
    vx, vy = math.sin(va) * R, -math.cos(va) * R
    out = Vector((math.sin(va), -math.cos(va), 0))
    parts.append(cyl(0.05, 0.3, (vx + out.x * 0.15, vy + out.y * 0.15, z0 + 0.18),
                     rot=(math.pi / 2, 0, va), mat=INOX_PULIDO, verts=32, name="tubo_valvula"))
    parts.append(cyl(0.085, 0.05, (vx + out.x * 0.28, vy + out.y * 0.28, z0 + 0.18),
                     rot=(math.pi / 2, 0, va), mat=INOX_PULIDO, verts=48, name="valvula"))
    parts.append(box((0.03, 0.03, 0.2), (vx + out.x * 0.28, vy + out.y * 0.28, z0 + 0.32),
                     GOMA, name="maneta"))

    # Agrupar bajo un vacío para poder girarlo/moverlo entero
    root = bpy.data.objects.new("deposito", None)
    scene.collection.objects.link(root)
    for o in list(scene.collection.objects):
        if o.parent is None and o is not root and o.type == "MESH" and not o.get("env"):
            o.parent = root
    root.location = (x, y, 0)
    root.rotation_euler = (0, 0, rot_z)
    return root


# ---------------------------------------------------------------- nave
def entorno():
    objs = []
    objs.append(box((60, 60, 0.02), (0, 0, -0.01), SUELO, "suelo"))
    objs.append(box((60, 0.2, 20), (0, 9, 10), PARED, "pared"))
    # zócalo de obra corrido bajo el depósito
    objs.append(box((3.2, 3.2, ZB), (0, 0, ZB / 2), ZOCALO, "zocalo"))
    for o in objs:
        o["env"] = True


entorno()
tanque = deposito()

# ---------------------------------------------------------------- luces
def area(name, loc, rot, size, energy, color=(1, 1, 1), shape="RECTANGLE", sy=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.color = color
    ld.shape = shape
    ld.size = size
    if sy:
        ld.size_y = sy
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = rot
    scene.collection.objects.link(lo)
    return lo


def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


# Tiras verticales de luz a los lados: crean los reflejos largos del inox
k1 = area("tira_izq", (-5.0, -2.5, 4.2), (0, 0, 0), 0.5, 1400, sy=7)
aim(k1, (0, 0, 4))
k2 = area("tira_der", (4.8, -1.0, 3.4), (0, 0, 0), 0.4, 900, color=(1.0, 0.93, 0.8), sy=7)
aim(k2, (0, 0, 3))
# Contraluz amarillo Manzano, muy sutil, recorta el borde
k3 = area("contra", (2.5, 5.0, 6.5), (0, 0, 0), 2.0, 600, color=hex_rgb("#fece22")[:3])
aim(k3, (0, 0, 3))
# Cenital suave
k4 = area("cenital", (0, -1, 10), (0, 0, 0), 4.0, 500)

# Mundo: degradado oscuro casi negro
world = bpy.data.worlds.new("mundo")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.012, 0.016, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0

# ---------------------------------------------------------------- cámara
cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 38
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 5.6
cam = bpy.data.objects.new("cam", cam_d)
scene.collection.objects.link(cam)
cam.location = (4.6, -12.5, 2.6)
aim(cam, (0, 0, 3.1))
cam_d.dof.focus_distance = (cam.location - Vector((0, -R, 2.5))).length
scene.camera = cam

# ---------------------------------------------------------------- render
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.cycles.glossy_bounces = 6
scene.render.resolution_x = args.w
scene.render.resolution_y = args.h
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = args.out
bpy.ops.render.render(write_still=True)
print("OK ->", args.out)
