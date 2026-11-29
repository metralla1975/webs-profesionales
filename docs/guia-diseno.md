# Guía de diseño del estudio

Objetivo: webs que parezcan diseñadas por un estudio para ESE negocio, no generadas por una herramienta.

> **Autoridad estética: la skill oficial `frontend-design` (Anthropic).** Esta guía la complementa con
> criterios del estudio en español. Si algo de aquí la contradice, manda `frontend-design`, salvo que el
> brief del cliente pida explícitamente otra cosa.
>
> **La demo "Lumbre" de la plantilla es una demo TÉCNICA, no un modelo visual.** Reúne a propósito varios
> recursos que `frontend-design` identifica como señales de diseño generado (fondo casi negro con acento
> bermellón, serif display, etiquetas `(01)` en mayúsculas espaciadas sobre cada titular, una palabra del
> titular en cursiva de color, textos unidos con punto medio `A · B · C`). Reutiliza sus componentes y su
> técnica, nunca su estética.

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
| Fondo crema `#F4F1EA` + serif + acento terracota; casi negro + un acento ácido o bermellón | Paleta derivada del negocio, revisada contra estos clichés |
| Etiqueta en MAYÚSCULAS espaciadas sobre cada titular, `(01)/(02)` en secciones que no son una secuencia | Estructura que informa: numerar sólo procesos o cronologías reales |
| Destacar una palabra del titular en cursiva o color | El tratamiento tipográfico del titular completo como elemento de diseño |
| Metadatos con punto medio `A · B · C`, `→` al final de enlaces y botones | Texto natural y etiquetas que dicen exactamente qué pasa |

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
- Números tabulares (`tabular-nums`) para precios y horarios. Cursivas y versalitas sólo con función
  (citas, títulos de obras, abreviaturas), no para "acentuar" una palabra del titular.
- Mayúscula sólo inicial en titulares y botones (norma del español); comillas latinas «» en los textos.

### Parejas probadas (Google Fonts vía `next/font`)

| Carácter | Display | Texto | Sectores |
|---|---|---|---|
| Editorial cálido (¡ojo: con fondo crema + terracota es cliché!) | Fraunces | Instrument Sans | Restaurante, vino, panadería |
| Lujo sobrio | Cormorant Garamond | Manrope | Estética, joyería, hotel |
| Moderno con carácter | Bricolage Grotesque | Inter Tight | Agencia, startup, gimnasio |
| Contemporáneo elegante | Playfair Display | Figtree | Peluquería, moda |
| Suizo / técnico | Space Grotesk | IBM Plex Sans | Ingeniería, arquitectura, B2B |
| Artesanal | DM Serif Display | DM Sans | Cafetería, producto local |
| Expresivo | Syne | Work Sans | Marca joven, música, eventos |
| Clásico institucional | Libre Caslon Display | Source Sans 3 | Despacho, clínica, notaría |

Son puntos de partida: antes de elegir, comprueba que la pareja no es la que usarías para cualquier
proyecto parecido (paso de revisión de `frontend-design`). Cambiar fuentes: `src/app/layout.tsx` (variables `--font-display-family` y `--font-body-family`).

## 4. Color

- Partir de un color "de marca" y construir: fondo, tinta, superficie, línea, 1–2 acentos, estados.
- Fondos no puros: `#14110f` en vez de `#000`, `#f4f0e8` en vez de `#fff`.
- Contraste AA verificado (la auditoría lo comprueba con axe).
- El acento se usa con escasez: CTA, palabra destacada, detalles.

## 5. Composición

- Retícula de 12 columnas con asimetría (texto en 5, aire en 1, imagen en 6).
- Espaciado vertical generoso entre secciones (`py-24` móvil → `py-36/48` escritorio).
- Romper la retícula una vez por página (imagen a sangre, titular que cruza columnas).
- Etiquetas, filetes y numeración sólo si aportan información (`Eyebrow` con `index` únicamente en
  secuencias reales: pasos de un proceso, cronología).

## 6. Fotografía

- Siempre mejor fotos reales del negocio, luz natural, encuadres cercanos de producto y manos.
- Unificar con tratamiento común (temperatura, grano, recorte, duotono).
- Formatos: originales ≤ 2400 px, `src/assets/images`, `next/image` genera AVIF/WebP.
- Stock (si no hay otra opción): Unsplash/Pexels con criterio; evitar las fotos más usadas.

## 7. Movimiento

- Personalidad acorde a la marca: editorial lento (expo.out, 1–1.4 s), enérgico (back.out, 0.5 s), mecánico (steps/linear).
- **Un único momento orquestado** destaca más que muchos efectos sueltos: una secuencia de carga o un
  revelado bien hecho. Los fade-up en cada sección y el hover en cada tarjeta delatan diseño generado.
- Movimiento que responde a una acción (abrir, desplegar, confirmar) sí es bienvenido si muestra qué cambió.
- Pin horizontal, texto que se ilumina, etc.: sólo si sirven al relato de ESTE negocio.
- Reduced motion: todo visible y estático.

## 8. Recursos disponibles en la plantilla

| Componente | Uso |
|---|---|
| `SplitHeading` | Titulares revelados por líneas (carga o scroll) |
| `Reveal` | Aparición al entrar en pantalla, opcional en cascada (`stagger`) o al cargar (`immediate`). Úsalo con moderación |
| `Eyebrow` | Etiqueta sobre un titular. Sólo si informa; `index` sólo para secuencias reales |
| `Parallax` | Imagen de fondo con desplazamiento suave |
| `Magnetic` | Botón que sigue al cursor (Motion) |
| `Marquee` | Cinta infinita en CSS |
| `Manifesto` (sección) | Texto que se ilumina palabra a palabra con el scroll |
| `MenuList` (sección) | Lista editorial con imagen que sigue al cursor; miniaturas en táctil |
| `Gallery` (sección) | Galería anclada con scroll horizontal (escritorio) / carrusel con snap (móvil) |
| `ContactForm` | Formulario real accesible con Server Action |
| `ButtonLink` / `Button` | Botón con texto que rueda al hover |
