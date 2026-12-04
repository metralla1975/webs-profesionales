# Calderería Manzano v2: "Del acero al depósito"

Segunda demo para Calderería Manzano, más ilustrativa que la primera (`caldereria-manzano/`, en su propia rama). La web cuenta en capítulos cómo se hace un depósito, con escenas 3D que avanzan al hacer scroll.

| Capítulo | Qué pasa al hacer scroll |
|---|---|
| Hero | El dron vuela sobre el olivar hasta la fábrica (secuencia de la v1) |
| 01 · El plano | Un plano técnico se dibuja solo y una línea de escaneo descubre el depósito terminado, renderizado en vista frontal a la misma escala que el plano |
| 02 · El montaje | El depósito se monta pieza a pieza: fondo, virolas, techo, nivel, boca y válvula |
| 03 · El oficio | Vídeo de soldadura TIG (fotogramas reutilizados de la v1) con las cuatro fases de fabricación |
| 04 · El depósito | Giro de 360° con puntos interactivos que siguen a cada accesorio |
| 05 · Modelos | Fondo plano y fondo cónico, renderizados en 3D |
| 06 · Historia | Línea de tiempo horizontal 1918 → hoy |
| 07 · Proyectos | Galería con apertura animada |
| 08 · Llave en mano | Recorrido de cámara por una bodega llena de depósitos Manzano y contacto |

## Estructura

- `index.html`, `styles.css`, `main.js`: la web (HTML, CSS y JS, sin compilación).
- `vendor/`: GSAP 3.12.5 + ScrollTrigger y Lenis 1.1.13, incluidos en la carpeta para no depender de CDN.
- `frames/montaje`, `frames/giro`, `frames/bodega`: secuencias renderizadas en Blender (WebP 1280×720).
- `frames/giro/puntos.json`: posición en pantalla de cada accesorio en cada fotograma del giro, calculada en Blender.
- `frames/soldadura`: 120 fotogramas del vídeo TIG de la v1.
- `frames/olivar`: 190 fotogramas del hero de la v1 (dron sobre el olivar hasta la nave).
- `assets/`: logo, iconos, renders de los modelos y fotos de historia y proyectos de la v1.
- `blender/`: todo el 3D, hecho por código.
  - `manzano3d.py`: materiales (inox satinado y pulido), depósito de fondo plano, fermentador cónico, estudio, nave y cámara.
  - `montaje.py`, `giro.py`, `bodega.py`, `modelo.py`, `plano_foto.py`: una escena cada uno (`plano_foto.py` es la vista frontal ortográfica que encaja con el plano SVG).
  - `render_todo.sh`: renderiza todo y lo convierte a WebP.

## Ver en local

```bash
cd caldereria-manzano-v2
python3 -m http.server
# abrir http://localhost:8000
```

## Volver a renderizar el 3D

Se necesita Python con el módulo de Blender (`pip install bpy`, Blender 5.3) y ffmpeg.

```bash
python3 -m venv bl && ./bl/bin/pip install bpy
PY=$PWD/bl/bin/python caldereria-manzano-v2/blender/render_todo.sh
```

Se renderiza con Cycles en CPU, a unos 20 s por fotograma en 4 núcleos (unas 1,5 h para todo).

Para probar un solo fotograma: `python giro.py --out /tmp/g --only 1 --w 640 --h 360 --samples 16`.

## Pendiente para la versión final

- Fotos reales del taller, de las instalaciones y de los proyectos.
- Confirmar las cifras (15 países, ~80 profesionales), las capacidades y las medidas de los modelos.
- Ajustar el modelo 3D a un depósito real de Manzano si nos pasan un plano.
