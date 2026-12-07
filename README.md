# Vantex · web de la agencia

Web estática (HTML, CSS y JavaScript), sin dependencias. Se puede publicar gratis con GitHub Pages.

## Archivos
- `index.html` — la web completa (una sola página con secciones)
- `legal.html` — aviso legal y privacidad (completar los datos marcados)
- `css/estilos.css` — estilos y colores de marca
- `js/main.js` — paquetes de precios, menú móvil y formulario
- `js/animaciones.js` — animaciones al hacer scroll (portada, "Así nace una web", galería de trabajos…)
- `js/escena3d.js` — portada en 3D: suelo de rejilla en perspectiva, resplandor y logo de metal (sin WebGL o con animaciones reducidas se ve el logo plano)
- `js/vendor/` — GSAP 3.12.5 y ScrollTrigger (animación) y Three.js r149 (3D); todas gratuitas también para uso comercial
- `img/` — capturas del portafolio, secuencia de imágenes de Manzano y favicon
- `marca/` — logo de Vantex en SVG

## Antes de publicar
1. En `index.html`, cambia `data-email` y `data-whatsapp` en la etiqueta `<body>`.
2. Completa los datos marcados en `legal.html` (nombre, NIF, dirección).
3. Revisa precios en `js/main.js` (lista `planes`) y la tabla de extras en `index.html`.
