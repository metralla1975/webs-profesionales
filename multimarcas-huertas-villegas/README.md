# Multimarcas Huertas Villegas · propuesta de web

Propuesta de diseño para enseñar a **Multimarcas Huertas Villegas** (compraventa de coches de ocasión en Cañete de las Torres, Córdoba).
HTML, CSS y JS sin compilación ni librerías. Es una copia de `concesionario/` (la propuesta para Huertas Premium Cars) con otra marca:
el logotipo sale de su perfil público de TikTok y los datos del negocio, de registros y directorios públicos (tabla de abajo).
**Los coches, las fotos y los recortes del escaparate son de muestra**: vienen de huertaspremiumcars.com, no son su stock y la web lo dice.
Diseño claro y sobrio, al estilo de los portales de coches profesionales: fondo blanco, rojo solo en botones y detalles, una sola familia tipográfica.

> **Aviso visible en la demo:** "Propuesta de diseño · No es la web oficial de Multimarcas Huertas Villegas"
> (barra superior y pie). Quitarlo solo cuando el cliente apruebe la web. No publicar en abierto hasta
> entonces.

## De dónde salen los datos de esta versión

| Dato | Valor en la demo | Fuente | Estado |
|------|------------------|--------|--------|
| Nombre y logotipo | Multimarcas Huertas Villegas; insignia circular roja, negra y blanca con un 4×4 y "Córdoba · Spain" | Captura de su perfil público de TikTok; el recorte es `herramientas/fuentes/logo-multimarcas.webp` | Del cliente; solo para esta propuesta |
| Razón social y NIF | Multimarcas Huertas Villegas, S.L. · B21731682 (solo en las páginas legales, con "[confirmar]", y la razón social en los datos estructurados) | Directorios de empresas (einforma, axesor, empresite, Datta Capital) y BORME de abril de 2025 | Sin confirmar con el cliente |
| Domicilio | Calle Molino, 35, 14660 Cañete de las Torres (Córdoba) | BORME, directorios y su ficha en coches.net | Coincide en varias fuentes |
| Teléfono | 605 023 994 (botones de llamar y de WhatsApp) | Dos directorios de empresas | **Sin confirmar** |
| Horario, email, redes | No se han encontrado: la demo dice "Consúltanos por teléfono o WhatsApp" y no pone email ni redes | — | Pendiente |
| Año de fundación | No se pone | La sociedad figura constituida el 24/03/2025; la web de Huertas Premium Cars (misma dirección, otro titular) dice "desde 1978" | Pendiente |
| 12 meses de garantía, kilómetros certificados, historial de mantenimiento | Se dicen tal cual | Su ficha en Milanuncios | Confirmar |

Estos datos vienen de resultados de búsqueda: las páginas de los directorios y de coches.net no se pudieron abrir desde la sesión de trabajo (red restringida; coches.net además bloquea las lecturas automáticas), así que conviene contrastarlos con el cliente.

**Relación con Huertas Premium Cars.** Comparten dirección y apellido, pero no parecen el mismo negocio: el aviso legal de huertaspremiumcars.com da como
titular a una persona física, los teléfonos son distintos y los coches de Multimarcas en coches.net y Milanuncios no son los de esa web. Antes de reutilizar nada de
ese stock (ni de sus fotos, que llevan su marca de agua) hay que confirmarlo con el cliente.

## Ver en local

```bash
cd multimarcas-huertas-villegas
python3 -m http.server 8080
# abrir http://localhost:8080
```

No hace falta instalar nada: las tipografías (Inter Tight para titulares, Inter para texto e Instrument Serif
cursiva para los destacados, licencia OFL) están en `fonts/`. La web no carga nada de terceros ni usa cookies.

Para enseñarla sin servidor (un solo archivo que se abre con doble clic o se manda por correo):

```bash
python3 herramientas/empaquetar.py   # → dist/multimarcas-huertas-villegas-demo.html (≈ 8,6 MB: fotos del stock a 540 px y recortes del escaparate incrustados)
```

## Velocidad de carga

Medido en Chromium con la CPU frenada ×4 (≈ un móvil de gama media), mediana de 5 aperturas. «Antes» es el archivo único de la primera versión (`concesionario/`, 19,2 MB); «ahora» y «carpeta» son esta versión, ya sin los fotogramas 3D:

