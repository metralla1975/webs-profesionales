"""escena3d.py · librería común para las escenas del concesionario (Blender 5.x como módulo bpy).

Contiene: argumentos de línea de órdenes, render_setup(), materiales (PBR de Poly Haven, pintura con
clearcoat y flake, cristal, goma, metal, emisión, holograma), primitivas (caja, cilindro, torno,
cinta adaptada a la carrocería, texto), luces, mundo HDRI, cámara con Track-To + DOF, importador glTF
y el generador del coche genérico (sin rasgos de ninguna marca real).
"""
import argparse
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector, Matrix

AQUI = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(AQUI, "ph")


# --------------------------------------------------------------------------------------------
# Argumentos y render
# --------------------------------------------------------------------------------------------
def argumentos(w=1280, h=720, samples=24, frames=160, out=None, solo=None):
    p = argparse.ArgumentParser()
    p.add_argument("--out", default=out)
    p.add_argument("--w", type=int, default=w)
    p.add_argument("--h", type=int, default=h)
    p.add_argument("--samples", type=int, default=samples)
    p.add_argument("--frames", type=int, default=frames)
    p.add_argument("--only", type=str, default=None,
                   help="fotograma(s) sueltos de prueba, p. ej. 1 o 1,40,80,120")
    p.add_argument("--start", type=int, default=1, help="primer fotograma (para reanudar)")
    p.add_argument("--solo", default=solo, help="piezas sueltas (piezas.py), p. ej. bateria,motor")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    return p.parse_args(argv)


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights,
              bpy.data.cameras, bpy.data.images, bpy.data.node_groups):
        for b in list(c):
            c.remove(b)


def render_setup(w, h, samples, frames, out, fps=24):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.03
    cy.use_denoising = True
    try:
        cy.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    cy.max_bounces = 6
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 3
    cy.transmission_bounces = 4
    cy.transparent_max_bounces = 64  # si no, las capas transparentes del holograma salen negras
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 8
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.frame_start = 1
    sc.frame_end = frames
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.color_depth = "8"
    sc.render.use_persistent_data = True
    vs = sc.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            vs.look = look
            break
        except TypeError:
            continue
    if out:
        os.makedirs(out, exist_ok=True)
    return sc


def renderizar(args, nombre_fotograma=lambda f: f"{f:03d}.png"):
    """Renderiza los fotogramas pedidos. Con --only solo los indicados (prueba)."""
    sc = bpy.context.scene
    if args.only:
        lista = [int(x) for x in args.only.split(",")]
    else:
        lista = range(args.start, args.frames + 1)
    for f in lista:
        destino = os.path.join(args.out, nombre_fotograma(f))
        if not args.only and os.path.exists(destino):
            continue  # permite reanudar
        sc.frame_set(f)
        sc.render.filepath = destino
        bpy.ops.render.render(write_still=True)
        print(f"[render] {destino}", flush=True)


# --------------------------------------------------------------------------------------------
# Utilidades de animación
# --------------------------------------------------------------------------------------------
def clave(obj, ruta, frame, valor, indice=-1, interp=None):
    if indice >= 0:
        getattr(obj, ruta)[indice] = valor
    else:
        setattr(obj, ruta, valor)
    obj.keyframe_insert(ruta, index=indice, frame=frame)
    if interp:
        ad = obj.animation_data
        if ad and ad.action:
            for fc in _fcurves(ad.action):
                if fc.data_path == ruta:
                    for kp in fc.keyframe_points:
                        if kp.co[0] == frame:
                            kp.interpolation = interp


def _fcurves(action):
    """Devuelve todas las F-curves de una acción (Blender 4.4+ usa capas y slots)."""
    if hasattr(action, "fcurves") and len(getattr(action, "fcurves", [])):
        return list(action.fcurves)
    res = []
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for bag in getattr(strip, "channelbags", []):
                res.extend(bag.fcurves)
    return res


def suavizar(obj):
    """Pone todas las claves de un objeto en Bezier con ease automático."""
    ad = getattr(obj, "animation_data", None)
    if not ad or not ad.action:
        return
    for fc in _fcurves(ad.action):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


def ocultar_hasta(obj, frame, hasta=None):
    """Oculta en render con claves de hide_render (antes de aparecer / después de desaparecer)."""
    obj.hide_render = True
    obj.keyframe_insert("hide_render", frame=1)
    obj.hide_render = False
    obj.keyframe_insert("hide_render", frame=frame)
    if hasta:
        obj.hide_render = True
        obj.keyframe_insert("hide_render", frame=hasta)
    for fc in _fcurves(obj.animation_data.action):
        for kp in fc.keyframe_points:
            kp.interpolation = "CONSTANT"


# --------------------------------------------------------------------------------------------
# Materiales
# --------------------------------------------------------------------------------------------
def _nuevo_mat(nombre):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (900, 0)
    return m, nt, out


def _bsdf(nt):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.location = (500, 0)
    return b


def mat_simple(nombre, color, rough=0.5, metal=0.0, coat=0.0, spec=0.5):
    m, nt, out = _nuevo_mat(nombre)
    b = _bsdf(nt)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Specular IOR Level"].default_value = spec
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_emision(nombre, color, fuerza=10.0):
    m, nt, out = _nuevo_mat(nombre)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = fuerza
    nt.links.new(e.outputs[0], out.inputs[0])
    return m


