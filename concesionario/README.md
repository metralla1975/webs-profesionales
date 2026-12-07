# Vértice Motor · web de demostración para un concesionario de coches de segunda mano

Propuesta de diseño para enseñar al cliente. HTML, CSS y JS sin compilación; el 3D se renderiza con
Blender por código (sin abrir la interfaz) y se reproduce en la web como secuencias de fotogramas WebP
controladas por el scroll.

> **Aviso visible en la demo:** "Propuesta de diseño · No es la web oficial de Vértice Motor" (barra
> superior). Quitarlo solo cuando el cliente apruebe la web.

## Ver en local

```bash
cd concesionario
python3 -m http.server 8080
# abrir http://localhost:8080
```

No hace falta instalar nada: GSAP 3 + ScrollTrigger y Lenis están en `vendor/`, y las tipografías
(Archivo e Inter, licencia OFL) en `fonts/`. La web no carga nada de terceros ni usa cookies.

## Qué hay en cada sección

| # | Sección | Qué hace | Archivos |
|---|---------|----------|----------|
| — | Carga | Pantalla con la marca; abre la web cuando la primera escena lleva un 35 % (o a los 7 s) y carga la segunda después. | `js/app.js` |
| 1 | Hero (`#inicio`) | Secuencia 3D fijada al scroll: de noche, un coche genérico sale de la nave de exposición con los faros encendidos; se encienden las luces de la nave y el rótulo mientras la cámara lo rodea. Título con animación de palabras y botones "Ver coches" / "Tasar mi coche". | `frames/hero/`, `blender/hero.py` |
| 2 | Revisado de verdad (`#revision`) | El coche sube al elevador, pasa a holograma con rayos X (motor, frenos, neumáticos, batería, electrónica), cada sistema se marca con check y etiqueta (las etiquetas siguen al coche con las posiciones proyectadas desde Blender), contador 0→150 y vuelta a chapa. Termina con "Revisión de 150 puntos". | `frames/revision/` (+ `puntos.json`), `blender/revision.py` |
| 3 | Stock (`#coches`) | Filtros (marca, precio, km, año, combustible, cambio, etiqueta DGT) y orden (novedad, precio, km). Tarjetas con foto, precio al contado, cuota al mes y chips. Ficha con galería grande, giro 360° arrastrando (ratón, dedo o flechas del teclado), equipamiento, historial, garantía, WhatsApp y "Reservar visita". | `data/coches.json`, `js/stock.js`, `img/coches/` |
| 4 | Financiación (`#financiacion`) | Barras de precio, entrada y plazo; cuota orientativa y ejemplo representativo con TIN, TAE (calculada con la comisión de apertura), importe total adeudado y precio total a plazos. | `js/financiacion.js` |
| 5 | Tasación (`#tasacion`) | 4 pasos con barra de progreso: matrícula o marca/modelo → año y km → estado (+ fotos opcionales con vista previa) → contacto. Validación con avisos claros (`role="alert"`, `aria-invalid`), resumen final y "te llamamos en 24 h". | `js/formularios.js` |
| 6 | Garantía y confianza (`#garantia`) | Garantía, devolución, entrega, historial, contadores animados y opiniones **de ejemplo marcadas como "Ejemplo"** (no hay reseñas inventadas presentadas como reales). | `index.html` |
| 7 | Contacto (`#contacto`) | Mapa (ilustración propia que abre OpenStreetMap, sin cargar nada de terceros), horario, teléfono, WhatsApp, email y formulario rápido. Botón flotante de WhatsApp en móvil. | `index.html`, `js/formularios.js` |
| — | Legal | `aviso-legal.html`, `privacidad.html`, `cookies.html` (textos de ejemplo). Casilla de privacidad obligatoria en los formularios. Los formularios **no envían nada** en la demo y lo dicen en una línea pequeña. | |

Detalles: cursor propio solo con ratón (crece sobre enlaces, pone "Ver" sobre los coches y "Arrastra"
sobre el 360°), botones magnéticos y subrayados animados. En móvil no hay cursor ni efectos magnéticos;
las secuencias cargan uno de cada dos fotogramas para ahorrar datos y en vertical se ven con zoom < 1 y
fundido en los bordes para que el coche no quede cortado. Con "reducir movimiento" no hay escenas
fijadas: se muestra un fotograma fijo de cada escena y todo sigue funcionando.

