# Huertas Premium Cars · propuesta de web

Propuesta de diseño para enseñar a **Huertas Premium Cars** (compraventa de coches de ocasión en Cañete de
las Torres, Córdoba). HTML, CSS y JS sin compilación ni librerías. El stock, las fotos y el logotipo se
han tomado de su web actual (huertaspremiumcars.com). Diseño claro y sobrio, al estilo de los portales de
coches profesionales: fondo blanco, rojo solo en botones y detalles, una sola familia tipográfica.

> **Aviso visible en la demo:** "Propuesta de diseño · No es la web oficial de Huertas Premium Cars"
> (barra superior y pie). Quitarlo solo cuando el cliente apruebe la web. No publicar en abierto hasta
> entonces.

## Ver en local

```bash
cd concesionario
python3 -m http.server 8080
# abrir http://localhost:8080
```

No hace falta instalar nada: las tipografías (Inter Tight para titulares, Inter para texto e Instrument Serif
cursiva para los destacados, licencia OFL) están en `fonts/`. La web no carga nada de terceros ni usa cookies.

Para enseñarla sin servidor (un solo archivo que se abre con doble clic o se manda por correo):

```bash
python3 herramientas/empaquetar.py   # → dist/huertas-demo.html (≈12 MB: fotos del stock a 540 px, los 135 fotogramas de la revisión y los recortes del escaparate incrustados)
```

## Velocidad de carga

Medido en Chromium con la CPU frenada ×4 (≈ un móvil de gama media) y el archivo abierto desde disco, mediana de 5 aperturas:

| | Archivo único antes | Archivo único ahora | Carpeta en un servidor |
|---|---|---|---|
| Tamaño | 19,2 MB | 12,3 MB | 1,1 MB en la primera carga (el resto va bajo demanda) |
| Móvil: el titular de la portada empieza a animarse | 3,1 s | 0,7 s | 0,5 s |
| Móvil: página lista (`DOMContentLoaded`) | 3,3 s | 1,7 s | 0,5 s |
| Escritorio: titular / página lista | 0,8 s / 0,8 s | 0,13 s / 0,4 s | 0,1 s / 0,1 s |

Qué se hizo:

- **Archivo único ordenado:** antes todas las imágenes (18 MB) iban dentro de un único objeto JavaScript que el navegador tenía que analizar entero antes de ejecutar nada,
  así que en un móvil lento el titular tardaba unos 3 s en animarse. Ahora van primero la página y el código, y después las imágenes, cada una en su propio
  `<data hidden id="d:ruta" value="…">` (el navegador las lee sin analizarlas como código; leer un atributo es ~40 % más rápido que leer un `<script type="text/plain">`).
  `window.__IMG[ruta]` las devuelve cuando hacen falta. Está explicado en `herramientas/empaquetar.py`.
- **Fotogramas 3D de la revisión: 7,3 → 2,7 MB (−62 %).** El peso estaba en la transparencia: con `alpha_quality=90` WebP guarda unos 176 niveles de alfa y ocupa casi todo el archivo;
  con 70 deja 16 niveles y el borde se ve igual (error medio de 42,6 dB frente a los PNG originales, el peor fotograma 41 dB; con 90 eran 43,5 dB). Se regeneran desde los PNG con `blender/convertir_piezas.sh`.
- **Fotos pequeñas del stock: calidad 76 → 68 (−14 %).** `herramientas/optimizar_imagenes.py` las regenera desde las grandes (repetirlo no acumula pérdida).
- La foto del Kia de la revisión (debajo de la portada) se carga con `loading="lazy"` y el titular de la portada empieza 150 ms antes.
- **Recortes del escaparate (2 MB):** se dejan como están; bajar más la calidad se nota en el borde del coche.

Si se publica en un servidor: activar compresión (gzip o brotli: HTML, CSS y JS bajan a una cuarta parte) y caché larga para `img/`, `fonts/`, `css/` y `js/`. Abrir la carpeta desde un servidor
es mucho más rápido que mandar el archivo único, porque el navegador solo baja lo que enseña.

## Qué hay en cada sección

