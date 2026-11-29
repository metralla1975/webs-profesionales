# Webs profesionales — estudio

Sistema de trabajo reutilizable para crear webs a medida (restaurantes, peluquerías, empresas, marcas)
con Claude Code actuando como un equipo senior de diseño y desarrollo.

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `plantilla/` | Base Next.js 16 + React 19 + Tailwind v4 + GSAP/ScrollTrigger/SplitText + Motion + Lenis + Zod. Incluye una demo completa (restaurante ficticio "Lumbre") |
| `proyectos/` | Un proyecto por cliente, copiado de la plantilla |
| `.claude/agents/` | El equipo: `disenador-ui-ux`, `desarrollador-frontend`, `especialista-animacion`, `especialista-responsive`, `especialista-rendimiento-accesibilidad`, `auditor-visual` |
| `.claude/skills/` | Flujos propios (`/nueva-web`, `/auditar-web`) + skills oficiales: `frontend-design`, `webapp-testing` (Anthropic), 7 skills GSAP (GreenSock), `web-design-guidelines` y `vercel-react-best-practices` (Vercel). Versiones fijadas en `skills-lock.json` |
| `docs/` | Guía de diseño anti-plantilla, guías por sector, checklist de calidad, receta 3D |
| `CLAUDE.md` | Reglas del estudio que Claude sigue en cada sesión |

## Requisitos

Node.js ≥ 20.9 (probado con 22) y npm. Para la auditoría, Chromium de Playwright:
`npx playwright install chromium` (una vez por máquina).

## Uso rápido

```bash
# Ver la demo
cd plantilla && npm install && npm run dev        # http://localhost:3000

# Crear una web nueva
./scripts/nueva-web.sh peluqueria-marta "Peluquería Marta"
cd proyectos/peluqueria-marta && npm run dev
```

O dentro de Claude Code:

- `/nueva-web peluqueria-marta "Peluquería Marta"`: brief, dirección de arte, construcción y auditoría.
- `/auditar-web`: navegador real, 6 resoluciones, accesibilidad, rendimiento y revisión de capturas.
- Pedir un rol concreto: *"que el especialista en animación proponga el hero"*, *"pasa el auditor visual"*.

## Comandos de cada proyecto

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo |
| `npm run check` | Lint + TypeScript + build |
| `npm run audit` | Auditoría con la web arrancada (`--url`, `--rutas /,/carta`, `--rapido`). Resultado en `auditoria/<fecha>/` |

## Formulario de contacto

Funciona de verdad mediante Server Action con validación (Zod), honeypot antispam y límite de envíos.
Configura en `.env.local` (y en el hosting) **una** de estas opciones:

- **Resend**: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` (dominio verificado en Resend).
- **Webhook**: `FORM_WEBHOOK_URL` (n8n, Make, Zapier, Formspree, Google Apps Script…).

Sin configurar, en desarrollo el mensaje se muestra en la consola y en producción el formulario devuelve un
error con el teléfono del negocio (nunca se pierde un mensaje en silencio).

## Despliegue

Recomendado **Vercel** (soporte nativo de Next 16): importar el repositorio, *Root Directory* =
`proyectos/<slug>`, añadir variables de entorno (`NEXT_PUBLIC_SITE_URL` + formulario), asignar dominio.
Alternativas: Netlify, o cualquier servidor Node con `npm run build && npm start`.
