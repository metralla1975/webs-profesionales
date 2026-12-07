# Huertas Premium Cars · propuesta de web

Propuesta de diseño para enseñar a **Huertas Premium Cars** (compraventa de coches de ocasión en Cañete de
las Torres, Córdoba). HTML, CSS y JS sin compilación. El stock, las fotos y el logotipo se han tomado de su
web actual (huertaspremiumcars.com); las escenas del principio se reproducen como secuencias de fotogramas
controladas por el scroll.

> **Aviso visible en la demo:** "Propuesta de diseño · No es la web oficial de Huertas Premium Cars"
> (barra superior y pie). Quitarlo solo cuando el cliente apruebe la web. No publicar en abierto hasta
> entonces.

## Ver en local

```bash
cd concesionario
python3 -m http.server 8080
# abrir http://localhost:8080
```

No hace falta instalar nada: GSAP 3 + ScrollTrigger y Lenis están en `vendor/`, y las tipografías
(Unbounded, Manrope e Instrument Serif, licencia OFL) en `fonts/`. La web no carga nada de terceros ni usa cookies.

## Qué hay en cada sección

| # | Sección | Qué hace | Archivos |
|---|---------|----------|----------|
| — | Carga | Logotipo y barra de progreso; abre la web cuando la primera escena lleva un 35 % (o a los 7 s). | `js/app.js` |
| 1 | Hero (`#inicio`) | Escena fijada al scroll con título animado por palabras y botones "Ver coches" / "Tasar mi coche", y dos mensajes que entran y salen. **Ahora:** foto real de su fachada con un acercamiento lento. **Con el vídeo de IA:** secuencia de 160 fotogramas. | `img/escenas/hero.webp`, `frames/hero/` |
| 2 | Revisado de verdad (`#revision`) | Etiquetas Motor, Frenos, Neumáticos, Batería y Electrónica que aparecen y se marcan con check, contador 0→150 y cierre "Revisión de 150 puntos". **Ahora:** foto real de un salpicadero y etiquetas en columna. **Con vídeo:** las etiquetas siguen al coche (`puntos.json`). | `img/escenas/revision.webp`, `frames/revision/` |
| 3 | Stock (`#coches`) | Los 26 vehículos reales. Filtros (marca, año, km, tipo, cambio, etiqueta DGT; el de precio y combustible se ocultan solos si no aportan) y orden. Tarjetas con foto, "Consultar precio" o precio y cuota, y chips. Ficha con galería (flechas, miniaturas, deslizar en móvil), resumen, equipamiento, historial, garantía, WhatsApp con el coche ya escrito y "Reservar visita". El giro 360° aparece solo en los coches que lo tengan. | `data/coches.json`, `js/stock.js`, `img/coches/` |
| 4 | Financiación (`#financiacion`) | Barras de precio, entrada y plazo; cuota orientativa y ejemplo representativo con TIN, TAE (con la comisión de apertura), importe total adeudado y precio total a plazos. | `js/financiacion.js` |
| 5 | Tasación (`#tasacion`) | 4 pasos con barra de progreso: matrícula o marca/modelo → año y km → estado (+ fotos opcionales) → contacto. Validación con avisos claros, resumen final y "te llamamos en 24 h". | `js/formularios.js` |
| 6 | Garantía y confianza (`#garantia`) | Lo que ya dicen en su web: 12 meses de garantía, kilometraje certificado, envío a toda España, único propietario. Contadores (47 años, nº de coches en stock, 150 puntos, 12 meses) y opiniones **de ejemplo marcadas como "Ejemplo"**. | `index.html` |
| 7 | Contacto (`#contacto`) | Mapa (ilustración que abre OpenStreetMap), horario, dos teléfonos, WhatsApp, email y formulario de cita. Botón flotante de WhatsApp en móvil. | `index.html`, `js/formularios.js` |
| — | Legal | `aviso-legal.html`, `privacidad.html`, `cookies.html` (borradores). Casilla de privacidad obligatoria. Los formularios **no envían nada** en la demo y lo dicen en una línea pequeña. | |

Identidad: grafito #0E0F12 + rojo del logotipo #E31E25 (para texto sobre oscuro, #FF5A5F, que cumple
contraste AA). Logotipos en `img/marca/` (`logo-claro.webp` es su logo con las letras pasadas a blanco
para fondo oscuro; `logo-oscuro.webp` el original; `escudo.webp` el emblema), favicon y `img/og.jpg`.

Detalles: cursor propio solo con ratón, botones magnéticos y subrayados animados. En móvil no hay cursor
ni efectos magnéticos. Con "reducir movimiento" no hay escenas fijadas y todo sigue funcionando.

SEO: título y descripción por sección, Open Graph, datos estructurados `AutoDealer` y `Car` generados
desde `coches.json` (sin `price` cuando el precio es "Consultar").

## Stock: de su web a `data/coches.json`