def mat_pintura(nombre, color, metal=0.55, rough=0.32, flake=0.25, juntas=None, junta_zmax=1.0):
    """Pintura de coche: Principled + capa Coat; flake con ruido fino en la normal de la base.
    juntas: lista de X (coordenadas de objeto) donde dibujar juntas de puerta en el lateral."""
    m, nt, out = _nuevo_mat(nombre)
    b = _bsdf(nt)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.025
    b.inputs["Coat IOR"].default_value = 1.5
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-900, 0)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.location = (-600, -300)
    nz.inputs["Scale"].default_value = 900.0
    nz.inputs["Detail"].default_value = 1.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (100, -300)
    bump.inputs["Strength"].default_value = 0.12 * flake / 0.25
    bump.inputs["Distance"].default_value = 0.0005
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    # variación sutil del color con el flake
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.location = (200, 200)
    mix.inputs["Factor"].default_value = 0.0
    col = nt.nodes.new("ShaderNodeRGB")
    col.location = (-200, 300)
    col.outputs[0].default_value = (*color, 1)
    col.name = "ColorPintura"
    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.location = (0, 300)
    hsv.inputs["Value"].default_value = 1.25
    nt.links.new(col.outputs[0], hsv.inputs["Color"])
    nt.links.new(col.outputs[0], mix.inputs["A"])
    nt.links.new(hsv.outputs[0], mix.inputs["B"])
    fl = nt.nodes.new("ShaderNodeMath")
    fl.operation = "MULTIPLY"
    fl.inputs[1].default_value = flake * 0.6
    nt.links.new(nz.outputs["Fac"], fl.inputs[0])
    nt.links.new(fl.outputs[0], mix.inputs["Factor"])
    color_final = mix.outputs["Result"]
    if juntas:
        # junta = |x - xi| < 2.5 mm, solo en el lateral (|y| > 0.55) y bajo la línea de cintura
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        sep.location = (-700, 400)
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        acumulado = None
        for xi in juntas:
            d = nt.nodes.new("ShaderNodeMath")
            d.operation = "SUBTRACT"
            d.inputs[1].default_value = xi
            nt.links.new(sep.outputs["X"], d.inputs[0])
            a = nt.nodes.new("ShaderNodeMath")
            a.operation = "ABSOLUTE"
            nt.links.new(d.outputs[0], a.inputs[0])
            lt = nt.nodes.new("ShaderNodeMath")
            lt.operation = "LESS_THAN"
            lt.inputs[1].default_value = 0.0025
            nt.links.new(a.outputs[0], lt.inputs[0])
            if acumulado is None:
                acumulado = lt
            else:
                mx = nt.nodes.new("ShaderNodeMath")
                mx.operation = "MAXIMUM"
                nt.links.new(acumulado.outputs[0], mx.inputs[0])
                nt.links.new(lt.outputs[0], mx.inputs[1])
                acumulado = mx
        ay = nt.nodes.new("ShaderNodeMath")
        ay.operation = "ABSOLUTE"
        nt.links.new(sep.outputs["Y"], ay.inputs[0])
        gy = nt.nodes.new("ShaderNodeMath")
        gy.operation = "GREATER_THAN"
        gy.inputs[1].default_value = 0.55
        nt.links.new(ay.outputs[0], gy.inputs[0])
        lz = nt.nodes.new("ShaderNodeMath")
        lz.operation = "LESS_THAN"
        lz.inputs[1].default_value = junta_zmax
        nt.links.new(sep.outputs["Z"], lz.inputs[0])
        m1 = nt.nodes.new("ShaderNodeMath")
        m1.operation = "MULTIPLY"
        nt.links.new(acumulado.outputs[0], m1.inputs[0])
        nt.links.new(gy.outputs[0], m1.inputs[1])
        m2 = nt.nodes.new("ShaderNodeMath")
        m2.operation = "MULTIPLY"
        nt.links.new(m1.outputs[0], m2.inputs[0])
        nt.links.new(lz.outputs[0], m2.inputs[1])
        oscuro = nt.nodes.new("ShaderNodeMix")
        oscuro.data_type = "RGBA"
        oscuro.inputs["B"].default_value = (0.005, 0.005, 0.005, 1)
        nt.links.new(m2.outputs[0], oscuro.inputs["Factor"])
        nt.links.new(color_final, oscuro.inputs["A"])
        color_final = oscuro.outputs["Result"]
        cw = nt.nodes.new("ShaderNodeMath")
        cw.operation = "SUBTRACT"
        cw.inputs[0].default_value = 1.0
        nt.links.new(m2.outputs[0], cw.inputs[1])
        nt.links.new(cw.outputs[0], b.inputs["Coat Weight"])
    nt.links.new(color_final, b.inputs["Base Color"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_cristal_oscuro(nombre="Cristal"):
    m, nt, out = _nuevo_mat(nombre)
    b = _bsdf(nt)
    b.inputs["Base Color"].default_value = (0.004, 0.005, 0.006, 1)
    b.inputs["Roughness"].default_value = 0.07
    b.inputs["Specular IOR Level"].default_value = 0.8
    b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Coat Roughness"].default_value = 0.0
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def mat_cristal(nombre="CristalClaro", rough=0.0, tinte=(0.9, 0.95, 1.0)):
    m, nt, out = _nuevo_mat(nombre)
    g = nt.nodes.new("ShaderNodeBsdfGlass")
    g.inputs["Color"].default_value = (*tinte, 1)
    g.inputs["Roughness"].default_value = rough
    g.inputs["IOR"].default_value = 1.45
    # cristal "fino": transparente para sombras y rayos de cámara rebotados, para que la nave no se apague
    lp = nt.nodes.new("ShaderNodeLightPath")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs[0].default_value = (*tinte, 1)
    fres = nt.nodes.new("ShaderNodeLayerWeight")
    fres.inputs["Blend"].default_value = 0.15
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = rough
    mixc = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fres.outputs["Fresnel"], mixc.inputs[0])
    nt.links.new(tr.outputs[0], mixc.inputs[1])
    nt.links.new(gl.outputs[0], mixc.inputs[2])
    nt.links.new(mixc.outputs[0], out.inputs[0])
    return m


def _img(nt, ruta, no_color=False, loc=(0, 0)):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.location = loc
    n.image = bpy.data.images.load(ruta, check_existing=True)
    if no_color:
        n.image.colorspace_settings.name = "Non-Color"
    return n


def mat_pbr(nombre, carpeta, escala=1.0, rough_mult=1.0, tinte=None, rough_add=0.0):
    """Material PBR desde texturas de Poly Haven (diff / nor_gl / rough) con coordenadas de objeto."""
    d = os.path.join(PH, "tex", carpeta)
    fichs = os.listdir(d)
    buscar = lambda clave: next((os.path.join(d, f) for f in fichs if f"_{clave}_" in f), None)
    m, nt, out = _nuevo_mat(nombre)
    b = _bsdf(nt)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1100, 0)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.location = (-900, 0)
    mp.inputs["Scale"].default_value = (escala, escala, escala)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    dif = _img(nt, buscar("diff"), loc=(-500, 300))
    nt.links.new(mp.outputs[0], dif.inputs[0])
    if tinte:
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.blend_type = "MULTIPLY"
        mx.inputs["Factor"].default_value = 1.0
        mx.inputs["B"].default_value = (*tinte, 1)
        nt.links.new(dif.outputs[0], mx.inputs["A"])
        nt.links.new(mx.outputs["Result"], b.inputs["Base Color"])
    else:
        nt.links.new(dif.outputs[0], b.inputs["Base Color"])
    r = buscar("rough")
    if r:
        rn = _img(nt, r, True, loc=(-500, 0))
        nt.links.new(mp.outputs[0], rn.inputs[0])
        mm = nt.nodes.new("ShaderNodeMath")
        mm.operation = "MULTIPLY_ADD"
        mm.inputs[1].default_value = rough_mult
        mm.inputs[2].default_value = rough_add
        mm.use_clamp = True
        nt.links.new(rn.outputs[0], mm.inputs[0])
        nt.links.new(mm.outputs[0], b.inputs["Roughness"])
    n = buscar("nor_gl")
    if n:
        nn = _img(nt, n, True, loc=(-500, -300))
        nt.links.new(mp.outputs[0], nn.inputs[0])
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.location = (0, -300)
        nm.inputs["Strength"].default_value = 0.6
        nt.links.new(nn.outputs[0], nm.inputs["Color"])
        nt.links.new(nm.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


# --------------------------------------------------------------------------------------------
# Holograma / rayos X: grupo de nodos con los cortes animados en Z del mundo
# --------------------------------------------------------------------------------------------
def grupo_holo(nombre="HoloCortes"):
    """Grupo compartido por todos los materiales de la escena de revisión.

    Valores animables (nodos Value dentro del grupo, con keyframes):
      corte_holo : lo que queda POR DEBAJO pasa de chapa a holograma (barrido de abajo arriba)
      corte_chapa: segundo corte, lo que queda por debajo vuelve a ser chapa
    Entradas: Chapa (shader), Interno (0 = carrocería, 1 = pieza interna que solo existe como holograma),
              Corte propio (altura a partir de la cual una pieza interna aún no se ha construido),
              Realce (0..1, la pieza brilla en verde al revisarla).
    """
    if nombre in bpy.data.node_groups:
        return bpy.data.node_groups[nombre]
    g = bpy.data.node_groups.new(nombre, "ShaderNodeTree")
    it = g.interface
    it.new_socket("Chapa", in_out="INPUT", socket_type="NodeSocketShader")
    s = it.new_socket("Interno", in_out="INPUT", socket_type="NodeSocketFloat")
    s.default_value = 0.0
    s = it.new_socket("Corte propio", in_out="INPUT", socket_type="NodeSocketFloat")
    s.default_value = 99.0
    s = it.new_socket("Realce", in_out="INPUT", socket_type="NodeSocketFloat")
    s.default_value = 0.0
    s = it.new_socket("Color holo", in_out="INPUT", socket_type="NodeSocketColor")
    s.default_value = (0.1, 0.85, 1.0, 1.0)
    it.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    N = g.nodes
    L = g.links
    gi = N.new("NodeGroupInput")
    gi.location = (-1400, 0)
    go = N.new("NodeGroupOutput")
    go.location = (1400, 0)

    def math(op, a=None, b=None, va=None, vb=None, clamp=False):
        n = N.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        if a is not None:
            L.new(a, n.inputs[0])
        elif va is not None:
            n.inputs[0].default_value = va
        if b is not None:
            L.new(b, n.inputs[1])
        elif vb is not None:
            n.inputs[1].default_value = vb
        return n.outputs[0]

    geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Position"], sep.inputs[0])
    z = sep.outputs["Z"]
    vh = N.new("ShaderNodeValue")
    vh.name = vh.label = "corte_holo"
    vh.outputs[0].default_value = -5.0
    vc = N.new("ShaderNodeValue")
    vc.name = vc.label = "corte_chapa"
    vc.outputs[0].default_value = -5.0

    bajo_holo = math("LESS_THAN", z, vh.outputs[0])          # 1 si z < corte_holo
    sobre_chapa = math("GREATER_THAN", z, vc.outputs[0])      # 1 si z > corte_chapa
    es_holo = math("MULTIPLY", bajo_holo, sobre_chapa)
    # piezas internas: solo visibles en modo holograma y por debajo de su propio corte de construcción
    construida = math("LESS_THAN", z, gi.outputs["Corte propio"])
    interno_vis = math("MULTIPLY", es_holo, construida)

    # holograma: Wireframe + Layer Weight sobre emisión cian, mezclado con transparente
    wf = N.new("ShaderNodeWireframe")
    wf.use_pixel_size = True
    wf.inputs["Size"].default_value = 0.8
    lw = N.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    borde = math("POWER", lw.outputs["Facing"], None, vb=3.0)
    intensidad = math("ADD", math("MULTIPLY", wf.outputs[0], None, vb=0.22),
                      math("MULTIPLY", borde, None, vb=0.85))
    intensidad = math("ADD", intensidad, None, vb=0.015, clamp=True)
    # color: cian, o verde si se está revisando
    mixc = N.new("ShaderNodeMix")
    mixc.data_type = "RGBA"
    L.new(gi.outputs["Realce"], mixc.inputs["Factor"])
    L.new(gi.outputs["Color holo"], mixc.inputs["A"])
    mixc.inputs["B"].default_value = (0.25, 1.0, 0.45, 1)
    em = N.new("ShaderNodeEmission")
    L.new(mixc.outputs["Result"], em.inputs["Color"])
    fuerza = math("ADD", math("MULTIPLY", gi.outputs["Realce"], None, vb=1.5), None, vb=2.6)
    L.new(fuerza, em.inputs["Strength"])
    tr = N.new("ShaderNodeBsdfTransparent")
    holo = N.new("ShaderNodeMixShader")
    # en piezas internas el holograma es más denso
    dens = math("ADD", intensidad, math("MULTIPLY", gi.outputs["Interno"], None, vb=0.3), clamp=True)
    dens = math("ADD", dens, math("MULTIPLY", gi.outputs["Realce"], None, vb=0.15), clamp=True)
    L.new(dens, holo.inputs[0])
    L.new(tr.outputs[0], holo.inputs[1])
    L.new(em.outputs[0], holo.inputs[2])

    # anillo de luz en cada corte: Map Range sobre abs(distancia). Sin el abs saldría todo blanco.
    def anillo(valor):
        d = math("ABSOLUTE", math("SUBTRACT", z, valor))
        mr = N.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = 0.022
        mr.inputs["To Min"].default_value = 1.0
        mr.inputs["To Max"].default_value = 0.0
        mr.clamp = True
        L.new(d, mr.inputs["Value"])
        return mr.outputs["Result"]

    ring = math("MAXIMUM", anillo(vh.outputs[0]), anillo(vc.outputs[0]))
    ring_em = N.new("ShaderNodeEmission")
    ring_em.inputs["Color"].default_value = (0.55, 0.95, 1.0, 1)
    ring_em.inputs["Strength"].default_value = 18.0
    # para piezas internas el anillo solo donde están visibles
    ring_fac = math("MULTIPLY", ring, math("SUBTRACT", None, gi.outputs["Interno"], va=1.0))

    # carrocería: chapa (fuera del rango) u holograma; interna: holograma o transparente
    carro = N.new("ShaderNodeMixShader")
    L.new(es_holo, carro.inputs[0])
    L.new(gi.outputs["Chapa"], carro.inputs[1])
    L.new(holo.outputs[0], carro.inputs[2])
    inter = N.new("ShaderNodeMixShader")
    L.new(interno_vis, inter.inputs[0])
    L.new(tr.outputs[0], inter.inputs[1])
    L.new(holo.outputs[0], inter.inputs[2])
    sel = N.new("ShaderNodeMixShader")
    L.new(gi.outputs["Interno"], sel.inputs[0])
    L.new(carro.outputs[0], sel.inputs[1])
    L.new(inter.outputs[0], sel.inputs[2])
    con_anillo = N.new("ShaderNodeMixShader")
    L.new(ring_fac, con_anillo.inputs[0])
    L.new(sel.outputs[0], con_anillo.inputs[1])
    L.new(ring_em.outputs[0], con_anillo.inputs[2])
    L.new(con_anillo.outputs[0], go.inputs[0])
    return g


def holo_envolver(mat, interno=False, color=None):
    """Mete la salida de un material dentro del grupo de holograma. Devuelve el nodo de grupo."""
    g = grupo_holo()
    nt = mat.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    src = out.inputs[0].links[0].from_socket if out.inputs[0].links else None
    gn = nt.nodes.new("ShaderNodeGroup")
    gn.node_tree = g
    gn.location = (out.location.x - 200, out.location.y - 200)
    gn.inputs["Interno"].default_value = 1.0 if interno else 0.0
    if color:
        gn.inputs["Color holo"].default_value = (*color, 1)
    if src:
        nt.links.new(src, gn.inputs["Chapa"])
    nt.links.new(gn.outputs[0], out.inputs[0])
    return gn


# --------------------------------------------------------------------------------------------
# Primitivas
# --------------------------------------------------------------------------------------------
def _obj(nombre, me, mat=None, padre=None, col=None):
    o = bpy.data.objects.new(nombre, me)
    (col or bpy.context.scene.collection).objects.link(o)
    if mat:
        if isinstance(mat, (list, tuple)):
            for mm in mat:
                o.data.materials.append(mm)
        else:
            o.data.materials.append(mat)
    if padre:
        o.parent = padre
    return o


def vacio(nombre, loc=(0, 0, 0), padre=None, tam=0.3):
    e = bpy.data.objects.new(nombre, None)
    e.empty_display_size = tam
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    if padre:
        e.parent = padre
    return e


def suave(o):
    for p in o.data.polygons:
        p.use_smooth = True


def caja(nombre, tam, loc=(0, 0, 0), mat=None, bisel=0.0, padre=None, seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(tam), verts=bm.verts)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    o = _obj(nombre, me, mat, padre)
    o.location = loc
    if bisel > 0:
        m = o.modifiers.new("Bisel", "BEVEL")
        m.width = bisel
        m.segments = seg
        m.limit_method = "ANGLE"
        suave(o)
        o.data.shade_smooth() if hasattr(o.data, "shade_smooth") else None
    return o


def cilindro(nombre, r, alto, loc=(0, 0, 0), mat=None, eje="Z", seg=48, padre=None, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2,
                          depth=alto)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    o = _obj(nombre, me, mat, padre)
    o.location = loc
    if eje == "Y":
        o.rotation_euler = (math.pi / 2, 0, 0)
    elif eje == "X":
        o.rotation_euler = (0, math.pi / 2, 0)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def plano(nombre, tam, loc=(0, 0, 0), mat=None, rot=(0, 0, 0), padre=None):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    bmesh.ops.scale(bm, vec=Vector((tam[0], tam[1], 1)), verts=bm.verts)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    o = _obj(nombre, me, mat, padre)
    o.location = loc
    o.rotation_euler = rot
    return o


def torno(nombre, perfil, seg=64, mat=None, padre=None, cerrado=True, arco=None):
    """Superficie de revolución alrededor del eje Y local. perfil: lista de (radio, y).
    arco=(a0, a1) en radianes para una revolución parcial (abierta)."""
    verts, caras = [], []
    n = len(perfil)
    nseg = seg + 1 if arco else seg
    for i in range(nseg):
        a = (arco[0] + (arco[1] - arco[0]) * i / seg) if arco else 2 * math.pi * i / seg
        for r, y in perfil:
            verts.append((r * math.cos(a), y, r * math.sin(a)))
    lim = n if cerrado else n - 1
    for i in range(seg):
        j = (i + 1) if arco else (i + 1) % seg
        for k in range(lim):
            k2 = (k + 1) % n
            caras.append((i * n + k, i * n + k2, j * n + k2, j * n + k))
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts, [], caras)
    me.update()
    o = _obj(nombre, me, mat, padre)
    suave(o)
    return o


