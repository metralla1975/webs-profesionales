---
name: nueva-web
description: Flujo completo del estudio para crear una web profesional nueva para un negocio (restaurante, peluquería, empresa, marca...) a partir de la plantilla, desde el brief hasta la auditoría final. Úsalo cuando el usuario pida crear, empezar o montar una web nueva.
---

# Nueva web profesional

Argumentos: `<slug> ["Nombre del negocio"]` (opcional; si faltan, pídelos).

## Fase 0 — Preparación
1. Comprueba si `proyectos/<slug>` existe. Si existe, NO lo sobrescribas: pregunta si continuar ese proyecto.
2. `./scripts/nueva-web.sh <slug> "<Nombre>"` (copia la plantilla, instala dependencias y crea `docs/brief.md`).

## Fase 1 — Brief (no programes todavía)
Rellena `proyectos/<slug>/docs/brief.md` con lo que te haya dado el usuario. Haz como máximo una ronda de
preguntas con lo imprescindible (objetivo y CTA, diferenciales, tono, identidad/fotos, páginas, funcionalidades).
Lo no respondido queda como `TODO(cliente)` con un valor provisional razonable.

## Fase 2 — Propuesta y aprobación (obligatoria)
Carga la skill **`frontend-design`** y delega en el subagente **disenador-ui-ux** → `docs/direccion-arte.md`, siguiendo los pasos de `CLAUDE.md` §1:
análisis del negocio, dirección estética, colores y tipografías, estructura y animaciones. Debe ser distinta
de la demo de la plantilla (Lumbre) y de proyectos anteriores en `proyectos/`.

Presenta al usuario la propuesta (concepto, paleta, tipografías, estructura de secciones, plan de
animaciones) y **detente hasta recibir su aprobación explícita**. No escribas código de maquetación antes.
Incorpora los cambios que pida y vuelve a presentar si son importantes.

## Fase 3 — Construcción
Con el subagente **desarrollador-frontend** (y **especialista-animacion** para el motion):
1. Tokens en `globals.css` (`@theme`) y fuentes en `layout.tsx` según la dirección de arte.
2. `src/config/site.ts` con los datos reales; `schemaType` correcto para el sector.
3. Secciones: reutiliza/adapta `components/sections`; elimina las de la demo que no apliquen; crea las nuevas
   como componentes reutilizables. Sustituye todo el contenido de Lumbre (textos, imágenes, alt, OG, icono, 404).
4. Páginas adicionales con su `metadata` y añadidas a `sitemap.ts`. Revisa `privacidad` (y aviso legal/cookies si aplica).
5. Formulario adaptado al negocio (reserva, cita, presupuesto) en `app/actions/contact.ts` + `contact-form.tsx`.

## Fase 4 — Calidad
1. `npm run check` sin errores.
2. Arranca en producción (`npm run build && npm start` en segundo plano) y ejecuta `/auditar-web`
   (o el subagente **auditor-visual**).
3. Corrige con **especialista-responsive** y **especialista-rendimiento-accesibilidad** hasta que no queden
   CRÍTICOS ni ALTOS y las capturas se vean impecables.
4. Repasa `docs/checklist-calidad.md`.

## Fase 5 — Entrega
Resume al usuario: qué se ha hecho, capturas clave, `TODO(cliente)` pendientes, variables de entorno a
configurar (formulario) y cómo desplegar (ver README → Despliegue).
