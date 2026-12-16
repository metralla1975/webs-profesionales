# Prompts para Gemini · Clínica Veterinaria Noreña

**Cómo usarlos**
1. Genera cada imagen en Gemini, pegando el prompt tal cual. Van en inglés porque así sale más fino.
2. Guárdala en `clientes/norena/web/assets/` con el **nombre exacto** indicado, en `.webp`, `.jpg` o `.png`.
   La web la coloca sola en su sitio y quita el marcador.
3. **Vídeo:** primero genera la imagen **I1**. Después, en Gemini (Veo), usa *imagen a vídeo* con I1 y el prompt **V1**.
   Así el vídeo sale igual que la foto.

**Estilo común:** ya va incluido en cada prompt. Si alguna sale fría o con aspecto de foto de banco, añade:
*"warm, natural, editorial photography, not stock-looking"*.

---

## Hero

### I1 · `hero` (foto base del vídeo, 16:9)
```
Photorealistic editorial photo, 16:9. A young golden retriever puppy (about 6 months old) lying relaxed on a
cream linen armchair in a cosy Spanish living room, late-afternoon sun coming through a large window on the
right with soft olive trees outside, warm golden light, a knitted throw on the armchair, a small plush toy
next to the dog, wooden side table with a lamp on the left, bookshelf in soft focus. The dog occupies the
left-centre third of the frame; keep the right third calmer and less detailed (a text card will sit there).
Shallow depth of field, 35mm lens, natural colours, warm and homely, high detail fur, no people, no text.
```

### V1 · `hero.mp4` (vídeo para ordenador, 16:9, 8 s, en bucle)
Para Gemini (Veo), como imagen a vídeo partiendo de I1:
```
Animate this exact scene. The golden retriever puppy slowly lifts its head, gives a big relaxed yawn,
blinks, then settles its head back down on its paws; its tail gives two gentle wags. Subtle movement in the
throw blanket and dust particles floating in the warm sunbeam. Leaves of the olive trees outside sway softly.
Camera: locked-off with a very slow, barely noticeable push-in. Keep lighting, framing and furniture exactly
as in the image. Calm, cosy, realistic, no cuts, no text, no sound needed. The last frame should match the
first frame so it loops seamlessly.
```

### V2 · `hero-movil.mp4` (vídeo para móvil, 9:16)
Genera antes una I1 vertical con el mismo prompt cambiando *"16:9"* por *"vertical 9:16, dog in the upper-middle of the frame, keep the bottom third calm and simple (a text card covers it)"*. Después usa el mismo prompt V1.
Si no lo haces, el móvil usa `hero.mp4`.

> Exporta los vídeos en MP4 (H.264), sin audio y con menos de 8 MB si puedes, para que carguen rápido.

---

## La clínica por dentro

### I2 · `clinica` (16:9)
Los puntos de la web están colocados para esta distribución: **3 salas detrás y 3 delante**.
```
Isometric 3D cutaway illustration of a modern, small veterinary clinic, single storey, roof removed so we see
inside, shown as a clean architectural model on a plain warm off-white background, 16:9.
Six rooms in a 3x2 grid.
Back row, left to right: surgery room with operating table and surgical lamp; digital X-ray room with x-ray
machine and monitor; small laboratory with microscope and blood analyser.
Front row, left to right: reception and waiting area with a wooden counter, plants and a sitting golden
retriever with its owner; consultation room with exam table and a vet examining a cat; grooming room with a
bath tub and a small dog being dried.
Materials: light oak wood, white walls, deep teal-green (#123A3A) accents on doors and furniture, a touch of
sunflower yellow (#F2B632) in cushions and details. Soft daylight, gentle shadows, highly detailed, friendly
and clean, no text, no logos.
```
Ya generada: los puntos están colocados sobre esta ilustración.

---

## Cuidados para cada edad (4:3)

### I3 · `etapa-cachorro`
```
Photorealistic photo, 4:3. A friendly female veterinarian in a teal-green scrub top gently holding a
8-week-old beagle puppy on a clean exam table during its first check-up, stethoscope around her neck, bright
modern consultation room with light wood and white, soft window light, warm and reassuring, shallow depth of
field, natural skin tones, no text.
```

