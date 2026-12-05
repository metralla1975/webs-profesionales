# Calderería Manzano v2: "Del acero al depósito"

Segunda demo para Calderería Manzano, más ilustrativa que la primera (`caldereria-manzano/`, en su propia rama). La web cuenta en capítulos cómo se hace un depósito, con escenas 3D que avanzan al hacer scroll.

| Sección | Qué pasa |
|---|---|
| Hero | El dron vuela sobre el olivar hasta la fábrica al hacer scroll (secuencia de la v1) |
| Cómo trabajamos | Escena de Blender que avanza con el scroll: un plano azul sobre una mesa de taller se dibuja solo, van llegando la escuadra, el lápiz, la regla, el flexómetro, la lupa y la llave, la cámara baja girando y del plano sale una maqueta del depósito, primero como holograma y luego en acero. Termina con el título "Cómo trabajamos" |
| Lo que fabricamos | Nave interactiva de la v1: se pulsa el decánter, los decantadores o los depósitos para ver su ficha |
| Proyectos | Mosaico con filtros, como en la v1 |
| Cifras e historia | Contadores y línea de tiempo horizontal 1918 → hoy |
| Contacto | Formulario de presupuesto en 4 pasos (instalación, equipos y capacidad, proyecto, contacto) con resumen final. Desde la ficha de un equipo de la nave llega ya rellenado. En la demo no envía nada: falta conectarlo a un email o CRM |
| Detalles | Cursor propio (crece sobre enlaces, "Ver" en proyectos, "Abrir" en la nave), botones magnéticos y subrayados animados. Solo con ratón y sin "reducir movimiento" |

## Estructura

- `index.html`, `styles.css`, `main.js`: la web (HTML, CSS y JS, sin compilación).
- `vendor/`: GSAP 3.12.5 + ScrollTrigger y Lenis 1.1.13, incluidos en la carpeta para no depender de CDN.
- `frames/olivar`: 190 fotogramas del hero de la v1.
- `frames/mesa`: 160 fotogramas de la escena de la mesa (Cómo trabajamos).
- `assets/`: logo, iconos, render del depósito para el plano (`deposito-plano.webp`), foto de la nave interactiva y fotos de historia y proyectos de la v1.
- `blender/`: todo el 3D, hecho por código.
  - `manzano3d.py`: materiales (inox satinado y pulido), depósito de fondo plano, fermentador cónico, estudio, nave y cámara.
  - `mesa.py`: la escena de Cómo trabajamos (mesa, plano, útiles, maqueta con holograma y cámara).
  - `descargar_polyhaven.py`: baja las texturas, el HDRI y los modelos CC0 de Poly Haven que usa la mesa (a `blender/ph/`, fuera de git).
  - `plano.svg` y `plano_textura.js`: el plano técnico del depósito y el script de Playwright que genera las 45 imágenes del plano azul dibujándose.
  - `plano_foto.py`: vista frontal ortográfica del depósito (versión anterior de la sección, ya no se usa).
  - `montaje.py`, `giro.py`, `bodega.py`, `modelo.py`: escenas preparadas para otras secciones (montaje, giro 360°, recorrido por bodega y modelos) que ahora no se usan.
  - `render_todo.sh`: renderiza todo y lo convierte a WebP.

## Ver en local

```bash
cd caldereria-manzano-v2
python3 -m http.server
# abrir http://localhost:8000
```

## Volver a renderizar la escena de la mesa

```bash
cd caldereria-manzano-v2/blender
../../bl/bin/python descargar_polyhaven.py
node plano_textura.js plano.svg ph/plano 45
../../bl/bin/python mesa.py --out out/mesa/f --frames 160      # ~20 s por fotograma en CPU
mkdir -p ../frames/mesa && for f in out/mesa/f*.png; do n=$(basename $f .png); ffmpeg -loglevel error -i $f -c:v libwebp -quality 72 ../frames/mesa/$(printf %03d $((10#${n#f}))).webp; done
```

Prueba de un solo fotograma: `--only 100 --w 640 --h 360 --samples 12`.

## Volver a renderizar el depósito del plano

Se necesita Python con el módulo de Blender (`pip install bpy`, Blender 5.3) y ffmpeg.

```bash
python3 -m venv bl && ./bl/bin/pip install bpy
cd caldereria-manzano-v2/blender
../../bl/bin/python plano_foto.py --out out/plano/deposito.png
ffmpeg -i out/plano/deposito.png -c:v libwebp -quality 85 ../assets/deposito-plano.webp
```

## Pendiente para la versión final

- Conectar el formulario de presupuesto a un envío real (email o CRM) y enlazar la política de privacidad.

- Fotos reales del taller, de las instalaciones y de los proyectos.
- Confirmar las cifras (15 países, ~80 profesionales), las capacidades y las medidas de los modelos.
- Ajustar el modelo 3D a un depósito real de Manzano si nos pasan un plano.
