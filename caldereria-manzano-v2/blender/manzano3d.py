"""
Biblioteca de modelado de Calderería Manzano para Blender (bpy).
Todo se construye por código: materiales, depósitos, estudio, nave y cámara.
Los scripts de cada secuencia (giro.py, montaje.py, bodega.py, conico.py) la importan.
"""
import math

import bpy
from mathutils import Vector

# Medidas del depósito de fondo plano (metros)
R = 1.1           # radio
H = 5.8           # altura del cuerpo cilíndrico
ZB = 0.4          # altura del zócalo de obra
DOME = 0.32       # flecha del techo abombado
N_VIROLAS = 4

_MATS = {}


# ------------------------------------------------------------------ utilidades
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MATS.clear()
    return bpy.context.scene


def hex_rgb(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)


def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def coll():
    return bpy.context.scene.collection


# ------------------------------------------------------------------ materiales
def _inox(name, rough, brushed):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.78, 0.79, 0.81, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough
    if brushed:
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
        nt.links.new(mr.outputs["Result"], b.inputs["Roughness"])
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.04
        nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def _simple(name, color, rough=0.5, metal=0.0, emit=None, emit_str=0.0):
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


def mat(key):
    if key in _MATS:
        return _MATS[key]
    defs = {
        "inox": lambda: _inox("Inox", 0.16, True),
        "pulido": lambda: _inox("InoxPulido", 0.08, False),
        "camisa": lambda: _inox("Camisa", 0.28, True),
        "rojo": lambda: _simple("NivelRojo", hex_rgb("#c8161d"), 0.35),
        "goma": lambda: _simple("Goma", (0.02, 0.02, 0.02, 1), 0.6),
        "zocalo": lambda: _simple("Zocalo", hex_rgb("#0f0f13"), 0.8),
        "azulejo": lambda: _simple("Azulejo", hex_rgb("#d9d6cf"), 0.25),
        "suelo": lambda: _simple("Suelo", hex_rgb("#1d1d26"), 0.18),
        "suelo_nave": lambda: _simple("SueloNave", hex_rgb("#3a3a40"), 0.22),
        "pared": lambda: _simple("Pared", hex_rgb("#16161d"), 0.9),
        "pared_nave": lambda: _simple("ParedNave", hex_rgb("#cfccc4"), 0.85),
        "viga": lambda: _simple("Viga", hex_rgb("#22222a"), 0.5, 0.6),
        "luz": lambda: _simple("Pantalla", (1, 1, 1, 1), 0.5, emit=(1, 0.97, 0.92, 1), emit_str=18),
        "amarillo": lambda: _simple("Amarillo", hex_rgb("#fece22"), 0.4),
    }
    _MATS[key] = defs[key]()
    return _MATS[key]


def _finish(o, m, name):
    o.name = name
    o.data.materials.append(mat(m) if isinstance(m, str) else m)
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


# ------------------------------------------------------------------ primitivas
def cyl(r, depth, loc, rot=(0, 0, 0), m="inox", verts=128, name="cyl", caps=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth,
                                        location=loc, rotation=rot,
                                        end_fill_type="NGON" if caps else "NOTHING")
    return _finish(bpy.context.object, m, name)


def cone(r1, r2, depth, loc, rot=(0, 0, 0), m="inox", name="cono"):
    bpy.ops.mesh.primitive_cone_add(vertices=128, radius1=r1, radius2=r2, depth=depth,
                                    location=loc, rotation=rot)
    return _finish(bpy.context.object, m, name)


def torus(Rm, r, loc, rot=(0, 0, 0), m="inox", name="tor"):
    bpy.ops.mesh.primitive_torus_add(major_radius=Rm, minor_radius=r, location=loc,
                                     rotation=rot, major_segments=160, minor_segments=16)
    return _finish(bpy.context.object, m, name)


def box(size, loc, m, name="box", smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    o.name = name
    o.data.materials.append(mat(m) if isinstance(m, str) else m)
    return o


def dome(r, flecha, z, m="inox", name="techo"):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=48, radius=r, location=(0, 0, z))
    o = bpy.context.object
    o.scale = (1, 1, flecha / r)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in o.data.vertices:
        v.select = v.co.z < -1e-4
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="VERT")
    bpy.ops.object.mode_set(mode="OBJECT")
    return _finish(o, m, name)


