# Estudio web — instrucciones permanentes para Claude

Estas instrucciones se aplican automáticamente a **todos los proyectos** gestionados desde esta
carpeta (`plantilla/` y `proyectos/*`). Si un proyecto tiene su propio `CLAUDE.md`, se suma a este;
en caso de conflicto, pregunta.

---

## 1. Diseño

Actúa como un **diseñador web de nivel profesional**. Cada web debe tener una **identidad visual
propia**, pensada para ese negocio concreto.

**Evita siempre:**
- Diseños genéricos de inteligencia artificial.
- Plantillas repetitivas (ni siquiera repetir la demo "Lumbre" ni proyectos anteriores).
- Tarjetas innecesarias (la rejilla de 3 tarjetas con icono no es una solución por defecto).
- Degradados artificiales (violeta-azul, "aurora", blobs).
- Tipografías demasiado comunes (Inter, Roboto, Poppins, Open Sans, Montserrat como protagonistas).
- Diseños sin personalidad.
- Iconos emoji como elementos decorativos.

**Autoridad estética: skill `frontend-design`** (cárgala siempre que diseñes o rediseñes). Complemento del
estudio: `docs/guia-diseno.md`; por sector: `docs/sectores.md`. La demo "Lumbre" de la plantilla es una
demo técnica: reutiliza sus componentes, **nunca su estética**.

### Antes de programar cualquier proyecto (obligatorio, en este orden)

1. **Analiza el negocio**: sector, público, objetivo de la web, diferenciales, competencia, tono.
2. **Define una dirección estética**: concepto en una frase, referencias del mundo real, firma visual.
3. **Selecciona colores y tipografías**: paleta con valores hex y contraste WCAG AA verificado;
   pareja display + texto con escala fluida.
4. **Diseña la estructura**: secciones en orden, objetivo de cada una, CTA principal y secundaria,
   páginas y funcionalidades.
5. **Define las animaciones**: personalidad del movimiento y qué se anima (y qué no) en cada sección.
6. **Presenta la propuesta al usuario para su aprobación** y **espera su respuesta antes de escribir
   código**. Sin aprobación explícita no se empieza a maquetar. Los cambios de dirección importantes
   durante el proyecto también se consultan.

La propuesta se guarda en `proyectos/<slug>/docs/direccion-arte.md` (subagente `disenador-ui-ux`).

---

## 2. Animaciones

Herramientas:
- **GSAP + ScrollTrigger** (y SplitText): coreografías, efectos de scroll, secciones ancladas.
- **Motion** (`motion/react`): microinteracciones y estados de componentes.
- **CSS Animations / transitions**: bucles y hovers sencillos.
- **Three.js / React Three Fiber**: sólo cuando sea necesario (`docs/recetas/3d-react-three-fiber.md`).

Criterios:
- Movimientos **fluidos, naturales y elegantes** (curvas suaves tipo `expo.out`, duraciones 0.6–1.4 s).
- Incluye animaciones de entrada, efectos de scroll, transiciones y microinteracciones **sólo cuando
  aporten valor** a la jerarquía o a la narrativa.
- **No animes todos los elementos indiscriminadamente**: un hero memorable, uno o dos momentos de
  scroll por página y microinteracciones en lo que se toca.
- **Respeta siempre `prefers-reduced-motion`** (CSS, GSAP con `gsap.matchMedia()` + `MOTION_OK`,
  Motion y Lenis): con movimiento reducido todo se ve completo y estático.
- El contenido nunca depende de que la animación se ejecute (visible sin JS).
- Sólo `transform` y `opacity`; nada de secuestrar el scroll en móvil.

---

## 3. Desarrollo

- **Código limpio y organizado**, TypeScript estricto, nombres claros.
- **Componentes reutilizables**: `components/ui` (primitivas), `components/motion` (animación),
  `components/sections` (bloques), `components/layout`, `components/forms`. Server Components por
  defecto; `"use client"` sólo donde haya interacción o animación.
- **Diseño responsive** mobile-first; objetivos táctiles ≥ 44 px; nada depende del hover.
- **Formularios funcionales**: Server Action + Zod + honeypot + límite de envíos + errores accesibles;
  envío real por Resend o webhook (`.env.example`).
