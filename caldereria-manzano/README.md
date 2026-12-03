# Calderería Manzano — demo web

Demo de diseño para Calderería Manzano (Bujalance, Córdoba).

- `index.html`, `styles.css`, `main.js`: la web (HTML + CSS + JS, sin compilación).
- `frames/`: los 190 fotogramas del vídeo del hero (dron sobre el olivar hasta la nave), que se reproducen con el scroll sobre un `<canvas>`.
- `frames-proceso/`: 120 fotogramas del vídeo de soldadura TIG de la sección Proceso, con el mismo efecto.
- `assets/`: logo, foto provisional de la nave e imagen del recorrido interactivo (`almazara-interior.jpg`, generada con IA para la demo).

Librerías por CDN: GSAP 3.12.5 + ScrollTrigger y Lenis 1.1.13.

Para verla en local: `python3 -m http.server` dentro de esta carpeta y abrir http://localhost:8000.

## Pendiente para la versión final
- Fotos reales (los recuadros con retícula indican qué foto va en cada sitio).
- Vídeo del hero a 1080p.
- Testimonios y proyectos reales (los actuales son de ejemplo).
- Número de WhatsApp, conexión del formulario y textos legales.
- Confirmar cifras: 15 países, ~80 profesionales.
