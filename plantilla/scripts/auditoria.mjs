#!/usr/bin/env node
/**
 * AUDITORÍA VISUAL, RESPONSIVE, ACCESIBILIDAD Y RENDIMIENTO
 *
 * Uso (con la web arrancada en otra terminal: npm run dev  ó  npm run build && npm start):
 *   npm run audit
 *   npm run audit -- --url http://localhost:3000 --rutas /,/privacidad
 *   npm run audit -- --rapido          (sólo móvil y escritorio)
 *
 * Genera auditoria/<fecha>/ con capturas por viewport + informe.md + informe.json.
 * Termina con código 1 si hay problemas críticos (útil en CI).
 */
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const BASE = arg("url", "http://localhost:3000").replace(/\/$/, "");
const ROUTES = arg("rutas", "/").split(",");
const FAST = args.includes("--rapido");

const VIEWPORTS = [
  { name: "movil-360", width: 360, height: 780, mobile: true },
  { name: "movil-390", width: 390, height: 844, mobile: true },
  { name: "tablet-834", width: 834, height: 1194, mobile: true },
  { name: "portatil-1280", width: 1280, height: 800, mobile: false },
  { name: "escritorio-1440", width: 1440, height: 900, mobile: false },
  { name: "panoramico-1920", width: 1920, height: 1080, mobile: false },
].filter((v) => !FAST || ["movil-390", "escritorio-1440"].includes(v.name));

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const OUT = path.resolve("auditoria", stamp);
await mkdir(OUT, { recursive: true });

const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const browser = await chromium.launch();
const report = { base: BASE, fecha: new Date().toISOString(), rutas: {} };
let critical = 0;