`herramientas/importar_web_cliente.py` lee la API pública de su tienda WooCommerce y genera
`coches.json` y las fotos WebP (1080 px y miniatura de 540 px, cuadradas como las originales):

```bash
curl -s "https://huertaspremiumcars.com/wp-json/wc/store/v1/products?per_page=100" -o productos.json
# descargar las fotos de cada producto (images[].src) a fotos/<slug>/01.jpg, 02.jpg…
python3 herramientas/importar_web_cliente.py productos.json fotos
python3 herramientas/generar_seo.py https://huertaspremiumcars.com/
```

Saca de la descripción de cada anuncio: modelo y versión, año, km, cambio, combustible, CV, plazas, el
párrafo de resumen, la lista de equipamiento (líneas con ✔️) y el historial (único propietario,
nacional, km certificados, libro de mantenimiento). Lo que no publican queda vacío o marcado:

- `"precio": null` → la web muestra "Consultar precio" y oculta la cuota. Solo el Discovery Sport
  publica precio (17.900 €) en su descripción.
- `"etiqueta"` es una **estimación** por combustible y año (`"etiqueta_estimada": true`, y la web pone
  "(estimada)").
- `"giro360": 0` → la ficha no muestra la pestaña 360°. Para añadirlo: 24 fotos en
  `img/coches/<id>/360/01.webp…` (o un vídeo orbital: `herramientas/video_a_fotogramas.sh giro.mp4
  img/coches/<id>/360 24`) y poner `"giro360": 24`.

Campos de cada coche: `id` (carpeta de fotos), `ref` (id del producto en su web; ordena por novedad),
`marca`, `modelo`, `version`, `anio`, `km`, `combustible`, `cambio`, `etiqueta`, `cv`, `precio`,
`categoria` (Turismo, SUV y 4x4, Todoterreno, Furgoneta), `plazas`, `resumen`, `equipamiento[]`,
`historial{}`, `garantia_meses`, `fotos`, `giro360`, `origen_url`. Opcional: `alta` ("AAAA-MM-DD", pone
"Recién llegado" 7 días). Las condiciones de la cuota están en `"financiacion"`.

## Hero y revisión con vídeo de IA

Prompts en `PROMPTS_IA.md`. Con el vídeo hecho:

```bash
bash herramientas/video_a_fotogramas.sh hero.mp4 frames/hero          # 160 fotogramas 001…160.webp
bash herramientas/video_a_fotogramas.sh revision.mp4 frames/revision
```

y en `index.html` añadir `data-fotogramas` al `<canvas id="canvas-hero">` (o `canvas-revision`). Sin
ese atributo la escena usa la foto fija y no pide fotogramas. Para la revisión con vídeo hace falta
`frames/revision/puntos.json` con la posición de cada etiqueta (lo genera `revision.py` en Blender; con un
vídeo de IA se marca a mano).

## Alternativa: renderizar el 3D con Blender

La vía principal para el hero y la revisión es el vídeo de IA (arriba). Los scripts de Blender siguen
sirviendo de alternativa; el rótulo de la nave ya dice "HUERTAS PREMIUM CARS" y el acento es el rojo de la
marca. `estudio.py` (fotos de estudio de coches genéricos) ya no hace falta: el stock usa las fotos reales.

Requisitos: Python 3.11+ y `ffmpeg`.

```bash
python3 -m venv bl && ./bl/bin/pip install bpy           # Blender 5.x como módulo
python3 concesionario/blender/descargar_polyhaven.py     # texturas, HDRI y modelos CC0 → blender/ph/ (fuera de git)
```

Si el entorno tiene la red limitada, hay que permitir `api.polyhaven.com` y `dl.polyhaven.org`
(la API devuelve 403 sin cabecera User-Agent; el script ya la envía).

Todos los scripts aceptan `--out --w --h --samples --frames --only N` (con `--only` renderizan
fotogramas sueltos de prueba, p. ej. `--only 1,50,100,160`). Se ejecutan desde `concesionario/`:

```bash
BL=../bl/bin/python
# prueba rápida: 4 fotogramas a 640×360 con 12 muestras
$BL blender/hero.py --out /tmp/prueba --w 640 --h 360 --samples 12 --only 1,50,100,160

# escenas completas (Cycles en CPU, denoise, AgX "Medium High Contrast")
$BL blender/hero.py     --out blender/render/hero     --w 1280 --h 720 --samples 24 --frames 160
$BL blender/revision.py --out blender/render/revision --w 1280 --h 720 --samples 24 --frames 160

bash blender/convertir.sh      # PNG → WebP en frames/<escena>/001.webp… e img/coches/<id>/…
# o todo seguido:
BL=$BL bash blender/render_todo.sh
```

Tiempos orientativos con 4 núcleos: unos 20–35 s por fotograma a 1280×720 con 24 muestras
(160 fotogramas ≈ 1 h por escena). Los renders se pueden
reanudar: los fotogramas que ya existen se saltan. Los PNG de render (`blender/render/`) y las descargas
de Poly Haven (`blender/ph/`) no se suben a git; sí los scripts y los WebP.