| | Archivo único antes | Archivo único ahora | Carpeta en un servidor |
|---|---|---|---|
| Tamaño | 19,2 MB | 8,6 MB | 1,0 MB en la primera carga (el resto va bajo demanda) |
| Móvil: el titular de la portada empieza a animarse | 3,1 s | 0,6 s | 0,35 s |
| Móvil: página lista (`DOMContentLoaded`) | 3,3 s | 1,2 s | 0,36 s |
| Escritorio: titular / página lista | 0,8 s / 0,8 s | 0,09 s / 0,27 s | 0,07 s / 0,07 s |

Qué se hizo:

- **Archivo único ordenado:** antes todas las imágenes (18 MB) iban dentro de un único objeto JavaScript que el navegador tenía que analizar entero antes de ejecutar nada,
  así que en un móvil lento el titular tardaba unos 3 s en animarse. Ahora van primero la página y el código, y después las imágenes, cada una en su propio
  `<data hidden id="d:ruta" value="…">` (el navegador las lee sin analizarlas como código; leer un atributo es ~40 % más rápido que leer un `<script type="text/plain">`).
  `window.__IMG[ruta]` las devuelve cuando hacen falta. Está explicado en `herramientas/empaquetar.py`.
- **Sin fotogramas 3D:** la antigua sección de revisión llevaba 135 fotogramas WebP (2,7 MB; unos 3,6 MB dentro del archivo único). «Garantía y revisión» no lleva ninguna imagen pesada:
  el archivo único pasó de 12,3 a 8,6 MB y la página de escritorio es unos 3.300 px más corta.
- **Fotos pequeñas del stock: calidad 76 → 68 (−14 %).** `herramientas/optimizar_imagenes.py` las regenera desde las grandes (repetirlo no acumula pérdida).
- **Recortes del escaparate (2 MB):** se dejan como están; bajar más la calidad se nota en el borde del coche.

Si se publica en un servidor: activar compresión (gzip o brotli: HTML, CSS y JS bajan a una cuarta parte) y caché larga para `img/`, `fonts/`, `css/` y `js/`. Abrir la carpeta desde un servidor
es mucho más rápido que mandar el archivo único, porque el navegador solo baja lo que enseña.

## Qué hay en cada sección

