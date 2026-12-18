# Vídeos e imágenes con IA para la demo

## 0 · Imagen del hero (la que se ve al abrir la web)

Un solo archivo, `img/escenas/hero-portada.webp` (**16:9**). Hoy es el **showroom blanco y luminoso con un SUV rojo** (prompt **D2**,
`herramientas/fuentes/hero-showroom-luminoso.jpg`, 1344×756). El texto va a la izquierda y es **oscuro**, así que el coche tiene que estar en la
mitad derecha (a partir del 40 % del ancho y hasta el 90 %, con las ruedas por encima del 84 % del alto) y la izquierda tiene que quedar
**clara, lisa y vacía** (un muro blanco: el script puede ampliarla un 10 % reflejando el borde). En móvil y tableta no hace falta otra
versión: el CSS enseña solo la ventana donde está el coche. Es una imagen ilustrativa de ambiente: no debe llevar
logotipos ni letras, y el generador a veces dibuja un coche que recuerda a un modelo real (pasó con esta imagen): conviene revisarlo.

La portada de esta carpeta es **clara** (velos blancos y texto oscuro, bloque "v10" de `css/estilos.css`). Los prompts **C** y **D** piden una sala oscura y ya no
encajan con ese CSS: para usarlos habría que volver al hero oscuro de `concesionario/css/estilos.css` (bloques v3, v4 y v9).

**C · Coupé negro mate (el de la propuesta de Huertas Premium Cars, no se usa aquí)**

Lleva dos imágenes de referencia: la **1** es el coche recortado de la captura de la web del cliente (solo el coche, sin logo ni
textos, y **volteado en horizontal** para que el morro mire a la izquierda, hacia el texto) y la **2** es la portada anterior (SUV rojo),
solo como ambiente. Si el generador admite una sola imagen, se borra la parte de la imagen 2.

```
Cinematic automotive advertising photograph, ultra-wide 16:9.

CAR: reproduce exactly the car from image 1: a low, wide sports coupe in satin matte black paint (no gloss, no clear-coat shine), with the same body shape, large black double-kidney grille with vertical slats, sharp LED headlights, aggressive front bumper with big air intakes, black multi-spoke alloy wheels, black mirror caps and tinted windows. Keep all proportions and details from image 1.

COMPOSITION: the car is on the far right of the frame, three-quarter front view, nose pointing to the left toward the center of the frame, fully visible, occupying about 45% of the frame width (from about 50% to 94% of the width), vertically centered slightly below the middle, with a little empty floor around it. The left 45% of the image is dark, empty and out of focus: clean negative space for text.

SETTING (use image 2 only as a mood and environment reference; do not include the car from image 2): a dark luxury car showroom at night, polished black concrete floor with soft mirror reflections of the car, thin white linear LED light strips on the ceiling, warm accent lights far in the background, subtle haze. Behind the car, a soft cool-grey glow on the back wall and one thin, out-of-focus red LED line, so the black car separates from the background.

LIGHT: dramatic low-key lighting; long soft highlights along the roofline, shoulders and hood edge that reveal the shape of the matte paint; headlights on with a cool white glow; faint reflections of the ceiling light strips on the windshield.

CAMERA: low angle at headlight height, 35mm lens, shallow depth of field, photorealistic, high-end commercial look, deep blacks, rich contrast, fine film grain.

No text, no letters, no logos, no emblems or badges, no license plates, no people, no other cars, no watermarks.
```

Notas: si el coche se pierde en lo oscuro (negro sobre negro), cambia "dark luxury showroom" por "dark charcoal-grey showroom" y añade
"stronger rim light along the roof and shoulders". Se pide "sin emblemas" porque la IA suele deformarlos; aun así el coche se reconoce
por la parrilla, así que es una imagen de propuesta y no debe presentarse como un coche del stock. Con 1344 px de ancho o más sale más nítida
(la herramienta amplía ×4 igualmente).

**A · Showroom de noche (SUV rojo genérico, sin marca)**