/** Recorre la página despacio para disparar ScrollTrigger / lazy-loading. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
}

for (const route of ROUTES) {
  const r = (report.rutas[route] = { viewports: {}, problemas: [] });
  const EXPECT_404 = /404|no-existe/.test(route); // rutas de prueba de la página 404
  const slug = route === "/" ? "inicio" : route.replace(/\W+/g, "-").replace(/^-|-$/g, "");

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      locale: "es-ES",
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
    });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const failed = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    page.on("pageerror", (e) => consoleErrors.push(e.message));
    page.on("requestfailed", (req) => failed.push(`${req.failure()?.errorText} ${req.url()}`));
    page.on("response", (res) => res.status() >= 400 && failed.push(`${res.status()} ${res.url()}`));

    // Métricas Web Vitals básicas (LCP / CLS) antes de cargar
    await page.addInitScript(() => {
      window.__vitals = { lcp: 0, cls: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__vitals.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__vitals.cls += e.value))).observe({ type: "layout-shift", buffered: true });
    });

    const t0 = Date.now();
    const resp = await page.goto(BASE + route, { waitUntil: "networkidle" });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(1200); // animaciones de entrada
    const vitals = await page.evaluate(() => window.__vitals);

    // Captura del primer pantallazo (lo que se ve al entrar) y página completa
    await page.screenshot({ path: path.join(OUT, `${slug}--${vp.name}--pliegue.png`) });
    await scrollThrough(page);
    await page.screenshot({ path: path.join(OUT, `${slug}--${vp.name}--completa.png`), fullPage: true });

    // Recorrido: capturas del viewport mientras se hace scroll. Es la vista REAL de
    // secciones ancladas (pin) y animaciones scrub, que la captura completa no refleja.
    if (["movil-390", "escritorio-1440"].includes(vp.name) && !EXPECT_404) {
      const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      const step = vp.height * 0.85;
      for (let i = 0, y = 0; y <= total + step && i < 30; i++, y += step) {
        await page.evaluate((top) => window.scrollTo(0, top), Math.min(y, total));
        await page.waitForTimeout(650);
        await page.screenshot({ path: path.join(OUT, `${slug}--${vp.name}--recorrido-${String(i + 1).padStart(2, "0")}.png`) });
        if (y >= total) break;
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    const checks = await page.evaluate((isMobile) => {
      const doc = document.documentElement;
      const overflowX = doc.scrollWidth - window.innerWidth;
      const offenders = overflowX > 1
        ? [...document.querySelectorAll("body *")]
            .filter((el) => {
              const rc = el.getBoundingClientRect();
              return rc.right > window.innerWidth + 1 && getComputedStyle(el).position !== "fixed" && !el.closest("[class*=overflow-hidden],[class*=overflow-x-auto]");
            })
            .slice(0, 5)
            .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(" ").slice(0, 3).join(".") : ""))
        : [];
      const imgs = [...document.images];
      const smallTargets = isMobile
        ? [...document.querySelectorAll("a[href],button,input,select,textarea,[role=button]")].filter((el) => {
            const rc = el.getBoundingClientRect();
            const visible = rc.width > 0 && rc.height > 0 && getComputedStyle(el).visibility !== "hidden";
            const inline = el.tagName === "A" && getComputedStyle(el).display === "inline";
            return visible && !inline && (rc.width < 24 || rc.height < 24);
          }).map((el) => (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40))
        : [];
      const tinyText = [...document.querySelectorAll("p,li,a,span,label,dd,dt")].filter((el) => {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        return el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && fs < 12;
      }).length;
      return {
        overflowX,
        offenders,
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content ?? "",
        lang: doc.lang,
        h1: document.querySelectorAll("h1").length,
        imgsSinAlt: imgs.filter((i) => !i.hasAttribute("alt")).map((i) => i.src).slice(0, 5),
        imgsRotas: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src).slice(0, 5),
        smallTargets: smallTargets.slice(0, 8),
        tinyText,
        canonical: document.querySelector('link[rel="canonical"]')?.href ?? "",
        ogImage: document.querySelector('meta[property="og:image"]')?.content ?? "",
        jsonLd: document.querySelectorAll('script[type="application/ld+json"]').length,
      };
    }, vp.mobile);

    // Accesibilidad (axe-core, reglas WCAG 2.2 A/AA). Se ejecuta con la página
    // recorrida hasta el final para evaluar el estado final de las animaciones de scroll.
    await page.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((r) => setTimeout(r, 800));
    });
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () =>
      (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] })).violations.map((v) => ({
        id: v.id,
        impacto: v.impact,
        ayuda: v.help,
        nodos: v.nodes.length,
        ejemplo: v.nodes[0]?.target?.join(" "),
      })),
    );

    r.viewports[vp.name] = { status: resp?.status(), loadMs, vitals, checks, axe, consoleErrors, failed };

    const p = (sev, msg) => r.problemas.push({ sev, vp: vp.name, msg });
    if (resp && resp.status() >= 400 && !EXPECT_404) p("CRÍTICO", `HTTP ${resp.status()}`);
    if (checks.overflowX > 1) p("CRÍTICO", `Scroll horizontal de ${checks.overflowX}px. Culpables: ${checks.offenders.join(", ") || "?"}`);
    if (checks.imgsRotas.length) p("CRÍTICO", `Imágenes rotas: ${checks.imgsRotas.join(", ")}`);
    if (EXPECT_404) { consoleErrors.length = 0; failed.length = 0; }
    if (consoleErrors.length) p("ALTO", `Errores de consola: ${[...new Set(consoleErrors)].slice(0, 3).join(" | ")}`);
    if (failed.length) p("ALTO", `Peticiones fallidas: ${[...new Set(failed)].slice(0, 3).join(" | ")}`);
    if (checks.imgsSinAlt.length) p("ALTO", `Imágenes sin alt: ${checks.imgsSinAlt.length}`);
    for (const v of axe) p(v.impacto === "critical" || v.impacto === "serious" ? "ALTO" : "MEDIO", `axe ${v.id} (${v.impacto}, ${v.nodos} nodos): ${v.ayuda} → ${v.ejemplo}`);
    if (checks.smallTargets.length) p("MEDIO", `Objetivos táctiles < 24px: ${checks.smallTargets.join(" · ")}`);
    if (checks.tinyText) p("MEDIO", `${checks.tinyText} elementos con texto < 12px`);
    if (vitals.lcp > 2500) p("MEDIO", `LCP ${Math.round(vitals.lcp)}ms (> 2500ms)`);
    if (vitals.cls > 0.1) p("ALTO", `CLS ${vitals.cls.toFixed(3)} (> 0.1)`);
    await ctx.close();
  }

  // Pase extra con "reducir movimiento" activado (todo debe verse y funcionar)
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "es-ES", isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3,p,a,button")].filter((el) => {
      const cs = getComputedStyle(el);
      return el.getBoundingClientRect().height > 0 && (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.1);
    }).length,
  );
  await page.screenshot({ path: path.join(OUT, `${slug}--reduced-motion.png`), fullPage: true });
  if (hidden) r.problemas.push({ sev: "ALTO", vp: "reduced-motion", msg: `${hidden} elementos invisibles con movimiento reducido` });
  await ctx.close();

  // SEO a nivel de página (una vez)
  const d = r.viewports[VIEWPORTS[0].name].checks;
  const seo = (msg) => r.problemas.push({ sev: "MEDIO", vp: "seo", msg });
  if (!d.title || d.title.length > 65) seo(`Título ausente o largo (${d.title.length} car.)`);
  if (!d.description || d.description.length < 70 || d.description.length > 165) seo(`Meta description de ${d.description.length} car. (ideal 70–160)`);
  if (d.h1 !== 1) seo(`La página tiene ${d.h1} <h1> (debe haber 1)`);
  if (!d.lang) seo("Falta lang en <html>");
  if (!d.canonical) seo("Falta canonical");
  if (!d.ogImage) seo("Falta og:image");
  if (route === "/" && !d.jsonLd) seo("Falta JSON-LD del negocio");

  critical += r.problemas.filter((x) => x.sev === "CRÍTICO").length;
}

await browser.close();

// Deduplicar problemas idénticos entre viewports
const lines = [`# Auditoría — ${BASE}`, "", `Fecha: ${report.fecha}`, ""];
for (const [route, r] of Object.entries(report.rutas)) {
  lines.push(`## Ruta \`${route}\``, "", "| Viewport | HTTP | Carga | LCP | CLS | axe |", "|---|---|---|---|---|---|");
  for (const [name, v] of Object.entries(r.viewports)) {
    lines.push(`| ${name} | ${v.status} | ${v.loadMs}ms | ${Math.round(v.vitals.lcp)}ms | ${v.vitals.cls.toFixed(3)} | ${v.axe.length} |`);
  }
  const grouped = new Map();
  for (const pr of r.problemas) {
    const k = `${pr.sev}|${pr.msg}`;
    grouped.set(k, [...(grouped.get(k) ?? []), pr.vp]);
  }
  lines.push("", "### Problemas", "");
  if (!grouped.size) lines.push("✅ Sin problemas detectados.");
  const order = { CRÍTICO: 0, ALTO: 1, MEDIO: 2 };
  [...grouped.entries()]
    .sort(([a], [b]) => order[a.split("|")[0]] - order[b.split("|")[0]])
    .forEach(([k, vps]) => {
      const [sev, msg] = k.split("|");
      lines.push(`- **${sev}** — ${msg} _(${vps.join(", ")})_`);
    });
  lines.push("");
}
lines.push("Capturas en esta misma carpeta. Revisa visualmente: jerarquía, alineaciones, cortes de texto, contraste y ritmo vertical.");
await writeFile(path.join(OUT, "informe.md"), lines.join("\n"));
await writeFile(path.join(OUT, "informe.json"), JSON.stringify(report, null, 2));

console.log(lines.join("\n"));
console.log(`\n→ Informe y capturas: ${OUT}`);
process.exit(critical ? 1 : 0);