| Sección | Qué hace | Archivos |
|---------|----------|----------|
| Portada (`#inicio`) | Foto a pantalla completa con el texto a la izquierda (mayúsculas finas + cursiva Instrument Serif), cabecera transparente que pasa a blanca al bajar, botones "Ver los coches" y "Hacer el test", y barra inferior con "Descubre", cifras y "Ver el stock". Portada **clara**: texto oscuro (el segundo renglón del titular, en cursiva y rojo del logotipo) sobre el muro blanco de un showroom con un SUV rojo. Fondo: una sola imagen (`img/escenas/hero-portada.webp`, 2560×1309). En escritorio va a pantalla completa con el texto en el hueco libre a la izquierda del coche; en ventanas casi cuadradas la foto baja y se hace más pequeña; en tableta y móvil queda arriba (solo la ventana del coche) y el texto empieza debajo. Al bajar, la portada se funde a blanco mientras sube la sección siguiente. Ver "Imagen de la portada". | `index.html`, `img/escenas/` |
| Test (`#test`) | "¿Qué coche te encaja?": 4 preguntas (uso, plazas, cambio, prioridad). Puntúa cada coche del stock y enseña los 3 con más afinidad; desde ahí se ve el stock filtrado o se pasa al formulario de cita con la búsqueda ya escrita en el mensaje. | `js/test.js` |
| Stock (`#coches`) | Los 26 vehículos reales en dos vistas (pestañas **Escaparate** / **Lista y filtros**). **Escaparate**: un coche grande (hoy recortado de su foto real; cuando lleguen, imagen de IA de perfil marcada como "Imagen ilustrativa"), con el modelo en gigante detrás; se elige con flechas, teclado, deslizando el dedo o con la tira de miniaturas, y con chips por tipo. Al cambiar de coche, el coche y el nombre entran y salen por lados contrarios y el fondo toma el tono del coche. Debajo: datos, precio (o "Precio a consultar"), "Ver ficha" y "Pedir cita". **Lista**: filtros en columna fija (en móvil, panel a pantalla completa): búsqueda, marca, tipo, cambio, combustible, etiqueta DGT, año, precio y km, con el número de coches de cada opción; orden; se muestran 6 y "Mostrar más". Las dos vistas comparten los filtros. | `data/coches.json`, `data/escaparate.json`, `js/stock.js`, `js/escaparate.js`, `img/coches/`, `img/escaparate/` |
| Ficha (`#coche/<id>`) | Página propia de cada coche, enlazable y compatible con "atrás": galería en mosaico + visor a pantalla completa (teclado y deslizar), datos, resumen, equipamiento, historial, garantía, caja fija con precio/cuota, WhatsApp con el coche ya escrito, "Pedir cita" (llega al formulario con el coche elegido), compartir y coches parecidos. | `js/stock.js`, `js/app.js` |
| Garantía y revisión (`#garantia`) | Sección clara y corta, sin scroll fijo ni imágenes pesadas, que sustituye a la antigua «Nada sale de aquí sin pasar por el taller» (5 pantallas de scroll con piezas en 3D). Lleva: un **informe de revisión de ejemplo** (con la etiqueta «Ejemplo» y marca de agua; vehículo y datos ilustrativos, matrícula y fecha tapadas) con 5 apartados —motor y caja, frenos y suspensión, neumáticos (uno en «Cambiados», para enseñar que se anota todo), batería y electrónica, ITV y documentación—, firma y sello; cuatro bloques con lo que incluye cada coche (revisión punto por punto, kilómetros certificados, 12 meses de garantía propia, historial de mantenimiento); dos botones («Pedir el informe de un coche», por WhatsApp con el mensaje ya escrito, y «Reservar visita») y cuatro preguntas habituales (`<details>`, sin JS). Al verlo por primera vez las marcas del informe se hacen una a una, se firma y cae el sello; con «reducir movimiento» o sin JS se ve ya terminado. **Todo lo que el negocio aún no ha confirmado va marcado `[confirmar]`** (etiqueta ámbar, clase `.pc`; también en la ficha): hay que quitarlas antes de publicar (ver «Pendiente de confirmar»). | `index.html` (`#garantia`), `css/estilos.css` (bloque «v11»), `js/app.js` |
| Financiación (`#financiacion`) | Barras de precio, entrada y plazo; cuota orientativa y ejemplo representativo con TIN, TAE (con la comisión de apertura), importe total adeudado y precio total a plazos. | `js/financiacion.js` |
| Tasación (`#tasacion`) | 4 pasos: matrícula o marca/modelo → año y km → estado (+ fotos opcionales) → contacto. Validación con avisos claros y resumen final. | `js/formularios.js` |
| Opiniones (`#opiniones`) | Tres opiniones **de ejemplo, marcadas como "Ejemplo"**. | `index.html` |
| Contacto (`#contacto`) | Dirección, teléfono, WhatsApp, mapa (abre OpenStreetMap) y formulario de cita. Botón flotante de WhatsApp (solo móvil; aparece al empezar a bajar para no tapar los botones de la portada). | `index.html`, `js/formularios.js`, `js/app.js` |
| Legal | `aviso-legal.html`, `privacidad.html`, `cookies.html` (borradores). Casilla de privacidad obligatoria. Los formularios **no envían nada** en la demo y lo dicen en una línea pequeña. | |