def _root(name, objs, loc, rot_z):
    root = bpy.data.objects.new(name, None)
    coll().objects.link(root)
    for o in objs:
        o.parent = root
    root.location = loc
    root.rotation_euler = (0, 0, rot_z)
    return root


def _polar(ang_deg, r, z):
    a = math.radians(ang_deg)
    return (math.sin(a) * r, -math.cos(a) * r, z)


# ------------------------------------------------------------------ depósito de fondo plano
def tanque_plano(name="deposito", loc=(0, 0, 0), rot_z=0.0, zocalo=True):
    """Depósito de vino/aceite de fondo plano con techo abombado.
    Devuelve (root, grupos) donde grupos agrupa las piezas por fase de montaje
    y 'puntos' guarda las posiciones locales de los accesorios (para la web)."""
    g = {k: [] for k in ("zocalo", "fondo", "virolas", "techo", "nivel", "puerta", "valvula")}
    z0 = ZB
    if zocalo:
        g["zocalo"].append(box((2.9, 2.9, ZB), (0, 0, ZB / 2), "zocalo", "zocalo"))
        g["zocalo"].append(box((2.92, 2.92, 0.03), (0, 0, ZB - 0.015), "azulejo", "remate"))

    g["fondo"].append(cyl(R, 0.03, (0, 0, z0 + 0.015), name="fondo"))
    g["fondo"].append(torus(R + 0.01, 0.022, (0, 0, z0 + 0.02), name="cordon_base"))

    hv = H / N_VIROLAS
    for i in range(N_VIROLAS):
        zc = z0 + hv * i + hv / 2
        v = cyl(R, hv, (0, 0, zc), name=f"virola{i}", caps=False)
        parts = [v]
        if i > 0:
            parts.append(torus(R + 0.002, 0.006, (0, 0, z0 + hv * i), name=f"cordon{i}"))
        g["virolas"].append(parts)

    zt = z0 + H
    g["techo"] += [
        dome(R, DOME, zt),
        torus(R, 0.018, (0, 0, zt), name="cordon_techo"),
        cyl(0.26, 0.22, (0, 0, zt + DOME + 0.05), name="boca_sup"),
        cyl(0.29, 0.04, (0, 0, zt + DOME + 0.16), m="pulido", name="tapa_sup"),
        cyl(0.06, 0.25, (0.5, 0.28, zt + DOME * 0.65), name="venteo"),
    ]

    # Nivel rojo
    ang = -30
    gx, gy, _ = _polar(ang, R + 0.09, 0)
    g["nivel"].append(cyl(0.022, H - 0.6, (gx, gy, z0 + H / 2 + 0.1), m="rojo", verts=24, name="nivel"))
    for zz in (z0 + 0.4, z0 + H - 0.15):
        bx, by, _ = _polar(ang, R + 0.045, 0)
        g["nivel"].append(cyl(0.018, 0.1, (bx, by, zz), rot=(math.pi / 2, 0, math.radians(ang)),
                              m="pulido", verts=24, name="soporte_nivel"))
    for k in range(16):
        zz = z0 + 0.7 + k * (H - 1.3) / 15
        g["nivel"].append(cyl(0.03, 0.006, (gx, gy, zz), m="pulido", verts=24, name="marca"))

    # Boca de hombre ovalada inferior frontal
    dz = z0 + 0.7
    dr = 0.3
    door = []
    door.append(cyl(dr + 0.045, 0.06, (0, -R - 0.01, dz), rot=(math.pi / 2, 0, 0), m="pulido", name="marco"))
    door.append(cyl(dr, 0.05, (0, -R - 0.05, dz), rot=(math.pi / 2, 0, 0), m="pulido", name="puerta"))
    door.append(torus(dr * 0.5, 0.018, (0, -R - 0.1, dz), rot=(math.pi / 2, 0, 0), m="pulido", name="volante"))
    door.append(cyl(0.035, 0.1, (0, -R - 0.08, dz), rot=(math.pi / 2, 0, 0), m="pulido", verts=24, name="eje"))
    for a in range(0, 180, 45):
        r_ = math.radians(a)
        door.append(cyl(0.008, dr * 1.0, (0, -R - 0.1, dz), rot=(0, r_, 0), m="pulido", verts=12, name="radio"))
    for o in door:  # ovalar: más alta que ancha
        o.scale.x *= 0.74
        o.location.x *= 0.74
    g["puerta"] = door

    # Válvula de mariposa de vaciado
    va = 24
    vx, vy, _ = _polar(va, R, 0)
    out = Vector(_polar(va, 1, 0))
    zv = z0 + 0.2
    rv = (math.pi / 2, 0, math.radians(va))
    g["valvula"] += [
        cyl(0.065, 0.36, (vx + out.x * 0.18, vy + out.y * 0.18, zv), rot=rv, m="pulido", verts=32, name="tubo_valvula"),
        cyl(0.12, 0.07, (vx + out.x * 0.3, vy + out.y * 0.3, zv), rot=rv, m="pulido", verts=48, name="valvula"),
        cyl(0.09, 0.05, (vx + out.x * 0.38, vy + out.y * 0.38, zv), rot=rv, m="pulido", verts=48, name="brida"),
        box((0.32, 0.035, 0.035), (vx + out.x * 0.3 + 0.12, vy + out.y * 0.3, zv + 0.17), "goma", "maneta"),
        cyl(0.02, 0.15, (vx + out.x * 0.3, vy + out.y * 0.3, zv + 0.1), m="pulido", verts=16, name="vastago"),
    ]

    objs = [o for k, v in g.items() for o in (sum(v, []) if k == "virolas" else v)]
    root = _root(name, objs, loc, rot_z)
    puntos = {
        "techo": (0, 0, zt + DOME + 0.1),
        "nivel": (gx, gy, z0 + H * 0.62),
        "puerta": (0, -R - 0.1, dz),
        "valvula": (vx + out.x * 0.3, vy + out.y * 0.3, zv),
        "virola": (math.sin(math.radians(20)) * R, -math.cos(math.radians(20)) * R, z0 + H * 0.38),
    }
    return root, g, puntos