SEO: título y descripción por sección (se actualizan al pasar por cada una), Open Graph con imagen
(`img/og.jpg`), datos estructurados `AutoDealer` y `Car` (precio, km, año, combustible…) generados desde
`coches.json`.

## Cambiar los coches (`data/coches.json`)

Cada coche es un objeto dentro de `"coches"`:

```json
{
  "id": "seat-leon-fr-2021",          // carpeta de fotos: img/coches/<id>/
  "marca": "Seat", "modelo": "León", "version": "1.5 TSI 150 CV FR",
  "anio": 2021, "km": 38500, "cv": 150, "precio": 18900,
  "combustible": "Gasolina",          // Gasolina, Diésel, Híbrido, Híbrido ligero, Híbrido enchufable, Eléctrico…
  "cambio": "Manual",                 // Manual / Automático
  "etiqueta": "C",                    // 0, ECO, C o B
  "color": "Rojo Desire", "carroceria": "Compacto", "puertas": 5, "plazas": 5,
  "alta": "2026-12-02",               // fecha de entrada: ordena por "novedad" y pone "Recién llegado" 7 días
  "equipamiento": ["…"],
  "historial": { "propietarios": 1, "libro_revisiones": "…", "itv": "…", "kilometraje": "…", "origen": "…", "accidentes": "…" },
  "garantia_meses": 12,
  "fotos": 6,                         // nº de fotos de galería: 01.webp … 06.webp
  "giro360": 24,                      // nº de fotos del giro: 360/01.webp … 360/24.webp
  "render": { "preset": "compacto", "color": [0.55, 0.025, 0.02] }  // solo para las imágenes de ejemplo
}
```

Los filtros (marcas, años, rangos de precio y km, combustibles…) se construyen solos a partir de los
datos. Las condiciones de la cuota de las tarjetas están arriba, en `"financiacion"` (TIN, comisión de
apertura, meses y entrada).

Después de editar el archivo, regenera los datos estructurados que van escritos en el HTML (la web
también los actualiza al cargar):

```bash
python3 herramientas/generar_seo.py https://www.dominio-del-cliente.es/
```

### Fotos reales del cliente

Estructura por coche:

```
img/coches/<id>/01.webp … 08.webp        fotos grandes (1440×960, 3:2)
img/coches/<id>/01-s.webp … 08-s.webp    miniaturas (720×480) para tarjetas y galería
img/coches/<id>/360/01.webp … 36.webp    giro 360° (1000×667), en orden y en el mismo sentido
```

Pon `"fotos"` y `"giro360"` al número real. Para convertir desde JPG:
`ffmpeg -i foto.jpg -vf scale=1440:-2 -c:v libwebp -quality 80 01.webp` (y `scale=720:-2` para `-s`).

**Cómo hacerlas con el móvil (para el cliente):**

1. Coche limpio, en un sitio despejado y con luz uniforme: día nublado o a la sombra, nunca a pleno sol
   ni con flash. Mismo fondo para todos los coches si es posible.
2. Móvil en horizontal, cámara normal (1×, nada de gran angular), a la altura de los faros.
3. **Mínimo 8 fotos:** 3/4 delantero, lateral, 3/4 trasero, frontal, trasera, salpicadero, asientos
   delanteros, maletero. Mejor 10–12 con llantas, cuadro encendido (km) y detalles.
4. **Giro 360° (24–36 fotos):** marca con tiza o conos un círculo de unos 4 m de radio alrededor del coche
   y 24 (o 36) puntos a la misma distancia. Haz una foto desde cada punto, siempre a la misma altura,
   con el coche centrado y caminando en el mismo sentido (agujas del reloj). Volante recto y puertas cerradas.
5. Encuadre: deja un poco de aire alrededor del coche; la web recorta a 3:2.

## Volver a renderizar el 3D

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
$BL blender/estudio.py  --out blender/render/estudio  --w 1440 --h 960 --samples 20 --frames 24 --w360 1000
#   estudio.py admite --coche <id> para un solo coche