| Sección | Qué hace | Archivos |
|---------|----------|----------|
| Portada (`#inicio`) | Foto a pantalla completa con el texto a la izquierda (mayúsculas finas + cursiva Instrument Serif), cabecera transparente que pasa a blanca al bajar, botones "Encontrar mi coche" y "Hacer el test", y barra inferior con "Descubre", cifras y "Ver el stock". Fondo: una sola imagen (`img/escenas/hero-portada.webp`, 2560×1440): un escaparate oscuro con un coupé negro mate y una línea de luz roja detrás. En escritorio va a pantalla completa con el texto sobre la pared oscura; en tableta y móvil queda arriba (solo la ventana del coche) y el texto empieza debajo. Ver "Imagen de la portada". | `index.html`, `img/escenas/` |
| Test (`#test`) | "¿Qué coche te encaja?": 4 preguntas (uso, plazas, cambio, prioridad). Puntúa cada coche del stock y enseña los 3 con más afinidad; desde ahí se ve el stock filtrado o se pasa al formulario de cita con la búsqueda ya escrita en el mensaje. | `js/test.js` |
| Stock (`#coches`) | Los 26 vehículos reales en dos vistas (pestañas **Escaparate** / **Lista y filtros**). **Escaparate**: un coche grande (hoy recortado de su foto real; cuando lleguen, imagen de IA de perfil marcada como "Imagen ilustrativa"), con el modelo en gigante detrás; se elige con flechas, teclado, deslizando el dedo o con la tira de miniaturas, y con chips por tipo. Al cambiar de coche, el coche y el nombre entran y salen por lados contrarios y el fondo toma el tono del coche. Debajo: datos, precio (o "Precio a consultar"), "Ver ficha" y "Pedir cita". **Lista**: filtros en columna fija (en móvil, panel a pantalla completa): búsqueda, marca, tipo, cambio, combustible, etiqueta DGT, año, precio y km, con el número de coches de cada opción; orden; se muestran 6 y "Mostrar más". Las dos vistas comparten los filtros. | `data/coches.json`, `data/escaparate.json`, `js/stock.js`, `js/escaparate.js`, `img/coches/`, `img/escaparate/` |
| Ficha (`#coche/<id>`) | Página propia de cada coche, enlazable y compatible con "atrás": galería en mosaico + visor a pantalla completa (teclado y deslizar), datos, resumen, equipamiento, historial, garantía, caja fija con precio/cuota, WhatsApp con el coche ya escrito, "Pedir cita" (llega al formulario con el coche elegido), compartir y coches parecidos. | `js/stock.js`, `js/app.js` |
| Revisión (`#revision`) | Sección fija en pantalla con 5 pasos (motor, frenos, neumáticos, batería, ITV y documentación). Cada paso muestra su pieza en 3D (renderizada con Blender, `img/revision/`) y **el scroll mueve la cámara**: orbita alrededor de la pieza y se acerca, y al llegar al final del tramo aparece el sello "Revisado". El último paso termina con una **foto real** de un coche del stock (zoom y paneo con el scroll) enlazada a su ficha. Sin movimiento o sin JS se ven los 5 pasos seguidos con la foto. | `index.html`, `js/app.js`, `blender/piezas.py` |
| Financiación (`#financiacion`) | Barras de precio, entrada y plazo; cuota orientativa y ejemplo representativo con TIN, TAE (con la comisión de apertura), importe total adeudado y precio total a plazos. | `js/financiacion.js` |
| Tasación (`#tasacion`) | 4 pasos: matrícula o marca/modelo → año y km → estado (+ fotos opcionales) → contacto. Validación con avisos claros y resumen final. | `js/formularios.js` |
| Opiniones (`#opiniones`) | Tres opiniones **de ejemplo, marcadas como "Ejemplo"**. | `index.html` |
| Contacto (`#contacto`) | Dirección, teléfonos, WhatsApp, email, horario, mapa (abre OpenStreetMap) y formulario de cita. Botón flotante de WhatsApp. | `index.html`, `js/formularios.js` |
| Legal | `aviso-legal.html`, `privacidad.html`, `cookies.html` (borradores). Casilla de privacidad obligatoria. Los formularios **no envían nada** en la demo y lo dicen en una línea pequeña. | |

