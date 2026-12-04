# Calderería Manzano v2: "Del acero al depósito"

Segunda demo para Calderería Manzano, más ilustrativa que la primera (`caldereria-manzano/`, en su propia rama). La web cuenta en capítulos cómo se hace un depósito, con escenas 3D que avanzan al hacer scroll.

| Sección | Qué pasa |
|---|---|
| Hero | El dron vuela sobre el olivar hasta la fábrica al hacer scroll (secuencia de la v1) |
| Cómo trabajamos | Un plano técnico se dibuja solo y una línea de escaneo, con chispas, descubre el depósito terminado (render frontal de Blender a la misma escala que el plano). Termina con el título "Cómo trabajamos" |
| Lo que fabricamos | Nave interactiva de la v1: se pulsa el decánter, los decantadores o los depósitos para ver su ficha |
| Proyectos | Mosaico con filtros, como en la v1 |
| Cifras e historia | Contadores y línea de tiempo horizontal 1918 → hoy |
| Contacto | Teléfono, email y plantas |

## Estructura

- `index.html`, `styles.css`, `main.js`: la web (HTML, CSS y JS, sin compilación).
- `vendor/`: GSAP 3.12.5 + ScrollTrigger y Lenis 1.1.13, incluidos en la carpeta para no depender de CDN.
- `frames/olivar`: 190 fotogramas del hero de la v1.
- `assets/`: logo, iconos, render del depósito para el plano (`deposito-plano.webp`), foto de la nave interactiva y fotos de historia y proyectos de la v1.
- `blender/`: todo el 3D, hecho por código.
  - `manzano3d.py`: materiales (inox satinado y pulido), depósito de fondo plano, fermentador cónico, estudio, nave y cámara.
  - `plano_foto.py`: la vista frontal ortográfica del depósito que encaja con el plano SVG (es la que usa la web).
  - `montaje.py`, `giro.py`, `bodega.py`, `modelo.py`: escenas preparadas para otras secciones (montaje, giro 360°, recorrido por bodega y modelos) que ahora no se usan.
  - `render_todo.sh`: renderiza todo y lo convierte a WebP.

## Ver en local

```bash
cd caldereria-manzano-v2
python3 -m http.server
# abrir http://localhost:8000
```

## Volver a renderizar el depósito del plano

Se necesita Python con el módulo de Blender (`pip install bpy`, Blender 5.3) y ffmpeg.

```bash
python3 -m venv bl && ./bl/bin/pip install bpy
cd caldereria-manzano-v2/blender
../../bl/bin/python plano_foto.py --out out/plano/deposito.png
ffmpeg -i out/plano/deposito.png -c:v libwebp -quality 85 ../assets/deposito-plano.webp
```

## Pendiente para la versión final

- Fotos reales del taller, de las instalaciones y de los proyectos.
- Confirmar las cifras (15 países, ~80 profesionales), las capacidades y las medidas de los modelos.
- Ajustar el modelo 3D a un depósito real de Manzano si nos pasan un plano.
