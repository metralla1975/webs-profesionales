/* app.js · cabecera, menú móvil, rutas (#coche/<id> abre la ficha), aparición suave,
 * contadores y título/descripción por sección. */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TITULO = document.title;
  const DESC = $('meta[name="description"]').getAttribute("content");

  /* ------------------------------------------------------------ cabecera y menú */
  const cab = $("#cabecera"), btn = $("#menu-btn"), nav = $("#nav");
  const vistaInicio = $("#vista-inicio");
  // sobre la foto de portada la cabecera es transparente; al bajar (o en una ficha) pasa a blanca
  const solida = () => {
    cab.classList.toggle("solida", window.scrollY > 8);
    cab.classList.toggle("transparente", window.scrollY < 40 && !vistaInicio.hidden && !nav.classList.contains("abierto"));
    // en móvil el botón flotante de WhatsApp taparía los botones de la portada: aparece al empezar a bajar
    document.body.classList.toggle("wa-oculto", window.scrollY < window.innerHeight * 0.4 && !vistaInicio.hidden);
  };
  window.addEventListener("scroll", solida, { passive: true });
  solida();
  function cerrarMenu() {
    nav.classList.remove("abierto");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Abrir menú");
    solida();
  }
  btn.addEventListener("click", () => {
    const si = nav.classList.toggle("abierto");
    btn.setAttribute("aria-expanded", si);
    btn.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
    solida();
  });
  nav.addEventListener("click", (e) => e.target.closest("a") && cerrarMenu());
  document.addEventListener("keydown", (e) => e.key === "Escape" && cerrarMenu());

  /* ------------------------------------------------------------ rutas */
  const inicio = $("#vista-inicio"), ficha = $("#vista-ficha");
  let volver = null; // posición del scroll al entrar en una ficha, para volver al mismo sitio

  // el CSS tiene scroll-behavior: smooth; para entrar y salir de una ficha el salto tiene que ser inmediato
  function saltar(mover) {
    const h = document.documentElement, antes = h.style.scrollBehavior;
    h.style.scrollBehavior = "auto";
    mover();
    h.style.scrollBehavior = antes;
  }
  function irA(id, suave) {
    const el = id && document.getElementById(id);
    if (!el) return;
    if (suave && !reducido) el.scrollIntoView({ behavior: "smooth" });
    else saltar(() => el.scrollIntoView());
  }

  function ruta() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("coche/")) {
      if (!window.Stock.estado.listo) return; // se repite con stock:listo
      if (!window.Stock.mostrarFicha(h.slice(6))) return history.replaceState(null, "", "#coches"), ruta();
      inicio.hidden = true;
      ficha.hidden = false;
      saltar(() => window.scrollTo(0, 0));
      $("#ficha-titulo").setAttribute("tabindex", "-1");
      $("#ficha-titulo").focus({ preventScroll: true });
      $$(".nav a").forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#coches" ? "true" : "false"));
      solida();
      return;
    }
    const veniaDeFicha = !ficha.hidden;
    ficha.hidden = true;
    inicio.hidden = false;
    if (veniaDeFicha) {
      document.title = TITULO;
      if (volver != null && (!h || h === "coches")) saltar(() => window.scrollTo(0, volver));
      else irA(h);
      volver = null;
    } else if (h) irA(h, true);
    solida();
  }
  // recordar desde qué sección se entra a una ficha
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#coche/"]');
    if (a && !inicio.hidden) volver = window.scrollY;
  });
  window.addEventListener("hashchange", ruta);
  document.addEventListener("stock:listo", () => {
    ruta();
    observar();
  });
  document.addEventListener("ir", (e) => {
    ficha.hidden = true;
    inicio.hidden = false;
    irA(e.detail, true);
    solida();
  });

  /* ------------------------------------------------------------ aparición suave y contadores */
  const io = "IntersectionObserver" in window && !reducido ? new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      en.target.classList.add("visto");
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  function observar() {
    let k = 0;
    $$("[data-aparece]:not(.visto)").forEach((el, i) => {
      // las tarjetas del stock entran de una en una, por columnas; el resto, en grupos de cuatro
      el.style.transitionDelay = (el.closest("#rejilla") ? (k++ % 3) * 110 : (i % 4) * 70) + "ms";
      io ? io.observe(el) : el.classList.add("visto");
    });
  }
  const rejilla = $("#rejilla");
  if (rejilla) new MutationObserver(observar).observe(rejilla, { childList: true });

  /* ------------------------------------------------------------ títulos grandes, palabra a palabra */
  function partirTitulo(h) {
    let n = 0;
    const recorrer = (nodo, enfasis) => {
      [...nodo.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) return f.append(" ");
            const w = document.createElement("span");
            w.className = "pal";
            w.style.setProperty("--i", n++ + (enfasis ? 2 : 0)); // la parte en cursiva entra un poco después
            w.textContent = t;
            f.append(w);
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1) recorrer(c, enfasis || c.tagName === "EM");
      });
    };
    recorrer(h, false);
  }
  const titulos = $$(".titulo-grande, .hero__titulo");
  if (!reducido) {
    titulos.forEach(partirTitulo);
    const iot = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      iot.unobserve(en.target);
      en.target.classList.add("visto");
    }), { rootMargin: "0px 0px -12% 0px" });
    titulos.forEach((h) => (h.classList.contains("hero__titulo") ? setTimeout(() => h.classList.add("visto"), 100) : iot.observe(h)));
  } else titulos.forEach((h) => h.classList.add("visto"));

  /* ------------------------------------------------------------ scroll: cortina de la portada
   * --hp (0 → 1) es lo que ha avanzado el scroll por la portada; el CSS la usa para que se quede quieta y la página suba por encima
   * (solo en pantallas grandes). */
  const hero = $(".hero");
  const lim = (v) => Math.max(0, Math.min(1, v));
  let esperando = false;
  function movimiento() {
    esperando = false;
    if (inicio.hidden || !hero) return;
    hero.style.setProperty("--hp", lim(window.scrollY / (hero.offsetHeight * 0.85)).toFixed(3));
  }
  if (!reducido) {
    const pedir = () => !esperando && ((esperando = true), requestAnimationFrame(movimiento));
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    movimiento();
  }

  /* ------------------------------------------------------------ informe de revisión de ejemplo
   * Al verlo (una sola vez) las marcas se hacen una a una, se firma y cae el sello: el CSS parte de "vacío" (.js sin .en) y aquí se le pone .en.
   * Con movimiento reducido, o sin IntersectionObserver, se ve ya terminado. Se espera a ver la mitad del informe (o casi la mitad de la pantalla si es más alto). */
  const informe = $("#informe");
  if (informe) {
    if (reducido || !("IntersectionObserver" in window)) informe.classList.add("en");
    else {
      const iin = new IntersectionObserver((ents) => {
        const e = ents[ents.length - 1];
        if (e.intersectionRect.height < Math.min(e.boundingClientRect.height * 0.5, window.innerHeight * 0.45)) return;
        iin.disconnect();
        informe.classList.add("en");
      }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
      iin.observe(informe);
    }
  }

  const ioc = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      ioc.unobserve(en.target);
      const el = en.target, hasta = +el.dataset.hasta;
      if (reducido) return (el.textContent = hasta);
      const t0 = performance.now(), dur = el.closest(".cifras--grandes") ? 2600 : 1400;
      const paso = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(hasta * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }, { threshold: 0.6 });

  /* ------------------------------------------------------------ título y enlace activo por sección */
  const meta = $('meta[name="description"]');
  const enlaces = $$(".nav a");
  const ios = new IntersectionObserver((ents) => {
    if (inicio.hidden) return;
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const s = en.target;
      document.title = s.dataset.seoTitle || TITULO;
      meta.setAttribute("content", DESC);
      enlaces.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + s.id ? "true" : "false"));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  document.addEventListener("DOMContentLoaded", () => {
    observar();
    $$(".contador").forEach((c) => ioc.observe(c));
    $$("[data-seo-title]").forEach((s) => ios.observe(s));
    if (location.hash && !location.hash.startsWith("#coche/")) setTimeout(() => irA(location.hash.slice(1)), 50);
  });
})();
