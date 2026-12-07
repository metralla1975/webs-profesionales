# Prompt: web profesional para un concesionario de coches de segunda mano

Copia desde la línea "PROMPT" hasta el final y pégalo en una sesión nueva de Claude Code.
Antes, rellena los datos entre [corchetes]. Si no los tienes, deja el corchete: la web saldrá con datos de ejemplo marcados como tales.

---

PROMPT

Quiero una web muy profesional y espectacular para un concesionario de coches de segunda mano. Es una demo para enseñársela al cliente y vendérsela, así que tiene que impresionar en los primeros 10 segundos, ir fluida en móvil y estar lista para pasar a producción cambiando solo fotos y datos.

## El cliente

- Nombre: [NOMBRE DEL CONCESIONARIO]
- Ciudad y dirección: [CIUDAD, DIRECCIÓN]
- Teléfono, WhatsApp y email: [TELÉFONO] · [WHATSAPP] · [EMAIL]
- Años en el sector y coches vendidos: [AÑOS] · [Nº DE COCHES]
- Qué le diferencia: [p. ej. garantía de 12 meses, revisión de 150 puntos, financiación en el día, tasación de tu coche, entrega a domicilio]
- Colores o logo: [COLORES / ADJUNTO EL LOGO]. Si no hay, propón una identidad sobria (oscuro + un color de acento) y enséñame dos opciones antes de seguir.

Si un dato no lo tengo, invéntalo como ejemplo verosímil y márcalo en el README como "pendiente de confirmar". No uses nunca logos, nombres ni diseños reconocibles de marcas de coches en el 3D (nada de rejillas o emblemas de marcas reales): coches genéricos.

## Estructura (en este orden)

1. **Hero con secuencia 3D al hacer scroll.** Un coche genérico sale de la nave de exposición de noche, con los faros encendidos, y la cámara lo rodea mientras se encienden las luces del concesionario. El título y los botones ("Ver coches" y "Tasar mi coche") entran con animación de palabras.
2. **"Revisado de verdad".** Escena 3D: el coche sube a un elevador del taller y aparece como holograma con rayos X (motor, frenos, neumáticos, batería, electrónica). Cada punto revisado se marca con un check y una etiqueta. Al final el coche vuelve a ser de chapa, limpio y brillante. Termina con el título "Revisión de 150 puntos".
3. **Stock con filtros.** Rejilla de coches con filtros (marca, precio, kilómetros, año, combustible, cambio, etiqueta DGT) y orden por precio, kilometraje o novedad. Las tarjetas tienen foto, precio al contado, precio financiado al mes y chips (km, año, combustible). La ficha de cada coche incluye:
   - galería grande y giro 360° con fotos reales arrastrando el ratón o el dedo;
   - equipamiento, historial y garantía;
   - botones de WhatsApp y "Reservar visita".
   Los datos de los coches van en un `coches.json` fácil de editar.
4. **Calculadora de financiación.** Con barras para la entrada y los meses, muestra la cuota orientativa con un ejemplo representativo de TIN y TAE en letra pequeña. Deja claro que es orientativa.
5. **Tasación de tu coche en 4 pasos.** Paso 1: matrícula o marca/modelo. Paso 2: año y km. Paso 3: estado (con fotos opcionales). Paso 4: contacto. Pon barra de progreso, validación con avisos claros, resumen final y "le llamamos en 24 h".
6. **Garantía y confianza.** Garantía, devolución, número de coches vendidos con contadores animados y opiniones. Las opiniones solo pueden ser de ejemplo y marcadas como "ejemplo": nunca inventes reseñas presentadas como reales.
7. **Contacto.** Mapa, horario, teléfono, WhatsApp flotante en móvil y formulario rápido.

## Cómo hacer el 3D (Blender por código)

Hazlo todo tú con Blender por Python, sin abrir la interfaz:

- **Instalación:** `python3 -m venv bl && ./bl/bin/pip install bpy` (Blender 5.x como módulo). Renderiza con Cycles en CPU, denoise activado, vista AgX ("Medium High Contrast").
- **Estructura de scripts:** una librería propia (`blender/escena3d.py`) con materiales, primitivas, cámara, luces y `render_setup()`, y un script por escena (`hero.py`, `revision.py`). Todos aceptan `--out --w --h --samples --frames --only N`. Con `--only` se renderiza un solo fotograma de prueba.
- **Texturas, HDRI y modelos:** CC0 de Poly Haven, con un script `descargar_polyhaven.py` que baje por su API (`https://api.polyhaven.com/files/<id>`):
  - poner siempre la cabecera `User-Agent` o devuelve 403;
  - si el entorno tiene la red limitada, pide permitir `api.polyhaven.com` y `dl.polyhaven.org`;
  - guárdalos en `blender/ph/`, fuera de git;
  - texturas: asfalto u hormigón pulido para el suelo, metal y goma;
  - HDRI: de noche o de nave;
  - modelos: herramientas, conos, gato hidráulico.
- **El coche:**
  - Poly Haven casi no tiene coches. Modela uno genérico por código (carrocería con curvas suaves y bisel, ruedas con llanta y neumático, cristales) o usa uno con licencia CC0 o CC-BY que no copie una marca real.
  - Comprueba y anota la licencia en el README.
  - Material de pintura: Principled con capa clearcoat ("Coat"), un poco de flake con ruido y reflejos del HDRI.