def texto(nombre, cadena, tam=1.0, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, extr=0.0, align="CENTER"):
    cu = bpy.data.curves.new(nombre, "FONT")
    cu.body = cadena
    cu.size = tam
    cu.extrude = extr
    cu.align_x = align
    cu.align_y = "CENTER"
    o = bpy.data.objects.new(nombre, cu)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        cu.materials.append(mat)
    return o


# --------------------------------------------------------------------------------------------
# Luces, mundo y cámara
# --------------------------------------------------------------------------------------------
def mundo_hdri(nombre_hdr, fuerza=1.0, rot_z=0.0, fondo=None, fondo_fuerza=None, fondo_hdri=None):
    w = bpy.data.worlds.new("Mundo")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputWorld")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, rot_z)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    ruta = os.path.join(PH, "hdri", nombre_hdr)
    env.image = bpy.data.images.load(ruta, check_existing=True)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], env.inputs["Vector"])
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = fuerza
    nt.links.new(env.outputs[0], bg.inputs["Color"])
    if fondo_hdri is not None:
        # la cámara ve el mismo HDRI más oscuro (noche cerrada); la iluminación no cambia
        lp = nt.nodes.new("ShaderNodeLightPath")
        bg2 = nt.nodes.new("ShaderNodeBackground")
        bg2.inputs["Strength"].default_value = fondo_hdri
        nt.links.new(env.outputs[0], bg2.inputs["Color"])
        mx = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0])
        nt.links.new(bg.outputs[0], mx.inputs[1])
        nt.links.new(bg2.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs[0])
    elif fondo is not None:
        # lo que ve la cámara directamente es un color de fondo; la iluminación sigue siendo el HDRI
        lp = nt.nodes.new("ShaderNodeLightPath")
        bg2 = nt.nodes.new("ShaderNodeBackground")
        bg2.inputs["Color"].default_value = (*fondo, 1)
        bg2.inputs["Strength"].default_value = fondo_fuerza if fondo_fuerza is not None else 1.0
        mx = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0])
        nt.links.new(bg.outputs[0], mx.inputs[1])
        nt.links.new(bg2.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs[0])
    else:
        nt.links.new(bg.outputs[0], out.inputs[0])
    return w, bg