```
Cinematic automotive advertising photograph, ultra-wide 16:9. A sleek modern premium SUV in deep metallic
crimson red, three-quarter front view, parked on the right side of the frame, inside a dark luxury car
showroom at night. Polished black concrete floor with soft mirror reflections of the car, thin linear LED
light strips on the ceiling, warm accent lights in the background, subtle haze. The left 45% of the image is
dark, empty and out of focus, perfect negative space for text. Low camera angle, 35mm lens, shallow depth of
field, crisp reflections on the paint, headlights on with a cool white glow. Photorealistic, high-end
commercial look, rich contrast, deep blacks.
Completely unbadged generic car design: no brand logos, no emblems, no grille badges, no text, no letters,
no license plate characters, no watermarks.
```

**B · Exterior al atardecer**

```
Cinematic automotive advertising photograph, ultra-wide 16:9. A sleek modern premium SUV in metallic
graphite grey, three-quarter front view, on the right side of the frame, driving slowly on an empty road
through the olive groves of Andalusia at golden hour, low sun behind the hills, warm rim light on the car's
silhouette, dust glowing in the air. The left 45% of the image is darker sky and soft landscape, clean
negative space for text. Low camera angle, slight motion blur on the wheels and road, photorealistic, high-end
commercial look.
Completely unbadged generic car design: no brand logos, no emblems, no text, no letters, no license plate
characters, no watermarks.
```

**Para sustituir la imagen:** genera 4–6 y elige la de reflejos más limpios; si sale algún logotipo o letras, bórralos
con la herramienta de borrado del propio generador. Después, `herramientas/hero_desde_imagen.py imagen.png` la
amplía ×4 si es pequeña (los generadores suelen dar 1024–1344 px), le añade grano fino y la deja en
`img/escenas/hero-portada.webp` (README, "Imagen de la portada"). Si haces vídeo (Flow/Veo), el mismo prompt con
"slow dolly-in, the car's headlights turn on, 8 seconds, seamless loop" sirve de fondo animado.


> **Diseño actual (claro):** ya no hay escenas al scroll; la portada usa una sola imagen (el showroom luminoso con el SUV rojo, prompt D2). Estos vídeos son
> opcionales: el del hero puede ir de fondo, en bucle y sin sonido, en la foto de la portada. Lo de abajo
> (fotogramas, `data-fotogramas`, `puntos.json`) es de la versión anterior y se deja como referencia.

Para sacar fotogramas de un vídeo:

```bash
bash herramientas/video_a_fotogramas.sh hero.mp4 frames/hero            # 160 fotogramas
bash herramientas/video_a_fotogramas.sh revision.mp4 frames/revision    # 160 fotogramas
bash herramientas/video_a_fotogramas.sh giro-seat.mp4 img/coches/seat-leon-fr-2021/360 24
```

**D · Escaparate multimarca (sugerido para Multimarcas Huertas Villegas, para que la portada no sea la de la otra web)**

No necesita imagen de referencia (si se adjunta la insignia, el generador suele pintarla en la imagen). Mismas reglas que C: coche principal en la mitad derecha,
izquierda oscura y vacía, nada de letras ni logotipos.

```
Cinematic automotive advertising photograph, ultra-wide 16:9. A dark used-car showroom at night with several different vehicles to suggest a multi-brand dealership.

CARS: one main vehicle, a generic mid-size SUV in metallic silver-grey, three-quarter front view, nose pointing to the left toward the center, fully visible, occupying about 44% of the frame width (from about 50% to 94% of the width), vertically centered slightly below the middle. Behind it, on the right half only, a white pick-up truck and a dark blue estate car, softly out of focus. All vehicles have generic, unbranded designs: no recognizable grille shapes, no emblems or badges.

COMPOSITION: the left 45% of the image is dark, empty and out of focus: clean negative space for text.

SETTING: polished black concrete floor with soft mirror reflections, thin white linear LED light strips on the ceiling, warm accent lights far in the background, subtle haze, and one thin out-of-focus red LED line on the back wall.

LIGHT: dramatic low-key lighting; long soft highlights along the roofline, shoulders and hood edge; a cool rim light that separates the cars from the dark background; headlights on with a cool white glow.

CAMERA: low angle at headlight height, 35mm lens, shallow depth of field, photorealistic, high-end commercial look, deep blacks, rich contrast, fine film grain.

No text, no letters, no logos, no emblems or badges, no license plates, no people, no watermarks.
```