### I4 · `etapa-joven`
```
Photorealistic photo, 4:3. A young mixed-breed dog (6 months) sitting calmly on an exam table while a vet
scans its microchip with a handheld reader, owner's hand resting on the dog's back, modern veterinary clinic
with light wood and teal-green accents, soft daylight, warm and caring mood, no text.
```

### I5 · `etapa-adulto`
```
Photorealistic photo, 4:3. A relaxed adult tabby cat being examined by a veterinarian with a stethoscope,
the cat sitting on a soft towel on the exam table, calm atmosphere, modern consultation room with light wood
and teal-green details, gentle window light, shallow depth of field, no text.
```

### I6 · `etapa-dental`
```
Photorealistic photo, 4:3. A veterinarian wearing blue nitrile gloves gently checking the teeth of a calm
golden retriever, lifting its lip with one hand and holding a small dental mirror, bright clinical room with
warm wood tones, soft light, close-up but friendly, the dog looks relaxed, no text.
```

### I7 · `etapa-senior`
```
Photorealistic photo, 4:3. An elderly grey-muzzled labrador lying on a soft blanket on the clinic floor,
a veterinarian kneeling beside it and stroking its head while smiling, warm afternoon light, tender and
calm, modern veterinary clinic with wood and teal-green accents, no text.
```

---

## Exóticos (1:1)

### I8 · `exo-conejo`
```
Photorealistic square photo. A fluffy lop-eared rabbit sitting on a soft towel on a veterinary exam table,
a vet's gloved hand gently checking its ear, pale sage-green background, soft daylight, cute and calm, no text.
```

### I9 · `exo-huron`
```
Photorealistic square photo. A curious ferret held gently in a veterinarian's hands, looking at the camera,
pale sage-green background, soft daylight, playful and friendly, no text.
```

### I10 · `exo-ave`
```
Photorealistic square photo. A green budgerigar perched on a veterinarian's finger in a bright clinic,
pale sage-green background, soft light, sharp feather detail, friendly, no text.
```

### I11 · `exo-reptil`
```
Photorealistic square photo. A bearded dragon resting calmly on a veterinarian's gloved palm, pale
sage-green background, soft daylight, detailed scales, friendly and unthreatening, no text.
```

---


## Lista de archivos
| Código | Archivo | Dónde sale |
|---|---|---|
| I1 | `hero.webp` | Imagen del hero mientras carga el vídeo |
| V1 | `hero.mp4` | Vídeo del hero en ordenador |
| V2 | `hero-movil.mp4` | Vídeo del hero en móvil (opcional) |
| I2 | `clinica.webp` | La clínica por dentro |
| I3–I7 | `etapa-cachorro`, `etapa-joven`, `etapa-adulto`, `etapa-dental`, `etapa-senior` | Cuidados para cada edad |
| I8–I11 | `exo-conejo`, `exo-huron`, `exo-ave`, `exo-reptil` | Exóticos |

---

## Revisión con el logo real (estrella andalusí + cruz, azules)

**Dirección de arte:** cal blanca, azul cobalto y madera natural, con luz cálida de tarde. Los toques de Córdoba (patio, macetas azules, azulejo)
van sutiles, nunca de postal. Pijamas clínicos **azul marino**, no verde azulado. Sin texto en las imágenes.