def luz(nombre, tipo, loc, energia, color=(1, 1, 1), rot=(0, 0, 0), tam=1.0, tam_y=None, spot=None,
        padre=None):
    ld = bpy.data.lights.new(nombre, tipo)
    ld.energy = energia
    ld.color = color
    if tipo == "AREA":
        ld.shape = "RECTANGLE" if tam_y else "SQUARE"
        ld.size = tam
        if tam_y:
            ld.size_y = tam_y
    elif tipo in ("POINT", "SPOT"):
        ld.shadow_soft_size = tam
    if tipo == "SPOT" and spot:
        ld.spot_size = math.radians(spot[0])
        ld.spot_blend = spot[1]
    o = bpy.data.objects.new(nombre, ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if padre:
        o.parent = padre
    return o


def camara(nombre, loc, objetivo, lente=35, fstop=11.0):
    cd = bpy.data.cameras.new(nombre)
    cd.lens = lente
    cd.sensor_width = 36
    cd.clip_start = 0.05
    cd.clip_end = 400
    cd.dof.use_dof = True
    cd.dof.focus_object = objetivo
    cd.dof.aperture_fstop = fstop
    cd.dof.aperture_blades = 7
    c = bpy.data.objects.new(nombre, cd)
    bpy.context.scene.collection.objects.link(c)
    c.location = loc
    t = c.constraints.new("TRACK_TO")
    t.target = objetivo
    t.track_axis = "TRACK_NEGATIVE_Z"
    t.up_axis = "UP_Y"
    bpy.context.scene.camera = c
    return c


def importar_gltf(ruta, nombre_raiz, loc=(0, 0, 0), escala=1.0, rot_z=0.0):
    """Importa un glTF y cuelga todos los objetos nuevos de un vacío raíz."""
    import addon_utils  # después de importar bpy
    addon_utils.enable("io_scene_gltf2", default_set=True)
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ruta)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    raiz = vacio(nombre_raiz)
    for o in nuevos:
        if o.parent is None:
            o.parent = raiz
    raiz.location = loc
    raiz.scale = (escala,) * 3
    raiz.rotation_euler = (0, 0, rot_z)
    return raiz, nuevos


