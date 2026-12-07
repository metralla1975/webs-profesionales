/* app.js · carga, escenas fijadas con GSAP + ScrollTrigger + Lenis, cursor, anclas, contadores y SEO por sección. */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactil = matchMedia("(hover: none), (pointer: coarse)").matches;
  const estrecho = matchMedia("(max-width: 900px)").matches;
  const FRAMES = 160;
  const OPC_SEQ = { vertical: { ancho: 2.0, alignY: 0.36 }, paso: estrecho ? 2 : 1 };

  if (reducido) html.classList.add("estatico");

  /* ------------------------------------------------------------ texto en palabras */
  function partirPalabras(el) {
    // respeta los <span class="…"> del titular (palabras destacadas)
    const trozos = [];
    el.childNodes.forEach((n) => {
      const cls = n.nodeType === 1 ? ` class="${n.className}"` : "";
      n.textContent.split(/\s+/).filter(Boolean).forEach((p) => trozos.push(`<span class="palabra" aria-hidden="true"><span${cls}>${p}</span></span>`));
    });
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    el.innerHTML = trozos.join(" ");
    return $$(".palabra > span", el);
  }

  /* ------------------------------------------------------------ carga */
  // Mientras no estén los fotogramas del vídeo, cada escena usa una foto real fija con acercamiento.
  // Cuando existan frames/<escena>/001…160.webp, poner data-fotogramas en su <canvas>.
  const opcEscena = (canvas, src, alignY, zoom) =>
    Object.assign({ respaldo: { src, alignY, zoom }, sinFotogramas: !canvas.hasAttribute("data-fotogramas") }, OPC_SEQ);
  const cvHero = $("#canvas-hero"), cvRev = $("#canvas-revision");
  [cvHero, cvRev].forEach((c) => c.hasAttribute("data-fotogramas") || c.closest(".escena").classList.add("escena--foto"));
  const hero = new Seq(cvHero, "frames/hero", FRAMES, "cover", opcEscena(cvHero, "img/escenas/hero.webp", 0.3, [1, 1.16]));
  const rev = new Seq(cvRev, "frames/revision", FRAMES, "cover", opcEscena(cvRev, "img/escenas/revision.webp", 0.5, [1.04, 1.22]));
  let abierta = false, domListo = false;
  const pct = $("#carga-pct"), barra = $("#carga-progreso");

  function abrir() {
    if (abierta) return;
    abierta = true;
    barra.style.width = "100%";
    pct.textContent = "100";
    $("#carga").classList.add("fuera");
    $("#carga").setAttribute("aria-hidden", "true");
    document.body.classList.remove("cargando");
    // si la escena ya está lista antes de que se lea el DOM, la entrada espera (ver "inicio")
    if (domListo) entrada();
    // la segunda escena se carga después
    if (reducido) rev.cargar(null, [FRAMES]).then(() => rev.dibujar(FRAMES, true));
    else rev.cargar();
    window.ScrollTrigger && ScrollTrigger.refresh();
  }

  if (reducido) {
    hero.cargar(null, [FRAMES]).then(() => {
      hero.dibujar(FRAMES, true);
      abrir();
    });
  } else {
    hero.cargar((p) => {
      const v = Math.min(100, Math.round((p / 0.35) * 100));
      pct.textContent = v;
      barra.style.width = v + "%";
      if (p >= 0.35) abrir();
    });
  }
  setTimeout(abrir, 7000);

  /* ------------------------------------------------------------ animación de entrada */
  let palabrasHero = [];
  function entrada() {
    if (reducido || !window.gsap) return;
    gsap.from(palabrasHero, { yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.055, delay: 0.25 });
    gsap.from([".hero__texto .kicker", ".hero__sub", ".hero__texto .botones"], { y: 26, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.12, delay: 0.55 });
    gsap.fromTo(".cabecera", { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", delay: 0.2, clearProps: "transform,opacity" });
  }

  /* ------------------------------------------------------------ escenas fijadas */
  function escenas() {
    gsap.registerPlugin(ScrollTrigger);
    const fijar = (sel, seq, construir, alActualizar) => {
      const sec = $(sel);
      const est = { f: 1 };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: sec, start: "top top", end: "+=460%", pin: $(".escena__fija", sec), scrub: 0.6,
          anticipatePin: 1, invalidateOnRefresh: true,
        },
      });
      tl.to(est, { f: FRAMES, duration: 1, onUpdate: () => { seq.dibujar(est.f); alActualizar && alActualizar(est.f); } }, 0);
      construir(tl, sec);
      return tl;
    };
    const entra = (tl, el, a, d = 0.05, y = 30) => tl.fromTo(el, { opacity: 0, y }, { opacity: 1, y: 0, duration: d, ease: "power2.out" }, a);
    const sale = (tl, el, a, d = 0.05, y = -30) => tl.to(el, { opacity: 0, y, duration: d, ease: "power2.in" }, a);

    fijar("#inicio", hero, (tl, s) => {
      sale(tl, $(".hero__texto", s), 0.1, 0.08);
      sale(tl, $(".desliza", s), 0.04, 0.04, 0);
      entra(tl, $('[data-capa="dato1"]', s), 0.24, 0.06);
      sale(tl, $('[data-capa="dato1"]', s), 0.44, 0.05);
      entra(tl, $('[data-capa="dato2"]', s), 0.54, 0.06);
      sale(tl, $('[data-capa="dato2"]', s), 0.76, 0.05);
      entra(tl, $('[data-capa="fin"]', s), 0.88, 0.07);
      tl.set({}, {}, 1);
    });

    // etiquetas de la revisión, a partir de puntos.json (posiciones proyectadas desde Blender)
    let puntos = null;
    const ol = $("#rev-etiquetas");
    const num = $("#rev-num");
    const sinVideo = !cvRev.hasAttribute("data-fotogramas");
    // sin vídeo: las etiquetas van en columna a la derecha, una tras otra
    const columna = () => ({ puntos: ["Motor", "Frenos", "Neumáticos", "Batería", "Electrónica"].map((t, k) => ({
      id: t.toLowerCase(), titulo: t, desde: 58 + k * 13, check: 66 + k * 13, hasta: 150, columna: k })) });
    (sinVideo ? Promise.resolve(columna()) : fetch("frames/revision/puntos.json").then((r) => r.json())).then((d) => {
      puntos = d.puntos;
      ol.innerHTML = puntos.map((p) => `<li class="rev__etiqueta" data-id="${p.id}"><span class="linea"></span><span class="caja"><span class="check" aria-hidden="true">✓</span>${p.titulo}</span></li>`).join("");
      puntos.forEach((p) => (p.el = $(`[data-id="${p.id}"]`, ol)));
      etiquetas(1);
    }).catch(() => {});

    function etiquetas(f) {
      const fr = Math.min(FRAMES, Math.max(1, Math.round(f)));
      // contador 0 → 150 durante las revisiones (fotogramas 60 → 126)
      num.textContent = Math.round(Math.min(1, Math.max(0, (f - 60) / 66)) * 150);
      if (!puntos) return;
      const W = rev.cw;
      // en pantallas estrechas solo la etiqueta más reciente lleva texto; las demás quedan como punto con check
      const estrecha = W < 700;
      const visibles = puntos.filter((p) => fr >= p.desde && fr < p.hasta);
      const reciente = visibles.length ? visibles[visibles.length - 1] : null;
      puntos.forEach((p) => {
        const vis = fr >= p.desde && fr < p.hasta;
        const ok = fr >= p.check;
        const [x, y] = p.pos ? rev.punto(...p.pos[fr - 1])
          : [W * (W < 700 ? 0.1 : 0.6), rev.ch * (W < 700 ? 0.3 : 0.26) + p.columna * Math.min(64, rev.ch * 0.08)];
        p.el.style.opacity = vis ? 1 : 0;
        p.el.classList.toggle("ok", ok);
        p.el.classList.toggle("izq", !!p.pos && x > W * 0.6);
        p.el.classList.toggle("compacta", estrecha && p !== reciente && !!p.pos);
        p.el.style.left = x + "px";
        p.el.style.top = y + "px";
        p.el.setAttribute("aria-hidden", vis ? "false" : "true");
      });
    }

    fijar("#revision", rev, (tl, s) => {
      sale(tl, $(".rev__intro", s), 0.17, 0.05);
      entra(tl, $('[data-capa="rayos"]', s), 0.22, 0.04);
      sale(tl, $('[data-capa="rayos"]', s), 0.36, 0.04);
      entra(tl, $('[data-capa="contador"]', s), 0.37, 0.04, 0);
      sale(tl, $('[data-capa="contador"]', s), 0.82, 0.04, 0);
      entra(tl, $('[data-capa="fin"]', s), 0.88, 0.07);
      tl.set({}, {}, 1);
    }, etiquetas);
    window.addEventListener("resize", () => etiquetas(rev.actual));
  }

  /* ------------------------------------------------------------ Lenis + anclas */
  let lenis = null;
  function scroll() {
    if (!reducido && !tactil && window.Lenis) {
      lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const dest = $(id);
      if (!dest) return;
      e.preventDefault();
      cerrarMenu();
      // con data-offset la barra de navegación no tapa el destino
      const off = (+a.dataset.offset || 0) + (dest.classList.contains("escena") ? 0 : 30);
      const top = dest.getBoundingClientRect().top + window.scrollY - off;
      if (lenis) lenis.scrollTo(top, { duration: 1.4 });
      else window.scrollTo({ top, behavior: reducido ? "auto" : "smooth" });
      history.replaceState(null, "", id);
      setTimeout(() => {
        const h = dest.querySelector("h1, h2");
        if (h) {
          h.setAttribute("tabindex", "-1");
          h.focus({ preventScroll: true });
        }
      }, reducido ? 50 : 1300);
    });
  }

  /* ------------------------------------------------------------ menú móvil y cabecera */
  const btn = $("#menu-btn"), nav = $("#nav");
  function cerrarMenu() {
    nav.classList.remove("abierto");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Abrir menú");
  }
  btn.addEventListener("click", () => {
    const abierto = nav.classList.toggle("abierto");
    btn.setAttribute("aria-expanded", abierto);
    btn.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && cerrarMenu());
  const cab = $("#cabecera");
  const solida = () => cab.classList.toggle("solida", window.scrollY > 40);
  window.addEventListener("scroll", solida, { passive: true });
  solida();

  /* ------------------------------------------------------------ SEO: título y descripción por sección */
  const meta = $('meta[name="description"]');
  const secciones = $$("[data-seo-title]");
  const enlaces = $$(".nav a");
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const s = en.target;
      document.title = s.dataset.seoTitle;
      meta.setAttribute("content", s.dataset.seoDesc);
      enlaces.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + s.id ? "true" : "false"));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  secciones.forEach((s) => io.observe(s));

  /* ------------------------------------------------------------ contadores */
  const fmt = (v, miles) => (miles ? window.Fin.eur(v) : String(v));
  const ioc = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      ioc.unobserve(en.target);
      const el = en.target, hasta = +el.dataset.hasta, miles = !!el.dataset.miles;
      if (reducido || !window.gsap) return (el.textContent = fmt(hasta, miles));
      const o = { v: 0 };
      gsap.to(o, { v: hasta, duration: 2.2, ease: "power3.out", onUpdate: () => (el.textContent = fmt(Math.round(o.v), miles)) });
    });
  }, { threshold: 0.6 });
  $$(".contador").forEach((c) => {
    if (!reducido) c.textContent = "0";
    ioc.observe(c);
  });

  /* ------------------------------------------------------------ cursor propio y botones magnéticos (solo ratón) */
  function cursor() {
    if (reducido || tactil || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    html.classList.add("con-cursor");
    const c = $("#cursor"), t = $("#cursor-texto");
    const mx = gsap.quickTo(c, "x", { duration: 0.18, ease: "power3" });
    const my = gsap.quickTo(c, "y", { duration: 0.18, ease: "power3" });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      c.classList.add("visible");
      mx(e.clientX);
      my(e.clientY);
      const el = e.target.closest("[data-cursor], a, button, summary, label.chip, label.estado, input[type=range], select");
      const txt = el && el.dataset.cursor;
      c.classList.toggle("con-texto", !!txt);
      c.classList.toggle("enlace-sobre", !!el && !txt);
      t.textContent = txt || "";
    }, { passive: true });
    document.addEventListener("pointerleave", () => c.classList.remove("visible"));
    $$(".magnetico").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + "px");
        b.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", () => {
        b.style.setProperty("--mx", "0px");
        b.style.setProperty("--my", "0px");
      });
    });
  }

  /* ------------------------------------------------------------ inicio */
  document.addEventListener("DOMContentLoaded", () => {
    palabrasHero = partirPalabras($(".hero__texto .palabras"));
    domListo = true;
    if (abierta) entrada();
    if (!reducido && window.gsap && window.ScrollTrigger) {
      escenas();
      scroll();
      cursor();
    } else {
      scroll();
    }
    // al volver de la ficha a "Reservar visita" o cambiar de tamaño, recalcular
    document.addEventListener("stock:listo", () => window.ScrollTrigger && ScrollTrigger.refresh());
    window.addEventListener("load", () => window.ScrollTrigger && ScrollTrigger.refresh());
  });
})();
