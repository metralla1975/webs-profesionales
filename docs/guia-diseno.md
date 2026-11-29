# Guía de diseño del estudio

Objetivo: webs que parezcan diseñadas por un estudio para ESE negocio, no generadas por una herramienta.

## 1. Lo que delata una plantilla de IA (evitar por defecto)

| Señal genérica | Alternativa con oficio |
|---|---|
| Hero centrado: titular + subtítulo + 2 botones + imagen a la derecha | Composición asimétrica, titular a sangre, imagen que dialoga con el texto, retícula editorial |
| Degradado violeta→azul, "aurora", blobs | Paleta sacada del propio negocio: materiales del local, packaging, uniforme, producto |
| Inter / Roboto / Poppins para todo | Pareja con carácter: serif o grotesca expresiva para display + sans sobria para texto |
| Rejilla de 3 tarjetas con icono, título y 2 líneas | Lista editorial numerada, tabla, acordeón, imagen grande + pie, contenido real con jerarquía |
| Emojis o iconos lineales genéricos | Fotografía, tipografía, ilustración o iconografía propia; o ningún icono |
| Sombras difusas en todo, bordes 2xl uniformes | Líneas finas, planos de color, radios con intención (o cero) |
| "Elevate your experience", "Unlock", "Seamless" | Español natural y concreto: precios, horarios, nombres de platos, años, barrios |
| Testimonios inventados con avatar de stock | Reseñas reales (con permiso) o ninguna |
| Animación fade-up en cada bloque | Pocas animaciones con intención: un hero memorable, un momento de scroll, microinteracciones |

## 2. Proceso de dirección de arte

1. **Concepto en una frase** ligado al negocio ("barbería de barrio de los 60, rótulos de neón y azulejo").
2. **Mundo físico como referencia**: rótulos, cartas, etiquetas, interiorismo, uniformes. No otras webs.
3. **Una firma visual** por proyecto: un recurso que solo tenga esta web (una forma de recorte, un tratamiento
   de foto, un comportamiento del cursor, una tipografía de rótulo, un patrón del local).
4. **Restricción voluntaria**: paleta corta (3–5 colores), 2 familias tipográficas, 1–2 radios.

## 3. Tipografía

- Display grande y valiente: `clamp()` hasta 9–11 rem en escritorio; contrastar con texto de 16–18 px.
- Interlineado de titulares 0.85–1.0 y tracking negativo (-0.02 a -0.04 em); texto 1.45–1.6.
- Medida de línea 45–75 caracteres. `text-wrap: balance` en titulares y `pretty` en párrafos.
- Cursivas, versalitas, números tabulares (`tabular-nums`) para precios y horarios.

### Parejas probadas (Google Fonts vía `next/font`)

| Carácter | Display | Texto | Sectores |
|---|---|---|---|
| Editorial cálido | Fraunces | Instrument Sans | Restaurante, vino, panadería |
| Lujo sobrio | Cormorant Garamond | Manrope | Estética, joyería, hotel |
| Moderno con carácter | Bricolage Grotesque | Inter Tight | Agencia, startup, gimnasio |
| Contemporáneo elegante | Playfair Display | Figtree | Peluquería, moda |
| Suizo / técnico | Space Grotesk | IBM Plex Sans | Ingeniería, arquitectura, B2B |
| Artesanal | DM Serif Display | DM Sans | Cafetería, producto local |
| Expresivo | Syne | Work Sans | Marca joven, música, eventos |
| Clásico institucional | Libre Caslon Display | Source Sans 3 | Despacho, clínica, notaría |

Cambiar fuentes: `src/app/layout.tsx` (variables `--font-display-family` y `--font-body-family`).

## 4. Color

- Partir de un color "de marca" y construir: fondo, tinta, superficie, línea, 1–2 acentos, estados.
- Fondos no puros: `#14110f` en vez de `#000`, `#f4f0e8` en vez de `#fff`.
- Contraste AA verificado (la auditoría lo comprueba con axe).
- El acento se usa con escasez: CTA, palabra destacada, detalles.

## 5. Composición

- Retícula de 12 columnas con asimetría (texto en 5, aire en 1, imagen en 6).
- Espaciado vertical generoso entre secciones (`py-24` móvil → `py-36/48` escritorio).
- Romper la retícula una vez por página (imagen a sangre, titular que cruza columnas).
- Etiquetas de sección con índice `(01)` y filete para ritmo editorial.

## 6. Fotografía

- Siempre mejor fotos reales del negocio, luz natural, encuadres cercanos de producto y manos.
- Unificar con tratamiento común (temperatura, grano, recorte, duotono).
- Formatos: originales ≤ 2400 px, `src/assets/images`, `next/image` genera AVIF/WebP.
- Stock (si no hay otra opción): Unsplash/Pexels con criterio; evitar las fotos más usadas.

## 7. Movimiento

- Personalidad acorde a la marca: editorial lento (expo.out, 1–1.4 s), enérgico (back.out, 0.5 s), mecánico (steps/linear).
- Un hero con entrada memorable (SplitText por líneas con máscara).
- Un "momento" de scroll por página como máximo dos (pin horizontal, texto que se ilumina, imagen que crece).
- Microinteracciones en lo que se toca: botones, enlaces, formularios, menú.
- Reduced motion: todo visible y estático.

## 8. Recursos disponibles en la plantilla

| Componente | Uso |
|---|---|
| `SplitHeading` | Titulares revelados por líneas (carga o scroll) |
| `Reveal` | Aparición al entrar en pantalla, opcional en cascada (`stagger`) o al cargar (`immediate`) |
| `Parallax` | Imagen de fondo con desplazamiento suave |
| `Magnetic` | Botón que sigue al cursor (Motion) |
| `Marquee` | Cinta infinita en CSS |
| `Manifesto` (sección) | Texto que se ilumina palabra a palabra con el scroll |
| `MenuList` (sección) | Lista editorial con imagen que sigue al cursor; miniaturas en táctil |
| `Gallery` (sección) | Galería anclada con scroll horizontal (escritorio) / carrusel con snap (móvil) |
| `ContactForm` | Formulario real accesible con Server Action |
| `ButtonLink` / `Button` | Botón con texto que rueda al hover |
