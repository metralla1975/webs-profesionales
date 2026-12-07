# Duax · vídeo para TikTok

Vídeo vertical (1080×1920, 30 fps, 17 s, H.264) hecho en **Blender** por código, para enseñar lo que hacemos en nuestras webs.

- `duax-tiktok.mp4`: con efectos de sonido (golpe, cristales, whooshes, impacto del logo)
- `duax-tiktok-sin-sonido.mp4`: sin audio, para poner encima un audio en tendencia desde TikTok

## Guion

| Segundos | Qué pasa | Texto |
|---|---|---|
| 0–1,8 | Primer plano de un móvil con una web vieja ("Página en construcción", contador de visitas…) haciendo scroll | ¿Tu web sigue siendo **así?** |
| 1,8–2,1 | Golpe: el cristal se agrieta, la imagen tiembla y se separa en colores | |
| 2,1–6,3 | El cristal estalla hacia la cámara (cada trozo lleva un pedazo de la web vieja), aparece la web nueva y la cámara se aleja: el móvil flota en un estudio oscuro con luz naranja Duax | Hay webs que se miran… y webs que se **recuerdan.** |
| 6,3–10 | El móvil se tumba, sale un anillo de luz y de la pantalla **sale la tarta en 3D** con cruasanes girando | Productos en **3D** que salen de tu web |
| 10–13 | Entran un portátil y otro móvil con la web de Lumière | Diseño a medida en **móvil** y **ordenador** |
| 13–13,7 | La cámara se mete dentro de la pantalla del portátil, con un destello | |
| 13,7–17,3 | El logo de Duax se monta en 3D (la Λ naranja y la V blanca chocan) y aparece **duax.es** | Tu web, a otro **nivel.** |

La pastelería "Obrador Miel" es **inventada** para la demo. La tarta y los cruasanes son modelos CC0 de Poly Haven. El suelo de hormigón y el HDRI de estudio también son de Poly Haven (CC0).

## Archivos

- `blender/duax3d.py`: utilidades (materiales, pantallas, modelos glTF, luces, cámara, render)
- `blender/escena.py`: toda la animación (móvil, cristal que se rompe en trozos Voronoi, tarta, portátil, logo 3D)
- `blender/foto_tarta.py`: foto de producto de la tarta para la web de la pastelería
- `blender/descargar_polyhaven.py`: baja texturas, HDRI y modelos a `blender/ph/` (fuera de git)
- `texturas.py`: dibuja la web vieja y la web móvil de la pastelería
- `post.py`: escala a 1080×1920, brillo, destellos, aberración en el golpe, viñeta, grano y textos
- `sonido.py`: efectos de sonido sintetizados, sincronizados con la imagen
- `montaje.sh`: lo hace todo y saca los MP4
- `marca/`: logo de Duax; `portafolio/`: capturas de Lumière

## Volver a generarlo

Hace falta Python con el módulo de Blender (`pip install bpy`, Blender 5.3), Pillow, NumPy y ffmpeg.

```bash
python3 -m venv bl && bl/bin/pip install bpy
PY=$PWD/bl/bin/python ./montaje.sh
```

El render completo (520 fotogramas a 720×1280 con Cycles en CPU) tarda unas 1,5–2 h. Para probar fotogramas sueltos:

```bash
cd blender && $PY escena.py --out ../out/prueba/f --w 360 --h 640 --samples 8 --only 30,60,250,440
```

## Consejos para subirlo

- Sube `duax-tiktok-sin-sonido.mp4` si vas a usar un audio en tendencia: el golpe cae en el segundo 1,8 y el logo en el 14,5. Busca un audio con un "drop" cerca del segundo 2.
- Si usas la versión con sonido, puedes añadir música a volumen bajo en TikTok.
- Descripción sugerida: *¿Tu web también necesita romper con lo de siempre? 💥 Diseñamos webs con 3D, animación y vídeo. duax.es* · #diseñoweb #paginasweb #blender3d #animacion3d #webdesign
