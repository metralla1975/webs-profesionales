# Vídeos e imágenes con IA para la demo

## 0 · Imagen del hero (la que se ve al abrir la web)

Dos archivos, en `img/escenas/`: `hero-portada.webp` (escritorio, **16:9**, mínimo 2560×1440) y
`hero-portada-movil.webp` (móvil, **4:5**, 1080×1350). El texto va a la izquierda, así que el coche tiene que
estar en la mitad derecha y la izquierda tiene que quedar oscura y limpia. Es una imagen ilustrativa de
ambiente: no debe parecer un coche concreto del stock ni llevar marca.

**A · Showroom de noche (recomendado)**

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

**Versión móvil (4:5):** el mismo prompt cambiando "ultra-wide 16:9" por "vertical 4:5 portrait" y la frase
del espacio libre por: *"The car is in the lower half of the frame, centered; the upper half is dark and empty
for text."*

Consejos: genera 4–6 y elige la de reflejos más limpios; si sale algún logotipo o letras, bórralos con la
herramienta de borrado del propio generador. Exporta en WebP (calidad 80): `cwebp -q 80 hero.png -o
hero-portada.webp`. Si haces vídeo (Flow/Veo), el mismo prompt con "slow dolly-in, the car's headlights
turn on, 8 seconds, seamless loop" sirve de fondo animado.


> **Diseño actual (claro):** ya no hay escenas al scroll; la portada usa una foto real. Estos vídeos son
> opcionales: el del hero puede ir de fondo, en bucle y sin sonido, en la foto de la portada. Lo de abajo
> (fotogramas, `data-fotogramas`, `puntos.json`) es de la versión anterior y se deja como referencia.

Para sacar fotogramas de un vídeo:

```bash
bash herramientas/video_a_fotogramas.sh hero.mp4 frames/hero            # 160 fotogramas
bash herramientas/video_a_fotogramas.sh revision.mp4 frames/revision    # 160 fotogramas
bash herramientas/video_a_fotogramas.sh giro-seat.mp4 img/coches/seat-leon-fr-2021/360 24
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

**Opción recomendada para Huertas Premium Cars: partir de su fachada real.** Usa como imagen inicial
`img/escenas/hero.webp` (su nave con el rótulo "HUERTAS PREMIUM CARS") y pide:
> Cinematic automotive commercial, one continuous shot. Starting from this exact photo of a used-car
> dealership, the scene turns to dusk: the sign "HUERTAS PREMIUM CARS" and the showroom lights switch on,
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

## 2 · Revisado de verdad: elevador y rayos X (`frames/revision`)

Lo más fiable es generarlo en **dos clips** y unirlos: el paso holograma → chapa es el mismo clip al revés.

**Clip A (chapa → holograma):**
> Photorealistic clean modern car workshop, a silver-white modern sedan on a four-post car lift slowly
> rising. Then a glowing cyan horizontal scan line sweeps up through the car from bottom to top, and
> everything below the line turns into a transparent cyan X-ray hologram that reveals the engine, brake
> discs, tyres, battery and wiring inside; the engine and brakes briefly glow green as if checked.
> Slow steady orbit of the camera from front three-quarter to side view, dark workshop with tool cabinets,
> diagnostic screen on the wall, red safety lines on the floor. 16:9, no logos, no text, no cuts.

**Clip B (holograma → chapa):** el mismo prompt pidiendo que la línea de escaneo devuelva el coche a
"chapa limpia y brillante", o simplemente el clip A invertido: `ffmpeg -i a.mp4 -vf reverse b.mp4`.

Unir: `ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]concat=n=2:v=1[v]" -map "[v]" revision.mp4`.

Cuando tengas los fotogramas, añade `data-fotogramas` al `<canvas>` de la escena en `index.html` (sin él
se usa la foto fija). Las etiquetas (Motor, Frenos, Neumáticos, Batería, Electrónica) se colocan encima en HTML. Con un vídeo de
IA no hay datos 3D, así que sus posiciones se marcan a mano en `frames/revision/puntos.json` a partir de
los fotogramas (lo hago yo cuando tenga el vídeo).

---

## 3 · Stock

Ya no hace falta generar fotos: el stock usa las fotos reales de su web (`herramientas/importar_web_cliente.py`).

### Giro 360° de un coche (opcional)

Image-to-video a partir de una foto real del coche (la 01 de `img/coches/<id>/`):
> The camera slowly orbits a full 360 degrees around the parked car at a constant distance and height,
> one continuous shot, same street and building, no cuts, no camera shake, the car does not change.

Revisa que el coche no cambie de forma ni de detalles durante el giro: si lo hace, no se usa (el cliente
vende ese coche concreto). Después: `bash herramientas/video_a_fotogramas.sh giro.mp4 img/coches/<id>/360 24`
y `"giro360": 24` en `coches.json`.
