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

  // En móvil (vertical) el depósito se reduce y se desplaza para dejar sitio a los textos
  const tall = innerHeight > innerWidth * 1.15;
  const seqMontaje = new Seq($("#seqMontaje"), "montaje", 96, "cover", tall ? { zoom: 0.8, alignY: 0.3 } : {});
  const seqSold = new Seq($("#seqSoldadura"), "soldadura", 120);
  const seqGiro = new Seq($("#seqGiro"), "giro", 60, "cover", tall ? { zoom: 0.78, alignY: 0.95 } : {});
  const seqBodega = new Seq($("#seqBodega"), "bodega", 80);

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
    seqSold.load().then(() => seqGiro.load()).then(() => seqBodega.load());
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
      if (el.closest(".scene--hero")) return;
      gsap.from(words, {
        yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.06,
        scrollTrigger: { trigger: el, start: "top 85%" },
      });
    });
  }
  function introHero() {
    if (reduced) return;
    const words = splits.get($(".scene--hero h1"));
    gsap.timeline()
      .from(words, { yPercent: 110, duration: 1.4, ease: "expo.out", stagger: 0.08 })
      .from(".hero__copy .eyebrow, .hero__copy .lead, .scrollcue", { opacity: 0, y: 20, duration: 1, stagger: 0.1, ease: "power3.out" }, 0.4);
  }

  // ------------------------------------------------------------ chispas
  const sparks = (() => {
    const c = $("#sparks");
    const ctx = c.getContext("2d");
    let w, h, ps = [], on = !reduced, rate = 1;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    size(); addEventListener("resize", size);
    const burst = (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const v = 2 + Math.random() * 7;
        ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.008 + Math.random() * 0.02, s: 0.6 + Math.random() * 1.4 });
      }
    };
    let t = 0;
    const tick = () => {
      if (!on) return;
      t++;
      ctx.clearRect(0, 0, w, h);
      if (rate > 0.02) {
        if (Math.random() < 0.05 * rate) burst(w * (0.55 + Math.random() * 0.3), h * (0.7 + Math.random() * 0.25), 18 + Math.random() * 30);
        if (Math.random() < 0.6 * rate) ps.push({ x: Math.random() * w, y: h + 10, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 1.4, life: 1, decay: 0.003 + Math.random() * 0.004, s: 0.5 + Math.random(), ember: true });
      }
      ctx.globalCompositeOperation = "lighter";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        if (!p.ember) p.vy += 0.16;
        else p.vx += Math.sin((t + i) * 0.05) * 0.02;
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 20) { ps.splice(i, 1); continue; }
        const hue = 28 + p.life * 22;
        ctx.strokeStyle = `hsla(${hue},100%,${55 + p.life * 35}%,${p.life})`;
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * (p.ember ? 2 : 3), p.y - p.vy * (p.ember ? 2 : 3));
        ctx.stroke();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return {
      set rate(v) { rate = v; },
      pause() { on = false; ctx.clearRect(0, 0, w, h); },
      play() { if (!on && !reduced) { on = true; requestAnimationFrame(tick); } },
    };
  })();

  // ------------------------------------------------------------ 01-02 · plano + montaje
  const draws = $$("#blueprint .bp-draw");
  draws.forEach((el) => {
    const len = el.getTotalLength ? el.getTotalLength() : 600;
    el.style.strokeDasharray = el.classList.contains("bp-axis") ? "" : len;
    el.style.strokeDashoffset = el.classList.contains("bp-axis") ? 0 : len;
    el.dataset.len = len;
  });
  const steps = $$("#steps li");
  const stepAt = [0.02, 0.10, 0.52, 0.64, 0.9];
  const setSteps = (p) => steps.forEach((li, i) => {
    li.classList.toggle("is-on", p >= stepAt[i] && p < stepAt[i + 1]);
    li.classList.toggle("is-done", p >= stepAt[i + 1]);
  });

  if (reduced) {
    $("#blueprint").style.display = "none";
    $("#seqMontaje").style.opacity = 1;
    seqMontaje.draw(1, true);
    sparks.pause();
  } else {
    const st = { p: 0 };
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#inicio", start: "top top", end: mobile ? "+=420%" : "+=560%",
        pin: "#inicio .stage", scrub: 0.6,
        onLeave: () => sparks.pause(), onEnterBack: () => sparks.play(),
      },
    });
    tl.to("#heroCopy", { opacity: 0, y: -60, duration: 0.8 }, 0.2)
      .to(draws.filter((d) => !d.closest(".bp-dim, .bp-labels, .bp-block")), { strokeDashoffset: 0, duration: 1.6, stagger: 0.08 }, 0.1)
      .to(draws.filter((d) => d.closest(".bp-dim")), { strokeDashoffset: 0, duration: 0.8, stagger: 0.05 }, 1.6)
      .to("#blueprint [marker-start]", { opacity: 0.75, duration: 0.3 }, 1.9)
      .from("#blueprint .bp-dim text", { opacity: 0, duration: 0.4, stagger: 0.1 }, 2.1)
      .to(draws.filter((d) => d.closest(".bp-labels, .bp-block")), { strokeDashoffset: 0, duration: 0.8, stagger: 0.04 }, 2.2)
      .from("#blueprint .bp-labels text, #blueprint .bp-block text", { opacity: 0, x: -8, duration: 0.4, stagger: 0.08 }, 2.5)
      .to("#planoCopy", { opacity: 1, duration: 0.6 }, 1.2)
      .to(sparks, { rate: 0.25, duration: 1 }, 1)
      .to("#planoCopy", { opacity: 0, duration: 0.5 }, 3.9)
      .to("#blueprint", { opacity: 0, scale: 1.08, duration: 0.9 }, 4.2)
      .to("#seqMontaje", { opacity: 1, duration: 0.7 }, 4.3)
      .to("#steps", { opacity: 1, duration: 0.4 }, 4.7)
      .to(st, {
        p: 1, duration: 4.6,
        onUpdate: () => { seqMontaje.draw(st.p); setSteps(st.p); },
      }, 4.6)
      .to(sparks, { rate: 1, duration: 0.5 }, 5.5)
      .to(sparks, { rate: 0, duration: 1 }, 8.2)
      .to("#steps", { opacity: 0, duration: 0.4 }, 9.1)
      .to("#montajeEnd", { opacity: 1, y: 0, duration: 0.5 }, 9.3)
      .set({}, {}, 10);
  }

  // ------------------------------------------------------------ 03 · soldadura
  const weldItems = $$(".weld__item");
  if (reduced) {
    seqSold.draw(1, true);
    seqSold.load().then(() => seqSold.draw(1, true));
  } else {
    let curItem = -1;
    const showItem = (i) => {
      if (i === curItem) return;
      weldItems.forEach((el, k) => gsap.to(el, { opacity: k === i ? 1 : 0, y: k === i ? 0 : k < i ? -16 : 16, duration: 0.5, ease: "power3.out", overwrite: true }));
      curItem = i;
    };
    showItem(0);
    ScrollTrigger.create({
      trigger: "#proceso", start: "top top", end: "+=320%", pin: "#proceso .stage", scrub: true,
      onUpdate(self) {
        const p = self.progress;
        seqSold.draw(p);
        showItem(Math.min(3, Math.floor(p * 4)));
        $(".weld__glow").style.opacity = p < 0.55 ? (0.6 + Math.random() * 0.4) * (1 - p / 0.55) : 0;
      },
    });
  }

  // ------------------------------------------------------------ 04 · giro 360 + puntos
  const INFO = {
    techo: ["A", "Techo abombado", "Boca superior de carga con tapa de cierre rápido y venteo. La forma abombada evacúa condensaciones."],
    nivel: ["B", "Nivel visual", "Tubo indicador con escala graduada para leer el volumen sin abrir el depósito."],
    virola: ["C", "Virolas soldadas TIG", "Chapa de acero AISI 304 o 316 cilindrada en frío. Cordones decapados y pasivados."],
    puerta: ["D", "Boca de hombre", "Puerta ovalada de apertura interior para limpieza e inspección, con cierre estanco."],
    valvula: ["E", "Válvula de mariposa", "Vaciado total por la parte baja con conexión sanitaria para manguera."],
  };
  let puntos = null;
  const hotWrap = $("#hotspots");
  const hots = {};
  const card = $("#hcard");
  let activeHot = null;
  Object.entries(INFO).forEach(([k, [letter, title]]) => {
    const b = document.createElement("button");
    b.className = "hot is-off";
    b.type = "button";
    b.setAttribute("aria-label", title);
    b.innerHTML = `<span>${letter} · ${title}</span>`;
    b.addEventListener("click", () => openCard(k));
    hotWrap.appendChild(b);
    hots[k] = b;
  });
  function openCard(k) {
    const [letter, title, txt] = INFO[k];
    $("#hcardK").textContent = letter + " · Detalle";
    $("#hcardTitle").textContent = title;
    $("#hcardTxt").textContent = txt;
    card.hidden = false;
    Object.values(hots).forEach((h) => h.classList.remove("is-active"));
    hots[k].classList.add("is-active");
    activeHot = k;
  }
  $("#hcardClose").addEventListener("click", () => {
    card.hidden = true;
    if (activeHot) hots[activeHot].classList.remove("is-active");
    activeHot = null;
  });
  function placeHots() {
    if (!puntos || !seqGiro.L) return;
    const i = seqGiro.cur < 0 ? 0 : seqGiro.cur;
    const L = seqGiro.L;
    Object.entries(hots).forEach(([k, el]) => {
      const d = puntos.puntos[k] && puntos.puntos[k][i];
      if (!d) return;
      const x = L.ox + d[0] * L.iw * L.s;
      const y = L.oy + d[1] * L.ih * L.s;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.classList.toggle("is-off", !d[2]);
    });
  }
  fetch("frames/giro/puntos.json").then((r) => r.json()).then((j) => { puntos = j; placeHots(); }).catch(() => {});
  addEventListener("resize", () => requestAnimationFrame(placeHots));
  const deg = $("#deg");
  if (reduced) {
    seqGiro.load().then(() => { seqGiro.draw(0, true); placeHots(); });
  } else {
    ScrollTrigger.create({
      trigger: "#deposito", start: "top top", end: "+=300%", pin: "#deposito .stage", scrub: true,
      onUpdate(self) {
        seqGiro.draw(self.progress);
        deg.textContent = pad3(Math.round(self.progress * 359));
        placeHots();
      },
      onEnter: () => { seqGiro.draw(0, true); placeHots(); },
    });
    const _draw = seqGiro.draw.bind(seqGiro);
    seqGiro.draw = (p, f) => { _draw(p, f); placeHots(); };
  }

  // ------------------------------------------------------------ 05 · modelos
  if (!reduced) {
    $$(".model").forEach((m, i) => {
      gsap.timeline({ scrollTrigger: { trigger: m, start: "top 82%" } })
        .to($(".model__img", m), { clipPath: "inset(0% 0 0 0)", duration: 1.4, ease: "expo.inOut", delay: i * 0.12 })
        .to($(".model__img img", m), { scale: 1, duration: 1.8, ease: "expo.out" }, "-=1");
      if (!mobile) {
        m.addEventListener("pointermove", (e) => {
          const r = m.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          m.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
        });
        m.addEventListener("pointerleave", () => { m.style.transform = ""; });
      }
    });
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

  // ------------------------------------------------------------ 08 · proyectos
  if (!reduced) {
    $$(".proj").forEach((p) => {
      gsap.to($(".proj__img", p), { clipPath: "inset(0 0 0% 0)", duration: 1.3, ease: "expo.inOut", scrollTrigger: { trigger: p, start: "top 85%" } });
      gsap.fromTo($(".proj__img img", p), { yPercent: -10 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  // ------------------------------------------------------------ 09 · bodega
  if (reduced) {
    seqBodega.load().then(() => seqBodega.draw(1, true));
    $("#cellarB").style.opacity = 1;
    $("#cellarA").style.opacity = 0;
  } else {
    const o = { p: 0 };
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: "#bodega", start: "top top", end: "+=320%", pin: "#bodega .stage", scrub: 0.6 },
    })
      .to(o, { p: 1, duration: 8, onUpdate: () => seqBodega.draw(o.p) }, 0)
      .to("#cellarA", { opacity: 0, y: -40, duration: 1.2 }, 2.4)
      .fromTo("#cellarB", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.2 }, 6.6)
      .set({}, {}, 9);
  }

  addEventListener("load", () => ScrollTrigger.refresh());

  // arranque: se lanza al final, con todo ya definido
  seqMontaje.load((f) => {
    const v = Math.round(f * 100);
    bar.style.width = v + "%";
    pct.textContent = v;
    if (f >= 0.35) openSite();
  });
  setTimeout(openSite, 7000);
})();
