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
      lenis.scrollTo(t, { offset: 0, duration: 1.6 });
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

  // ------------------------------------------------------------ chispas
  const sparks = (() => {
    const c = $("#sparks");
    const ctx = c.getContext("2d");
    let w, h, ps = [], on = false, rate = 0.3;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    size(); addEventListener("resize", size);
    const emit = (x, y, n, spread = 2.4, power = 7) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
        const v = 1.5 + Math.random() * power;
        ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.01 + Math.random() * 0.025, s: 0.6 + Math.random() * 1.3 });
      }
    };
    let t = 0;
    const tick = () => {
      if (!on) return;
      t++;
      ctx.clearRect(0, 0, w, h);
      if (Math.random() < 0.5 * rate) ps.push({ x: Math.random() * w, y: h + 10, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 1.4, life: 1, decay: 0.003 + Math.random() * 0.004, s: 0.5 + Math.random(), ember: true });
      ctx.globalCompositeOperation = "lighter";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        if (!p.ember) p.vy += 0.16; else p.vx += Math.sin((t + i) * 0.05) * 0.02;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 20) { ps.splice(i, 1); continue; }
        ctx.strokeStyle = "hsla(" + (28 + p.life * 22) + ",100%," + (55 + p.life * 35) + "%," + p.life + ")";
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * (p.ember ? 2 : 3), p.y - p.vy * (p.ember ? 2 : 3));
        ctx.stroke();
      }
      requestAnimationFrame(tick);
    };
    return {
      emit,
      set rate(v) { rate = v; }, get rate() { return rate; },
      pause() { on = false; ctx.clearRect(0, 0, w, h); ps = []; },
      play() { if (!on && !reduced) { on = true; requestAnimationFrame(tick); } },
    };
  })();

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

  // ------------------------------------------------------------ 01 · plano -> depósito terminado
  const draws = $$("#blueprint .bp-draw");
  draws.forEach((el) => {
    if (el.classList.contains("bp-axis")) return;
    const len = el.getTotalLength ? el.getTotalLength() : 600;
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len;
  });
  const svgEl = $("#blueprint .bp");
  const revealRect = $("#revealRect");
  const scan = $("#scan");
  const setScan = (y) => {
    revealRect.setAttribute("y", y);
    revealRect.setAttribute("height", 900 - y);
    scan.setAttribute("transform", "translate(0 " + y + ")");
  };
  // de coordenadas del plano a píxeles del lienzo de chispas
  const toScreen = (x, y) => {
    const m = svgEl.getScreenCTM();
    const r = $("#sparks").getBoundingClientRect();
    return { x: m.a * x + m.c * y + m.e - r.left, y: m.b * x + m.d * y + m.f - r.top };
  };
  // ancho del depósito a cada altura del plano (zócalo, cuerpo, techo, boca)
  const widthAt = (y) => (y > 786 ? [177, 423] : y > 293 ? [206, 394] : y > 262 ? [240, 360] : [278, 322]);

  if (reduced) {
    draws.forEach((el) => { el.style.strokeDashoffset = 0; });
    setScan(0);
    $("#blueprint .bp-main").style.opacity = 0.2;
    $("#planoCopy").style.display = "none";
    Object.assign($("#planoCopy2").style, { opacity: 1, visibility: "visible" });
  } else {
    const sc = { y: 900 };
    let lastEmit = 900;
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#plano", start: "top top", end: mobile ? "+=360%" : "+=440%",
        pin: "#plano .stage", scrub: 0.6,
        onToggle: (self) => (self.isActive ? sparks.play() : sparks.pause()),
      },
    })
      .from("#planoCopy", { autoAlpha: 0, y: 30, duration: 0.4 }, 0)
      .to(draws.filter((d) => d.closest(".bp-main")), { strokeDashoffset: 0, duration: 1.4, stagger: 0.07 }, 0.1)
      .to(draws.filter((d) => d.closest(".bp-dim")), { strokeDashoffset: 0, duration: 0.7, stagger: 0.05 }, 1.5)
      .to("#blueprint [marker-start]", { opacity: 0.75, duration: 0.3 }, 1.8)
      .from("#blueprint .bp-dim text", { opacity: 0, duration: 0.4, stagger: 0.1 }, 2.0)
      .to(draws.filter((d) => d.closest(".bp-labels, .bp-block")), { strokeDashoffset: 0, duration: 0.7, stagger: 0.04 }, 2.1)
      .from("#blueprint .bp-labels text, #blueprint .bp-block text", { opacity: 0, x: -8, duration: 0.4, stagger: 0.07 }, 2.4)
      // escaneo: la foto del depósito aparece de abajo arriba, con chispas en la línea
      .to("#scan", { opacity: 1, duration: 0.15 }, 3.2)
      .to(sc, {
        y: 200, duration: 1.9, ease: "power1.inOut",
        onUpdate: () => {
          setScan(sc.y);
          if (Math.abs(sc.y - lastEmit) > 6 && sc.y < 840 && sc.y > 240) {
            const [x0, x1] = widthAt(sc.y);
            const p = toScreen(x0 + Math.random() * (x1 - x0), sc.y);
            sparks.emit(p.x, p.y, 6 + Math.random() * 8);
            lastEmit = sc.y;
          }
        },
      }, 3.3)
      .to("#scan", { opacity: 0, duration: 0.25 }, 5.1)
      .to("#blueprint .bp-main", { opacity: 0.16, duration: 0.6 }, 4.9)
      .to("#planoCopy", { autoAlpha: 0, y: -30, duration: 0.4 }, 4.4)
      .fromTo("#planoCopy2", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 5.0)
      .to(sparks, { rate: 0, duration: 0.6 }, 5.2)
      .to("#blueprint .bp-dim, #blueprint .bp-labels, #blueprint .bp-block, #blueprint .bp-grid", { opacity: 0, duration: 0.7 }, 6.2)
      .set({}, {}, 7.4);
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

  addEventListener("load", () => ScrollTrigger.refresh());

  // arranque: se lanza al final, con todo ya definido
  seqOlivar.load((f) => {
    const v = Math.round(f * 100);
    bar.style.width = v + "%";
    pct.textContent = v;
    if (f >= 0.35) openSite();
  });
  setTimeout(openSite, 7000);
})();