Identidad: la portada es clara y alterna con secciones oscuras (#0D0E10: elige, financiación, franja de confianza, pie), blancas y gris piedra (#F5F5F2), texto casi negro (#121315) y el rojo del logotipo (#E30613: el original, (230, 4, 16), algo más oscuro para llegar a 4,9:1 sobre blanco)
solo en botones y detalles. La insignia está en `img/marca/insignia.webp` (320 px; la usan la cabecera y el pie, y se ve bien sobre claro y sobre oscuro). La generan `favicon.png`, `apple-touch-icon.png` y el maestro
`herramientas/fuentes/logo-multimarcas.webp` (995 px, recortado de la captura con máscara circular); `img/og.jpg` sale de `herramientas/fuentes/og.html`
(abrirlo con la ventana a 1200×630 y hacer una captura en JPEG).

Movimiento con el scroll (sin librerías, en `js/app.js`): el hero se queda fijo y el resto sube como una
cortina (solo en pantallas grandes); el informe de revisión de ejemplo (`#garantia`) se completa una vez al verlo (marcas, firma y sello); los títulos grandes entran palabra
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

La portada usa **una sola imagen**, `img/escenas/hero-portada.webp` (2560×1309), que sale de `herramientas/fuentes/hero-showroom-luminoso.jpg` (1344×756, generada con IA con el
prompt D2 de `PROMPTS_IA.md`: showroom blanco y luminoso, SUV rojo a la derecha, muro blanco liso a la izquierda para el texto, una pick-up blanca y una berlina plateada al fondo):

```bash
python3 -m venv /tmp/sr && /tmp/sr/bin/pip install numpy pillow onnx onnxruntime          # una vez
/tmp/sr/bin/python herramientas/hero_desde_imagen.py herramientas/fuentes/hero-showroom-luminoso.jpg --ampliar-izq 0.10 --grano 0.8
```

`hero_desde_imagen.py` hace cuatro cosas:

1. **Amplía el muro un 10 % por la izquierda** (`--ampliar-izq`): refleja las primeras columnas y sigue la línea del zócalo para que no se quiebre en el empalme. Así el coche queda más a la derecha
   (del 45 al 90 % del ancho de la imagen final) y el texto tiene sitio sin tener que hacerlo más pequeño. El muro y el suelo son lisos y el empalme no se nota.
2. La sube ×4 con Real-ESRGAN (`herramientas/subir_resolucion.py`: sin PyTorch ni tarjeta gráfica, unos 15 s; los pesos, 5 MB, se bajan solos a `/tmp/huertas-sr/` y no se suben al repositorio)
   y la mezcla con una ampliación normal para que los brillos no queden "dibujados".
3. Le añade un grano muy fino (en el muro y el suelo, lisos, un degradado limpio se comprime en bandas).
4. La guarda en WebP calidad 90 (≈ 190 KB). Si cambia la proporción de la imagen, hay que actualizar `width` y `height` de la `<img>` del hero en `index.html` (la orden imprime el tamaño).

Para cambiarla basta ejecutar lo mismo con otra imagen: el coche tiene que quedar a la derecha, con un muro liso a su izquierda y las ruedas por encima del 84 % del alto; si las cifras cambian,
hay que retocar `--car`, `object-position` y los degradados del bloque "v10". (Una imagen original de 2000 px o más saldría más nítida que esta, que parte de 1344 px.)

Cómo se coloca (bloque "v10" del hero en `css/estilos.css`):

- **Escritorio (≥ 961 px):** foto a pantalla completa con el texto oscuro sobre el muro. Un velo blanco aclara el muro (más contraste para el texto), el borde de arriba (la cabecera transparente
  lleva texto oscuro y debajo hay vigas negras) y el de abajo (las cifras). La columna del texto se ajusta al hueco libre a la izquierda del coche (`--col`, que depende de la proporción de la ventana:
  `--car` es el punto donde empieza el coche) y el titular escala con ella; el texto y el pie se alinean con la cabecera.
- **Ventana muy ancha (21:9):** la foto se recorta por arriba y por abajo; se enseña la parte de abajo para que las ruedas no queden bajo el velo del pie.
- **Ventana casi cuadrada (proporción ≤ 3:2, iPad en horizontal):** el texto no cabe a la izquierda del coche a pantalla completa. La foto baja a ocupar el 68 % de abajo (el coche, más pequeño),
  sube 64 px para que las ruedas no pisen el pie y se funde por arriba con el blanco.
- **Tableta y móvil (hasta 960 px):** la foto ocupa la parte de arriba (proporción 1,1:1 en tableta y 1,05:1 en móvil), enseña solo la ventana del coche (`object-position`) y se funde con el blanco;
  el texto empieza justo debajo de las ruedas. Una máscara apaga las últimas filas de la caja para que no quede ninguna línea de foto sin degradado en pantallas de escala fraccionaria.
  En pantallas de 360 px o menos la marca y el teléfono se estrechan para que quepa el botón del menú.
- **Cortina:** al bajar, el hero se queda quieto, su texto se apaga y la foto se funde a blanco mientras sube la sección siguiente (oscura).
- **Aviso:** el coche de esta imagen recuerda a un modelo concreto (la parrilla de malla con marco cromado, los faros y la silueta, aunque el emblema y la matrícula están en blanco) y no es del stock:
  es ambiente ilustrativo de la propuesta. En la web definitiva conviene una foto real del escaparate de Multimarcas Huertas Villegas. Para una imagen sin rasgos de marca, el prompt A de `PROMPTS_IA.md`
  pide un coche genérico sin emblemas.

## Stock de muestra: de huertaspremiumcars.com a `data/coches.json`

Estos 26 coches **no son de Multimarcas Huertas Villegas** (ver arriba). `herramientas/importar_web_cliente.py` lee la API pública de la tienda WooCommerce de huertaspremiumcars.com y genera
`coches.json` y las fotos WebP (1080 px y miniatura de 540 px, cuadradas como las originales):

```bash
curl -s "https://huertaspremiumcars.com/wp-json/wc/store/v1/products?per_page=100" -o productos.json
# descargar las fotos de cada producto (images[].src) a fotos/<slug>/01.jpg, 02.jpg…
python3 herramientas/importar_web_cliente.py productos.json fotos
python3 herramientas/generar_seo.py https://multimarcas-huertas-villegas.example/   # con el dominio final cuando lo haya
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

## Stock real: cómo sustituir los coches de muestra

En coches.net y Milanuncios, su ficha enseña unos diez coches (una búsqueda dio, por ejemplo, BMW X4 2022, Toyota Land Cruiser 2020, SEAT León 2021, Renault Mégane 2022,
Suzuki Grand Vitara 2007, Mercedes Clase E 2021, Ford Ranger, Nissan Qashqai y Volkswagen Tiguan; **datos sin confirmar**). coches.net no deja leer su ficha con programas
(redirige a todo lo que no sea un navegador normal), así que las fotos y los datos hay que pedírselos al cliente o descargarlos a mano de sus anuncios, con su permiso.
Con las fotos de cada coche (6 o más, sin marca de agua ajena) y su ficha (marca, modelo, versión, año, km, combustible, cambio, CV, precio y equipamiento):

1. Una carpeta por coche con `01.jpg`, `02.jpg`… y los datos en `data/coches.json` (mismos campos que los de muestra; `"precio": null` muestra "Consultar precio").
2. `herramientas/importar_web_cliente.py` genera de cada foto el WebP de 1080 px y la miniatura de 540 px (o hacerlo a mano y luego `herramientas/optimizar_imagenes.py`).
3. Escaparate: un recorte por coche (`herramientas/recortar_coches.py`, ver "Escaparate") y su línea en `data/escaparate.json`.
4. `python3 herramientas/generar_seo.py` y `python3 herramientas/empaquetar.py`; quitar la etiqueta "Stock de muestra" y las tres notas que dicen que son de muestra (escaparate, lista y pie).

## Vídeo de IA (opcional)

Prompts en `PROMPTS_IA.md`. El diseño actual no lo necesita: la portada usa una foto real. Si se hace el
vídeo, puede ir de fondo en la foto de la portada (`<video muted autoplay loop playsinline>` con la foto
como `poster`). `herramientas/video_a_fotogramas.sh` sigue disponible para sacar fotogramas WebP.

## Piezas 3D de la revisión (retiradas)

La revisión ya no usa 3D. La versión anterior (sección fija de 5 pasos con una pieza de Blender por paso, 135 fotogramas en `img/revision/` y un canvas que cambiaba de fotograma con el scroll) ocupaba unos 5.000 px de scroll para unas 100 palabras, la foto del último paso era del Kia de la otra web (se veían su cartel y la matrícula) y la promesa («nada sale de aquí sin pasar por el taller») no estaba confirmada para este negocio: se cambió por «Garantía y revisión». Los fotogramas se han quitado de esta carpeta (siguen en `concesionario/img/revision/`) y la versión anterior está en el historial de git (commit `a2c0d94`: `git show a2c0d94:multimarcas-huertas-villegas/index.html`).

`blender/piezas.py` (motor, freno, neumático, batería y libro de mantenimiento, sin marcas ni logotipos reales) y `blender/convertir_piezas.sh` se conservan por si se quiere recuperar; `convertir_piezas.sh` vuelve a escribir los WebP en `img/revision/`. Los PNG de render no se suben a git.

## Alternativa: renderizar el 3D con Blender

(De la versión anterior con escenas al scroll; el diseño actual no usa los fotogramas.)

La vía principal para el hero y la revisión es el vídeo de IA (arriba). Los scripts de Blender siguen
sirviendo de alternativa; el rótulo de la nave ya dice "MULTIMARCAS" y el acento es el rojo de la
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
| Logotipo (insignia) | Foto de perfil de su cuenta pública de TikTok (captura) | Del cliente; usado solo para esta propuesta |
| Fotos, textos y recortes de los coches de muestra | huertaspremiumcars.com | De su titular; solo como muestra, no son de Multimarcas Huertas Villegas |
| Imagen de la portada | Generada con IA a partir del prompt D2 de `PROMPTS_IA.md`; ambiente ilustrativo (el coche no es del stock) | Del proyecto |
| HDRI, texturas y modelos de Poly Haven (solo para el 3D) | Poly Haven | CC0 |
| Tipografías Inter Tight (titulares), Inter (texto) e Instrument Serif cursiva (destacados) | Fontsource (Google Fonts) | SIL OFL 1.1 (`fonts/OFL-*.txt`) |

## Pendiente de confirmar con el cliente

- **Razón social, NIF y datos del registro:** ahora Multimarcas Huertas Villegas, S.L. y B21731682, de directorios de empresas.
- **Teléfono 605 023 994** (de directorios): ¿es el de atención al público y tiene WhatsApp? Lo usan los botones de llamar y de WhatsApp.
- **Horario, email y redes** (TikTok, Instagram, Facebook, Milanuncios, coches.net): no se han encontrado. Con el horario se pueden añadir `openingHoursSpecification` y la fila de contacto.
- **Año de fundación:** la sociedad figura constituida el 24/03/2025, pero el negocio puede ser anterior; la web de Huertas Premium Cars dice "desde 1978" y su logotipo "desde 1987". No sale ningún año en la demo.
- **Relación con Huertas Premium Cars** (misma dirección, otro titular): si comparten stock, fotos o promociones.
- **Stock real, precios y fotos** (ver "Stock real"). La web está preparada para enseñar precio y cuota; hoy los de muestra dicen "Consultar".
- **Etiqueta DGT** de cada coche (ahora estimada).
- **12 meses de garantía, kilómetros certificados e historial de mantenimiento:** salen de su ficha en Milanuncios.
- **Tasación en 24 h, "puedes dejarlo como parte del pago" y financiación (TIN 7,99 %, comisión 3 %, 84 meses):** son propuestas o ejemplos de la demo.
- **Revisión y garantía (todo lo marcado `[confirmar]`: búscalo en `index.html`, en `js/stock.js` y en la caja de la ficha).** La demo lo escribe como quedaría en la web final, pero solo está confirmado (por su ficha en Milanuncios) que dan «12 meses de garantía propia, kilometraje certificado e historial de mantenimiento». Preguntas para el negocio:
  - ¿Se revisan todos los coches antes de entregarlos? ¿En taller propio o colaborador? ¿Cuántos puntos y cuáles? ¿Se da un informe por escrito y se puede enseñar antes de ir a verlo? Si hoy no se hace, el bloque puede quedarse con garantía, kilómetros e historial y sin el informe.
  - Kilómetros certificados: ¿con qué se comprueban (informe de la DGT, historial de ITV, otro)?
  - Garantía de 12 meses: qué cubre, dónde se repara, si se puede ampliar y si se entrega por escrito.
  - Historial de mantenimiento: ¿libro y facturas a la vista?
  - ¿Pueden ver el coche con su mecánico y hacer una prueba larga? ¿Mandan el informe por WhatsApp antes de ir?
  - Si la revisión encuentra algo: ¿se arregla o se cambia antes de la entrega?
  - Frases heredadas de la otra web que se han quitado por no estar confirmadas: «Revisados a fondo» (cinta roja), «con envío disponible a toda España» (ficha) y «coches de ocasión revisados» (título de la portada).
- **Permiso para usar el logotipo y sus fotos** en la versión final.
- **Textos legales** (los borradores tienen huecos `[…]`).

## Pendiente para la versión final

- [ ] Stock real con fotos propias sin marca de agua ajena (exposición, taller) y, si se quiere, vídeo de fondo en la portada o una imagen de portada con su escaparate.
- [ ] Responder las preguntas de «Revisión y garantía» y quitar todos los `[confirmar]` (si el negocio no hace informe, quitar también el informe de ejemplo).
- [ ] (Opcional, fase 2) Sustituir el informe de ejemplo por uno real —datos de un coche del stock, firma del mecánico, una foto o un vídeo corto del taller— y preparar la plantilla en PDF para mandarla por WhatsApp.
- [ ] (Opcional, fase 3) Un informe por coche en su ficha (`#coche/<id>`), con el estado de cada apartado y el PDF para descargar.
- [ ] Opiniones reales y verificadas (por ejemplo, de Google), con permiso, y quitar las de ejemplo.
- [ ] Conectar los formularios a su email o a un servicio de envío, con antispam, y quitar la línea
      "Demo: este formulario no envía ningún dato".
- [ ] Textos legales revisados por su asesor.
- [ ] Coordenadas exactas para el mapa.
- [ ] Dominio final: `python3 herramientas/generar_seo.py https://su-dominio/` (hoy usa `multimarcas-huertas-villegas.example`), `canonical` y `og:image`.
- [ ] Quitar la barra "Propuesta de diseño · No es la web oficial" y el `noindex` de las páginas legales.
- [ ] `sitemap.xml` y `robots.txt` con el dominio final.
