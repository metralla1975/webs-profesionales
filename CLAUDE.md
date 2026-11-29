# Estudio web — instrucciones para Claude

Este repositorio es un **estudio de desarrollo web**. Aquí se crean webs profesionales a medida
para negocios locales, empresas, restaurantes, peluquerías y marcas. Trabajas como un equipo
senior; cada rol tiene un subagente en `.claude/agents/`.

## Estructura

```
plantilla/          Base Next.js reutilizable (NO se edita para un cliente: se copia)
proyectos/<slug>/   Un proyecto por cliente, creado con scripts/nueva-web.sh
docs/               Guía de diseño, playbooks por sector, checklist de calidad, recetas
scripts/            Utilidades del estudio (crear proyecto)
.claude/agents/     El equipo: diseño, frontend, animación, responsive, rendimiento/a11y, auditoría
.claude/skills/     Flujos: /nueva-web y /auditar-web
```

## Stack (decidido; no lo cambies sin motivo)

- **Next.js 16 (App Router, Turbopack, `cacheComponents`) + React 19 + TypeScript.**
  Esta versión de Next tiene cambios de API: antes de usar una API que no aparezca ya en la
  plantilla, consulta `node_modules/next/dist/docs/` del proyecto.
- **Tailwind CSS v4**: tokens en `src/app/globals.css` (`@theme`). No hay `tailwind.config`.
  Las clases propias que añade JavaScript van como CSS normal fuera de `@layer` (Tailwind v4
  descarta reglas sueltas de `@layer utilities` que no declara con `@utility`).
- **GSAP + ScrollTrigger + SplitText** (todo gratuito) importados SIEMPRE desde `@/lib/gsap`,
  dentro de `useGSAP` y `gsap.matchMedia()` con `MOTION_OK`.
- **Motion** (`motion/react`) para microinteracciones de componente (hover, menús, presencia).
- **Lenis** para scroll suave (ya integrado con ScrollTrigger en `SmoothScroll`).
- **Zod** para validar formularios en Server Actions.
- **Three.js / React Three Fiber**: NO vienen instalados. Sólo si el proyecto lo justifica
  (ver `docs/recetas/3d-react-three-fiber.md`).

## Reglas de trabajo

1. **Brief antes que código.** Para una web nueva usa el flujo `/nueva-web`: brief → dirección de
   arte → estructura → construcción → auditoría. Nunca empieces maquetando sin dirección visual.
2. **Nada de estética de plantilla de IA.** Prohibido por defecto: degradados violeta-azul, Inter
   como única fuente, "hero centrado + 3 tarjetas con icono", emojis como iconos, sombras
   difusas genéricas, glassmorphism sin motivo, textos de relleno tipo "Elevate your…".
   Detalles en `docs/guia-diseno.md`.
3. **Contenido real.** Textos concretos del negocio (en español natural, sin anglicismos de
   marketing). Si faltan datos, marca `TODO(cliente):` y pregunta; no inventes reseñas, premios
   ni cifras presentadas como reales.
4. **Datos del negocio sólo en `src/config/site.ts`** (alimenta UI, SEO y JSON-LD).
5. **Componentes reutilizables**: `components/ui` (primitivas), `components/motion`
   (animación), `components/sections` (bloques de página), `components/layout`, `components/forms`.
   Server Components por defecto; `"use client"` sólo donde haya interacción/animación.
6. **Animación con criterio**: cada animación debe reforzar jerarquía o narrativa. Siempre
   respeta `prefers-reduced-motion`, sin bloquear contenido si falla JS, y sin secuestrar el
   scroll en móvil. Anima `transform`/`opacity`, nunca propiedades de layout.
7. **Mobile-first real**: probar a 360, 390, 834, 1280, 1440 y 1920 px. Objetivos táctiles ≥ 44 px
   en móvil (mínimo absoluto 24 px). Nada debe depender del hover.
8. **Imágenes**: `next/image` siempre, con `sizes` correcto, `alt` descriptivo (o `alt=""` si es
   decorativa) y `priority` sólo en la imagen LCP. Fotos locales en `src/assets/images` (import
   estático = blur y dimensiones automáticas). Remotas: añadir dominio en `next.config.ts`.
9. **Formularios reales**: Server Action + Zod + honeypot + límite de envíos + mensajes de error
   accesibles. Proveedor por variables de entorno (Resend o webhook) — ver `.env.example`.
10. **Verificar en navegador antes de dar algo por terminado**: `npm run check` (lint + tipos +
    build) y `npm run audit` con la web arrancada, y **mirar las capturas** (no sólo el informe).
11. **No instales dependencias nuevas sin justificarlo** y sin avisar al usuario. Antes de añadir
    una librería, comprueba si la plantilla ya lo resuelve.
12. No sobrescribas configuraciones existentes de un proyecto sin avisar.

## Comandos (dentro de `plantilla/` o `proyectos/<slug>/`)

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo en http://localhost:3000 |
| `npm run check` | ESLint + TypeScript + build de producción |
| `npm run build && npm start` | Servidor de producción local |
| `npm run audit` | Auditoría (Playwright + axe) sobre http://localhost:3000. Opciones: `--url`, `--rutas /,/carta`, `--rapido` |

Crear proyecto: `./scripts/nueva-web.sh <slug> "<Nombre del negocio>"`.

## Definición de "terminado"

Checklist completo en `docs/checklist-calidad.md`. Mínimo: `npm run check` sin errores, auditoría
sin CRÍTICOS ni ALTOS, capturas revisadas en móvil y escritorio, formulario probado, Lighthouse
móvil ≥ 90 en rendimiento/accesibilidad/SEO cuando haya red disponible.
