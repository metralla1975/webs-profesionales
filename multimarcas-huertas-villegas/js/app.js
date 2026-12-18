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

  /* ------------------------------------------------------------ scroll: cortina del hero y "Revisado de verdad"
   * Cinco piezas en 3D (secuencias de Blender en las que la cámara orbita y se acerca) y, al final, una foto real
   * del stock. Cada paso reparte su tramo de scroll entre los fotogramas de su pieza: el scroll mueve la cámara. */
  const hero = $(".hero"), rev = $("#revision");
  const pasos = $$("#rev-pasos .rev__paso");
  const lienzo = $("#rev-lienzo"), cv = $("#rev-canvas"), foto = $("#rev-foto"), sello = $("#revision .rev__ok");
  const barra = $("#rev-barra"), num = $("#rev-num");
  const PIEZAS = ["motor", "frenos", "neumatico", "bateria", "documentos"], NF = 27;
  const lim = (v) => Math.max(0, Math.min(1, v));
  const imagen = (p) => (window.__IMG && window.__IMG[p]) || p; // en el archivo único van dentro del HTML
  const ctx = cv && cv.getContext("2d");
  const seq = {};
  let esperando = false, dibujando = false, paso = -1, uPaso = 0;
  let previo = -1, uPrevio = 0, cambio = 0;

  function cargar(n) {
    return seq[n] || (seq[n] = Array.from({ length: NF }, (_, k) => {
      const im = new Image();
      im.onload = () => { im.listo = true; pedirDibujo(); };
      im.src = imagen(`img/revision/${n}-${String(k + 1).padStart(2, "0")}.webp`);
      return im;
    }));
  }
  // una capa = una pieza en el fotograma que toca según el scroll (siempre uno entero, para que nunca se vea doble);
  // el empuje de cámara que se suma por encima mantiene el movimiento continuo entre fotogramas
  function capa(i, u, alfa, empuje) {
    if (!ctx || i < 0 || i >= PIEZAS.length || alfa <= 0) return;
    const fr = cargar(PIEZAS[i]), k = Math.round(lim(u) * (NF - 1));
    let im = null;
    for (let d = 0; d < NF && !im; d++) { // si aún no ha llegado, el fotograma cargado más cercano
      const a = fr[k - d], b = fr[k + d];
      im = (a && a.listo && a) || (b && b.listo && b) || null;
    }
    if (!im) return;
    const W = cv.width, H = cv.height, z = 1 + u * 0.04 + empuje;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-W / 2, -H / 2);
    ctx.globalAlpha = alfa;
    ctx.drawImage(im, 0, 0, W, H);
    ctx.restore();
  }
  function dibujar() {
    dibujando = false;
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const f = lim((performance.now() - cambio) / 520), e = 1 - Math.pow(1 - f, 3);
    capa(paso, uPaso, e, (1 - e) * 0.07); // la nueva pieza llega desde un poco más cerca…
    if (f < 1) { capa(previo, uPrevio, 1 - e, -e * 0.05); pedirDibujo(); } // …y la anterior se aleja y se funde
  }
  const pedirDibujo = () => !dibujando && ((dibujando = true), requestAnimationFrame(dibujar));

  function irAPaso(i, u, p) {
    if (i !== paso) {
      previo = paso; uPrevio = uPaso; cambio = performance.now();
      paso = i;
      pasos.forEach((el, k) => el.classList.toggle("activo", k === i));
      num.textContent = "0" + Math.min(i + 1, 5);
      foto.classList.toggle("activa", i === pasos.length - 1);
    }
    uPaso = u;
    foto.style.setProperty("--fu", i === pasos.length - 1 ? u.toFixed(3) : "0");
    lienzo.style.setProperty("--ro", u.toFixed(3));
    sello.classList.toggle("si", i < PIEZAS.length && u > 0.8);
    barra.style.transform = `scaleX(${p.toFixed(3)})`;
    rev.style.setProperty("--rp", p.toFixed(3));
    pedirDibujo();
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
        const p = lim(-r.top / alto), x = p * pasos.length, i = Math.min(pasos.length - 1, Math.floor(x));
        irAPaso(i, i === pasos.length - 1 ? lim(x - i) : x - i, p);
      }
    }
  }
  if (!reducido) {
    const pedir = () => !esperando && ((esperando = true), requestAnimationFrame(movimiento));
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    // las secuencias se descargan cuando la sección está cerca (una pieza cada 150 ms para no atascar)
    if (rev && "IntersectionObserver" in window) {
      const ior = new IntersectionObserver((ents) => {
        if (!ents.some((en) => en.isIntersecting)) return;
        ior.disconnect();
        PIEZAS.forEach((n, k) => setTimeout(() => cargar(n), k * 150));
      }, { rootMargin: "120% 0px" });
      ior.observe(rev);
    }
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
