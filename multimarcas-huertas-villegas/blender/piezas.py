"""piezas.py · Imágenes de la sección "Revisado de verdad": cada pieza que se revisa (motor, frenos,
neumático, batería, documentación); el último paso de la web usa una foto real del stock. Fondo transparente, sombra suave y luces
rojas de contorno; todo modelado por código, sin marcas ni logotipos reales.

Uso (desde concesionario/):
  ../bl/bin/python blender/piezas.py --out blender/render/piezas --w 1280 --h 800 --samples 96
  ../bl/bin/python blender/piezas.py --out /tmp/prueba --w 640 --h 400 --samples 16 --solo bateria,motor
Cada pieza sale como una secuencia corta (--frames, 27 por defecto) con la cámara orbitando y acercándose;
la web la recorre con el scroll. Después:  bash blender/convertir_piezas.sh   (PNG → WebP con transparencia en img/revision/)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import escena3d as E  # noqa: E402
from mathutils import Vector  # noqa: E402

ROJO = (0.89, 0.06, 0.07)
PI = math.pi


# ---------------------------------------------------------------------------------------- escenario
def apuntar(o, objetivo):
    t = o.constraints.new("TRACK_TO")
    t.target = objetivo
    t.track_axis = "TRACK_NEGATIVE_Z"
    t.up_axis = "UP_Y"


def escenario(A, nombre, camara, objetivo, lente=50, tam_suelo=6.0, escala=1.0):
    """Limpia la escena y monta estudio: suelo que solo recoge sombra, luz principal, relleno y dos contraluces
    rojos. 'escala' multiplica distancias y potencias para objetos grandes (el coche)."""
    E.limpiar()
    sc = E.render_setup(A.w, A.h, A.samples, 1, A.out)
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    sc.cycles.use_denoising = True
    E.mundo_hdri("studio_small_09_2k.hdr", 0.55, rot_z=math.radians(200))
    suelo = E.plano("Suelo", (tam_suelo, tam_suelo), mat=E.mat_simple("Suelo", (0.05, 0.05, 0.055), rough=0.5))
    suelo.is_shadow_catcher = True
    meta = bpy.data.objects.new("Meta", None)
    sc.collection.objects.link(meta)
    meta.location = objetivo
    s = escala
    k = E.luz("Principal", "AREA", (-1.6 * s, -2.2 * s, 2.4 * s), 260 * s * s, (1.0, 0.97, 0.92), tam=1.8 * s)
    apuntar(k, meta)
    r = E.luz("Relleno", "AREA", (2.4 * s, -1.6 * s, 1.0 * s), 70 * s * s, (0.85, 0.9, 1.0), tam=2.2 * s)
    apuntar(r, meta)
    b = E.luz("Borde", "AREA", (0.2 * s, 2.6 * s, 1.8 * s), 160 * s * s, (0.9, 0.95, 1.0), tam=1.6 * s)
    apuntar(b, meta)
    for nom, loc in (("ContraD", (1.9 * s, 2.0 * s, 1.1 * s)), ("ContraI", (-2.3 * s, 1.6 * s, 0.9 * s))):
        c = E.luz(nom, "AREA", loc, 170 * s * s, ROJO, tam=1.0 * s, tam_y=2.4 * s)
        apuntar(c, meta)
    E.camara("Cam", camara, meta, lente=lente, fstop=22)
    return sc


def materiales():
    M = {}
    M["alu"] = E.mat_simple("Alu", (0.62, 0.63, 0.66), rough=0.32, metal=1.0)
    M["acero"] = E.mat_simple("Acero", (0.30, 0.30, 0.32), rough=0.38, metal=1.0)
    M["hierro"] = E.mat_simple("Hierro", (0.12, 0.115, 0.12), rough=0.5, metal=0.9)
    M["escape"] = E.mat_simple("Escape", (0.30, 0.21, 0.16), rough=0.45, metal=1.0)
    M["negro"] = E.mat_simple("Negro", (0.012, 0.012, 0.014), rough=0.42)
    M["plastico"] = E.mat_simple("Plastico", (0.045, 0.047, 0.052), rough=0.38, spec=0.6)
    M["goma"] = E.mat_simple("Goma", (0.016, 0.016, 0.017), rough=0.8)
    M["rojo"] = E.mat_simple("RojoPintura", ROJO, rough=0.25, coat=1.0)
    M["rojo_mate"] = E.mat_simple("RojoMate", (0.55, 0.03, 0.04), rough=0.55)
    M["plomo"] = E.mat_simple("Plomo", (0.5, 0.52, 0.55), rough=0.22, metal=1.0)
    M["amarillo"] = E.mat_simple("Amarillo", (0.95, 0.68, 0.04), rough=0.35, coat=0.4)
    M["papel"] = E.mat_simple("Papel", (0.5, 0.5, 0.48), rough=0.85)
    M["verde"] = E.mat_simple("Verde", (0.04, 0.55, 0.22), rough=0.4, coat=0.5)
    M["azul"] = E.mat_simple("Azul", (0.02, 0.06, 0.16), rough=0.5)
    M["blanco"] = E.mat_simple("Blanco", (0.55, 0.55, 0.53), rough=0.6)
    M["pinza_roja"] = E.mat_simple("PinzaRoja", (0.8, 0.02, 0.03), rough=0.28, coat=1.0)
    return M


# ---------------------------------------------------------------------------------------- batería
def bateria(M):
    E.caja("Caja", (0.30, 0.17, 0.17), loc=(0, 0, 0.085), mat=M["plastico"], bisel=0.008)
    E.caja("Tapa", (0.304, 0.174, 0.022), loc=(0, 0, 0.178), mat=M["negro"], bisel=0.006)
    E.caja("Franja", (0.3025, 0.1725, 0.014), loc=(0, 0, 0.115), mat=M["rojo_mate"], bisel=0.002)
    E.caja("Etiqueta", (0.19, 0.002, 0.065), loc=(0, -0.0865, 0.075), mat=M["blanco"])
    E.texto("Voltios", "12 V  60 Ah", tam=0.022, loc=(0, -0.0878, 0.082), rot=(PI / 2, 0, 0), mat=M["negro"], extr=0.0005)
    E.texto("Arranque", "540 A", tam=0.017, loc=(0, -0.0878, 0.058), rot=(PI / 2, 0, 0), mat=M["negro"], extr=0.0005)
    for sx, cap in ((-0.108, M["rojo"]), (0.108, M["negro"])):
        E.cilindro("Base", 0.026, 0.016, loc=(sx, 0.0, 0.197), mat=cap, seg=32)
        E.cilindro("Borne", 0.0155, 0.04, loc=(sx, 0.0, 0.221), mat=M["plomo"], r2=0.0125, seg=32)
        E.cilindro("Tuerca", 0.012, 0.014, loc=(sx, 0.0, 0.243), mat=M["plomo"], seg=6)
    # signos + y −
    E.caja("MasA", (0.022, 0.005, 0.0012), loc=(-0.108, 0.058, 0.1895), mat=M["rojo"])
    E.caja("MasB", (0.005, 0.022, 0.0012), loc=(-0.108, 0.058, 0.1895), mat=M["rojo"])
    E.caja("Menos", (0.022, 0.005, 0.0012), loc=(0.108, 0.058, 0.1895), mat=M["blanco"])
    # asa central
    E.caja("AsaA", (0.012, 0.012, 0.03), loc=(-0.04, 0, 0.203), mat=M["plastico"], bisel=0.003)
    E.caja("AsaB", (0.012, 0.012, 0.03), loc=(0.04, 0, 0.203), mat=M["plastico"], bisel=0.003)
    E.caja("AsaC", (0.092, 0.016, 0.012), loc=(0, 0, 0.224), mat=M["plastico"], bisel=0.004)
    for i in range(-3, 4):  # tapones de las celdas
        E.cilindro("Tapon", 0.011, 0.005, loc=(i * 0.037, 0.058, 0.1895), mat=M["plastico"], seg=16)
    return (0.62, -0.78, 0.42), (0, 0, 0.11), 58


# ---------------------------------------------------------------------------------------- frenos
def frenos(M):
    z0 = 0.175
    perfil = [(0.040, -0.032), (0.082, -0.032), (0.085, -0.013), (0.17, -0.013), (0.17, 0.013),
              (0.085, 0.013), (0.082, 0.032), (0.040, 0.032)]
    d = E.torno("Disco", perfil, seg=96, mat=M["acero"])
    d.location = (0, 0, z0)
    for i in range(5):  # tornillos del buje
        a = 2 * PI * i / 5
        E.cilindro("Perno", 0.0065, 0.012, loc=(0.062 * math.cos(a), -0.036, z0 + 0.062 * math.sin(a)),
                   eje="Y", mat=M["hierro"], seg=6)
    E.cilindro("Centro", 0.027, 0.002, loc=(0, -0.0325, z0), eje="Y", mat=M["negro"], seg=32)
    for i in range(36):  # ranuras de ventilación
        a = 2 * PI * i / 36
        r = 0.128
        s = E.caja("Ranura", (0.005, 0.0016, 0.05), loc=(r * math.cos(a), -0.0136, z0 + r * math.sin(a)), mat=M["negro"])
        s.rotation_euler = (0, -(a - PI / 2) + PI / 2 * 0 + 0.35, 0)
        s.rotation_euler = (0, -a + PI / 2 + 0.35, 0)
    for i in range(24):  # agujeros
        a = 2 * PI * i / 24 + 0.1
        r = 0.152
        E.cilindro("Agujero", 0.0055, 0.0016, loc=(r * math.cos(a), -0.0133, z0 + r * math.sin(a)),
                   eje="Y", mat=M["negro"], seg=12)
    # pinza roja a 40° de la vertical
    piv = bpy.data.objects.new("PivPinza", None)
    bpy.context.scene.collection.objects.link(piv)
    piv.location = (0, 0, z0)
    piv.rotation_euler = (0, math.radians(38), 0)
    zc = 0.142
    E.caja("PinzaExt", (0.15, 0.036, 0.095), loc=(0, -0.045, zc), mat=M["pinza_roja"], bisel=0.012, padre=piv)
    E.caja("PinzaInt", (0.15, 0.032, 0.095), loc=(0, 0.044, zc), mat=M["pinza_roja"], bisel=0.012, padre=piv)
    E.caja("PuentePinza", (0.15, 0.1, 0.028), loc=(0, 0, zc + 0.048), mat=M["pinza_roja"], bisel=0.012, padre=piv)
    E.caja("Pastilla", (0.11, 0.012, 0.06), loc=(0, -0.0225, zc - 0.012), mat=M["negro"], padre=piv)
    for sx in (-0.045, 0.045):
        E.cilindro("Tornillo", 0.011, 0.014, loc=(sx, -0.066, zc + 0.03), eje="Y", mat=M["alu"], seg=6, padre=piv)
    E.cilindro("Purgador", 0.007, 0.03, loc=(0.06, -0.03, zc + 0.07), mat=M["alu"], seg=12, padre=piv)
    return (0.6, -0.95, 0.46), (0, 0, z0), 55


# ---------------------------------------------------------------------------------------- neumático
def neumatico(M):
    R = 0.34
    mats = dict(goma=M["goma"], llanta=M["alu"], negro=M["negro"], disco=M["acero"], pinza=M["pinza_roja"])
    piv, gir = E.rueda("Rueda", R, None, (0, 0, R), -1, mats, radios=5, ancho=0.24)
    piv.rotation_euler = (0, 0, math.radians(24))
    # taco del dibujo
    for i in range(54):
        a = 2 * PI * i / 54
        for sy, sh in ((-0.055, 0.0), (0.055, PI / 54)):
            b = E.caja("Taco", (0.016, 0.07, 0.036), loc=((R + 0.002) * math.cos(a + sh), sy, (R + 0.002) * math.sin(a + sh)),
                       mat=M["goma"], bisel=0.003, padre=gir)
            b.rotation_euler = (0, -(a + sh), 0)
    E.cilindro("Valvula", 0.004, 0.03, loc=(0.2, -0.13, 0.0), eje="Y", mat=M["alu"], padre=gir, seg=8)
    return (0.55, -2.35, 0.78), (0, 0, R), 62


# ---------------------------------------------------------------------------------------- motor
def motor(M):
    E.caja("Carter", (0.42, 0.23, 0.075), loc=(0, 0, 0.06), mat=M["hierro"], bisel=0.01)
    E.caja("Bloque", (0.46, 0.25, 0.17), loc=(0, 0, 0.18), mat=M["alu"], bisel=0.012)
    E.caja("Culata", (0.46, 0.245, 0.07), loc=(0, 0, 0.30), mat=M["alu"], bisel=0.01)
    E.caja("Tapa", (0.42, 0.205, 0.045), loc=(0, 0, 0.358), mat=M["rojo"], bisel=0.012)
    for i in range(7):
        E.caja("Nervio", (0.012, 0.19, 0.005), loc=(-0.18 + i * 0.06, 0, 0.383), mat=M["rojo_mate"])
    E.cilindro("TapaAceite", 0.028, 0.018, loc=(0.16, 0.0, 0.388), mat=M["negro"], seg=24)
    for i, x in enumerate((-0.15, -0.05, 0.05, 0.15)):  # bobinas
        E.caja("Bobina", (0.034, 0.034, 0.07), loc=(x, 0.0, 0.415), mat=M["negro"], bisel=0.006)
        E.cilindro("Conector", 0.011, 0.02, loc=(x, 0.0, 0.46), mat=M["plomo"], seg=12)
    # admisión (lado -Y)
    E.cilindro("Plenum", 0.04, 0.46, loc=(0, -0.205, 0.38), eje="X", mat=M["plastico"], seg=32)
    for x in (-0.15, -0.05, 0.05, 0.15):
        E.cilindro("Tubo", 0.021, 0.1, loc=(x, -0.165, 0.335), eje="Y", mat=M["plastico"], seg=24)
    # escape (lado +Y)
    for x in (-0.15, -0.05, 0.05, 0.15):
        E.cilindro("Colector", 0.016, 0.1, loc=(x, 0.17, 0.285), eje="Y", mat=M["escape"], seg=20)
    E.cilindro("TuboEscape", 0.028, 0.46, loc=(0, 0.215, 0.285), eje="X", mat=M["escape"], seg=28)
    E.cilindro("Salida", 0.03, 0.18, loc=(-0.28, 0.215, 0.2), eje="X", mat=M["escape"], seg=28)
    # poleas y correa (lado +X, delante)
    for nom, y, z, r in (("Cigueñal", 0.0, 0.11, 0.055), ("Alternador", -0.1, 0.25, 0.036), ("Bomba", 0.1, 0.25, 0.045)):
        E.cilindro(nom, r, 0.03, loc=(0.255, y, z), eje="X", mat=M["acero"], seg=32)
        E.cilindro(nom + "C", r * 0.45, 0.04, loc=(0.262, y, z), eje="X", mat=M["alu"], seg=24)
    E.cilindro("Alt", 0.05, 0.1, loc=(0.2, -0.105, 0.255), eje="X", mat=M["hierro"], seg=32)
    for (y1, z1), (y2, z2) in (((0.0, 0.11), (-0.1, 0.25)), ((-0.1, 0.25), (0.1, 0.25)), ((0.1, 0.25), (0.0, 0.11))):
        largo = math.hypot(y2 - y1, z2 - z1)
        b = E.caja("Correa", (0.02, largo, 0.006), loc=(0.263, (y1 + y2) / 2, (z1 + z2) / 2), mat=M["goma"])
        b.rotation_euler = (math.atan2(z2 - z1, y2 - y1) - 0.0, 0, 0)
        b.rotation_euler = (-math.atan2(z2 - z1, y2 - y1) + PI / 2 * 0, 0, 0)
        b.rotation_euler = (math.atan2(z2 - z1, y2 - y1), 0, 0)
    # filtro de aceite y varilla
    E.cilindro("Filtro", 0.045, 0.13, loc=(0.06, 0.15, 0.11), eje="Y", mat=M["azul"], seg=32)
    E.cilindro("FiltroTapa", 0.038, 0.012, loc=(0.06, 0.222, 0.11), eje="Y", mat=M["alu"], seg=32)
    E.cilindro("Varilla", 0.006, 0.12, loc=(-0.12, -0.14, 0.35), mat=M["amarillo"], seg=10)
    E.cilindro("AroVarilla", 0.016, 0.006, loc=(-0.12, -0.14, 0.415), mat=M["amarillo"], seg=24)
    return (1.0, -1.1, 0.74), (-0.01, 0, 0.22), 50


# ---------------------------------------------------------------------------------------- documentación
def documentos(M):
    # libro de mantenimiento (cerrado: tapa arriba, páginas a los lados)
    libro = E.vacio("Libro", loc=(0, 0.02, 0))
    libro.rotation_euler = (0, 0, math.radians(14))
    E.caja("Dorso", (0.21, 0.15, 0.004), loc=(0, 0, 0.002), mat=M["azul"], bisel=0.0015, padre=libro)
    E.caja("Paginas", (0.2, 0.143, 0.009), loc=(0.002, 0, 0.0085), mat=M["papel"], padre=libro)
    E.caja("Tapa", (0.21, 0.15, 0.004), loc=(0, 0, 0.0145), mat=M["azul"], bisel=0.0015, padre=libro)
    E.caja("Lomo", (0.012, 0.15, 0.0165), loc=(-0.1, 0, 0.00825), mat=M["rojo_mate"], padre=libro)
    E.caja("Cinta", (0.19, 0.012, 0.0006), loc=(0.008, 0.0, 0.0166), mat=M["rojo_mate"], padre=libro)
    E.texto("Titulo", "LIBRO DE\nMANTENIMIENTO", tam=0.016, loc=(0.0, -0.034, 0.0172), mat=M["blanco"], extr=0.0003)
    t = bpy.data.objects["Titulo"]
    t.parent = libro
    # tarjeta ITV encima
    itv = E.vacio("ITV", loc=(0.045, -0.04, 0.0205))
    itv.rotation_euler = (0, 0, math.radians(-17))
    E.caja("Tarjeta", (0.115, 0.075, 0.003), loc=(0, 0, 0), mat=M["blanco"], bisel=0.004, padre=itv)
    E.caja("Banda", (0.115, 0.022, 0.0032), loc=(0, 0.0265, 0), mat=M["verde"], bisel=0.002, padre=itv)
    E.texto("ITVtxt", "ITV", tam=0.017, loc=(-0.032, 0.0265, 0.0021), mat=M["blanco"], extr=0.0003)
    bpy.data.objects["ITVtxt"].parent = itv
    a = E.caja("Visto1", (0.012, 0.0035, 0.0012), loc=(0.0, -0.012, 0.0021), mat=M["verde"], padre=itv)
    a.rotation_euler = (0, 0, math.radians(-45))
    b = E.caja("Visto2", (0.028, 0.0035, 0.0012), loc=(0.0125, -0.0085, 0.0021), mat=M["verde"], padre=itv)
    b.rotation_euler = (0, 0, math.radians(50))
    E.caja("Linea", (0.07, 0.003, 0.0012), loc=(0, -0.03, 0.0021), mat=M["negro"], padre=itv)
    # llave
    llave = E.vacio("Llave", loc=(0.16, 0.02, 0.0))
    llave.rotation_euler = (0, 0, math.radians(35))
    E.caja("Mando", (0.05, 0.034, 0.014), loc=(0, 0, 0.007), mat=M["negro"], bisel=0.007, padre=llave)
    E.caja("Boton", (0.014, 0.01, 0.002), loc=(0.004, 0, 0.0145), mat=M["rojo"], padre=llave, bisel=0.002)
    E.caja("Hoja", (0.045, 0.012, 0.004), loc=(0.046, 0, 0.003), mat=M["alu"], padre=llave, bisel=0.002)
    anillo = E.torno("Anillo", [(0.016 + 0.002 * math.cos(2 * PI * i / 12), 0.002 * math.sin(2 * PI * i / 12)) for i in range(12)],
                     seg=32, mat=M["alu"], padre=llave)
    anillo.location = (-0.03, 0, 0.003)
    anillo.rotation_euler = (PI / 2, 0, 0)
    return (0.02, -0.55, 0.5), (0.045, 0.0, 0.01), 50


PIEZAS = {"motor": motor, "frenos": frenos, "neumatico": neumatico, "bateria": bateria, "documentos": documentos}
ESCALA = {"motor": 1.35, "neumatico": 1.7, "frenos": 1.2, "bateria": 1.0, "documentos": 0.8}
SUELO = {}

# Movimiento de cámara de cada pieza, de menos a más progreso de scroll:
#   giro  = grados que orbita alrededor del objeto (inicio, fin), respecto a la posición base
#   radio = multiplicador de la distancia (inicio, fin): <1 es un travelling hacia el objeto
#   alto  = multiplicador de la altura de la cámara sobre el objetivo (inicio, fin): grúa que baja o sube
#   mira  = desplazamiento (x, y, z) del punto al que mira al final, para panear
MOV = {
    "bateria":    dict(giro=(-34, 26), radio=(1.12, 0.80), alto=(1.15, 0.78), mira=(0.0, 0.0, 0.02)),
    "frenos":     dict(giro=(-40, 22), radio=(1.10, 0.74), alto=(1.10, 0.85), mira=(0.0, 0.0, 0.0)),
    "neumatico":  dict(giro=(-38, 30), radio=(1.10, 0.78), alto=(1.25, 0.70), mira=(0.0, 0.0, 0.0)),
    "motor":      dict(giro=(-44, 34), radio=(1.15, 0.80), alto=(1.25, 0.70), mira=(0.0, 0.0, 0.0)),
    "documentos": dict(giro=(-26, 20), radio=(1.05, 0.80), alto=(1.55, 0.55), mira=(0.0, 0.0, 0.0)),
}


def pose(cam0, obj, mov, t):
    """Posición de la cámara y punto de mira en el instante t (0..1) del movimiento."""
    lerp = lambda ab: ab[0] + (ab[1] - ab[0]) * t
    dx, dy = cam0[0] - obj[0], cam0[1] - obj[1]
    r0, a0 = math.hypot(dx, dy), math.atan2(dy, dx)
    a = a0 + math.radians(lerp(mov["giro"]))
    r = r0 * lerp(mov["radio"])
    h = (cam0[2] - obj[2]) * lerp(mov["alto"])
    mira = tuple(obj[i] + mov["mira"][i] * t for i in range(3))
    return (mira[0] + r * math.cos(a), mira[1] + r * math.sin(a), obj[2] + h), mira


if __name__ == "__main__":
    A = E.argumentos(frames=27, out=os.path.join(E.AQUI, "render", "piezas"), solo=None)
    lista = A.solo.split(",") if A.solo else list(PIEZAS)
    fotos = [int(x) for x in A.only.split(",")] if A.only else list(range(1, A.frames + 1))
    for nombre in lista:
        # se construye la pieza en una escena nueva; la cámara se coloca fotograma a fotograma sobre su trayectoria
        E.limpiar()
        sc = escenario(A, nombre, (3, -3, 2), (0, 0, 0.2), tam_suelo=SUELO.get(nombre, 4.0), escala=ESCALA.get(nombre, 1.0))
        M = materiales()
        cam0, obj0, lente = PIEZAS[nombre](M)
        meta, c = bpy.data.objects["Meta"], bpy.data.objects["Cam"]
        c.data.lens = lente
        for f in fotos:
            t = (f - 1) / max(1, A.frames - 1)
            c.location, meta.location = pose(cam0, obj0, MOV[nombre], t)
            sc.render.filepath = os.path.join(A.out, f"{nombre}_{f:02d}.png")
            bpy.ops.render.render(write_still=True)
            print(f"[pieza] {sc.render.filepath}", flush=True)
