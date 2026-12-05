/* Calderería Manzano · v2 "Del acero al depósito"
   GSAP + ScrollTrigger + Lenis. Las escenas 3D son secuencias de fotogramas
   renderizadas en Blender que se dibujan en <canvas> según el scroll. */
(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  if (reduced) document.documentElement.classList.add("reduced");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad3 = (n) => String(n).padStart(3, "0");

  // ------------------------------------------------------------ secuencias
  class Seq {
    constructor(canvas, dir, count, fit = "cover", opts = {}) {
      this.zoom = opts.zoom || 1;
      this.alignY = opts.alignY ?? 0.5;
      this.c = canvas;
      this.ctx = canvas.getContext("2d");
      this.dir = dir;
      this.n = count;
      this.fit = fit;
      this.imgs = new Array(count);
      this.ok = new Array(count).fill(false);
      this.cur = -1;
      this.p = 0;
      this.loaded = 0;
      this.resize();
      window.addEventListener("resize", () => { this.resize(); this.draw(this.p, true); });
    }
    url(i) { return `frames/${this.dir}/${pad3(i + 1)}.webp`; }
    loadOne(i) {
      return new Promise((res) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => { this.imgs[i] = im; this.ok[i] = true; this.loaded++; res(); };
        im.onerror = () => { this.loaded++; res(); };
        im.src = this.url(i);
      });
    }
    async load(onProgress) {
      if (this._loading) return this._loading;
      const run = async () => {
        await this.loadOne(0);
        this.draw(this.p, true);
        // Carga en pasadas cada vez más finas: el scroll tiene enseguida fotogramas repartidos
        const order = [];
        const seen = new Set([0]);
        for (let step = 16; step >= 1; step = step >> 1)
          for (let i = 0; i < this.n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
        const pool = 6;
        let k = 0;
        const worker = async () => {
          while (k < order.length) {
            const i = order[k++];
            await this.loadOne(i);
            onProgress && onProgress(this.loaded / this.n);
            if (Math.abs(i - Math.round(this.p * (this.n - 1))) < 3) this.draw(this.p, true);
          }
        };
        await Promise.all(Array.from({ length: pool }, worker));
      };
      this._loading = run();
      return this._loading;
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cw = r.width; this.ch = r.height;
      this.c.width = Math.max(1, Math.round(r.width * dpr));
      this.c.height = Math.max(1, Math.round(r.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingQuality = "high";
    }
    nearest(i) {
      if (this.ok[i]) return i;
      for (let d = 1; d < this.n; d++) {
        if (this.ok[i - d]) return i - d;
        if (this.ok[i + d]) return i + d;
      }
      return -1;
    }
    layout(im) {
      const iw = im ? im.naturalWidth : 1280, ih = im ? im.naturalHeight : 720;
      const s = (this.fit === "cover" ? Math.max(this.cw / iw, this.ch / ih) : Math.min(this.cw / iw, this.ch / ih)) * this.zoom;
      return { s, iw, ih, ox: (this.cw - iw * s) / 2, oy: (this.ch - ih * s) * this.alignY };
    }
    draw(p, force) {
      this.p = clamp(p, 0, 1);
      const want = Math.round(this.p * (this.n - 1));
      const i = this.nearest(want);
      if (i < 0 || (i === this.cur && !force)) return;
      this.cur = i;
      const im = this.imgs[i];
      const L = this.layout(im);
      this.L = L;
      this.ctx.fillStyle = "#0c0c10";
      this.ctx.fillRect(0, 0, this.cw, this.ch);
      this.ctx.drawImage(im, L.ox, L.oy, L.iw * L.s, L.ih * L.s);
      if (this.zoom < 1) {
        // funde los bordes de la imagen con el fondo
        const c = this.ctx, top = L.oy, bot = L.oy + L.ih * L.s;
        const g1 = c.createLinearGradient(0, top, 0, top + 110);
        g1.addColorStop(0, "rgba(12,12,16,1)"); g1.addColorStop(1, "rgba(12,12,16,0)");
        c.fillStyle = g1; c.fillRect(0, top - 1, this.cw, 111);
        const g2 = c.createLinearGradient(0, bot - 160, 0, bot);
        g2.addColorStop(0, "rgba(12,12,16,0)"); g2.addColorStop(1, "rgba(12,12,16,1)");
        c.fillStyle = g2; c.fillRect(0, bot - 160, this.cw, 161);
      }
    }
  }

  const seqOlivar = new Seq($("#seqOlivar"), "olivar", 190);
  const seqMesa = new Seq($("#seqMesa"), "mesa", 160, "cover", innerWidth < innerHeight ? { zoom: 0.62, alignY: 0.22 } : {});

  // ------------------------------------------------------------ carga inicial
  const loader = $("#loader");
  const bar = $("#loaderBar");
  const pct = $("#loaderPct");
  let opened = false;
  const openSite = () => {
    if (opened) return;
    opened = true;
    loader.classList.add("is-done");
    introHero();
    // el resto de escenas se cargan en orden de aparición
  };

  // ------------------------------------------------------------ scroll suave
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const t = $(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      lenis.scrollTo(t, { offset: -(+t.dataset.offset || 0), duration: 1.6 });
    }));
  }

  // ------------------------------------------------------------ nav y progreso
  const nav = $("#nav");
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate(self) {
      const y = self.scroll();
      nav.classList.toggle("is-solid", y > 60);
      nav.classList.toggle("is-hidden", y > lastY && y > 400);
      lastY = y;
      $("#progress").style.transform = `scaleX(${self.progress})`;
    },
  });

  // ------------------------------------------------------------ titulares palabra a palabra
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            const o = document.createElement("span"); o.className = "split-w";
            const i = document.createElement("span"); i.textContent = w;
            o.appendChild(i); frag.appendChild(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return $$(".split-w > span", el);
  }
  const splits = new Map();
  $$("[data-split]").forEach((el) => splits.set(el, splitWords(el)));
  if (!reduced) {
    splits.forEach((words, el) => {
      if (el.closest(".scene--olive")) return;
      gsap.from(words, {
        yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.06,
        scrollTrigger: { trigger: el, start: "top 85%" },
      });
    });
  }
  function introHero() {
    if (reduced) return;
    const words = splits.get($("#oStep1 h1"));
    gsap.timeline()
      .from(words, { yPercent: 110, duration: 1.4, ease: "expo.out", stagger: 0.08 })
      .from("#oStep1 .eyebrow, #oliveCue", { opacity: 0, y: 20, duration: 1, stagger: 0.1, ease: "power3.out" }, 0.4);
  }

  // ------------------------------------------------------------ hero · del olivar a la fábrica
  if (reduced) {
    seqOlivar.draw(1, true);
  } else {
    const o = { p: 0 };
    const w3 = splits.get($("#oStep3 .display"));
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: "#inicio", start: "top top", end: mobile ? "+=380%" : "+=460%", pin: "#inicio .stage", scrub: 0.6 },
    })
      .to(o, { p: 1, duration: 0.95, onUpdate: () => seqOlivar.draw(o.p) }, 0)
      .to("#oliveCue", { autoAlpha: 0, duration: 0.03 }, 0.02)
      .to("#oStep1", { autoAlpha: 0, y: -60, duration: 0.07, ease: "power1.in" }, 0.07)
      .fromTo("#oStep2", { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" }, 0.2)
      .to("#oStep2", { autoAlpha: 0, y: -60, duration: 0.07, ease: "power1.in" }, 0.42)
      .set("#oStep3", { autoAlpha: 1 }, 0.58)
      .fromTo(w3, { yPercent: 110 }, { yPercent: 0, duration: 0.09, stagger: 0.02, ease: "power3.out" }, 0.58)
      .fromTo("#oStep3 .lead, #oStep3 .ctas", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.07, stagger: 0.02, ease: "power2.out" }, 0.63)
      .to("#oStep3", { autoAlpha: 0, y: -40, duration: 0.05, ease: "power1.in" }, 0.82)
      .to("#oliveFade", { opacity: 1, duration: 0.07, ease: "power1.in" }, 0.93);
  }

  // ------------------------------------------------------------ 01 · cómo trabajamos: el plano sobre la mesa
  if (reduced) {
    seqMesa.draw(1, true);
    $("#planoCopy").style.display = "none";
    Object.assign($("#planoCopy2").style, { opacity: 1, visibility: "visible" });
  } else {
    const o = { p: 0 };
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: "#plano", start: "top top", end: mobile ? "+=380%" : "+=460%", pin: "#plano .stage", scrub: 0.6 },
    })
      .to(o, { p: 1, duration: 1, onUpdate: () => seqMesa.draw(o.p) }, 0)
      .from("#planoCopy", { autoAlpha: 0, y: 30, duration: 0.06 }, 0)
      .to("#planoCopy", { autoAlpha: 0, y: -30, duration: 0.06 }, 0.42)
      .fromTo("#planoCopy2", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.86)
      .set({}, {}, 1.12);
  }

  // ------------------------------------------------------------ 06 · cifras
  $$(".count").forEach((el) => {
    const to = +el.dataset.to;
    const from = el.dataset.plain !== undefined ? 1850 : 0;
    const pre = el.dataset.prefix || "";
    if (reduced) return;
    const o = { v: from };
    el.textContent = pre + from;
    gsap.to(o, {
      v: to, duration: 2, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
      onUpdate: () => { el.textContent = pre + Math.round(o.v); },
    });
  });

  // ------------------------------------------------------------ 07 · historia horizontal
  const track = $("#historyTrack");
  if (!reduced) {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tw = gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: "#historia", start: "top top", end: () => "+=" + dist() * 1.1,
        pin: "#historia .stage", scrub: 0.8, invalidateOnRefresh: true,
      },
    });
    $$(".hcardh__img img").forEach((img) => {
      gsap.fromTo(img, { xPercent: -12 }, {
        xPercent: 0, ease: "none",
        scrollTrigger: { trigger: img.parentElement, containerAnimation: tw, start: "left right", end: "right left", scrub: true },
      });
    });
  } else {
    track.style.overflowX = "auto";
    track.style.width = "auto";
  }

  // ------------------------------------------------------------ lo que fabricamos · nave interactiva (de la v1)
  const TOUR = [
    {
      stage: '1. Extracción',
      title: 'Decánter Flottweg',
      text: 'Separa el aceite del agua y del orujo por centrifugación, a partir de la masa de aceituna batida. Es el corazón de la almazara: de él depende el rendimiento de cada campaña.',
      facts: [['Tecnología', 'Flottweg, Alemania'], ['Sistemas', 'Dos y tres fases'], ['Con Manzano', 'Venta, montaje y servicio técnico oficial']],
      tipo: 'tipo-flottweg', cx: 0.156, cy: 0.656
    },
    {
      stage: '2. Decantación',
      title: 'Decantadores',
      text: 'Depósitos de fondo cónico donde el aceite recién extraído reposa. El agua y las impurezas bajan al cono y se purgan por la válvula inferior, y el aceite sale limpio hacia la bodega.',
      facts: [['Material', 'Acero inoxidable AISI 304 o 316'], ['Diseño', 'Fondo cónico con purga inferior'], ['Fabricación', 'Planta de Villafranca de Córdoba']],
      tipo: 'tipo-depositos', cx: 0.5, cy: 0.57
    },
    {
      stage: '3. Almacenamiento',
      title: 'Depósitos de almacenamiento',
      text: 'Guardan el aceite hasta su venta o envasado, protegido de la luz, el oxígeno y los cambios de temperatura. Se fabrican a la medida de cada bodega, con pasarelas y escaleras.',
      facts: [['Material', 'Acero inoxidable AISI 304 o 316'], ['Capacidad', 'A medida de la bodega'], ['Incluye', 'Pasarelas, escaleras y tubería']],
      tipo: 'tipo-depositos', cx: 0.742, cy: 0.472
    }
  ];
  const tourStage = $('#tourStage');
  const tourCanvas = $('#tourCanvas');
  const tourScroller = $('#tourScroller');
  const tourPanel = $('#tourPanel');
  const spotHole = $('#tourSpotHole');
  const shapes = $$('.equip-shape', tourStage);
  const labels = $$('.equip-label', tourStage);
  let tourIndex = -1;
  let tourOpener = null;
  const isNarrow = () => window.matchMedia('(max-width: 860px)').matches;

  function zoomTo(i) {
    if (isNarrow()) {
      tourCanvas.style.transform = '';
      tourCanvas.style.setProperty('--inv', '1');
      if (i < 0) return;
      const left = TOUR[i].cx * tourCanvas.offsetWidth - tourScroller.clientWidth / 2;
      tourScroller.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (i < 0 || reduced) { tourCanvas.style.transform = ''; tourCanvas.style.setProperty('--inv', '1'); return; }
    const { cx: x, cy: y } = TOUR[i];
    const s = 1.6;
    const panelW = (tourPanel.offsetWidth + 16) / tourStage.clientWidth;
    const cx = (1 - panelW) / 2;       // centro del espacio libre a la izquierda de la ficha
    const clamp = (v, extra = 0) => Math.min(0, Math.max(1 - s - extra, v));
    // en horizontal se permite desplazar más, porque el hueco queda tapado por la ficha
    const tx = clamp(cx - x * s, panelW), ty = clamp(0.5 - y * s);
    tourCanvas.style.transform = `translate(${(tx * 100).toFixed(2)}%, ${(ty * 100).toFixed(2)}%) scale(${s})`;
    tourCanvas.style.setProperty('--inv', (1 / s).toFixed(4));
  }

  function markEquip(i) {
    shapes.forEach((el, k) => el.classList.toggle('is-active', k === i));
    labels.forEach((el, k) => { el.classList.toggle('is-active', k === i); el.setAttribute('aria-expanded', String(k === i)); });
    spotHole.setAttribute('points', i >= 0 ? shapes[i].getAttribute('points') : '');
  }

  function openTour(i, fromEl) {
    tourIndex = (i + TOUR.length) % TOUR.length;
    const d = TOUR[tourIndex];
    if (fromEl) tourOpener = fromEl;
    $('#tpStage').textContent = d.stage;
    $('#tpTitle').textContent = d.title;
    $('#tpText').textContent = d.text;
    $('#tpFacts').innerHTML = d.facts.map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('');
    $('#tpCount').textContent = `${tourIndex + 1} de ${TOUR.length}`;
    tourPanel.hidden = false;
    tourPanel.scrollTop = 0;
    tourPanel.style.animation = 'none'; void tourPanel.offsetWidth; tourPanel.style.animation = '';
    tourStage.classList.add('is-open');
    markEquip(tourIndex);
    zoomTo(tourIndex);
  }
  function closeTour() {
    tourIndex = -1;
    tourPanel.hidden = true;
    tourStage.classList.remove('is-open');
    markEquip(-1);
    zoomTo(-1);
    if (tourOpener && tourOpener.focus) tourOpener.focus({ preventScroll: true });
    tourOpener = null;
  }
  const toggleEquip = (i, el) => (i === tourIndex ? closeTour() : openTour(i, el));

  // Tocar la máquina (zona dibujada sobre la foto) o su nombre abre la ficha
  shapes.forEach(el => {
    const i = +el.dataset.i;
    el.addEventListener('click', () => toggleEquip(i, labels[i]));
    el.addEventListener('pointerenter', () => labels[i].classList.add('is-hover'));
    el.addEventListener('pointerleave', () => labels[i].classList.remove('is-hover'));
  });
  labels.forEach(el => {
    const i = +el.dataset.i;
    el.addEventListener('click', () => toggleEquip(i, el));
    el.addEventListener('pointerenter', () => shapes[i].classList.add('is-hover'));
    el.addEventListener('pointerleave', () => shapes[i].classList.remove('is-hover'));
    el.addEventListener('focus', () => shapes[i].classList.add('is-hover'));
    el.addEventListener('blur', () => shapes[i].classList.remove('is-hover'));
  });
  // Tocar fuera de las máquinas cierra la ficha
  tourCanvas.addEventListener('click', e => {
    if (tourIndex >= 0 && !e.target.closest('.equip-shape, .equip-label')) closeTour();
  });
  $('#tourClose').addEventListener('click', closeTour);
  $('#tpPrev').addEventListener('click', () => openTour(tourIndex - 1));
  $('#tpNext').addEventListener('click', () => openTour(tourIndex + 1));
  tourStage.addEventListener('keydown', e => {
    if (tourIndex < 0) return;
    if (e.key === 'Escape') closeTour();
    if (e.key === 'ArrowRight') openTour(tourIndex + 1);
    if (e.key === 'ArrowLeft') openTour(tourIndex - 1);
  });
  window.addEventListener('resize', () => { if (tourIndex >= 0) zoomTo(tourIndex); });
  if (!reduced) {
  gsap.from('.tour-canvas img', { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.tour-stage', start: 'top bottom', end: 'center center', scrub: true } });
  ScrollTrigger.create({
    trigger: '.tour-stage', start: 'top 65%', once: true,
    onEnter: () => {
      shapes.forEach((el, k) => {
        setTimeout(() => el.classList.add('is-intro'), k * 250);
        setTimeout(() => el.classList.remove('is-intro'), 2600 + k * 250);
      });
      gsap.fromTo('.equip-label', { opacity: 0 }, { opacity: 1, duration: 0.7, stagger: 0.25, ease: 'power2.out', clearProps: 'opacity' });
    }
  });

  }

  // ------------------------------------------------------------ proyectos · filtros y aparición (de la v1)
  $$('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const f = chip.dataset.filter;
      $$('.chip').forEach(c => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      const shown = [];
      $$('.tile').forEach(t => {
        const match = f === 'todos' || t.dataset.cat.split(' ').includes(f);
        t.classList.toggle('is-out', !match);
        if (match) shown.push(t);
      });
      if (!reduced) gsap.fromTo(shown, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
      ScrollTrigger.refresh();
    });
  });
  if (!reduced) {
    gsap.from(".tile", { opacity: 0, y: 40, duration: 1, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: "#mosaic", start: "top 82%" } });
  }

  // ------------------------------------------------------------ cursor propio y botones magnéticos
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const btnText = (el, txt) => { (el.querySelector(".btn__in") || el).textContent = txt; };
  if (finePointer && !reduced) {
    // botones magnéticos: el botón sigue un poco al ratón y el texto un poco más
    $$(".btn, .round-btn").forEach((el) => {
      if (el.classList.contains("btn") && !el.querySelector(".btn__in")) {
        const s = document.createElement("span");
        s.className = "btn__in";
        while (el.firstChild) s.appendChild(el.firstChild);
        el.appendChild(s);
      }
      const inner = el.querySelector(".btn__in");
      const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
      const ixTo = inner && gsap.quickTo(inner, "x", { duration: 0.5, ease: "power3.out" });
      const iyTo = inner && gsap.quickTo(inner, "y", { duration: 0.5, ease: "power3.out" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * 0.28); yTo(dy * 0.38);
        if (inner) { ixTo(dx * 0.12); iyTo(dy * 0.16); }
      });
      el.addEventListener("mouseleave", () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" });
        if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" });
      });
    });

    // etiquetas del cursor en las zonas que se pueden explorar
    $$(".tile").forEach((t) => (t.dataset.cursor = "Ver"));
    $$(".equip-shape").forEach((t) => (t.dataset.cursor = "Abrir"));

    const cur = document.createElement("div");
    cur.className = "cursor is-hidden";
    cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = '<div class="cursor__ring"><span></span></div><div class="cursor__dot"></div>';
    document.body.appendChild(cur);
    document.documentElement.classList.add("has-cursor");
    const dot = cur.querySelector(".cursor__dot"), ring = cur.querySelector(".cursor__ring"), lbl = ring.querySelector("span");
    const m = { x: innerWidth / 2, y: innerHeight / 2 }, r = { ...m };
    addEventListener("mousemove", (e) => {
      m.x = e.clientX; m.y = e.clientY;
      dot.style.transform = `translate(${m.x}px, ${m.y}px)`;
      cur.classList.remove("is-hidden");
    }, { passive: true });
    document.addEventListener("mouseleave", () => cur.classList.add("is-hidden"));
    addEventListener("mousedown", () => cur.classList.add("is-down"));
    addEventListener("mouseup", () => cur.classList.remove("is-down"));
    gsap.ticker.add(() => {
      r.x += (m.x - r.x) * 0.2; r.y += (m.y - r.y) * 0.2;
      ring.style.transform = `translate(${r.x}px, ${r.y}px)`;
    });
    const TEXT = "input[type=text], input[type=tel], input[type=email], input[type=number], textarea";
    document.addEventListener("mouseover", (e) => {
      const t = e.target;
      const lab = t.closest && t.closest("[data-cursor]");
      const text = !lab && t.closest(TEXT);
      const link = !lab && !text && t.closest("a, button, label, .chip, input[type=range], [role=button]");
      cur.classList.toggle("is-label", !!lab);
      cur.classList.toggle("is-text", !!text);
      cur.classList.toggle("is-link", !!link);
      if (lab) lbl.textContent = lab.dataset.cursor;
    });
  }

  // ------------------------------------------------------------ presupuesto por pasos
  (() => {
    const form = $("#quote");
    if (!form) return;
    const steps = $$(".qstep", form);
    const marks = $$(".quote__steps li", form);
    const bar = $("#qBar"), num = $("#qStepNum"), back = $("#qBack"), next = $("#qNext");
    const nav = $("#qNav"), done = $("#qDone");
    const CAPS = [1000, 2000, 3000, 5000, 7500, 10000, 12000, 15000, 18000, 20000, 22000, 25000, 30000, 40000, 50000, 75000, 100000, 150000, 200000, 300000, 500000];
    const fmt = (n) => n.toLocaleString("es-ES") + " L";
    const cap = $("#qCap"), capOut = $("#qCapOut"), qn = $("#qNum");
    const paintCap = () => {
      capOut.textContent = fmt(CAPS[+cap.value]);
      cap.style.setProperty("--p", (cap.value / cap.max) * 100 + "%");
      cap.setAttribute("aria-valuetext", capOut.textContent);
    };
    cap.addEventListener("input", paintCap); paintCap();
    $$(".qstepper button", form).forEach((b) => b.addEventListener("click", () => {
      qn.value = clamp((parseInt(qn.value, 10) || 1) + +b.dataset.d, 1, 200);
    }));

    let step = 1;
    const val = (n) => { const el = form.elements[n]; return el ? (el.value || "").trim() : ""; };
    const checked = (n) => $$(`input[name="${n}"]:checked`, form).map((i) => i.value);
    const show = (n, dir = 1) => {
      steps.forEach((s) => {
        const on = +s.dataset.step === n;
        s.hidden = !on;
        s.classList.toggle("is-on", on);
        s.classList.remove("is-in", "is-in-back");
        if (on && !reduced) { void s.offsetWidth; s.classList.add(dir > 0 ? "is-in" : "is-in-back"); }
      });
      marks.forEach((li, i) => { li.classList.toggle("is-on", i + 1 === n); li.classList.toggle("is-done", i + 1 < n); });
      bar.style.width = n * 25 + "%";
      num.textContent = n;
      back.hidden = n === 1;
      btnText(next, n === 4 ? "Enviar solicitud" : "Siguiente →");
      step = n;
      const top = form.getBoundingClientRect().top;
      if (top < 0) lenis ? lenis.scrollTo(form, { offset: -90, duration: 0.8 }) : form.scrollIntoView({ behavior: "smooth" });
    };
    const fail = (msg, el) => {
      const box = $(`.qstep[data-step="${step}"] .qerror`, form);
      box.textContent = msg;
      if (el) { el.classList.add("is-bad"); el.focus({ preventScroll: true }); }
      if (!reduced) gsap.fromTo(box, { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" });
      return false;
    };
    const check = () => {
      $$(".is-bad", form).forEach((e) => e.classList.remove("is-bad"));
      $(`.qstep[data-step="${step}"] .qerror`, form).textContent = "";
      if (step === 1 && !checked("instalacion").length) return fail("Elija un tipo de instalación.");
      if (step === 2 && !checked("equipos").length) return fail("Marque al menos un equipo.");
      if (step === 3 && val("ubicacion").length < 2) return fail("Indique dónde sería la instalación.", form.elements.ubicacion);
      if (step === 4) {
        if (val("nombre").length < 2) return fail("Escriba su nombre.", form.elements.nombre);
        if (!/^[0-9 +()\-]{9,}$/.test(val("telefono"))) return fail("Revise el teléfono: al menos 9 cifras.", form.elements.telefono);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val("email"))) return fail("Revise el email.", form.elements.email);
        if (!form.elements.privacidad.checked) return fail("Necesitamos su permiso para responderle.");
      }
      return true;
    };
    const finish = () => {
      const rows = [
        ["Instalación", checked("instalacion")[0]],
        ["Equipos", checked("equipos").join(", ")],
        ["Capacidad", `${qn.value} × ${fmt(CAPS[+cap.value])}`],
        ["Ubicación", val("ubicacion")],
        ["Plazo", checked("plazo")[0] || "—"],
        ["Contacto", [val("nombre"), val("empresa")].filter(Boolean).join(" · ") + "<br>" + val("telefono") + " · " + val("email")],
      ];
      const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      $("#qSummary").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${k === "Contacto" ? v.split("<br>").map(esc).join("<br>") : esc(v)}</dd>`).join("");
      $("#qDoneName").textContent = val("nombre").split(" ")[0];
      steps.forEach((s) => (s.hidden = true));
      marks.forEach((li) => { li.classList.remove("is-on"); li.classList.add("is-done"); });
      bar.style.width = "100%";
      nav.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
    };
    next.addEventListener("click", () => { if (!check()) return; step < 4 ? show(step + 1) : finish(); });
    back.addEventListener("click", () => show(step - 1, -1));
    form.addEventListener("submit", (e) => { e.preventDefault(); next.click(); });
    form.addEventListener("input", (e) => {
      e.target.classList && e.target.classList.remove("is-bad");
      // al elegir la instalación pasa solo al siguiente paso
      if (e.target.name === "instalacion" && step === 1) setTimeout(() => show(2), 280);
    });
    form.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && e.target.type !== "button") { e.preventDefault(); next.click(); }
    });
    $("#qAgain").addEventListener("click", () => {
      form.reset(); paintCap();
      done.hidden = true; nav.hidden = false;
      show(1, -1);
    });

    // "Pedir presupuesto de este equipo" desde la nave: el formulario llega ya rellenado
    const tpCta = $("#tpCta");
    if (tpCta) tpCta.addEventListener("click", () => {
      const t = ($("#tpTitle").textContent || "").toLowerCase();
      const pick = t.includes("decánter") ? "Decánter" : t.includes("decantador") ? "Decantadores" : "Depósitos de fondo plano";
      form.reset(); paintCap(); done.hidden = true; nav.hidden = false;
      form.querySelector('input[name="instalacion"][value="Almazara"]').checked = true;
      form.querySelector(`input[name="equipos"][value="${pick}"]`).checked = true;
      show(2);
    });
  })();

  addEventListener("load", () => ScrollTrigger.refresh());

  // arranque: se lanza al final, con todo ya definido
  seqOlivar.load((f) => {
    const v = Math.round(f * 100);
    bar.style.width = v + "%";
    pct.textContent = v;
    if (f >= 0.35) openSite();
  }).then(() => seqMesa.load());
  setTimeout(openSite, 7000);
})();
