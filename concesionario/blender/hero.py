"""hero.py · Secuencia del hero: de noche, un coche genérico sale de la nave de exposición con los
faros encendidos; la cámara lo rodea mientras se encienden las luces del concesionario.

Uso (desde concesionario/):
  ../bl/bin/python blender/hero.py --out blender/render/hero --w 1280 --h 720 --samples 24 --frames 160
  ../bl/bin/python blender/hero.py --out /tmp/prueba --w 640 --h 360 --samples 12 --only 1,50,100,160
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import escena3d as E  # noqa: E402

A = E.argumentos(out=os.path.join(E.AQUI, "render", "hero"))
F = A.frames
k = lambda f: max(1, round(f * F / 160))  # los tiempos están pensados para 160 fotogramas

E.limpiar()
sc = E.render_setup(A.w, A.h, A.samples, F, A.out)
mundo, fondo = E.mundo_hdri("dikhololo_night_2k.hdr", 2.2, rot_z=math.radians(120), fondo_hdri=0.12)
# luz de "luna" grande y suave para que la chapa dibuje su silueta desde el primer fotograma
E.luz("Luna", "AREA", (6, -6, 14), 900, (0.7, 0.8, 1.0), rot=(math.radians(40), 0, math.radians(45)), tam=12)

AMBAR = (0.89, 0.06, 0.07)  # rojo de la marca (Huertas Premium Cars)

# ---------------------------------------------------------------- suelo y entorno
asfalto = E.mat_pbr("Asfalto", "asphalt_02", escala=0.25, rough_mult=0.55, rough_add=0.02,
                    tinte=(0.33, 0.33, 0.36))
E.plano("Suelo", (160, 160), loc=(20, 0, 0), mat=asfalto)
hormigon = E.mat_pbr("HormigonPulido", "hangar_concrete_floor", escala=0.18, rough_mult=0.25,
                     rough_add=0.02, tinte=(0.75, 0.75, 0.78))
E.plano("SueloNave", (13, 18), loc=(-9.5, 0, 0.004), mat=hormigon)
# líneas pintadas de aparcamiento delante de la nave
pintura_suelo = E.mat_simple("LineaSuelo", (0.75, 0.75, 0.72), rough=0.6)
for i, y in enumerate([-7.5, -5.0, 5.0, 7.5]):
    E.plano(f"Linea{i}", (5.0, 0.1), loc=(2.0, y, 0.006), mat=pintura_suelo)

# ---------------------------------------------------------------- nave de exposición
X0, X1, Y0, H = -16.0, -3.0, 9.0, 6.4  # fachada en x = -3
oscuro = E.mat_simple("Fachada", (0.025, 0.026, 0.03), rough=0.35, metal=0.6)
techo_m = E.mat_simple("Techo", (0.05, 0.05, 0.055), rough=0.8)
pared = E.mat_simple("ParedFondo", (0.09, 0.09, 0.095), rough=0.7)
cristal = E.mat_cristal("Escaparate", rough=0.02, tinte=(0.82, 0.9, 0.92))
perfil = E.mat_simple("Perfil", (0.02, 0.02, 0.022), rough=0.3, metal=1.0)
E.caja("Cubierta", (X1 - X0 + 1.0, 2 * Y0 + 1.2, 0.5), loc=((X0 + X1) / 2, 0, H + 0.25), mat=oscuro)
E.caja("Fascia", (1.0, 2 * Y0 + 1.2, 1.1), loc=(X1 + 0.5, 0, H + 0.35), mat=oscuro, bisel=0.02)
E.plano("TechoInt", (X1 - X0, 2 * Y0), loc=((X0 + X1) / 2, 0, H - 0.01), mat=techo_m, rot=(math.pi, 0, 0))
E.caja("Fondo", (0.3, 2 * Y0, H), loc=(X0, 0, H / 2), mat=pared)
for sy in (1, -1):
    E.caja(f"Lateral{sy}", (X1 - X0, 0.3, H), loc=((X0 + X1) / 2, sy * Y0, H / 2), mat=oscuro)
# escaparate con montantes; hueco de 5,6 m en el centro (puerta abierta)
paneles = [(-9.0, -6.75), (-6.75, -4.5), (-4.5, -2.8), (2.8, 4.5), (4.5, 6.75), (6.75, 9.0)]
for i, (ya, yb) in enumerate(paneles):
    E.caja(f"Vidrio{i}", (0.02, yb - ya, H - 0.2), loc=(X1, (ya + yb) / 2, H / 2), mat=cristal)
for y in (-9.0, -6.75, -4.5, -2.8, 2.8, 4.5, 6.75, 9.0):
    E.caja(f"Montante{y}", (0.12, 0.12, H), loc=(X1, y, H / 2), mat=perfil)
E.caja("Dintel", (0.14, 2 * Y0, 0.25), loc=(X1, 0, H - 0.12), mat=perfil)
# rótulo en la fascia, apagado al principio
rotulo_m = E.mat_emision("Rotulo", AMBAR, 0.0)
E.texto("Rotulo", "HUERTAS PREMIUM CARS", tam=0.46, loc=(X1 + 1.02, 0, H + 0.33),
        rot=(math.pi / 2, 0, math.pi / 2), mat=rotulo_m, extr=0.02)
linea_m = E.mat_emision("LineaAmbar", AMBAR, 10.0)
E.caja("LineaFascia", (0.03, 2 * Y0 + 1.2, 0.035), loc=(X1 + 1.02, 0, H - 0.17), mat=linea_m)

# filas de luces del techo que se encienden en secuencia
filas = []
for i, y in enumerate([-6.0, -3.0, 0.0, 3.0, 6.0]):
    m = E.mat_emision(f"Tira{i}", (1.0, 0.96, 0.9), 0.8)
    E.caja(f"Tira{i}", (11.0, 0.22, 0.05), loc=(-9.5, y, H - 0.06), mat=m)
    l = E.luz(f"LuzTira{i}", "AREA", (-9.5, y, H - 0.15), 0.0, (1.0, 0.95, 0.88), tam=11.0, tam_y=0.4)
    filas.append((m, l))
# focos de bañado en la pared del fondo
banado = E.luz("Banado", "AREA", (X0 + 1.0, 0, H - 0.4), 0.0, (1.0, 0.8, 0.55), tam=16, tam_y=0.5,
               rot=(0, math.radians(-60), 0))

# coches en exposición dentro de la nave
c1 = E.coche("Expo1", "suv", (0.05, 0.08, 0.16), loc=(-11.0, -5.0, 0), rot_z=math.radians(35), focos=False,
             faros_fuerza=0.0)
c2 = E.coche("Expo2", "compacto", (0.6, 0.03, 0.02), loc=(-11.0, 5.0, 0), rot_z=math.radians(-35),
             focos=False, faros_fuerza=0.0)
c3 = E.coche("Expo3", "familiar", (0.42, 0.43, 0.45), loc=(-14.0, 0, 0), rot_z=math.radians(90),
             focos=False, faros_fuerza=0.0)

# farolas exteriores
farola = E.mat_simple("Farola", (0.03, 0.03, 0.03), rough=0.4, metal=0.8)
for y in (-10.5, 10.5):
    for x in (-0.5, -24.0):
        E.cilindro("Poste", 0.06, 5.0, loc=(x, y, 2.5), mat=farola, seg=16)
        E.caja("Cabeza", (0.9, 0.22, 0.08), loc=(x, y - math.copysign(0.35, y), 5.0), mat=farola)
        E.caja("Difusor", (0.8, 0.18, 0.01), loc=(x, y - math.copysign(0.35, y), 4.955),
               mat=E.mat_emision("LedFarola", (1.0, 0.82, 0.6), 18.0))
        E.luz("LuzFarola", "SPOT", (x, y - math.copysign(0.35, y), 4.9), 900, (1.0, 0.8, 0.58),
              rot=(0, 0, 0), tam=0.3, spot=(110, 0.8))

# ---------------------------------------------------------------- coche protagonista
coche = E.coche("Heroe", "berlina", (0.78, 0.78, 0.76), loc=(-7.6, 0, 0), metal=0.35, faros_fuerza=35.0)
E.ruedas_conducidas(coche)
for f in coche["focos"]:
    f.data.energy = 450
raiz = coche["raiz"]
E.clave(raiz, "location", 1, -7.6, 0)
E.clave(raiz, "location", k(22), -7.6, 0)
E.clave(raiz, "location", k(98), 1.6, 0)
E.suavizar(raiz)

# encendido de las filas de luz (con un pequeño parpadeo de fluorescente)
for i, (m, l) in enumerate(filas):
    em = m.node_tree.nodes["Emission"].inputs["Strength"]
    f0 = k(26 + i * 9)
    for df, v in ((0, 0.8), (1, 9.0), (2, 1.5), (4, 12.0)):
        em.default_value = v
        em.keyframe_insert("default_value", frame=f0 + df)
        l.data.energy = v * 160
        l.data.keyframe_insert("energy", frame=f0 + df)
banado.data.energy = 0
banado.data.keyframe_insert("energy", frame=k(60))
banado.data.energy = 1400
banado.data.keyframe_insert("energy", frame=k(72))
for m, f0 in ((rotulo_m, k(84)),):
    s = m.node_tree.nodes["Emission"].inputs["Strength"]
    for df, v in ((0, 0.0), (2, 14.0), (3, 3.0), (6, 16.0)):
        s.default_value = v
        s.keyframe_insert("default_value", frame=f0 + df)

# ---------------------------------------------------------------- cámara (rodea el coche)
objetivo = E.vacio("Objetivo", (-7.0, 0, 0.9))
cam = E.camara("Camara", (9.5, -1.6, 0.75), objetivo, lente=32, fstop=11.0)
C = (1.6, 0.0)


def orbita(ang, r, h):
    a = math.radians(ang)
    return (C[0] + r * math.cos(a), C[1] + r * math.sin(a), h)


claves_cam = [
    (1, (9.5, -1.6, 0.75), (-6.2, 0.0, 0.95), 32, 11.0),
    (k(30), (8.6, -2.2, 0.7), (-4.5, 0.0, 0.85), 34, 8.0),
    (k(60), orbita(-22, 6.4, 0.7), (0.0, 0.0, 0.75), 40, 2.4),
    (k(80), orbita(-45, 5.6, 0.75), (1.3, 0.0, 0.72), 40, 2.4),
    (k(100), orbita(-80, 7.4, 1.0), (1.6, 0.0, 0.75), 35, 2.8),
    (k(118), orbita(-100, 8.0, 1.3), (1.0, 0.0, 0.9), 34, 4.0),
    (k(140), (8.0, -10.0, 2.6), (-1.5, 0.0, 2.0), 28, 8.0),
    (k(160), (11.0, -11.5, 3.0), (-3.5, 0.0, 3.0), 26, 11.0),
]
for f, pos, obj, lente, fst in claves_cam:
    E.clave(cam, "location", f, pos)
    E.clave(objetivo, "location", f, obj)
    cam.data.lens = lente
    cam.data.keyframe_insert("lens", frame=f)
    cam.data.dof.aperture_fstop = fst
    cam.data.dof.keyframe_insert("aperture_fstop", frame=f)
E.suavizar(cam)
E.suavizar(objetivo)
# el foco sigue al coche en los primeros planos
cam.data.dof.focus_object = raiz
cam.data.dof.focus_distance = 0.0

E.renderizar(A)
