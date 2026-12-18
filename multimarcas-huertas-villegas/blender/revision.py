"""revision.py · "Revisado de verdad": el coche sube al elevador del taller, se convierte en holograma con
rayos X (motor, frenos, neumáticos, batería, electrónica), cada punto se marca como revisado y al final
vuelve a ser de chapa, limpio y brillante.

Además de los fotogramas escribe <out>/puntos.json con la posición en pantalla (0..1) de cada punto
revisado en cada fotograma, para que la web coloque las etiquetas HTML encima del render.

Uso (desde concesionario/):
  ../bl/bin/python blender/revision.py --out blender/render/revision --w 1280 --h 720 --samples 24 --frames 160
  ../bl/bin/python blender/revision.py --out /tmp/prueba --w 640 --h 360 --samples 12 --only 20,60,95,150
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import escena3d as E  # noqa: E402

A = E.argumentos(out=os.path.join(E.AQUI, "render", "revision"))
F = A.frames
k = lambda f: max(1, round(f * F / 160))

E.limpiar()
sc = E.render_setup(A.w, A.h, A.samples, F, A.out)
E.mundo_hdri("garage_2k.hdr", 0.35, rot_z=math.radians(60), fondo_hdri=0.08)
AMBAR = (0.89, 0.06, 0.07)  # rojo de la marca (Multimarcas Huertas Villegas)
CIAN = (0.1, 0.85, 1.0)

# ---------------------------------------------------------------- taller
suelo = E.mat_pbr("SueloTaller", "concrete_floor_02", escala=0.3, rough_mult=0.45, tinte=(0.55, 0.55, 0.57))
E.plano("Suelo", (40, 40), mat=suelo)
pared = E.mat_simple("Pared", (0.06, 0.062, 0.068), rough=0.8)
E.caja("ParedFondo", (30, 0.3, 8), loc=(0, 6.5, 4), mat=pared)
E.caja("ParedIzq", (0.3, 20, 8), loc=(-9, 0, 4), mat=pared)
franja = E.mat_emision("FranjaAmbar", AMBAR, 3.0)
E.caja("Franja", (30, 0.02, 0.05), loc=(0, 6.34, 1.2), mat=franja)
# líneas amarillas de seguridad alrededor del elevador
amarillo = E.mat_simple("Seguridad", (0.85, 0.55, 0.05), rough=0.5)
for sy in (1, -1):
    E.plano(f"LineaSeg{sy}", (6.6, 0.08), loc=(0, sy * 2.1, 0.004), mat=amarillo)
for sx in (1, -1):
    E.plano(f"LineaSegX{sx}", (0.08, 4.2), loc=(sx * 3.3, 0, 0.004), mat=amarillo)

# elevador de cuatro columnas con dos rampas
gris = E.mat_simple("Elevador", (0.08, 0.085, 0.09), rough=0.35, metal=0.8)
plataforma = E.vacio("Plataforma")
for sx in (1, -1):
    for sy in (1, -1):
        E.caja(f"Columna{sx}{sy}", (0.22, 0.22, 2.3), loc=(sx * 2.85, sy * 1.45, 1.15), mat=gris, bisel=0.01)
        E.caja(f"Banda{sx}{sy}", (0.23, 0.23, 0.05), loc=(sx * 2.85, sy * 1.45, 2.0), mat=amarillo)
        E.caja(f"Tapa{sx}{sy}", (0.26, 0.26, 0.04), loc=(sx * 2.85, sy * 1.45, 2.32), mat=gris)
    E.caja(f"Travesano{sx}", (0.3, 3.2, 0.18), loc=(sx * 2.85, 0, -0.09), mat=gris, padre=plataforma)
for sy in (1, -1):
    E.caja(f"Rampa{sy}", (5.4, 0.55, 0.1), loc=(0, sy * 0.78, -0.05), mat=gris, bisel=0.01, padre=plataforma)

# luces del taller
tiras = []
for i, y in enumerate((-2.5, 0.0, 2.5)):
    E.caja(f"Pantalla{i}", (5.0, 0.18, 0.05), loc=(0, y, 5.2), mat=E.mat_emision(f"Led{i}", (0.95, 0.97, 1.0), 8))
    tiras.append(E.luz(f"LuzTaller{i}", "AREA", (0, y, 5.1), 700, (0.95, 0.97, 1.0), tam=5.0, tam_y=0.4))
clave_luz = E.luz("Clave", "AREA", (4.5, -5.0, 4.0), 900, (1.0, 0.95, 0.9),
                  rot=(math.radians(55), 0, math.radians(40)), tam=4)
recorte = E.luz("Recorte", "AREA", (-5.0, 3.0, 3.5), 700, (0.6, 0.85, 1.0),
                rot=(math.radians(-60), 0, math.radians(-120)), tam=3)

# modelos CC0 de Poly Haven
E.modelo_ph("tool_cart", loc=(-4.6, 3.0, 0), rot_z=math.radians(20))
E.modelo_ph("metal_tool_chest", loc=(-3.2, 5.6, 0), rot_z=math.radians(0))
E.modelo_ph("tire_pump", loc=(4.2, 3.4, 0), rot_z=math.radians(-30))
E.modelo_ph("metal_jerrycan", loc=(-5.2, 1.0, 0), rot_z=math.radians(70))
E.modelo_ph("combination_wrench", loc=(3.7, -2.6, 0.005), rot_z=math.radians(30))
for i, x in enumerate((-2.6, 2.6)):
    E.modelo_ph("hanging_industrial_lamp", loc=(x, 4.0, 5.6))
# conos (modelados: Poly Haven no tiene)
naranja = E.mat_simple("Cono", (0.9, 0.2, 0.02), rough=0.55)
blanco = E.mat_simple("ConoBlanco", (0.85, 0.85, 0.85), rough=0.4)
for i, (x, y) in enumerate(((4.3, -2.3), (4.9, -1.6), (-4.4, -2.4))):
    E.cono(f"Cono{i}", (x, y, 0), naranja, blanco)
# gato hidráulico de carretilla (modelado)
rojo = E.mat_simple("Gato", (0.55, 0.04, 0.03), rough=0.35, metal=0.4)
gato = E.vacio("Gato", (4.0, 1.2, 0))
gato.rotation_euler = (0, 0, math.radians(-110))
E.caja("GatoChasis", (0.9, 0.36, 0.14), loc=(0, 0, 0.12), mat=rojo, bisel=0.02, padre=gato)
E.caja("GatoBrazo", (0.6, 0.12, 0.08), loc=(0.15, 0, 0.24), mat=rojo, bisel=0.015, padre=gato).rotation_euler = (0, -0.3, 0)
E.cilindro("GatoPlato", 0.08, 0.03, loc=(0.45, 0, 0.34), mat=gris, padre=gato)
E.cilindro("GatoMango", 0.022, 1.1, loc=(-0.75, 0, 0.45), mat=gris, padre=gato).rotation_euler = (0, math.radians(-55), 0)
for sx, sy in ((0.35, 0.2), (0.35, -0.2), (-0.35, 0.2), (-0.35, -0.2)):
    E.cilindro("GatoRueda", 0.05, 0.04, loc=(sx, sy, 0.05), mat=gris, eje="Y", padre=gato, seg=16)

# pantalla de diagnóstico con textura animada (secuencia de imágenes 1:1 con el render)
diag_dir = os.path.join(E.AQUI, "render", "diag")
src_dir = os.path.join(diag_dir, "src")
seq_dir = os.path.join(diag_dir, "seq")
os.makedirs(src_dir, exist_ok=True)
os.makedirs(seq_dir, exist_ok=True)


def generar_diagnostico():
    """Genera 31 imágenes (0..150 puntos de 5 en 5) con numpy y las escribe con bpy."""
    W_, H_ = 512, 288
    for i in range(31):
        ruta = os.path.join(src_dir, f"d{i:02d}.png")
        if os.path.exists(ruta):
            continue
        img = bpy.data.images.new(f"diag{i}", W_, H_)
        px = [0.0] * (W_ * H_ * 4)
        prog = i / 30
        for y in range(H_):
            for x in range(W_):
                o = (y * W_ + x) * 4
                r, g, b = 0.01, 0.015, 0.025
                # barra de progreso
                if 40 <= y <= 60 and 32 <= x <= 480:
                    if x <= 32 + 448 * prog:
                        r, g, b = 0.05, 0.75, 0.95
                    else:
                        r, g, b = 0.05, 0.08, 0.1
                # filas de checks (5 sistemas)
                for j in range(5):
                    y0 = 220 - j * 30
                    if y0 <= y <= y0 + 14 and 32 <= x <= 300:
                        hecho = prog >= (j + 1) / 5
                        if x <= 46:
                            r, g, b = (0.15, 0.9, 0.35) if hecho else (0.12, 0.15, 0.18)
                        elif 60 <= x <= 60 + 200 * min(1, max(0, prog * 5 - j)):
                            r, g, b = (0.6, 0.7, 0.75)
                # gráfica tipo osciloscopio
                if 330 <= x <= 480 and 100 <= y <= 240:
                    yy = 170 + 40 * math.sin(x * 0.09 + i * 0.7) * math.sin(x * 0.013)
                    if abs(y - yy) < 2:
                        r, g, b = 0.95, 0.55, 0.08
                px[o:o + 4] = (r, g, b, 1.0)
        img.pixels = px
        img.filepath_raw = ruta
        img.file_format = "PNG"
        img.save()
        bpy.data.images.remove(img)


generar_diagnostico()
# un enlace por fotograma de render (001.png, 002.png…) que apunta a la imagen que toca
for f in range(1, F + 1):
    paso = max(0, min(30, round((f - k(60)) / (k(126) - k(60)) * 30)))
    dst = os.path.join(seq_dir, f"{f:03d}.png")
    if os.path.lexists(dst):
        os.remove(dst)
    os.symlink(os.path.join("..", "src", f"d{paso:02d}.png"), dst)
pm, pnt, pout = E._nuevo_mat("PantallaDiag")
tex = pnt.nodes.new("ShaderNodeTexImage")
tcg = pnt.nodes.new("ShaderNodeTexCoord")
pnt.links.new(tcg.outputs["Generated"], tex.inputs[0])
img = bpy.data.images.load(os.path.join(seq_dir, "001.png"))
img.source = "SEQUENCE"
tex.image = img
tex.image_user.frame_duration = F
tex.image_user.frame_start = 1
tex.image_user.frame_offset = 0
tex.image_user.use_auto_refresh = True
em = pnt.nodes.new("ShaderNodeEmission")
em.inputs["Strength"].default_value = 2.5
pnt.links.new(tex.outputs[0], em.inputs[0])
pnt.links.new(em.outputs[0], pout.inputs[0])
monitor = E.caja("Monitor", (1.9, 0.08, 1.12), loc=(-1.6, 6.3, 2.6), mat=gris, bisel=0.02)
scr = E.plano("Pantalla", (1.78, 1.0), loc=(-1.6, 6.255, 2.6), mat=pm, rot=(math.radians(90), 0, 0))
# UV por defecto del plano: ya mapea 0..1; el plano mira a -Y
E.texto("RotuloTaller", "TALLER · REVISIÓN 150 PUNTOS", tam=0.32, loc=(2.4, 6.33, 3.6),
        rot=(math.radians(90), 0, 0), mat=E.mat_emision("RotuloT", AMBAR, 5.0))

# ---------------------------------------------------------------- coche
coche = E.coche("Rev", "berlina", (0.78, 0.78, 0.76), loc=(0, 0, 0), metal=0.35, faros_fuerza=20.0)
for f_ in coche["focos"]:
    f_.data.energy = 120
raiz = coche["raiz"]
raiz.parent = plataforma
H_LIFT = 1.15
E.clave(plataforma, "location", 1, 0.0, 2)
E.clave(plataforma, "location", k(8), 0.0, 2)
E.clave(plataforma, "location", k(34), H_LIFT, 2)
E.suavizar(plataforma)

# piezas internas (solo existen como holograma)
internas = bpy.data.materials.new("tmp")
bpy.data.materials.remove(internas)


def pieza_mat(nombre, color=CIAN):
    m = E.mat_simple(nombre, (0.2, 0.2, 0.2), rough=0.5)
    gn = E.holo_envolver(m, interno=True, color=color)
    return m, gn


xf, xr = coche["xf"], coche["xr"]
R = coche["R"]
m_motor, g_motor = pieza_mat("Int_Motor")
motor = E.vacio("Motor", (xf - 0.05, 0, R + 0.25), padre=raiz)
E.caja("Bloque", (0.55, 0.62, 0.42), loc=(0, 0, 0), mat=m_motor, bisel=0.03, padre=motor)
for i in range(4):
    E.cilindro(f"Cil{i}", 0.06, 0.18, loc=(0, -0.22 + i * 0.147, 0.28), mat=m_motor, padre=motor, seg=20)
E.caja("Culata", (0.4, 0.66, 0.12), loc=(0, 0, 0.27), mat=m_motor, bisel=0.02, padre=motor)
E.caja("Caja", (0.5, 0.3, 0.3), loc=(-0.45, 0.1, -0.08), mat=m_motor, bisel=0.04, padre=motor)
E.cilindro("Radiador", 0.02, 0.6, loc=(0.42, 0, 0.02), mat=m_motor, eje="Y", padre=motor)
E.caja("RadiadorPanel", (0.05, 0.85, 0.45), loc=(0.48, 0, 0.0), mat=m_motor, padre=motor)
m_bat, g_bat = pieza_mat("Int_Bateria")
bateria = E.caja("Bateria", (0.26, 0.18, 0.2), loc=(xf - 0.25, 0.55, R + 0.33), mat=m_bat, bisel=0.01,
                 padre=raiz)
for sy in (-0.05, 0.05):
    E.cilindro("Borne", 0.018, 0.04, loc=(0.06, sy, 0.12), mat=m_bat, padre=bateria, seg=12)
m_ele, g_ele = pieza_mat("Int_Electronica")
ecu = E.caja("Centralita", (0.24, 0.32, 0.06), loc=(xf - 0.95, -0.2, R + 0.45), mat=m_ele, bisel=0.01,
             padre=raiz)
for i, (y, z) in enumerate(((0.35, 0.40), (-0.35, 0.40), (0.0, 0.30))):
    c = E.cilindro(f"Cable{i}", 0.012, 2.8, loc=((xf + xr) / 2 + 0.1, y, R + z - 0.1), mat=m_ele, eje="X",
                   padre=raiz, seg=8)
E.caja("Cuadro", (0.25, 1.2, 0.18), loc=(xf - 1.05, 0, R + 0.62), mat=m_ele, bisel=0.02, padre=raiz)
m_esc, g_esc = pieza_mat("Int_Escape")
E.cilindro("Escape", 0.04, 3.2, loc=((xf + xr) / 2 - 0.4, -0.25, 0.22), mat=m_esc, eje="X", padre=raiz, seg=12)
E.caja("Silencioso", (0.5, 0.28, 0.18), loc=(xr - 0.45, -0.25, 0.24), mat=m_esc, bisel=0.05, padre=raiz)
# muelles de suspensión (hélices)
m_sus, g_sus = pieza_mat("Int_Suspension")
for xw in (xf, xr):
    for sy in (1, -1):
        verts = []
        for t in range(0, 120):
            a = t / 120 * 7 * 2 * math.pi
            verts.append((0.07 * math.cos(a), 0.07 * math.sin(a), t / 120 * 0.32))
        me = bpy.data.meshes.new("Muelle")
        me.from_pydata(verts, [(i, i + 1) for i in range(len(verts) - 1)], [])
        o = E._obj("Muelle", me, m_sus, raiz)
        o.location = (xw, sy * 0.52, R + 0.08)
        sk = o.modifiers.new("Hilo", "SKIN")
        for v in o.data.skin_vertices[0].data:
            v.radius = (0.012, 0.012)
internos = [o for o in bpy.data.objects if any(ms.material and ms.material.name.startswith("Int_")
                                               for ms in getattr(o, "material_slots", []))]
for o in internos:
    E.ocultar_hasta(o, k(30), k(150))

# todo el coche dentro del grupo de holograma
nodos_coche = {}
for m in bpy.data.materials:
    if m.name.startswith("Rev_"):
        nodos_coche[m.name] = E.holo_envolver(m, interno=False)

# ---------------------------------------------------------------- cortes animados (Z del mundo)
g = E.grupo_holo()
vh = g.nodes["corte_holo"].outputs[0]
vc = g.nodes["corte_chapa"].outputs[0]
Z0, Z1 = H_LIFT - 0.15, H_LIFT + 1.65
for fr, v in ((1, -3.0), (k(34), -3.0), (k(35), Z0), (k(58), Z1)):
    vh.default_value = v
    vh.keyframe_insert("default_value", frame=fr)
for fr, v in ((1, -3.5), (k(126), -3.5), (k(127), Z0 - 0.05), (k(150), Z1)):
    vc.default_value = v
    vc.keyframe_insert("default_value", frame=fr)
for fc in E._fcurves(g.animation_data.action):
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"
        if kp.co[1] < -2:
            kp.interpolation = "CONSTANT"
# luces del taller bajan durante el holograma
for l in tiras + [clave_luz]:
    e0 = l.data.energy
    for fr, fac in ((k(34), 1.0), (k(52), 0.25), (k(128), 0.25), (k(148), 1.0)):
        l.data.energy = e0 * fac
        l.data.keyframe_insert("energy", frame=fr)

# realce (verde) de cada sistema al revisarlo
def realce(nodos, f0, f1):
    for n in nodos:
        s = n.inputs["Realce"]
        for fr, v in ((f0 - 2, 0.0), (f0 + 3, 1.0), (f1 - 3, 1.0), (f1 + 2, 0.15)):
            s.default_value = v
            s.keyframe_insert("default_value", frame=fr)


gn = lambda *nombres: [nodos_coche[f"Rev_{x}"] for x in nombres]
PUNTOS = [
    ("motor", "Motor y transmisión", [g_motor], motor, k(62), k(75)),
    ("frenos", "Frenos", gn("disco", "pinza"), None, k(75), k(88)),
    ("neumaticos", "Neumáticos", gn("goma"), None, k(88), k(100)),
    ("bateria", "Batería y carga", [g_bat], bateria, k(100), k(112)),
    ("electronica", "Electrónica y diagnosis", [g_ele, g_sus, g_esc], ecu, k(112), k(124)),
]
# anclas para las etiquetas
ancla_freno = E.vacio("AnclaFreno", (xf - 0.15, -0.95, R + 0.05), padre=raiz)
ancla_rueda = E.vacio("AnclaRueda", (xr, -1.0, R + 0.28), padre=raiz)
anclas = {"motor": motor, "frenos": ancla_freno, "neumaticos": ancla_rueda, "bateria": bateria,
          "electronica": ecu}
for clave_, titulo, nodos, _, f0, f1 in PUNTOS:
    realce(nodos, f0, f1)

# ---------------------------------------------------------------- cámara
objetivo = E.vacio("Objetivo", (0, 0, 1.0))
cam = E.camara("Camara", (7.5, -6.5, 2.4), objetivo, lente=32, fstop=11.0)
claves_cam = [
    (1, (7.8, -6.8, 2.2), (0.0, 0.0, 1.0), 32, 11.0),
    (k(34), (6.6, -5.8, 2.6), (0.2, 0.0, 1.8), 34, 8.0),
    (k(60), (5.6, -5.0, 2.9), (0.6, 0.0, 1.8), 35, 5.6),
    (k(75), (2.6, -5.2, 3.3), (1.2, 0.0, 1.6), 36, 2.4),
    (k(90), (1.6, -6.4, 2.1), (0.4, -0.3, 1.6), 34, 2.4),
    (k(105), (-2.2, -6.0, 2.6), (0.2, 0.0, 1.8), 34, 2.8),
    (k(124), (-3.8, -4.4, 2.7), (-0.2, 0.0, 1.8), 34, 4.0),
    (k(140), (4.0, -6.8, 2.5), (0.2, 0.0, 1.8), 30, 8.0),
    (k(160), (6.4, -5.6, 2.0), (0.3, 0.0, 1.7), 34, 11.0),
]
for f_, pos, obj, lente, fst in claves_cam:
    E.clave(cam, "location", f_, pos)
    E.clave(objetivo, "location", f_, obj)
    cam.data.lens = lente
    cam.data.keyframe_insert("lens", frame=f_)
    cam.data.dof.aperture_fstop = fst
    cam.data.dof.keyframe_insert("aperture_fstop", frame=f_)
E.suavizar(cam)
E.suavizar(objetivo)
cam.data.dof.focus_object = objetivo

# ---------------------------------------------------------------- posiciones de las etiquetas
datos = {"frames": F, "puntos": []}
for clave_, titulo, nodos, _, f0, f1 in PUNTOS:
    pos = []
    for f_ in range(1, F + 1):
        sc.frame_set(f_)
        pos.append(E.proyectar(anclas[clave_], cam)[:2])
    datos["puntos"].append({"id": clave_, "titulo": titulo, "desde": f0, "check": f1 - 3,
                            "hasta": k(128), "pos": pos})
os.makedirs(A.out, exist_ok=True)
with open(os.path.join(A.out, "puntos.json"), "w") as fh:
    json.dump(datos, fh, separators=(",", ":"))

E.renderizar(A)