# ------------------------------------------------------------------ fermentador de fondo cónico
def tanque_conico(name="conico", loc=(0, 0, 0), rot_z=0.0):
    Rc, Hc, Hcone, Zleg = 0.95, 4.2, 1.1, 0.75
    z0 = Zleg + Hcone
    objs = []
    objs.append(cyl(Rc, Hc, (0, 0, z0 + Hc / 2), name="cuerpo"))
    objs.append(cone(0.08, Rc, Hcone, (0, 0, Zleg + Hcone / 2), name="cono"))
    objs.append(cyl(0.06, 0.25, (0, 0, Zleg - 0.1), m="pulido", verts=32, name="salida"))
    objs.append(dome(Rc, 0.28, z0 + Hc))
    objs.append(torus(Rc, 0.016, (0, 0, z0 + Hc), name="cordon_techo"))
    objs.append(torus(Rc, 0.016, (0, 0, z0), name="cordon_cono"))
    objs.append(cyl(0.22, 0.18, (0, 0, z0 + Hc + 0.32), name="boca_sup"))
    objs.append(cyl(0.25, 0.04, (0, 0, z0 + Hc + 0.42), m="pulido"))
    # Camisas de refrigeración
    for zc in (z0 + Hc * 0.28, z0 + Hc * 0.72):
        objs.append(cyl(Rc + 0.025, 0.7, (0, 0, zc), m="camisa", name="camisa"))
        for dzz in (-0.35, 0.35):
            objs.append(torus(Rc + 0.025, 0.012, (0, 0, zc + dzz), name="cordon_camisa"))
        objs.append(cyl(0.025, 0.25, _polar(70, Rc + 0.12, zc + 0.2), rot=(math.pi / 2, 0, math.radians(70)),
                        m="pulido", verts=16, name="entrada_frio"))
    # Patas
    for a in (45, 135, 225, 315):
        x, y, _ = _polar(a, Rc * 0.92, 0)
        objs.append(cyl(0.06, z0 + 0.3, (x, y, (z0 + 0.3) / 2), m="pulido", verts=32, name="pata"))
        objs.append(cyl(0.12, 0.02, (x, y, 0.01), m="pulido", verts=32, name="pie"))
    # Boca de hombre en el cono y en el cuerpo
    objs.append(cyl(0.24, 0.08, _polar(0, Rc + 0.02, z0 + 0.55), rot=(math.pi / 2, 0, 0), m="pulido", name="puerta"))
    objs.append(torus(0.13, 0.015, _polar(0, Rc + 0.08, z0 + 0.55), rot=(math.pi / 2, 0, 0), m="pulido"))
    # Nivel y válvula de muestras
    objs.append(cyl(0.02, Hc - 0.5, _polar(-35, Rc + 0.08, z0 + Hc / 2), m="rojo", verts=24, name="nivel"))
    objs.append(cyl(0.015, 0.2, _polar(30, Rc + 0.08, z0 + 0.9), rot=(math.pi / 2, 0, math.radians(30)),
                    m="pulido", verts=16, name="muestras"))
    return _root(name, objs, loc, rot_z)


