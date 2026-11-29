# Checklist de calidad antes de entregar

## Diseño
- [ ] Dirección de arte documentada (`docs/direccion-arte.md`) y aplicada de forma coherente.
- [ ] Ningún resto de la demo (Lumbre): textos, imágenes, icono, OG, 404, privacidad.
- [ ] Sin señales de plantilla genérica (ver `guia-diseno.md` §1).
- [ ] Jerarquía clara en el primer pantallazo de móvil y escritorio; CTA principal visible.
- [ ] Textos reales, revisados, sin faltas; `TODO(cliente)` resueltos o comunicados.

## Responsive
- [ ] Revisado en 360, 390, 834, 1280, 1440, 1920 (capturas de `npm run audit`).
- [ ] Sin scroll horizontal. Objetivos táctiles ≥ 44 px. Nada depende del hover.
- [ ] Menú móvil: abre/cierra, Escape, bloquea scroll de fondo, enlaces funcionan.

## Animación
- [ ] Revisado el recorrido de scroll en móvil y escritorio: sin saltos ni solapes ni texto recortado.
- [ ] Con reduced-motion todo es visible y estático.
- [ ] Hero no oculta el titular más de ~1 s.

## Funcionalidad
- [ ] Formulario: errores visibles y anunciados, éxito, email real recibido en producción (Resend/webhook configurado).
- [ ] Enlaces `tel:`, `mailto:`, WhatsApp y mapa correctos.
- [ ] 404 personalizada. Enlaces externos con `rel="noopener noreferrer"`.

## Rendimiento
- [ ] `npm run build` sin avisos relevantes; JS de cliente razonable.
- [ ] LCP < 2.5 s y CLS < 0.1 (auditoría / Lighthouse móvil ≥ 90).
- [ ] Imágenes optimizadas, `sizes` correctos, `priority` sólo en LCP.

## Accesibilidad
- [ ] Auditoría axe sin incidencias serias/críticas.
- [ ] Navegable con teclado; foco visible; "Saltar al contenido".
- [ ] Contraste AA; `alt` correctos; un `h1`; `lang="es"`.

## SEO y legal
- [ ] Título y descripción por página; canonical; OG image; sitemap y robots con el dominio real (`NEXT_PUBLIC_SITE_URL`).
- [ ] JSON-LD con el tipo correcto y datos reales (validar en search.google.com/test/rich-results).
- [ ] Privacidad, aviso legal y cookies (si aplica) revisados.

## Despliegue
- [ ] Variables de entorno configuradas en el hosting.
- [ ] Dominio, HTTPS, redirección www/no-www.
- [ ] Alta/actualización en Google Search Console y Google Business Profile.
