# Vídeos e imágenes con IA para la demo

La web reproduce las escenas como secuencias de fotogramas sincronizadas con el scroll. Da igual de dónde
salgan: Blender o un vídeo de IA. Con un vídeo basta con convertirlo:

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

**Imagen inicial (opcional, para image-to-video):**
> Photorealistic night shot of a modern car dealership showroom with a large glass façade, interior
> lights off, a sleek silver-white modern sedan inside facing the camera with its LED headlights on,
> wet dark asphalt forecourt in front reflecting the headlights, cinematic low camera angle, 35 mm lens,
> automotive commercial look, subtle amber accent light strip along the building canopy, no logos,
> no badges, no text. 16:9.

**Vídeo:**
> Cinematic automotive commercial, one continuous shot, night. A sleek silver-white modern sedan with
> LED headlights on slowly drives out of a dark glass car showroom onto a wet asphalt forecourt. As it
> rolls out, the showroom ceiling lights switch on one row after another, revealing several other cars
> on display inside, and a warm amber light line on the building canopy turns on. The camera starts low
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
> diagnostic screen on the wall, amber safety lines on the floor. 16:9, no logos, no text, no cuts.

**Clip B (holograma → chapa):** el mismo prompt pidiendo que la línea de escaneo devuelva el coche a
"chapa limpia y brillante", o simplemente el clip A invertido: `ffmpeg -i a.mp4 -vf reverse b.mp4`.

Unir: `ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]concat=n=2:v=1[v]" -map "[v]" revision.mp4`.

Las etiquetas (Motor, Frenos, Neumáticos, Batería, Electrónica) se colocan encima en HTML. Con un vídeo de
IA no hay datos 3D, así que sus posiciones se marcan a mano en `frames/revision/puntos.json` a partir de
los fotogramas (lo hago yo cuando tenga el vídeo).

---

## 3 · Fotos del stock (8 coches)

Las imágenes deben verse como **coches genéricos**, no como el modelo real del listado. Si la
herramienta dibuja una marca reconocible, se repite. Todas llevan en la web el aviso "Imágenes de
ejemplo para la demo".

Plantilla (cambia `{CARROCERÍA}` y `{COLOR}`; el resto, igual para todos para que el stock se vea
uniforme):

> Professional dealership photo of a generic modern {CARROCERÍA} in {COLOR} metallic paint, {VISTA},
> parked in a dark grey photo studio with a glossy floor and soft overhead softbox lighting, subtle warm
> rim light, clean and detailed, realistic reflections, 50 mm lens, sharp focus, 3:2.
> No logos, no badges, no brand emblems, no text, no license plate text.

`{VISTA}` para las 6 fotos de cada coche (nombre de archivo → vista):

| Archivo | Vista |
|---------|-------|
| 01 | front three-quarter view from the left |
| 02 | full side profile view from the left |
| 03 | rear three-quarter view from the left |
| 04 | straight front view |
| 05 | high rear three-quarter view from the right |
| 06 | close-up detail of the front wheel and alloy rim |

| id (carpeta) | `{CARROCERÍA}` | `{COLOR}` |
|---|---|---|
| seat-leon-fr-2021 | compact hatchback | deep red |
| volkswagen-golf-tdi-2021 | compact hatchback | dark grey |
| toyota-chr-125h-2020 | compact crossover SUV | pearl white |
| kia-sportage-mhev-2022 | mid-size SUV | midnight blue |
| hyundai-kona-ev-2021 | small electric crossover SUV | dark petrol green |
| bmw-320d-2019 | executive four-door sedan | black |
| toyota-corolla-sedan-2021 | compact four-door sedan | graphite grey |
| skoda-octavia-combi-2020 | estate / station wagon | silver |

Guárdalas como `img/coches/<id>/01.png … 06.png` y las convierto yo (grande y miniatura).

### Giro 360° de cada coche

En vez de 24 fotos, pide **un vídeo** (image-to-video a partir de la foto 01):
> The camera slowly orbits a full 360 degrees around the parked car at a constant distance and height,
> one continuous shot, studio unchanged, no cuts, no camera shake.

Después: `bash herramientas/video_a_fotogramas.sh giro.mp4 img/coches/<id>/360 24`.