Después: `python3 herramientas/hero_desde_imagen.py ruta/de/la/imagen.png` (ver el README, "Imagen de la portada") y revisar que el coche quede en la mitad derecha.

**D2 · Escaparate multimarca luminoso (si D sale demasiado oscura)**

**Es la que se usa ahora.** Misma composición que D (coche principal del 50 % al 94 % del ancho, izquierda limpia y vacía) pero con una sala clara de día. La web aclara con un velo
blanco la parte izquierda de la portada y pone el texto en oscuro, así que el muro de la izquierda tiene que ser claro y liso. El coche rojo hace eco del rojo del logotipo; se puede cambiar de color.
Con este prompt salió el coche en el 40-88 % del ancho (un poco más a la izquierda de lo pedido): por eso `hero_desde_imagen.py` tiene la opción `--ampliar-izq`.

```
Cinematic automotive advertising photograph, ultra-wide 16:9. A bright, modern used-car showroom in daylight, with several different vehicles to suggest a multi-brand dealership.

CARS: one main vehicle, a generic mid-size SUV in deep metallic red, three-quarter front view, nose pointing to the left toward the center, fully visible, occupying about 44% of the frame width (from about 50% to 94% of the width), vertically centered slightly below the middle. Behind it, on the right half only, a white pick-up truck and a silver estate car, softly out of focus. All vehicles have generic, unbranded designs: no recognizable grille shapes, no emblems or badges.

COMPOSITION: the left 45% of the image is a clean, empty, softly out-of-focus area of light-grey wall and floor: negative space for text.

SETTING: light-grey polished concrete floor with soft reflections, clean white and light-grey walls, large windows on the right side letting in soft daylight, a few slim black steel details, subtle depth.

LIGHT: bright, soft, diffused natural light; balanced exposure with detail visible in the shadows (no crushed blacks); gentle highlights along the roofline, shoulders and hood edge; soft shadow under the cars.

CAMERA: low angle at headlight height, 35mm lens, shallow depth of field, photorealistic, high-end commercial look, natural colors, fine film grain.

No text, no letters, no logos, no emblems or badges, no license plates, no people, no watermarks.
```

## Reglas para que funcione con el scroll

- **Un solo plano continuo, sin cortes ni fundidos.** Al hacer scroll se avanza y retrocede por el vídeo.
- Movimiento de cámara **lento y constante** (dolly u órbita). Nada de cámara en mano ni zooms bruscos.
- 16:9, la máxima resolución disponible (1080p o más), de 8 a 10 s. Si la herramienta solo hace 5 s,
  extiende el clip ("extend") manteniendo el plano.
- **Sin logotipos, emblemas, rejillas reconocibles ni texto** en el coche: añade siempre el negativo.
- Herramientas que funcionan bien: Kling, Runway Gen-4, Google Veo, Luma Ray, Sora. Si permiten
  imagen inicial (image-to-video), genera antes la imagen del primer fotograma y parte de ella: el
  resultado es mucho más estable.

Negativo común (o añadir al final del prompt): `no logos, no badges, no brand emblems, no text,
no license plate text, no cuts, no camera shake, no people`

---

## 1 · Hero: el coche sale de la nave de noche (`frames/hero`)

**Opción recomendada para Multimarcas Huertas Villegas: partir de su fachada real.** Usa como imagen inicial
`img/escenas/hero.webp` (su nave con el rótulo "MULTIMARCAS HUERTAS VILLEGAS") y pide:
> Cinematic automotive commercial, one continuous shot. Starting from this exact photo of a used-car
> dealership, the scene turns to dusk: the sign "MULTIMARCAS HUERTAS VILLEGAS" and the showroom lights switch on,
> the white pickup turns on its headlights and slowly drives forward out of frame while the camera
> slowly pushes in and rises toward the lit showroom. Keep the building, the sign and its lettering
> exactly as in the photo. Realistic, smooth steady camera, 16:9. No people, no cuts, no new text.

Si el rótulo sale deformado (pasa a menudo con texto), usa la versión genérica de abajo, sin rótulo.