def modelo_ph(nombre, **kw):
    return importar_gltf(os.path.join(PH, "models", nombre, f"{nombre}.gltf"), f"PH_{nombre}", **kw)


# --------------------------------------------------------------------------------------------
# Coche genérico (carrocería por secciones + subdivisión + arcos por booleana)
# --------------------------------------------------------------------------------------------
# Cada tabla: (s, z_bajo, z_cintura, z_techo, semiancho_cuerpo, semiancho_techo); s=0 morro, s=1 trasera
PRESETS = {
    "compacto": dict(L=4.15, R=0.345, ruedas=(0.165, 0.835), cabina=(0.30, 0.875), techo=(0.43, 0.76),
                     tabla=[(0.00, 0.30, 0.64, 0.68, 0.68, 0.60), (0.015, 0.24, 0.70, 0.76, 0.81, 0.70),
                            (0.06, 0.20, 0.78, 0.84, 0.875, 0.78), (0.20, 0.20, 0.88, 0.93, 0.89, 0.80),
                            (0.30, 0.20, 0.92, 0.98, 0.895, 0.76), (0.43, 0.20, 0.95, 1.44, 0.895, 0.64),
                            (0.60, 0.20, 0.97, 1.47, 0.89, 0.64), (0.76, 0.21, 0.99, 1.44, 0.88, 0.63),
                            (0.88, 0.22, 1.00, 1.30, 0.87, 0.68), (0.955, 0.24, 0.98, 1.14, 0.85, 0.74),
                            (0.99, 0.27, 0.93, 1.03, 0.80, 0.70), (1.00, 0.31, 0.86, 0.94, 0.72, 0.64)]),
    "berlina": dict(L=4.70, R=0.36, ruedas=(0.16, 0.80), cabina=(0.30, 0.80), techo=(0.45, 0.65),
                    tabla=[(0.00, 0.30, 0.62, 0.66, 0.68, 0.60), (0.015, 0.24, 0.68, 0.74, 0.81, 0.72),
                           (0.06, 0.20, 0.75, 0.81, 0.885, 0.80), (0.22, 0.20, 0.84, 0.89, 0.905, 0.82),
                           (0.30, 0.20, 0.88, 0.93, 0.91, 0.78), (0.45, 0.20, 0.92, 1.41, 0.91, 0.64),
                           (0.60, 0.20, 0.94, 1.43, 0.905, 0.64), (0.69, 0.20, 0.96, 1.33, 0.90, 0.66),
                           (0.80, 0.21, 0.98, 1.07, 0.885, 0.80), (0.93, 0.23, 0.99, 1.04, 0.87, 0.82),
                           (0.99, 0.26, 0.94, 0.99, 0.81, 0.74), (1.00, 0.31, 0.86, 0.92, 0.72, 0.64)]),
    "suv": dict(L=4.50, R=0.39, ruedas=(0.17, 0.815), cabina=(0.29, 0.885), techo=(0.43, 0.79),
                negro_bajo=0.42,
                tabla=[(0.00, 0.40, 0.76, 0.82, 0.72, 0.64), (0.015, 0.33, 0.82, 0.89, 0.85, 0.76),
                       (0.06, 0.28, 0.92, 0.99, 0.91, 0.84), (0.20, 0.28, 0.99, 1.06, 0.925, 0.84),
                       (0.29, 0.28, 1.03, 1.10, 0.93, 0.82), (0.43, 0.28, 1.06, 1.64, 0.93, 0.72),
                       (0.60, 0.28, 1.08, 1.67, 0.925, 0.72), (0.79, 0.28, 1.10, 1.64, 0.92, 0.72),
                       (0.885, 0.29, 1.11, 1.50, 0.905, 0.75), (0.955, 0.31, 1.08, 1.32, 0.88, 0.78),
                       (0.99, 0.34, 1.02, 1.16, 0.83, 0.74), (1.00, 0.40, 0.94, 1.02, 0.74, 0.66)]),
    "familiar": dict(L=4.75, R=0.36, ruedas=(0.16, 0.81), cabina=(0.29, 0.92), techo=(0.44, 0.86),
                     tabla=[(0.00, 0.30, 0.62, 0.66, 0.68, 0.60), (0.015, 0.24, 0.68, 0.74, 0.81, 0.72),
                            (0.06, 0.20, 0.75, 0.81, 0.885, 0.80), (0.22, 0.20, 0.84, 0.89, 0.905, 0.82),
                            (0.29, 0.20, 0.88, 0.93, 0.91, 0.78), (0.44, 0.20, 0.92, 1.43, 0.91, 0.64),
                            (0.66, 0.20, 0.95, 1.46, 0.905, 0.64), (0.86, 0.21, 0.98, 1.42, 0.89, 0.64),
                            (0.93, 0.22, 0.99, 1.32, 0.875, 0.68), (0.97, 0.24, 0.97, 1.17, 0.85, 0.74),
                            (0.99, 0.27, 0.93, 1.04, 0.81, 0.72), (1.00, 0.31, 0.87, 0.95, 0.72, 0.64)]),
}