### Cómo están hechos

- `blender/escena3d.py`: librería común: `render_setup()`, materiales (PBR de Poly Haven, pintura
  Principled con capa *Coat* y flake con ruido, cristal, goma, metal), primitivas, luces, mundo HDRI,
  cámara con Track-To hacia un vacío animado y profundidad de campo (f/11 en planos generales, f/2.4 en
  primeros planos), importador glTF (cuelga lo importado de un vacío raíz) y el **coche genérico**.
- **El coche** está modelado por código: la carrocería se genera por secciones transversales
  (superelipses) a lo largo del coche, con subdivisión, arcos de rueda por booleana y faros, pilotos y
  rejilla como cintas pegadas a la superficie; ruedas por revolución (neumático, llanta de radios, disco y
  pinza). Hay cuatro siluetas (compacto, berlina, SUV y familiar). No copia ninguna marca: sin rejillas,
  emblemas ni rasgos reconocibles.
- **Holograma → chapa** (`revision.py` + `grupo_holo()`): todos los materiales del coche pasan por un
  grupo de nodos con dos nodos *Value* animados (`corte_holo` y `corte_chapa`) que comparan la Z del
  mundo. Por debajo del primer corte la chapa pasa a holograma (Wireframe + Layer Weight sobre emisión
  cian, mezclado con Transparent); el segundo corte la devuelve a chapa. El anillo de luz de cada corte es
  un Map Range sobre `abs(z − corte)`. `transparent_max_bounces = 64`. Las piezas internas solo existen
  como holograma y se ocultan con claves de `hide_render` antes de aparecer.
- **Pantalla de diagnóstico animada:** se generan 31 imágenes y se crea una carpeta con un enlace por
  fotograma de render (`blender/render/diag/seq/001.png…`) que apunta a la imagen que toca; la textura usa
  esa secuencia 1:1 (animar `frame_offset` no funciona).
- `revision.py` también escribe `puntos.json` con la posición en pantalla de cada sistema revisado en cada
  fotograma; la web la usa para colocar las etiquetas HTML encima del canvas.

## Licencias y procedencia

| Recurso | Origen | Licencia |
|---------|--------|----------|
| Logotipos, fotos de los vehículos y textos de los anuncios | huertaspremiumcars.com (del cliente) | Del cliente; usados solo para esta propuesta |
| Escenas 3D (alternativa) | Modeladas por código en `blender/` | Del proyecto |
| HDRI, texturas y modelos de Poly Haven (solo para el 3D) | Poly Haven | CC0 |
| Tipografías Unbounded (titulares), Manrope (texto) e Instrument Serif cursiva (palabras destacadas) | Fontsource (Google Fonts) | SIL OFL 1.1 (`fonts/OFL-*.txt`) |
| GSAP 3 + ScrollTrigger | gsap.com | Licencia estándar de GSAP, uso gratuito |
| Lenis | darkroom.engineering | MIT |

## Pendiente de confirmar con el cliente

- **Año de fundación:** su web dice "desde 1978" y "47 años", pero el logotipo pone "DESDE 1987". La
  demo usa 1978 en los textos.
- **Precios:** todos los anuncios dicen "Consultar" (salvo el Discovery Sport). ¿Quieren publicarlos?
  La web ya está preparada para enseñar precio y cuota.
- **Etiqueta DGT** de cada coche (ahora estimada).
- "Revisión de 150 puntos": su web habla de "exhaustiva revisión mecánica", no de un número de puntos.
- Tasación en 24 h y "puedes dejarlo como parte del pago": confirmar que lo ofrecen.
- Condiciones de financiación (TIN 7,99 %, comisión 3 %, 84 meses): son de ejemplo.
- Horario de fin de semana (su web dice "con cita concertada" para sábado y domingo).
- Permiso para usar sus fotos (llevan su marca de agua y matrículas visibles) en la versión final.
- Titular, NIF y textos legales (los borradores tienen huecos `[…]`).

## Pendiente para la versión final

- [ ] Vídeos de IA del hero y la revisión (o fotos/vídeo propios de la nave y del taller).
- [ ] Opiniones reales y verificadas (por ejemplo, de Google), con permiso, y quitar las de ejemplo.
- [ ] Conectar los formularios a su email o a un servicio de envío, con antispam, y quitar la línea
      "Demo: este formulario no envía ningún dato".
- [ ] Textos legales revisados por su asesor.
- [ ] Sincronizar el stock automáticamente con WooCommerce (el importador ya lo hace a mano) o un panel.
- [ ] Coordenadas exactas para el mapa.
- [ ] Quitar la barra "Propuesta de diseño · No es la web oficial" y el `noindex` de las páginas legales.
- [ ] `sitemap.xml` y `robots.txt` con el dominio final.