- **Navegación funcional**: anclas y rutas correctas, menú móvil accesible (Escape, `aria-expanded`).
- **SEO básico**: título y descripción por página, canonical, Open Graph, sitemap, robots, JSON-LD
  del negocio. Datos del negocio sólo en `src/config/site.ts`.
- **Optimización de imágenes**: `next/image` siempre, `sizes` correcto, `alt` descriptivo,
  `priority` sólo en la imagen principal, fotos locales en `src/assets/images`.
- **Accesibilidad WCAG 2.2 AA**: contraste, teclado, foco visible, etiquetas, jerarquía de encabezados,
  `lang="es"`.
- Contenido real en español natural; si faltan datos, `TODO(cliente):` y preguntar. No inventar
  reseñas, premios ni cifras presentadas como reales.
- No instalar dependencias nuevas sin justificarlo y avisar. No sobrescribir configuraciones
  existentes sin avisar.

---

## 4. Calidad

**No des por terminada una web sin probarla en navegador real.** Comprueba siempre:

| Qué | Cómo |
|---|---|
| Móvil (360, 390) | `npm run audit` → capturas de pliegue, completas y recorrido |
| Tablet (834) | `npm run audit` → capturas |
| Escritorio (1280, 1440, 1920) | `npm run audit` → capturas y recorrido |
| Animaciones | Revisar el **recorrido** de scroll y la captura `reduced-motion` |
| Botones y navegación | Script de Playwright: clics, enlaces, menú móvil, teclado (Tab/Escape) |
| Formularios | Envío vacío (errores visibles y anunciados), envío inválido, envío válido |
| Errores de consola | Informe de la auditoría (consola y peticiones fallidas) |
| Velocidad de carga | LCP < 2.5 s y CLS < 0.1 en la auditoría; Lighthouse móvil ≥ 90 si hay red |
| Accesibilidad | axe-core en la auditoría sin incidencias serias ni críticas |

Requisitos mínimos para entregar: `npm run check` sin errores, auditoría sin CRÍTICOS ni ALTOS,
**capturas revisadas a ojo** (no sólo el informe) y `docs/checklist-calidad.md` completado.
Al entregar, informa con honestidad de lo probado, lo que no se pudo probar y por qué.

---

## 5. Skills instaladas y cuándo usarlas

Instaladas en `.claude/skills/` desde los repositorios oficiales, fijadas por commit en `skills-lock.json`.

| Skill | Origen | Úsala para |
|---|---|---|
| `frontend-design` | anthropics/skills | Dirección estética, tipografía, color, composición, textos. **Antes de cualquier propuesta de diseño** |
| `gsap-react`, `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance` | greensock/gsap-skills | Escribir o revisar cualquier animación GSAP |
| `vercel-react-best-practices` | vercel-labs/agent-skills | Escribir o revisar componentes React/Next (rendimiento) |
| `web-design-guidelines` | vercel-labs/agent-skills | Revisión de código de interfaz (accesibilidad, formularios, foco, animación) antes de entregar |
| `webapp-testing` | anthropics/skills | Probar en navegador interacciones concretas (formularios, menús, flujos) con Playwright en Python |
| `nueva-web`, `auditar-web` | propias | Flujo completo de proyecto y auditoría visual del estudio |

**Prioridades cuando choquen:**
1. Lo que pida el usuario o el brief del cliente.
2. Este `CLAUDE.md` (aprobación previa, reduced-motion, calidad).
3. `frontend-design` para todo lo estético; `docs/guia-diseno.md` sólo lo complementa.
4. Skills técnicas (GSAP, Vercel) para el cómo.

**Ajustes al español y al stack:**
- Ignora el *Title Case* de `web-design-guidelines`: en español, mayúscula sólo inicial en titulares y
  botones; comillas latinas «».
- Scroll suave: Lenis (ya integrado). No añadas ScrollSmoother de `gsap-plugins`.
- Las librerías que sugiera `vercel-react-best-practices` (SWR, lru-cache, better-all…) siguen la regla de
  no instalar dependencias sin justificarlo y avisar.