def _interp(tabla, col, s):
    """Interpolación Catmull-Rom sobre nudos no uniformes."""
    xs = [r[0] for r in tabla]
    ys = [r[col] for r in tabla]
    if s <= xs[0]:
        return ys[0]
    if s >= xs[-1]:
        return ys[-1]
    i = max(j for j in range(len(xs) - 1) if xs[j] <= s)
    x0, x1 = xs[i], xs[i + 1]
    y0, y1 = ys[i], ys[i + 1]

    def tang(k):
        if k == 0:
            return (ys[1] - ys[0]) / (xs[1] - xs[0])
        if k == len(xs) - 1:
            return (ys[-1] - ys[-2]) / (xs[-1] - xs[-2])
        return (ys[k + 1] - ys[k - 1]) / (xs[k + 1] - xs[k - 1])

    h = x1 - x0
    t = (s - x0) / h
    m0, m1 = tang(i) * h, tang(i + 1) * h
    # limitar tangentes para evitar rebotes
    d = y1 - y0
    if d == 0:
        m0 = m1 = 0
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1


def _smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


class Carroceria:
    """Geometría paramétrica de la carrocería: permite consultar la superficie para pegar faros, etc."""

    def __init__(self, preset):
        self.p = PRESETS[preset]
        self.L = self.p["L"]
        self.t = self.p["tabla"]

    def x(self, s):
        return self.L / 2 - s * self.L

    def sec(self, s):
        z0 = _interp(self.t, 1, s)
        zt = _interp(self.t, 3, s)
        zb = min(_interp(self.t, 2, s), zt - 0.035)
        wb = _interp(self.t, 4, s)
        wr = _interp(self.t, 5, s)
        return z0, zb, zt, wb, wr

    def semiancho(self, s, z):
        z0, zb, zt, wb, wr = self.sec(s)
        if z <= zb:
            # ligera entrada en la parte baja
            k = _smooth((z - z0) / max(0.18, 1e-3))
            hombro = math.exp(-((z - (zb - 0.07)) / 0.05) ** 2) * 0.018
            return wb * (0.93 + 0.07 * k + hombro)
        t = (z - zb) / max(zt - zb, 1e-3)
        return wb * 0.985 + (wr - wb * 0.985) * _smooth(t)

    def punto(self, s, th, n=None):
        z0, zb, zt, wb, wr = self.sec(s)
        c, si = math.cos(th), math.sin(th)
        if n is None:
            n = 5.0 if si < 0 else 4.4
        u = math.copysign(abs(c) ** (2 / n), c)
        v = math.copysign(abs(si) ** (2 / n), si)
        z = z0 + (v + 1) / 2 * (zt - z0)
        y = u * self.semiancho(s, z)
        return Vector((self.x(s), y, z)), u, v

    def x_superficie(self, y, z, delante=True):
        """X de la superficie (morro o cola) a una altura z y lateral y, buscando la sección."""
        rng = [i / 400 for i in range(0, 200)] if delante else [1 - i / 400 for i in range(0, 200)]
        for s in rng:
            z0, zb, zt, wb, wr = self.sec(s)
            if z0 <= z <= zt and self.semiancho(s, z) * self._redondeo(s, z) >= abs(y):
                return self.x(s), s
        return self.x(rng[-1]), rng[-1]

    def _redondeo(self, s, z):
        # la superelipse redondea las esquinas: corrige el semiancho efectivo en altura
        z0, zb, zt, wb, wr = self.sec(s)
        v = 2 * (z - z0) / max(zt - z0, 1e-3) - 1
        v = max(-1.0, min(1.0, v))
        n = 5.0 if v < 0 else 4.4
        return (1 - abs(v) ** n) ** (1 / n) if abs(v) < 1 else 0.0

    def malla(self, ns=64, nc=56):
        verts, caras, info = [], [], []
        ss = [(1 - math.cos(math.pi * i / (ns - 1))) / 2 for i in range(ns)]
        uv = []
        for s in ss:
            fila = []
            for k in range(nc):
                th = -math.pi / 2 + 2 * math.pi * k / nc
                p, u, v = self.punto(s, th)
                verts.append(p)
                fila.append((u, v))
            uv.append(fila)
        for i in range(ns - 1):
            for k in range(nc):
                k2 = (k + 1) % nc
                caras.append((i * nc + k, i * nc + k2, (i + 1) * nc + k2, (i + 1) * nc + k))
                s = (ss[i] + ss[i + 1]) / 2
                u = (uv[i][k][0] + uv[i][k2][0] + uv[i + 1][k][0] + uv[i + 1][k2][0]) / 4
                v = (uv[i][k][1] + uv[i][k2][1] + uv[i + 1][k][1] + uv[i + 1][k2][1]) / 4
                info.append((s, u, v))
        # tapas
        caras.append(tuple(reversed(range(nc))))
        info.append((0.0, 0, 0))
        caras.append(tuple((ns - 1) * nc + k for k in range(nc)))
        info.append((1.0, 0, 0))
        return verts, caras, info


def _material_cara(car, s, u, v):
    """0 pintura, 1 cristal, 2 plástico negro."""
    p = car.p
    if s in (0.0, 1.0):
        return 0
    z0, zb, zt, wb, wr = car.sec(s)
    z = z0 + (v + 1) / 2 * (zt - z0)
    if v < -0.8:
        return 2  # bajos
    if p.get("negro_bajo") and z < p["negro_bajo"]:
        return 2
    ca, cb = p["cabina"]
    ta, tb = p["techo"]
    if ca < s < cb and z > zb + 0.03:
        es_techo = ta + 0.01 < s < tb - 0.01 and v > 0.86
        a_pilar = s < ta + 0.015 and v > 0.5 and 0.5 < abs(u) < 0.95
        c_pilar = s > tb + 0.01 and abs(u) > 0.5 and v > 0.0
        b_pilar = abs(s - (ta + tb) / 2 - 0.01) < 0.012 and abs(u) > 0.9
        if es_techo or a_pilar or c_pilar:
            return 0
        if b_pilar:
            return 2
        return 1
    return 0