# ------------------------------------------------------------------ escenarios
def area(name, loc, size, energy, color=(1, 1, 1), sy=None, target=None, shape="RECTANGLE"):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.color = color
    ld.shape = shape
    ld.size = size
    if sy:
        ld.size_y = sy
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    coll().objects.link(lo)
    if target:
        aim(lo, target)
    return lo


def mundo(color=(0.012, 0.012, 0.016), strength=1.0):
    w = bpy.data.worlds.new("mundo")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*color, 1)
    bg.inputs["Strength"].default_value = strength


def estudio(zocalo=False):
    """Estudio oscuro con tiras de luz verticales y contraluz amarillo Manzano."""
    box((60, 60, 0.02), (0, 0, -0.01), "suelo", "suelo")
    box((60, 0.2, 20), (0, 9, 10), "pared", "pared")
    area("tira_izq", (-5.0, -2.5, 4.4), 0.5, 1500, sy=8, target=(0, 0, 4))
    area("tira_der", (4.8, -1.0, 3.8), 0.4, 950, color=(1.0, 0.93, 0.8), sy=8, target=(0, 0, 3.2))
    area("contra", (2.5, 5.0, 7.0), 2.0, 650, color=hex_rgb("#fece22")[:3], target=(0, 0, 3.2))
    area("cenital", (0, -1, 10.5), 4.0, 500)
    mundo()


def nave(largo=40, ancho=16, alto=9):
    """Nave de bodega: suelo de resina, paredes claras, cerchas y pantallas de luz."""
    box((ancho * 3, largo * 3, 0.02), (0, largo / 2 - 4, -0.01), "suelo_nave", "suelo")
    box((0.3, largo, alto), (-ancho / 2, largo / 2 - 4, alto / 2), "pared_nave", "pared_izq")
    box((0.3, largo, alto), (ancho / 2, largo / 2 - 4, alto / 2), "pared_nave", "pared_der")
    box((ancho, 0.3, alto), (0, largo - 4, alto / 2), "pared_nave", "fondo")
    box((ancho, largo, 0.2), (0, largo / 2 - 4, alto + 0.1), "pared", "techo")
    for y in range(-4, largo - 4, 4):
        box((ancho, 0.25, 0.5), (0, y, alto - 0.3), "viga", "cercha")
        for x in (-4, 0, 4):
            box((1.6, 0.35, 0.06), (x, y + 2, alto - 0.6), "luz", "pantalla")
    area("relleno", (0, 6, alto - 1), 10, 1800, color=(1, 0.95, 0.88), sy=30)
    mundo((0.6, 0.6, 0.62), 0.25)


def camara(loc, target, lens=38, fstop=None, focus=None):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    if fstop:
        cd.dof.use_dof = True
        cd.dof.aperture_fstop = fstop
        if focus:
            cd.dof.focus_distance = focus
    cam = bpy.data.objects.new("cam", cd)
    coll().objects.link(cam)
    cam.location = loc
    aim(cam, target)
    bpy.context.scene.camera = cam
    return cam


def render_setup(w, h, samples, filepath, start=1, end=1, fmt="PNG"):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.glossy_bounces = 6
    s.cycles.transparent_max_bounces = 4
    s.render.resolution_x = w
    s.render.resolution_y = h
    s.render.resolution_percentage = 100
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.image_settings.file_format = fmt
    s.render.filepath = filepath
    s.frame_start = start
    s.frame_end = end
    s.render.use_persistent_data = True