bash blender/convertir.sh      # PNG → WebP en frames/<escena>/001.webp… e img/coches/<id>/…
# o todo seguido:
BL=$BL bash blender/render_todo.sh
```

Tiempos orientativos con 4 núcleos: unos 20–35 s por fotograma a 1280×720 con 24 muestras
(160 fotogramas ≈ 1 h por escena) y unos 30–40 min el estudio con los 8 coches. Los renders se pueden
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

## Licencias

| Recurso | Origen | Licencia |
|---------|--------|----------|
| Coches 3D | Modelados por código en `blender/escena3d.py` (propios) | Del proyecto |
| HDRI `dikhololo_night`, `garage`, `studio_small_09` (y `modern_buildings_night`, descargado pero no usado) | Poly Haven | CC0 |
| Texturas `asphalt_02`, `hangar_concrete_floor`, `concrete_floor_02` (y `metal_plate`, `rubber_tiles`, descargadas pero no usadas) | Poly Haven | CC0 |
| Modelos `tool_cart`, `metal_tool_chest`, `tire_pump`, `combination_wrench`, `hanging_industrial_lamp`, `metal_jerrycan` | Poly Haven | CC0 |
| Conos y gato hidráulico | Modelados por código | Del proyecto |
| Tipografías Archivo e Inter | Fontsource (Google Fonts) | SIL OFL 1.1 (`fonts/OFL-*.txt`) |
| GSAP 3 + ScrollTrigger | gsap.com | Licencia estándar de GSAP, uso gratuito |
| Lenis | darkroom.engineering | MIT |

Las marcas y modelos que aparecen en `coches.json` solo identifican los coches en venta; las imágenes son
renders genéricos de ejemplo y no representan esos modelos.

## Datos de ejemplo: pendiente de confirmar

Todo lo siguiente es **inventado como ejemplo verosímil** y debe confirmarlo el cliente:

- Nombre comercial "Vértice Motor", razón social, NIF y datos registrales (aviso legal y privacidad).
- Dirección (Av. de Burgos, 42, 47009 Valladolid) y coordenadas del mapa.
- Teléfono 983 000 412, WhatsApp 600 000 412 y email hola@verticemotor.es.
- Horario (L–V 9:30–14:00 y 16:30–20:30; S 10:00–14:00).
- 18 años en el sector y 6.400 coches vendidos.
- Garantía de 12 meses ampliable a 36, devolución en 14 días o 1.000 km, entrega a domicilio en la
  península, revisión de 150 puntos, tasación en 24 h y pago en el día.
- Condiciones de financiación: TIN 7,99 %, comisión de apertura 3 %, 84 meses en tarjetas; la TAE se
  calcula a partir de ellas. Confirmar con la financiera del cliente.
- Los 8 coches del stock (precios, kilómetros, equipamiento e historial) y sus imágenes.
- Dominio `www.verticemotor.es` (canonical, Open Graph y datos estructurados).

## Pendiente para la versión final

- [ ] Logo y colores definitivos del cliente (ahora: identidad A, grafito #0E0F12 + ámbar #F5A524).
- [ ] Sustituir todos los datos de la lista anterior.
- [ ] Fotos reales de cada coche (mínimo 8 + giro de 24–36) y quitar los avisos "Imágenes de ejemplo".
- [ ] Opiniones reales y verificadas (por ejemplo, de Google), con permiso, y quitar las de ejemplo.
- [ ] Conectar los formularios (tasación, contacto y reserva) a un backend o servicio de email, con
      protección antispam, y quitar la línea "Demo: este formulario no envía ningún dato".
- [ ] Textos legales revisados por su asesor (aviso legal, privacidad, cookies) y registro de actividades.
- [ ] Si se añade analítica, mapa incrustado o chat: banner de cookies con consentimiento previo.
- [ ] Conectar el stock con su DMS o portal (coches.net, Wallapop Motor…) o un panel para editar
      `coches.json` sin tocar código.
- [ ] Quitar la barra "Propuesta de diseño · No es la web oficial" y el `noindex` de las páginas legales.
- [ ] Generar `sitemap.xml` y `robots.txt` con el dominio final y regenerar los datos estructurados.
- [ ] Opcional: re-renderizar el 3D con el logo y el color del cliente (cambiar `AMBAR` y el rótulo en
      `hero.py` / `revision.py`).