def cinta(nombre, car, ys, z_arriba, z_abajo, delante, mat, padre, offset=0.006):
    """Tira (faro / piloto / rejilla) pegada a la superficie del morro o la cola."""
    verts, caras = [], []
    sgn = 1 if delante else -1
    filas = []
    for z in (z_arriba, z_abajo):
        fila = []
        for y in ys:
            x, s = car.x_superficie(y, z, delante)
            fila.append(Vector((x, y, z)))
        filas.append(fila)
    n = len(ys)
    for fila in filas:
        for j, p in enumerate(fila):
            a = fila[max(j - 1, 0)]
            b = fila[min(j + 1, n - 1)]
            t = (b - a)
            nrm = Vector((sgn * abs(t.y), -sgn * t.x * (1 if True else 1), 0))
            # normal en planta: perpendicular a la tangente, hacia fuera
            nrm = Vector((t.y, -t.x, 0)) if delante else Vector((-t.y, t.x, 0))
            if nrm.length < 1e-6:
                nrm = Vector((sgn, 0, 0))
            nrm.normalize()
            if nrm.x * sgn < 0:
                nrm = -nrm
            verts.append(p + nrm * offset)
    for j in range(n - 1):
        caras.append((j, j + 1, n + j + 1, n + j) if delante else (j, n + j, n + j + 1, j + 1))
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(v) for v in verts], [], caras)
    me.update()
    o = _obj(nombre, me, mat, padre)
    m = o.modifiers.new("Grosor", "SOLIDIFY")
    m.thickness = 0.008
    m.offset = 1.0
    suave(o)
    return o


def rueda(nombre, R, padre, loc, lado, mats, radios=5, ancho=0.23):
    """Rueda: neumático (torno), llanta de radios, disco y pinza. lado=+1 izquierda, -1 derecha."""
    piv = vacio(nombre, loc=loc, padre=padre, tam=0.2)
    gir = vacio(nombre + "_giro", padre=piv, tam=0.2)  # este gira
    cont = vacio(nombre + "_lado", padre=gir, tam=0.1)
    if lado < 0:
        cont.rotation_euler = (0, 0, math.pi)
    rl = R * 0.68  # radio de llanta
    w = ancho / 2
    perfil_n = [(rl, -w * 0.88), (rl + 0.02, -w), (R - 0.03, -w * 1.02), (R - 0.008, -w * 0.82),
                (R, -w * 0.45), (R, w * 0.45), (R - 0.008, w * 0.82), (R - 0.03, w * 1.02),
                (rl + 0.02, w), (rl, w * 0.88)]
    neu = torno(nombre + "_neumatico", perfil_n, seg=72, mat=mats["goma"], padre=cont, cerrado=True)
    # llanta: aro y cara con cuenco
    perfil_ll = [(rl * 0.98, -w * 0.8), (rl, w * 0.85), (rl * 0.93, w * 0.92), (rl * 0.86, w * 0.70),
                 (rl * 0.86, -w * 0.6)]
    torno(nombre + "_aro", perfil_ll, seg=64, mat=mats["llanta"], padre=cont, cerrado=True)
    buje = cilindro(nombre + "_buje", rl * 0.24, 0.05, loc=(0, w * 0.62, 0), mat=mats["llanta"], eje="Y",
                    seg=32, padre=cont)
    tapa = cilindro(nombre + "_tapa", rl * 0.12, 0.012, loc=(0, w * 0.66, 0), mat=mats["negro"], eje="Y",
                    seg=24, padre=cont)
    for i in range(radios):
        a = 2 * math.pi * i / radios
        for d in (-1, 1):
            r = caja(f"{nombre}_radio{i}{d}", (rl * 0.68, 0.035, 0.028), mat=mats["llanta"], bisel=0.006,
                     padre=cont, seg=2)
            rr = rl * 0.53
            ang = a + d * 0.11
            r.location = (rr * math.cos(ang), w * 0.62, rr * math.sin(ang))
            r.rotation_euler = (0, -ang, 0)
            r.rotation_euler[1] = -ang
    disco = cilindro(nombre + "_disco", rl * 0.80, 0.025, loc=(0, -w * 0.05, 0), mat=mats["disco"], eje="Y",
                     seg=48, padre=piv)
    if lado < 0:
        disco.location.y *= -1
    pinza = caja(nombre + "_pinza", (0.09, 0.06, 0.16), mat=mats["pinza"], bisel=0.015, padre=piv)
    pinza.location = (-rl * 0.62, lado * w * 0.25, rl * 0.25)
    pinza.rotation_euler = (0, -0.5, 0)
    return piv, gir