- **Importar glTF:** `import bpy` primero, después `import addon_utils` y `addon_utils.enable("io_scene_gltf2", default_set=True)`. Al importar, mete los objetos nuevos bajo un vacío raíz para moverlos y escalarlos juntos.
- **Cámara:** con restricción Track-To hacia un vacío animado y keyframes suaves de posición y objetivo. Usa profundidad de campo con el foco en el vacío, con f/11 en planos generales y f/2.4 en primeros planos.
- **Holograma → chapa**, todo dentro de cada material:
  - un nodo Value con keyframes hace de "corte" en altura (Z del mundo);
  - lo que queda por encima del corte es transparente;
  - el holograma se hace con Wireframe y Layer Weight sobre Emission cian, mezclado con Transparent;
  - el paso a chapa usa un segundo corte;
  - el anillo de luz en el corte usa `Map Range` sobre `abs(distancia)`. **Ojo:** sin el `abs` el anillo cubre todo lo que hay por encima y la pieza sale entera blanca;
  - sube `transparent_max_bounces` a 64 o las capas transparentes salen negras;
  - oculta con keyframes de `hide_render` las piezas antes de que aparezcan.
- **Texturas animadas** (por ejemplo, una pantalla de diagnóstico que se llena): no animes `frame_offset` del Image User, porque no funciona. Crea una carpeta con un enlace por fotograma de render (`001.png`, `002.png`…) que apunte a la imagen que toque, y usa la secuencia 1:1.
- **Tiempos de render:** son unos 20 s por fotograma a 1280×720 con 24 muestras en 4 núcleos, así que 160 fotogramas tardan unos 50 min. El orden de trabajo es:
  1. prueba 4 fotogramas sueltos a 640×360 con 12 muestras y míralos tú mismo;
  2. corrige;
  3. lanza el render completo en segundo plano y avísame mientras tanto.
- **Conversión:** pasa los fotogramas a WebP con `ffmpeg -c:v libwebp -quality 72` (unos 40 KB por fotograma) en `frames/<escena>/001.webp`…

## Cómo hacer la web

- **Tecnología:** HTML, CSS y JS sin compilación. GSAP 3 + ScrollTrigger y Lenis, guardados en `vendor/` (no dependas del CDN para probar).
- **Secuencias en canvas:** una clase `Seq(canvas, carpeta, nº, "cover", {zoom, alignY})` que:
  - carga primero el fotograma 1 y luego en pasadas cada vez más finas, para que el scroll tenga fotogramas repartidos enseguida;
  - dibuja el más cercano disponible;
  - en móvil vertical usa `zoom < 1` y `alignY` para que el coche no quede cortado, con degradado en los bordes.
- **Escenas fijadas:** `ScrollTrigger` con `pin` y `scrub: 0.6`, unos `+=460%` de recorrido. Los textos entran y salen en la misma línea de tiempo. Pon un degradado oscuro detrás del texto para que se lea sobre el render.
- **Carga:** pantalla de carga con la marca. Abre la web cuando la primera escena lleve un 35 % (o a los 7 s) y carga las demás después.
- **Detalles de web cara:**
  - cursor propio solo con ratón: crece sobre enlaces, pone "Ver" sobre los coches y "Arrastra" sobre el 360°;
  - botones magnéticos y subrayados animados;
  - en móvil y con "reducir movimiento" nada de esto: un fotograma fijo y todo funcional.
- **Accesibilidad:** contraste suficiente, foco visible, `aria` en formularios y avisos, y `[hidden]{display:none!important}`.
- **Anclas:** con `data-offset` para que la barra de navegación no tape el destino.
- **SEO:**
  - título y descripción por sección;
  - datos estructurados `AutoDealer` y `Car` (precio, km, año, combustible) generados desde `coches.json`;
  - Open Graph con imagen.
- **Legal:** aviso legal, privacidad, cookies (sin cookies de terceros en la demo) y casilla de privacidad en los formularios. Los formularios no envían nada en la demo, y debe decirlo una línea pequeña.

## Fotos

Si no hay fotos reales, genera las de stock con IA o usa coches genéricos. Pon un aviso discreto: "Imágenes de ejemplo para la demo". Prepara la estructura para cambiarlas por las fotos reales del cliente (mínimo 8 por coche, más 24–36 para el giro 360°) y explícale cómo hacerlas con el móvil.

## Comprobación antes de enseñármela

- Hazte capturas con Playwright en 1440×900 y en un iPhone emulado, en 5 puntos dentro de cada escena fijada (inicio, 30 %, 60 %, 85 %, final). Haz también un recorrido completo de los dos formularios, incluidos los errores.
- No puede haber errores en la consola ni peticiones fallidas.
- Míralas tú y corrige antes de pasármelas. Cuando esté bien, publícala como enlace privado para verla en el móvil.
- Si la publicas, añade un aviso visible de "Propuesta de diseño · No es la web oficial de [NOMBRE]" hasta que el cliente la apruebe.

## Entrega

- Haz commits por pasos y súbelos a la rama de trabajo.
- Sube a git los scripts de Blender y los fotogramas WebP, pero no las descargas de Poly Haven ni los PNG de render.
- README con:
  - qué hay en cada sección;
  - cómo volver a renderizar cada escena;
  - cómo cambiar coches en `coches.json`;
  - lista de "pendiente para la versión final".

Antes de empezar, dime en pocas líneas cómo lo vas a hacer y qué necesitas de mí. No escribas código hasta que te diga "sigue".