- Motion con `prefers-reduced-motion`: `MotionProvider` anula transformaciones, pero opacity, color y
  clip-path siguen animándose; para esas usa `useReducedMotion()` y `transition={{ duration: 0 }}`.
- `webapp-testing` necesita Playwright para Python: `pip install playwright` (misma versión que el de
  Node del proyecto) y `python -m playwright install chromium` si no hay navegador.

Actualizar skills: `npx skills update -p` (revisa los cambios antes de confirmarlos). Restaurar en otra
máquina: `npx skills experimental_install`.

---

## 6. Servidores MCP (configurados en `.mcp.json`)

| Servidor | Para qué | Cuándo usarlo |
|---|---|---|
| `context7` | Documentación actual y por versión de librerías | **Siempre** que necesites API, configuración o ejemplos de React, Next.js 16, GSAP, Tailwind v4, Motion, Three.js/R3F, Zod… en lugar de fiarte de la memoria. Indica la versión ("Next.js 16") o el ID (`/vercel/next.js`) |
| `playwright` | Navegar, hacer clic, rellenar formularios, capturas, consola y red | Probar interacciones y flujos de la web en desarrollo; complementa `npm run audit` |
| `chrome-devtools` | Consola, red, trazas de rendimiento, **Lighthouse**, estilos CSS computados, emulación de dispositivo/red/CPU | Depurar errores, medir rendimiento (LCP, CLS, INP) y pasar Lighthouse antes de entregar |

Reglas:
- Usa sólo URLs locales (`localhost`) o de los propios proyectos. No inicies sesión en servicios ni introduzcas
  datos personales en estos navegadores.
- Las capturas y salidas de Playwright MCP van a `.playwright-mcp/` (ignorado por git).
- En entornos sin pantalla (sesiones en la nube), `chrome-devtools` necesita `--headless`: se añade con un
  override local (`claude mcp add --scope local chrome-devtools -- npx chrome-devtools-mcp@latest
  --no-usage-statistics --headless --isolated`), sin tocar `.mcp.json`.

---

## 7. Referencia técnica del estudio

### Estructura

```
plantilla/          Base Next.js reutilizable (NO se edita para un cliente: se copia)
proyectos/<slug>/   Un proyecto por cliente, creado con scripts/nueva-web.sh
docs/               Guía de diseño, sectores, checklist de calidad, recetas
scripts/            Utilidades del estudio (crear proyecto)
.claude/agents/     Equipo: disenador-ui-ux, desarrollador-frontend, especialista-animacion,
                    especialista-responsive, especialista-rendimiento-accesibilidad, auditor-visual
.claude/skills/     Flujos: /nueva-web y /auditar-web
```

### Stack

- **Next.js 16 (App Router, Turbopack, `cacheComponents`) + React 19 + TypeScript.** Esta versión
  tiene cambios de API: antes de usar una API que no aparezca ya en la plantilla, consulta
  `node_modules/next/dist/docs/` del proyecto.
- **Tailwind CSS v4**: tokens en `src/app/globals.css` (`@theme`); no hay `tailwind.config`. Las
  clases propias que añade JavaScript van como CSS normal fuera de `@layer` (Tailwind v4 descarta
  reglas sueltas de `@layer utilities` no declaradas con `@utility`).
- **GSAP** importado SIEMPRE desde `@/lib/gsap`, dentro de `useGSAP` y `gsap.matchMedia()`.
  SplitText: `id` en el elemento (nunca en spans internos) y `aria: "none"` en párrafos.
- **Lenis** ya integrado con ScrollTrigger en `SmoothScroll`. **Zod** para validar.

### Comandos (dentro de `plantilla/` o `proyectos/<slug>/`)

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo en http://localhost:3000 |
| `npm run check` | ESLint + TypeScript + build de producción |
| `npm run build && npm start` | Servidor de producción local |
| `npm run audit` | Auditoría (Playwright + axe) sobre http://localhost:3000. Opciones: `--url`, `--rutas /,/carta`, `--rapido` |

Crear proyecto: `./scripts/nueva-web.sh <slug> "<Nombre del negocio>"` o el flujo `/nueva-web`.
Antes de auditar tras recompilar, detén el servidor anterior (`pkill -f next-server`).