Identidad: alterna secciones oscuras (#0D0E10: portada, elige, financiación, franja de confianza, pie) con blancas y gris piedra (#F5F5F2), texto casi negro (#121315) y el rojo del logotipo (#D71920)
solo en botones y detalles. Logotipos en `img/marca/` (`escudo-oscuro.webp` para la cabecera clara,
`logo-claro.webp` para el pie oscuro), favicon y `img/og.jpg`.

Movimiento con el scroll (sin librerías, en `js/app.js`): el hero se queda fijo y el resto sube como una
cortina (solo en pantallas grandes); la revisión es una sección fija donde el scroll mueve la cámara alrededor de cada pieza en 3D; los títulos grandes entran palabra
a palabra; las tarjetas del stock entran de una en una. Sin cursor propio ni botones magnéticos. Con "reducir
movimiento" todo aparece sin animar.

SEO: título y descripción por sección, Open Graph, datos estructurados `AutoDealer` y `Car` generados
desde `coches.json` (sin `price` cuando el precio es "Consultar").

## Escaparate: coches recortados

El escaparate (`js/escaparate.js`) enseña cada coche grande, con su modelo en gigante detrás. **Hoy usa recortes de las fotos reales** del stock; el plan es
cambiarlos por **imágenes de IA de perfil, las 26 con el mismo estilo** (kit y prompts en `PROMPTS_IA.md`, sección 3). La web marca esas imágenes como
"Imagen ilustrativa" y avisa de que las fotos reales están en la ficha, que sigue usando solo fotos reales (el cliente tiene que ver el vehículo que compra).
Todo se genera con `herramientas/recortar_coches.py`:

```bash
python3 -m venv /tmp/rb && /tmp/rb/bin/pip install "rembg[cpu]" pillow numpy scipy      # una vez (el modelo, ~220 MB, se baja solo)
/tmp/rb/bin/python herramientas/recortar_coches.py --hoja /tmp/hoja.jpg --candidatas /tmp/candidatas.jpg
/tmp/rb/bin/python herramientas/recortar_coches.py --solo kia-xceed-2024-4712 --foto kia-xceed-2024-4712=1   # un coche, forzando la foto
```

Sin `--origen` prueba las fotos 01 y 02 de cada coche, se queda con la que sale entera (si no, difumina el borde cortado contra el suelo), limpia la máscara,
quita el halo del borde y calcula el tono dominante (el fondo del escaparate lo toma; los blancos, grises y negros lo dejan neutro). Escribe
`img/escaparate/<id>.webp` (recorte con transparencia), `<id>-s.webp` (miniatura) y `data/escaparate.json` (foto usada, tamaño, lados cortados, tono y,
si es de IA, `"origen": "ia"`). Un coche que aún no tenga recorte se enseña con su foto en un marco redondeado, así que añadir coches al stock no rompe
nada: basta volver a ejecutar el script.

**Imágenes de IA con el mismo estilo para todos los coches:**

```bash
python3 herramientas/kit_ia.py                 # dist/kit-imagenes-ia.zip: una carpeta por coche (2 fotos + prompt ya rellenado), LEEME.txt y tabla.csv
/tmp/rb/bin/python herramientas/recortar_coches.py --origen /ruta/a/las/imagenes --hoja /tmp/hoja.jpg    # <id>.png (o .jpg/.webp) por coche
```

El kit da a la IA siempre lo mismo (imagen de referencia de estilo + las 2 fotos exteriores del coche + un único prompt) para que salgan idénticas en cámara,
luz y fondo. `--origen` recorta cada imagen (o usa su transparencia si la trae), la marca como `"origen": "ia"` y deja como estaban los coches sin imagen. El color
y los rasgos de cada coche están en `herramientas/kit_ia_rasgos.json`.

## Imagen de la portada

La portada usa **una sola imagen**, `img/escenas/hero-portada.webp`, que sale de `herramientas/fuentes/hero-showroom.jpg` (1024×576, generada con IA: escaparate oscuro,
coupé negro mate a la derecha, línea de luz roja detrás y pared oscura a la izquierda para el texto; el prompt está en `PROMPTS_IA.md`, "C"):

```bash
python3 -m venv /tmp/sr && /tmp/sr/bin/pip install numpy pillow onnx onnxruntime          # una vez
/tmp/sr/bin/python herramientas/hero_desde_imagen.py herramientas/fuentes/hero-showroom.jpg
```

Como el hero ocupa toda la pantalla y la imagen es pequeña, `hero_desde_imagen.py` la sube ×4 con Real-ESRGAN (`herramientas/subir_resolucion.py`: sin PyTorch ni
tarjeta gráfica, unos 7 s; los pesos, 5 MB, se bajan solos a `/tmp/huertas-sr/` y no se suben al repositorio), la mezcla con una ampliación normal para que los brillos
no queden "dibujados", le añade un grano muy fino (en un fondo casi negro el degradado limpio se comprime en bandas) y la guarda en WebP calidad 90 (≈ 130 KB; por debajo de 85
se ven bloques en lo oscuro). Para cambiarla basta ejecutar lo mismo con otra imagen: el coche tiene que quedar entre el 44 % y el 94 % del ancho y con las ruedas por encima del
80 % del alto; si no, hay que retocar los degradados del bloque "v9". (Una imagen original de 2000 px o más saldría más nítida que esta, que parte de 1024 px.)

Cómo se coloca (bloque "v9" del hero en `css/estilos.css`):

- **Escritorio:** a pantalla completa. Un degradado oscurece solo la parte izquierda (se apaga antes del morro del coche, sobre el 41 % del ancho) para que el texto y las franjas de luz
  del techo no compitan, y el titular baja de tamaño en pantallas anchas para no pisar el coche. En ventanas casi cuadradas (iPad en horizontal) la foto se desplaza y se recorta algo la parte trasera.
- **Tableta y móvil (hasta 960 px):** la foto ocupa la parte de arriba (proporción 1,1:1 en tableta y 1,05:1 en móvil, para que el coche quede centrado con margen), enseña solo la ventana del coche
  (`object-position`) y se funde con el negro; el texto empieza justo debajo de las ruedas. Una máscara apaga las últimas filas de la caja para que no quede ninguna línea de foto sin degradado
  en pantallas de escala fraccionaria.
- **Aviso:** el coche de esta imagen recuerda a un modelo concreto (por el doble riñón de la parrilla y las llantas, aunque no se ve ningún emblema) y no es del stock: es ambiente ilustrativo de la propuesta.
  En la web definitiva conviene una foto real del escaparate de Huertas. Para una imagen sin rasgos de marca, el prompt A de `PROMPTS_IA.md` pide un coche genérico sin emblemas.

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

## Vídeo de IA (opcional)

Prompts en `PROMPTS_IA.md`. El diseño actual no lo necesita: la portada usa una foto real. Si se hace el
vídeo, puede ir de fondo en la foto de la portada (`<video muted autoplay loop playsinline>` con la foto
como `poster`). `herramientas/video_a_fotogramas.sh` sigue disponible para sacar fotogramas WebP.

## Piezas 3D de la revisión (en uso)

`blender/piezas.py` modela por código el motor, el disco y la pinza de freno, el neumático con su llanta, la batería y el libro de mantenimiento con la
tarjeta ITV y la llave (sin marcas ni logotipos reales). Cada pieza se renderiza como una secuencia de 27 fotogramas con **movimiento de cámara**
(órbita, travelling hacia el objeto y grúa; ver `MOV` en el script), con fondo transparente, sombra suave y contraluces rojos. La web dibuja en un
`<canvas>` el fotograma que toca según el scroll.

```bash
BL=../bl/bin/python        # venv con `pip install bpy`
$BL blender/piezas.py --out blender/render/piezas --w 960 --h 600 --samples 40 --frames 27     # ≈ 15–20 s por fotograma con 4 núcleos
$BL blender/piezas.py --out /tmp/prueba --w 640 --h 400 --samples 16 --solo bateria --only 1,14,27   # prueba rápida
bash blender/convertir_piezas.sh                       # PNG → WebP con transparencia en img/revision/<pieza>-NN.webp
```

El coche completo del último paso **no** es 3D: es una foto real del stock (`img/coches/kia-xceed-2024-4712/01.webp`), enlazada a su ficha.
Para cambiarlo, edita el `<a class="rev__foto" id="rev-foto">` de `index.html`. Los PNG de render no se suben a git; sí el script y los WebP.

## Alternativa: renderizar el 3D con Blender

(De la versión anterior con escenas al scroll; el diseño actual no usa los fotogramas.)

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
| Tipografías Inter Tight (titulares), Inter (texto) e Instrument Serif cursiva (destacados) | Fontsource (Google Fonts) | SIL OFL 1.1 (`fonts/OFL-*.txt`) |

## Pendiente de confirmar con el cliente

- **Año de fundación:** su web dice "desde 1978" y "47 años", pero el logotipo pone "DESDE 1987". La
  demo usa 1978 en los textos.
- **Precios:** todos los anuncios dicen "Consultar" (salvo el Discovery Sport). ¿Quieren publicarlos?
  La web ya está preparada para enseñar precio y cuota.
- **Etiqueta DGT** de cada coche (ahora estimada).
- Revisión: su web habla de "exhaustiva revisión mecánica"; la demo no da un número de puntos.
- Tasación en 24 h y "puedes dejarlo como parte del pago": confirmar que lo ofrecen.
- Condiciones de financiación (TIN 7,99 %, comisión 3 %, 84 meses): son de ejemplo.
- Horario de fin de semana (su web dice "con cita concertada" para sábado y domingo).
- Permiso para usar sus fotos (llevan su marca de agua y matrículas visibles) en la versión final.
- Titular, NIF y textos legales (los borradores tienen huecos `[…]`).

## Pendiente para la versión final

- [ ] Fotos propias sin marca de agua (exposición, taller) y, si se quiere, vídeo de fondo en la portada.
- [ ] Opiniones reales y verificadas (por ejemplo, de Google), con permiso, y quitar las de ejemplo.
- [ ] Conectar los formularios a su email o a un servicio de envío, con antispam, y quitar la línea
      "Demo: este formulario no envía ningún dato".
- [ ] Textos legales revisados por su asesor.
- [ ] Sincronizar el stock automáticamente con WooCommerce (el importador ya lo hace a mano) o un panel.
- [ ] Coordenadas exactas para el mapa.
- [ ] Quitar la barra "Propuesta de diseño · No es la web oficial" y el `noindex` de las páginas legales.
- [ ] `sitemap.xml` y `robots.txt` con el dominio final.