**Imagen inicial (opcional, para image-to-video):**
> Photorealistic night shot of a modern car dealership showroom with a large glass façade, interior
> lights off, a sleek silver-white modern sedan inside facing the camera with its LED headlights on,
> wet dark asphalt forecourt in front reflecting the headlights, cinematic low camera angle, 35 mm lens,
> automotive commercial look, subtle red accent light strip along the building canopy, no logos,
> no badges, no text. 16:9.

**Vídeo:**
> Cinematic automotive commercial, one continuous shot, night. A sleek silver-white modern sedan with
> LED headlights on slowly drives out of a dark glass car showroom onto a wet asphalt forecourt. As it
> rolls out, the showroom ceiling lights switch on one row after another, revealing several other cars
> on display inside, and a red light line on the building canopy turns on. The camera starts low
> in front of the car and slowly orbits around it to a three-quarter side view, then rises and pulls back
> to a wide shot of the car parked in front of the fully lit showroom. Realistic reflections on the paint
> and on the wet ground, shallow depth of field in the close moments, smooth steady camera, 16:9.
> No logos, no badges, no text, no people, no cuts.

En la web, el texto del principio va abajo a la izquierda. Si la herramienta lo permite, pide que el
primer fotograma deje esa zona algo más oscura.

## 2 · Revisión (ya no usa imágenes de IA ni 3D)

La sección «Garantía y revisión» es un informe de ejemplo hecho con HTML y CSS: no lleva imágenes. La versión anterior (piezas 3D renderizadas con Blender y la cámara orbitando con el scroll) está en el historial de git (commit `a2c0d94`) y se explica en el README («Piezas 3D de la revisión»). Si más adelante quieres una foto o un vídeo corto del taller para esa sección, hazlo con fotos reales; si prefieres piezas con IA, este es el prompt para una pieza suelta (fondo oscuro liso, para recortarlo; pídela en 5 ángulos del mismo objeto):

> Product photograph of a car battery, studio lighting on a pure black seamless background, soft red rim
> light from behind, glossy black plastic case with red terminal cap, shallow reflections on the floor.
> Three-quarter view, sharp focus, 4:3. No logos, no brand names, no text except "12V 60Ah".

---

## 3 · Escaparate del stock: una imagen por coche, todas iguales

El escaparate de `#coches` enseña cada coche grande, **de perfil y mirando a la izquierda**, con su modelo en gigante detrás.
Hasta que haya imágenes de IA usa recortes de las fotos reales (`img/escaparate/`). Para que las 26 imágenes de IA salgan
**idénticas en estilo** (misma cámara, misma luz, mismo fondo y mismo tamaño) a cada coche se le da siempre lo mismo:

1. **La referencia de estilo** (`_REFERENCIA.png`): la primera imagen buena de la serie, no una foto de otro coche. Así copia la cámara,
   la luz y el encuadre. (Si pones como referencia el coche de otra web, la IA tiende a copiar también su forma.)
2. **Las fotos 01 (delantera) y 02 (trasera) del coche:** le dicen *qué coche es*. Las demás fotos son interior y maletero.
3. **Un único prompt** con marca, modelo, año, color y rasgos ya escritos.

Todo en el mismo chat o proyecto del generador, y si se desvía del estilo, se vuelve a adjuntar la referencia y se repite ese coche.
Mejor si exporta PNG con fondo transparente; si no, el fondo gris liso se recorta solo.

**Kit listo:** `python3 herramientas/kit_ia.py` crea `dist/kit-imagenes-ia.zip` con una carpeta por coche (sus 2 fotos en JPG + su
`prompt.txt` rellenado), `tabla.csv` y `LEEME.txt`. El color y los rasgos de cada coche están en `herramientas/kit_ia_rasgos.json`.

**Prompt de referencia** (solo el coche 1; no lleva imagen de estilo, la crea):