**Frase que se añade a los prompts I2–I11 para rehacerlos con la marca:**
> The veterinarian wears navy blue scrubs (#0A1E5E). Clinic walls in warm white with subtle cobalt blue accents (#0B35B0); light natural wood cabinets. Warm soft daylight.

### H2 · Hero nuevo, la sala con vista a un patio cordobés (opcional, sustituye a la sala actual)
```
Wide photorealistic interior photograph, 16:9, maximum resolution (4K). A bright, warm Andalusian living room with whitewashed walls. On the LEFT third, a happy golden retriever lies on a deep cobalt-navy velvet armchair with rounded arms and short tapered wooden legs with brass tips, facing the camera; round cream wool rug on a light oak floor. On the RIGHT, a large floor-to-ceiling window with thin black frames opens onto a sunny Córdoba patio: whitewashed walls covered with cobalt-blue flower pots and red geraniums. Behind the armchair, a plain smooth warm off-white wall with lots of empty space (no paintings, no shelves, no lamps). One potted olive tree near the window. Camera at seat height, straight-on, 35mm, everything in focus, soft golden afternoon light. Calm, premium editorial style. No text, no logos.
```

### Versión azul de las 9 fotos (mismos nombres de archivo)
Todas en el mismo chat de Gemini, para que la veterinaria sea la misma persona en todas.

**I3 · `etapa-cachorro` (4:3)**
```
Photorealistic photo, 4:3. A friendly female veterinarian in her 30s with dark hair in a low ponytail, wearing navy blue scrubs (#0A1E5E) and a stethoscope, gently holding an 8-week-old beagle puppy on a clean exam table during its first check-up. Bright modern consultation room: warm white walls with a subtle cobalt blue accent stripe (#0B35B0), light natural wood cabinets, soft window daylight. Warm and reassuring, shallow depth of field, natural skin tones, no text.
```

**I4 · `etapa-joven` (4:3)**
```
Photorealistic photo, 4:3. The same veterinarian in navy blue scrubs scanning the microchip of a calm 6-month-old mixed-breed dog sitting on an exam table, with a handheld reader; the owner's hand rests on the dog's back. Modern clinic with warm white walls, light wood cabinets and subtle cobalt blue details, soft daylight, warm and caring mood, no text.
```

**I5 · `etapa-adulto` (4:3)**
```
Photorealistic photo, 4:3. The same veterinarian in navy blue scrubs examining a relaxed adult tabby cat with a stethoscope; the cat sits on a soft light-grey towel on the exam table. Calm consultation room with warm white walls, light wood and subtle cobalt blue accents, gentle window light, shallow depth of field, no text.
```

**I6 · `etapa-dental` (4:3)**
```
Photorealistic photo, 4:3. The same veterinarian in navy blue scrubs and blue nitrile gloves gently checking the teeth of a calm golden retriever, lifting its lip with one hand and holding a small dental mirror. Bright clinical room with warm white walls, light wood tones and subtle cobalt blue details, soft light, close-up but friendly, the dog looks relaxed, no text.
```

**I7 · `etapa-senior` (4:3)**
```
Photorealistic photo, 4:3. An elderly grey-muzzled black labrador lying on a soft cream blanket on the clinic floor; the same veterinarian in navy blue scrubs kneels beside it, stroking its head and smiling. Warm afternoon light, warm white walls with subtle cobalt blue accents, light wood, tender and calm, no text.
```

**I8 · `exo-conejo` (1:1)**
```
Photorealistic square photo. A fluffy lop-eared rabbit sitting on a soft cream towel on a veterinary exam table; the veterinarian in navy blue scrubs gently checks its ear with a gloved hand. Background: soft pale blue wall (#E6EEFA), slightly out of focus. Soft daylight, cute and calm, no text.
```

**I9 · `exo-huron` (1:1)**
```
Photorealistic square photo. A curious ferret held gently in the hands of the veterinarian in navy blue scrubs, looking at the camera. Background: soft pale blue wall (#E6EEFA), slightly out of focus. Soft daylight, playful and friendly, no text.
```

**I10 · `exo-ave` (1:1)**
```
Photorealistic square photo. A green budgerigar perched on the finger of the veterinarian in navy blue scrubs in a bright clinic. Background: soft pale blue wall (#E6EEFA), slightly out of focus. Soft light, sharp feather detail, friendly, no text.
```

**I11 · `exo-reptil` (1:1)**
```
Photorealistic square photo. A bearded dragon resting calmly on the gloved palm of the veterinarian in navy blue scrubs. Background: soft pale blue wall (#E6EEFA), slightly out of focus. Soft daylight, detailed scales, friendly and unthreatening, no text.
```

---

## Fotos de servicios (S1–S9) · vertical 4:5 · archivo `assets/svc-<nombre>.webp`
Cada foto muestra **el servicio mientras se hace**. Misma veterinaria, mismo pijama azul marino y misma clínica (paredes blancas cálidas, detalles azul cobalto, madera clara).
Lo importante va en los dos tercios de arriba; el tercio de abajo queda tranquilo, porque ahí va el texto de la tarjeta.

**S1 · `svc-consulta` · Consulta y medicina interna**
```
Photorealistic vertical photo, 4:5. Veterinary check-up in progress: the same female veterinarian in navy blue scrubs examines a golden retriever's ear with an otoscope while the dog sits calmly on the exam table; the owner stands beside, hand on the dog's back. Warm white walls with a cobalt blue stripe, light wood cabinets, soft window light. Main action in the upper two thirds, calm lower third. No text.
```

**S2 · `svc-vacunas` · Vacunas y desparasitación**
```
Photorealistic vertical photo, 4:5. Vaccination in progress: the veterinarian in navy blue scrubs gently gives a vaccine injection under the skin at the scruff of a calm beagle puppy held by an assistant; a vaccine vial and an open vaccination booklet with stickers lie on the table. Tender, reassuring, the puppy is relaxed. Warm white clinic, cobalt blue details, soft daylight. Main action in the upper two thirds, calm lower third. No text.
```

**S3 · `svc-cirugia` · Cirugía y esterilización**
```
Photorealistic vertical photo, 4:5. Surgery in progress in a modern veterinary operating room: two surgeons in navy blue scrubs, caps, masks and sterile gloves operating under a bright surgical lamp; the anesthetized dog is fully covered by a blue sterile drape (no blood, no visible incision); an anesthesia monitor with calm vital signs and a tidy instrument tray. Clean, professional, calm. Main action in the upper two thirds, calm lower third. No text.
```

**S4 · `svc-imagen` · Radiología digital y ecografía**
```
Photorealistic vertical photo, 4:5. Ultrasound scan in progress: a dog lies calmly on its back in a padded positioning cushion while the veterinarian in navy blue scrubs moves an ultrasound probe over its belly, looking at the monitor that shows the grey ultrasound image; a digital X-ray of a dog's chest on a second screen behind. Dim, calm light from the screens, cobalt blue details. Main action in the upper two thirds, calm lower third. No text.
```

**S5 · `svc-lab` · Laboratorio propio**
```
Photorealistic vertical photo, 4:5. Lab analysis in progress: the veterinarian in navy blue scrubs and gloves looks into a microscope at a blood sample, a rack of small labelled blood tubes and a compact blood analyzer with results on its screen beside her on a clean white counter. Bright clean light, cobalt blue details, precise and reassuring. Main action in the upper two thirds, calm lower third. No text.
```

**S6 · `svc-dientes` · Odontología**
```
Photorealistic vertical photo, 4:5. Dental cleaning in progress: a sedated small dog lies on its side on a padded dental table with a small tube in its mouth while the veterinarian in navy blue scrubs, mask and gloves cleans its teeth with an ultrasonic dental scaler under a focused lamp; clean white teeth visible, no blood. Calm, professional, caring. Cobalt blue details. Main action in the upper two thirds, calm lower third. No text.
```

**S7 · `svc-chip` · Microchip y pasaporte**
```
Photorealistic vertical photo, 4:5. Microchip check in progress: the veterinarian in navy blue scrubs passes a handheld microchip reader over the neck of a happy puppy held by its owner; the reader screen shows a chip number; a blue European pet passport lies open on the table. Warm, friendly, soft daylight, cobalt blue details. Main action in the upper two thirds, calm lower third. No readable text.
```

**S8 · `svc-nutri` · Nutrición y comportamiento**
```
Photorealistic vertical photo, 4:5. Nutrition consultation in progress: a medium-sized mixed-breed dog stands on a veterinary floor scale while the veterinarian in navy blue scrubs kneels beside it giving a treat and explaining a diet plan to the owner, who holds a measuring cup of dry food. Friendly and positive, warm white clinic, light wood, cobalt blue details, soft daylight. Main action in the upper two thirds, calm lower third. No text.
```

**S9 · `svc-pelu` · Peluquería**
```
Photorealistic vertical photo, 4:5. Grooming in progress: a groomer in a navy blue apron trims the fur of a fluffy white bichon with scissors on a grooming table, the dog freshly bathed and happy; a hair dryer, brushes and towels nearby. Bright grooming room with warm white tiles and cobalt blue details, soft light. Main action in the upper two thirds, calm lower third. No text.
```
