# Guías por sector

Punto de partida, no receta: cada proyecto necesita su propia dirección de arte.

## Restaurante / bar / cafetería
- **Objetivo**: reservas y visitas. CTA: "Reservar mesa" (formulario, teléfono, WhatsApp o plataforma tipo CoverManager/TheFork).
- **Secciones**: hero con plato o sala · filosofía/cocina · carta (HTML real, no PDF) · espacio/galería · equipo/chef · reseñas reales · reservas + horario + mapa.
- **Funcionalidades**: carta en `config` o CMS, alérgenos, menú del día, eventos, enlace a pedidos a domicilio.
- **schema.org**: `Restaurant` (`servesCuisine`, `priceRange`, `acceptsReservations`, `menu`).
- **Dirección**: foto de producto cercana y cálida, tipografía con carácter, textura (papel, grano).

## Peluquería / barbería / estética
- **Objetivo**: citas. CTA: "Pedir cita" (Booksy, Treatwell, Fresha, o formulario propio con servicio + profesional + franja).
- **Secciones**: hero con resultado/ambiente · servicios con precios y duración · equipo (fotos reales) · antes/después o portfolio · productos/marcas · opiniones · cita + ubicación.
- **Funcionalidades**: tarifas en `config`, galería filtrable, enlace directo a WhatsApp con mensaje prellenado.
- **schema.org**: `HairSalon`, `BeautySalon` o `NailSalon`; `makesOffer` con servicios.
- **Dirección**: retrato y detalle, mucho aire, tipografía elegante o rotulación urbana según el público.

## Empresa / servicios profesionales / B2B
- **Objetivo**: generar contactos cualificados. CTA: "Pedir presupuesto" / "Agendar llamada".
- **Secciones**: propuesta de valor concreta · servicios · casos/proyectos con resultados · proceso · equipo · clientes/certificaciones · FAQ · contacto.
- **Funcionalidades**: formulario con tipo de proyecto y presupuesto, descargables, blog/noticias (SEO), multidioma si exporta.
- **schema.org**: `Organization` / `ProfessionalService` / `LocalBusiness`; `FAQPage` si hay FAQ.
- **Dirección**: sobria pero no aburrida: retícula suiza, datos grandes, fotografía del trabajo real.

## Marca / producto / tienda
- **Objetivo**: deseo y conversión. CTA: "Comprar" / "Ver colección".
- **Secciones**: hero de campaña · producto protagonista · historia de marca · colecciones · prueba social · newsletter · puntos de venta.
- **Funcionalidades**: e-commerce (Shopify Storefront API, Stripe Checkout o enlace a tienda), newsletter, Instagram.
- **schema.org**: `Organization`, `Product`/`Offer` por producto.
- **Dirección**: aquí sí cabe más espectáculo: scroll narrativo, 3D de producto (R3F) si hay modelo, vídeo.

## Común a todos
- NAP (nombre, dirección, teléfono) idéntico al de Google Business Profile.
- Política de privacidad y aviso legal (LSSI) con datos reales; banner de cookies sólo si se usan cookies no técnicas (analítica, píxeles).
- Analítica respetuosa (Vercel Analytics, Plausible, Umami) preferible a GA4 si no se necesita publicidad.