```
Professional automotive studio photograph of the car shown in the attached photos (images 1 and 2): a {COLOR} {MARCA MODELO} ({AÑO}), {RASGOS}.
Reproduce THIS exact car faithfully: same body shape, paint colour, wheels, headlights, grille and trim as in the photos. Do not restyle,
modernise or invent details; ignore the street, the building and the little logo in the corner of the photos.

Composition (fixed for the whole series of cars): pure side profile, exactly 90 degrees, the car facing LEFT, wheels perfectly horizontal
and the tyres' contact line at the same height; camera at the car's mid-height with a long 85 mm lens look and no perspective distortion;
the whole car in frame, centred, filling about 80% of the image width; wide 3:2 landscape image; seamless flat light grey (#E3E3DF) studio
background with no horizon line, no floor texture and no objects; soft, even, diffused studio light from above and the front with gentle
highlights along the bodywork and clean reflections of a plain studio (no buildings, trees or sky); a single soft, subtle contact shadow
directly under the tyres and nothing else on the floor.
Spotless car, closed doors and windows, steering centred so the wheels look straight. No people, no text, no dealership signs, no watermark,
no license plate characters (leave the plate area plain), no extra logos: only the car's own badges.
```

**Prompt del resto de coches** (con `_REFERENCIA.png` como imagen 1 y las 2 fotos del coche como 2 y 3):

```
Image 1 is the STYLE REFERENCE of this series: copy its exact setup (camera angle and height, lens, framing, size and position of the car in
the frame, lighting, background colour and contact shadow). Do NOT copy its car.
The other attached photos (images 2 and 3) show the car to portray: a {COLOR} {MARCA MODELO} ({AÑO}), {RASGOS}. Reproduce THIS exact car
faithfully: body shape, paint colour, wheels, headlights, grille and trim. Do not restyle, modernise or invent details; ignore the street,
the building and the little logo in the corner of the photos.

Make a new image with exactly the same setup as image 1 (same composition as the reference prompt: pure side profile facing LEFT, flat light
grey #E3E3DF studio background, one soft contact shadow under the tyres, car centred at about 80% of the width, 3:2 landscape), but with
this car. Same lighting and same look as image 1.
Spotless car, closed doors and windows, steering centred so the wheels look straight. No people, no text, no dealership signs, no watermark,
no license plate characters (leave the plate area plain), no extra logos: only the car's own badges.
```

(El prompt de cada carpeta del kit lleva la composición completa escrita, no la abreviatura de arriba.)

**Los 26 coches**, en el orden del kit y con el nombre con el que hay que guardar cada imagen:

| Nº | Coche | Año | Color | Guardar como |
|---:|---|---:|---|---|
| 1 | Kia XCeed 1.6 CRDi 136 CV Hybrid | 2024 | metallic red | `kia-xceed-2024-4712.png` |
| 2 | Volkswagen Golf 1.6 TDI 115 CV | 2017 | dark metallic grey (graphite) | `volkswagen-golf-2017-4705.png` |
| 3 | Toyota Hilux 2.4 D-4D 150 CV | 2021 | white | `toyota-hilux-2021-4699.png` |
| 4 | Renault Kangoo 1.5 dCi 95 CV | 2021 | white | `renault-kangoo-2021-4693.png` |
| 5 | Seat León 1.6 TDI 110 CV | 2016 | white | `seat-leon-2016-4686.png` |
| 6 | Volvo XC60 2.0 B4 200 CV 4×4 | 2022 | dark metallic grey (almost black) | `volvo-xc60-2022-4680.png` |
| 7 | Skoda Karoq 2.0 TDI 115 CV | 2023 | black | `skoda-karoq-2023-4673.png` |
| 8 | Nissan Qashqai 1.7 dCi 150 CV 4×4 | 2019 | pearl white | `nissan-qashqai-2019-4667.png` |
| 9 | BMW X1 18d 150 CV sDrive | 2021 | dark metallic blue | `bmw-x1-2021-4660.png` |
| 10 | Nissan Navara 2.3 dCi 160 CV | 2020 | white | `nissan-navara-2020-4654.png` |
| 11 | Seat Ibiza 1.6 TDI 95 CV | 2021 | red | `seat-ibiza-2021-4648.png` |
| 12 | Ford Transit Custom 2.0 EcoBlue 130 CV | 2022 | white | `ford-transit-custom-2022-4642.png` |
| 13 | Toyota Hilux 2.4 D-4D 150 CV Doble Cabina | 2020 | white | `toyota-hilux-2020-4636.png` |
| 14 | Toyota Land Cruiser 2.8 D-4D 177 CV | 2021 | white | `toyota-land-cruiser-2021-4629.png` |
| 15 | Nissan Qashqai 1.5 dCi 115 CV | 2020 | pearl white | `nissan-qashqai-2020-4616.png` |
| 16 | Hyundai i30 1.6 CRDi 116 CV | 2022 | black | `hyundai-i30-2022-4607.png` |
| 17 | Renault Kangoo 1.5 dCi 80 CV | 2021 | white with a dark grey front bumper | `renault-kangoo-2021-4595.png` |
| 18 | Volkswagen Golf 2.0 TDI 115 CV | 2022 | white | `volkswagen-golf-2022-4583.png` |
| 19 | Hyundai Tucson 1.6 CRDi 116 CV 4x2 | 2023 | dark metallic grey (graphite) | `hyundai-tucson-2023-4576.png` |
| 20 | Renault Clio 1.5 dCi 100 CV | 2022 | white | `renault-clio-2022-4570.png` |
| 21 | Volkswagen Golf 2.0 TDI 115 CV | 2022 | white | `volkswagen-golf-2022-4558.png` |
| 22 | Renault Mégane 1.5 Blue dCi 115 CV | 2021 | white | `renault-megane-2021-4537.png` |
| 23 | Volkswagen Golf 2.0 TDI 115 CV | 2022 | white | `volkswagen-golf-2022-4525.png` |
| 24 | Citroën C3 1.5 BlueHDi 100 CV | 2021 | white | `citroen-c3-2021-4513.png` |
| 25 | Volkswagen T-Roc 2.0 TDI 115 CV | 2022 | metallic grey | `volkswagen-t-roc-2022-4494.png` |
| 26 | Land Rover Discovery Sport 2.0 TD4 150 CV 4×4 | 2018 | white | `land-rover-discovery-sport-2018-4387.png` |

**Qué revisar en cada imagen:** perfil exacto y ruedas en la misma línea que la referencia; es el mismo coche que en las fotos (color, llantas, faros,
parrilla, barras del techo, cabina de la Hilux...); cuatro ruedas bien hechas; sin texto, sin matrícula con letras y sin logotipos inventados; fondo gris liso.

**Meterlas en la web:**

```bash
/tmp/rb/bin/python herramientas/recortar_coches.py --origen /ruta/a/las/imagenes --hoja /tmp/hoja.jpg
```

Recorta cada `<id>.png` (o `.jpg`/`.webp`) con el mismo modelo y el mismo postproceso que los recortes de fotos, escribe `img/escaparate/<id>.webp` y
marca el coche como `"origen": "ia"` en `data/escaparate.json`; la web entonces añade "Imagen ilustrativa" y el aviso de que las fotos reales están
en la ficha. Los coches de los que no haya imagen siguen con su recorte de la foto real. Sube a git los `.webp` de `img/escaparate/`, no las imágenes originales.

**Aviso:** una imagen de IA de un coche de segunda mano puede inducir a error al comprador (un golpe que no sale, unas llantas distintas). Por eso la web
la marca como ilustrativa y la ficha de cada coche solo usa sus fotos reales. No pidas que "mejore" el coche.

## 4 · Stock (fotos reales y giro 360°)

El stock de la ficha y de la lista usa las fotos reales de su web (`herramientas/importar_web_cliente.py`); no se generan con IA.

### Giro 360° de un coche (opcional)

Image-to-video a partir de una foto real del coche (la 01 de `img/coches/<id>/`):
> The camera slowly orbits a full 360 degrees around the parked car at a constant distance and height,
> one continuous shot, same street and building, no cuts, no camera shake, the car does not change.

Revisa que el coche no cambie de forma ni de detalles durante el giro: si lo hace, no se usa (el cliente
vende ese coche concreto). Después: `bash herramientas/video_a_fotogramas.sh giro.mp4 img/coches/<id>/360 24`
y `"giro360": 24` en `coches.json`.
