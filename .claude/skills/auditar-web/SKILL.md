---
name: auditar-web
description: Audita una web del estudio en navegador real (Playwright + axe-core) en 6 resoluciones, revisa las capturas y devuelve defectos priorizados. Úsalo tras cambios visuales, antes de entregar, o cuando el usuario pida revisar/auditar/comprobar una web.
---

# Auditar web

Argumento opcional: ruta del proyecto (por defecto, el proyecto en el que se está trabajando, o `plantilla/`).

1. `cd` al proyecto. Si no hay `node_modules`, `npm install`.
2. `npm run check`. Si falla, informa y corrige antes de seguir.
3. Arranca producción en segundo plano: `npm run build && npm start` (puerto 3000). Si el puerto está ocupado
   por un servidor antiguo, detenlo primero (`pkill -f next-server`): una build nueva servida por un proceso
   viejo produce errores de CSS falsos.
4. Obtén las rutas de `src/app/sitemap.ts` y ejecuta `npm run audit -- --rutas /,/ruta2,...`.
5. Lee `auditoria/<fecha>/informe.md` y **mira las capturas** como indica el subagente `auditor-visual`
   (pliegue móvil/escritorio, recorrido completo, 360, 834, reduced-motion). Para ver muchas a la vez puedes
   componer una hoja de contactos con Python/PIL en el scratchpad.
6. Revisión estática con la skill **`web-design-guidelines`** sobre `src/components/**` y `src/app/**`.
7. Si hay formulario: prueba con la skill **`webapp-testing`** (o Playwright) envío vacío (errores visibles y anunciados), envío válido
   (mensaje de éxito; en desarrollo se registra en consola) y navegación por teclado.
8. Devuelve la tabla priorizada de defectos y el veredicto. Si el usuario pidió corregir, corrige y repite
   desde el paso 2 hasta que esté limpio.
9. Detén el servidor al terminar.
