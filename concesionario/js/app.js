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

  function irA(id, suave) {
    const el = id && document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: suave && !reducido ? "smooth" : "auto" });
  }

  function ruta() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("coche/")) {
      if (!window.Stock.estado.listo) return; // se repite con stock:listo
      if (!window.Stock.mostrarFicha(h.slice(6))) return history.replaceState(null, "", "#coches"), ruta();
      inicio.hidden = true;
      ficha.hidden = false;
      window.scrollTo(0, 0);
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
      if (volver != null && (!h || h === "coches")) window.scrollTo(0, volver);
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
    titulos.forEach((h) => (h.classList.contains("hero__titulo") ? setTimeout(() => h.classList.add("visto"), 250) : iot.observe(h)));
  } else titulos.forEach((h) => h.classList.add("visto"));

  /* ------------------------------------------------------------ scroll: cortina del hero y revisión por pasos */
  const hero = $(".hero"), rev = $("#revision");
  const pasos = $$("#rev-pasos .rev__paso"), pts = $$("#revision .hp");
  const lienzo = $("#revision .rev__lienzo"), barra = $("#rev-barra"), num = $("#rev-num");
  const lim = (v) => Math.max(0, Math.min(1, v));
  let esperando = false, paso = -1;
  function irAPaso(i, p) {
    if (i !== paso) {
      paso = i;
      pasos.forEach((el, k) => el.classList.toggle("activo", k === i));
      pts.forEach((el, k) => {
        el.classList.toggle("activo", k === i);
        el.classList.toggle("hecho", k < i || i === pasos.length - 1);
      });
      num.textContent = "0" + Math.min(i + 1, 5);
      const hp = pts[i];
      lienzo.style.setProperty("--z", hp ? "1.4" : "1");
      lienzo.style.setProperty("--ox", hp ? hp.dataset.ox : "50%");
      lienzo.style.setProperty("--oy", hp ? hp.dataset.oy : "50%");
    }
    barra.style.transform = `scaleX(${p.toFixed(3)})`;
    rev.style.setProperty("--rp", p.toFixed(3));
  }
  function movimiento() {
    esperando = false;
    if (inicio.hidden) return;
    const y = window.scrollY;
    if (hero) hero.style.setProperty("--hp", lim(y / (hero.offsetHeight * 0.85)).toFixed(3));
    if (rev) {
      const r = $(".rev__pista", rev).getBoundingClientRect();
      const alto = r.height - $(".rev__fijo", rev).offsetHeight;
      if (r.top < window.innerHeight && r.bottom > 0 && alto > 0) {
        const p = lim(-r.top / alto);
        irAPaso(Math.min(pasos.length - 1, Math.floor(p * pasos.length)), p);
      }
    }
  }
  if (!reducido) {
    const pedir = () => !esperando && ((esperando = true), requestAnimationFrame(movimiento));
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    movimiento();
  } else rev && rev.classList.add("sin-pin");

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
