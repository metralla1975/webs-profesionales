"""Utilidades de Blender (bpy) para el vídeo de TikTok de Duax: materiales, modelos, luces, cámara y render."""
import math
import os

import addon_utils
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(HERE, "ph")
ROOT = os.path.dirname(HERE)

# colores de marca Duax
TINTA = "#0f0f13"
PAPEL = "#f6f5f1"
BERMELLON = "#ff4321"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("io_scene_gltf2", default_set=True)
    return bpy.context.scene


def rgb(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb], a)


def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


# ------------------------------------------------------------------ materiales
def simple(name, color, rough=0.5, metal=0.0, emit=None, emit_str=0.0, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color) if isinstance(color, str) else color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Alpha"].default_value = alpha
    if emit:
        b.inputs["Emission Color"].default_value = rgb(emit) if isinstance(emit, str) else emit
        b.inputs["Emission Strength"].default_value = emit_str
    return m


def pantalla(name, image_path, strength=1.0, sequence=0, mapping=None, glass=True):
    """Material de pantalla: la imagen emite luz y encima hay un cristal brillante.
    sequence > 0: la imagen es una secuencia de N fotogramas que se repite.
    mapping: devuelve el nodo Mapping para animar el scroll."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1)
    b.inputs["Roughness"].default_value = 0.04 if glass else 0.5
    b.inputs["Specular IOR Level"].default_value = 0.5 if glass else 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(image_path)
    tex.image = img
    tex.extension = "CLIP"
    tex.interpolation = "Cubic"
    if sequence:
        img.source = "SEQUENCE"
        tex.image_user.frame_duration = sequence
        tex.image_user.use_cyclic = True
        tex.image_user.use_auto_refresh = True
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength
    if mapping is not None:
        mapping.append(mp)
    return m


def pbr_tile(name, base, scale=1.0, dark=1.0, rough_mult=1.0):
    """Textura de Poly Haven (Diffuse / Rough / nor_gl) repetida."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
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

    mul = t.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 1.0
    t.links.new(tex("Diffuse").outputs["Color"], mul.inputs["A"])
    mul.inputs["B"].default_value = (dark, dark, dark, 1)
    t.links.new(mul.outputs["Result"], b.inputs["Base Color"])
    mm = t.nodes.new("ShaderNodeMath")
    mm.operation = "MULTIPLY"
    mm.inputs[1].default_value = rough_mult
    t.links.new(tex("Rough", True).outputs["Color"], mm.inputs[0])
    t.links.new(mm.outputs["Value"], b.inputs["Roughness"])
    nm = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(tex("nor_gl", True).outputs["Color"], nm.inputs["Color"])
    t.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m


# ------------------------------------------------------------------ geometría
def caja(name, size, loc=(0, 0, 0), mat=None, bevel=0.0, seg=4, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = "NONE"
        bpy.ops.object.shade_smooth()
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    if mat:
        o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def plano(name, w, h, loc=(0, 0, 0), mat=None, parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def vacio(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    link(o)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def gltf(asset, name=None, size=None):
    """Importa un modelo de Poly Haven; lo agrupa bajo un vacío con la base en z=0 y centrado.
    size: alto final deseado (escala uniforme)."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, asset, f"{asset}.gltf"))
    objs = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in objs if o.type == "MESH"]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    root = vacio(name or asset)
    inner = vacio((name or asset) + "_in", parent=root)
    s = (size / (mx.z - mn.z)) if size else 1.0
    inner.scale = (s, s, s)
    inner.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    for o in objs:
        if o.parent is None:
            o.parent = inner  # sin inversa: el vacío escala y centra el modelo
    for o in meshes:
        for p in o.data.polygons:
            p.use_smooth = True
    return root


# ------------------------------------------------------------------ luces / mundo / cámara
def area(name, loc, size, energy, color="#ffffff", target=(0, 0, 0), sy=None):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = energy
    d.color = rgb(color)[:3]
    d.shape = "RECTANGLE"
    d.size = size
    d.size_y = sy if sy else size
    o = bpy.data.objects.new(name, d)
    link(o)
    o.location = loc
    aim(o, target)
    return o


def mundo_hdri(strength=0.4, fondo="#08080b", rot=0.0):
    """HDRI de estudio para los reflejos, pero la cámara ve un fondo oscuro liso."""
    w = bpy.data.worlds.new("estudio")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(PH, "studio_small_09.hdr"))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, rot)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    bg2 = nt.nodes.new("ShaderNodeBackground")
    bg2.inputs["Color"].default_value = rgb(fondo)
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(bg.outputs["Background"], mix.inputs[1])
    nt.links.new(bg2.outputs["Background"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], nt.nodes["World Output"].inputs["Surface"])
    return w


def camara(loc, target, lens=35):
    d = bpy.data.cameras.new("cam")
    d.lens = lens
    d.clip_start = 0.01
    o = bpy.data.objects.new("cam", d)
    link(o)
    o.location = loc
    aim(o, target)
    bpy.context.scene.camera = o
    return o


def render_setup(w, h, samples, out, start=1, end=1, blur=False):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 6
    s.cycles.transmission_bounces = 4
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.cycles.blur_glossy = 1.0
    s.render.resolution_x = w
    s.render.resolution_y = h
    s.render.resolution_percentage = 100
    s.render.fps = 30
    s.frame_start = start
    s.frame_end = end
    s.render.use_motion_blur = blur
    s.render.motion_blur_shutter = 0.5
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Punchy"
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = out
    s.render.use_persistent_data = True