def coche(nombre="Coche", preset="compacto", color=(0.6, 0.02, 0.02), loc=(0, 0, 0), rot_z=0.0,
          mats_extra=None, faros_fuerza=25.0, focos=True, metal=0.55):
    """Construye un coche genérico. Devuelve un dict con la raíz y piezas animables."""
    car = Carroceria(preset)
    p = car.p
    raiz = vacio(nombre, loc=loc)
    raiz.rotation_euler = (0, 0, rot_z)
    fa, ra = p["ruedas"]
    xf, xr = car.x(fa), car.x(ra)
    pintura = mat_pintura(f"{nombre}_pintura", color, metal=metal,
                          juntas=[xf - 0.55, (xf + xr) / 2 - 0.12, xr + 0.55] if preset != "compacto"
                          else [xf - 0.55, xr + 0.62],
                          junta_zmax=_interp(p["tabla"], 2, 0.5) - 0.04)
    cristal = mat_cristal_oscuro(f"{nombre}_cristal")
    negro = mat_simple(f"{nombre}_negro", (0.012, 0.012, 0.013), rough=0.45)
    negro_brillo = mat_simple(f"{nombre}_negrobrillo", (0.006, 0.006, 0.007), rough=0.12, coat=1.0)
    goma = mat_simple(f"{nombre}_goma", (0.018, 0.018, 0.019), rough=0.78)
    llanta = mat_simple(f"{nombre}_llanta", (0.62, 0.63, 0.65), rough=0.22, metal=1.0)
    disco = mat_simple(f"{nombre}_disco", (0.35, 0.35, 0.36), rough=0.35, metal=1.0)
    pinza = mat_simple(f"{nombre}_pinza", (0.9, 0.45, 0.05), rough=0.35, coat=0.6)
    faro = mat_emision(f"{nombre}_faro", (0.85, 0.92, 1.0), faros_fuerza)
    piloto = mat_emision(f"{nombre}_piloto", (1.0, 0.02, 0.01), faros_fuerza * 0.5)
    mats = dict(pintura=pintura, cristal=cristal, negro=negro, goma=goma, llanta=llanta, disco=disco,
                pinza=pinza, faro=faro, piloto=piloto, negro_brillo=negro_brillo)

    # --- carrocería
    verts, caras, info = car.malla()
    me = bpy.data.meshes.new(nombre + "_carroceria")
    me.from_pydata([tuple(v) for v in verts], [], caras)
    me.update()
    base = _obj(nombre + "_base", me, [pintura, cristal, negro])
    for poly, (s, u, v) in zip(me.polygons, info):
        poly.material_index = _material_cara(car, s, u, v)
        poly.use_smooth = True
    sub = base.modifiers.new("Sub", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    # arcos de rueda: cilindros cortos a cada lado, el material del corte (negro) se transfiere
    cortadores = []
    arco = mat_simple(f"{nombre}_paso", (0.01, 0.01, 0.01), rough=0.9)
    base.data.materials.append(arco)
    for xw in (xf, xr):
        for sy in (1, -1):
            c = cilindro(f"{nombre}_corte", p["R"] + 0.045, 0.75, loc=(xw, sy * 0.975, p["R"]), mat=arco,
                         eje="Y", seg=64)
            cortadores.append(c)
            b = base.modifiers.new("Arco", "BOOLEAN")
            b.operation = "DIFFERENCE"
            b.solver = "EXACT"
            b.object = c
            try:
                b.material_mode = "TRANSFER"
            except Exception:
                pass
    dg = bpy.context.evaluated_depsgraph_get()
    me2 = bpy.data.meshes.new_from_object(base.evaluated_get(dg))
    cuerpo = _obj(nombre + "_carroceria", me2, None, raiz)
    for c in cortadores:
        bpy.data.objects.remove(c)
    bpy.data.objects.remove(base)
    for poly in cuerpo.data.polygons:
        poly.use_smooth = True
    # liner de los pasos de rueda (para que no se vea hueco)
    for xw in (xf, xr):
        for sy in (1, -1):
            torno(f"{nombre}_liner", [(p["R"] + 0.04, -0.17), (p["R"] + 0.04, 0.17)], seg=40, mat=negro,
                  padre=raiz, cerrado=False, arco=(-0.25, math.pi + 0.25)).location = (xw, sy * (0.975 - 0.21),
                                                                                         p["R"])

    # --- ruedas
    giros = []
    track = _interp(p["tabla"], 4, fa) - 0.15
    for xw in (xf, xr):
        for sy in (1, -1):
            piv, gir = rueda(f"{nombre}_rueda", p["R"], raiz, (xw, sy * track, p["R"]), sy, mats)
            giros.append(gir)

    # --- faros, piloto, rejilla
    zb0 = car.sec(0.02)[1]
    faros = []
    for sy in (1, -1):
        ys = [sy * (0.30 + 0.42 * i / 14) for i in range(15)]
        faros.append(cinta(f"{nombre}_faro", car, ys, zb0 - 0.035, zb0 - 0.085, True, faro, raiz))
    z0f = car.sec(0.03)[0]
    ys = [-0.52 + 1.04 * i / 24 for i in range(25)]
    cinta(f"{nombre}_rejilla", car, ys, z0f + 0.26, z0f + 0.10, True, negro_brillo, raiz, offset=0.004)
    zbr = car.sec(0.97)[1]
    ys = [-0.74 + 1.48 * i / 40 for i in range(41)]
    pil = cinta(f"{nombre}_piloto", car, ys, zbr - 0.02, zbr - 0.055, False, piloto, raiz)
    focos_obj = []
    if focos:
        for sy in (1, -1):
            x, _ = car.x_superficie(sy * 0.5, zb0 - 0.06, True)
            f = luz(f"{nombre}_foco", "SPOT", (x + 0.05, sy * 0.5, zb0 - 0.06), 0.0, (0.88, 0.93, 1.0),
                    rot=(0, math.radians(92), 0), tam=0.04, spot=(55, 0.45), padre=raiz)
            focos_obj.append(f)
    # retrovisores
    sA = p["cabina"][0] + 0.085
    z0, zb, zt, wb, wr = car.sec(sA)
    wz = car.semiancho(sA, zb + 0.06)
    for sy in (1, -1):
        rv = caja(f"{nombre}_retro", (0.15, 0.13, 0.10), loc=(car.x(sA), sy * (wz + 0.09), zb + 0.08),
                  mat=pintura, bisel=0.035, padre=raiz, seg=3)
        rv.rotation_euler = (0, 0, -sy * 0.15)
        caja(f"{nombre}_retro_pie", (0.06, 0.12, 0.03), loc=(car.x(sA) + 0.01, sy * (wz + 0.02), zb + 0.06),
             mat=negro, padre=raiz)
    # tiradores (pequeños, negros)
    zt_tir = _interp(p["tabla"], 2, 0.5) - 0.10
    for xs in ([xf - 0.85, (xf + xr) / 2 - 0.45] if preset != "compacto" else [xf - 1.05]):
        for sy in (1, -1):
            s_ = (p["L"] / 2 - xs) / p["L"]
            w_ = car.semiancho(s_, zt_tir)
            caja(f"{nombre}_tirador", (0.16, 0.02, 0.025), loc=(xs, sy * (w_ + 0.003), zt_tir), mat=negro,
                 bisel=0.008, padre=raiz, seg=2)
    return dict(raiz=raiz, cuerpo=cuerpo, giros=giros, mats=mats, R=p["R"], focos=focos_obj, car=car,
                xf=xf, xr=xr)


def ruedas_conducidas(info):
    """Driver: giro de ruedas = desplazamiento X local de la raíz / radio."""
    raiz = info["raiz"]
    for g in info["giros"]:
        fc = g.driver_add("rotation_euler", 1)
        d = fc.driver
        d.type = "SCRIPTED"
        v = d.variables.new()
        v.name = "x"
        v.type = "TRANSFORMS"
        v.targets[0].id = raiz
        v.targets[0].transform_type = "LOC_X"
        v.targets[0].transform_space = "WORLD_SPACE"
        d.expression = f"x/{info['R']:.4f}"


def cono(nombre, loc, mat_naranja, mat_blanco):
    """Cono de señalización (no hay en Poly Haven): torno + base cuadrada."""
    base = caja(nombre + "_base", (0.36, 0.36, 0.03), loc=(loc[0], loc[1], loc[2] + 0.015), mat=mat_naranja,
                bisel=0.02)
    c = torno(nombre, [(0.15, 0.0), (0.03, 0.62), (0.0, 0.62)], seg=40, mat=mat_naranja, cerrado=False)
    c.rotation_euler = (-math.pi / 2, 0, 0)
    c.location = (loc[0], loc[1], loc[2] + 0.03)
    b = torno(nombre + "_banda", [(0.1, 0.24), (0.074, 0.36)], seg=40, mat=mat_blanco, cerrado=False)
    b.rotation_euler = (-math.pi / 2, 0, 0)
    b.location = (loc[0], loc[1], loc[2] + 0.032)
    b.scale = (1.02, 1.02, 1.02)
    return c


def proyectar(obj_o_punto, cam):
    """Coordenadas normalizadas (0..1, origen arriba-izquierda) de un punto en la imagen."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    co = obj_o_punto.matrix_world.translation if hasattr(obj_o_punto, "matrix_world") else Vector(obj_o_punto)
    v = world_to_camera_view(sc, cam, co)
    return round(v.x, 4), round(1 - v.y, 4), round(v.z, 3)
