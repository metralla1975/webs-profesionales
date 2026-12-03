/* Calderería Manzano — interacción y animación */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.documentElement.classList.add('js');

  /* ------------------------------------------------------------------
     Secuencia de fotogramas del hero
  ------------------------------------------------------------------ */
  const FRAME_COUNT = 190;
  const IMG_W = 1280, IMG_H = 720;
  const DOOR = { x: 0.523, y: 0.575 }; // puerta central iluminada en el último fotograma
  const frameSrc = i => `frames/f${String(i + 1).padStart(3, '0')}.webp`;
  const frames = new Array(FRAME_COUNT);
  const ready = new Uint8Array(FRAME_COUNT);

  const canvas = $('#heroCanvas');
  const ctx = canvas.getContext('2d');
  const state = { frame: 0 };
  let lastDrawn = -1;

  // Orden de carga: primero un fotograma de cada 4 (para poder hacer scroll ya), luego el resto
  const order = [];
  const seen = new Set();
  const push = i => { if (!seen.has(i)) { seen.add(i); order.push(i); } };
  push(0); push(FRAME_COUNT - 1);
  [8, 4, 2, 1].forEach(step => { for (let i = 0; i < FRAME_COUNT; i += step) push(i); });
  const firstPass = order.filter(i => i % 4 === 0 || i === FRAME_COUNT - 1).length;
  let loadedCount = 0;
  let firstPassDone = false;

  function loadFrames(onProgress) {
    let cursor = 0, active = 0;
    const MAX = 6;
    const next = () => {
      while (active < MAX && cursor < order.length) {
        const i = order[cursor++];
        active++;
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => {
          active--;
          if (img.naturalWidth) { frames[i] = img; ready[i] = 1; }
          loadedCount++;
          onProgress(i);
          next();
        };
        img.src = frameSrc(i);
      }
    };
    next();
  }

  function nearestReady(i) {
    if (ready[i]) return i;
    for (let d = 1; d < FRAME_COUNT; d++) {
      if (i - d >= 0 && ready[i - d]) return i - d;
      if (i + d < FRAME_COUNT && ready[i + d]) return i + d;
    }
    return -1;
  }

  let cw = 0, ch = 0, dpr = 1;
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    // Origen del zoom final: la puerta central
    const s = Math.max(cw / IMG_W, ch / IMG_H);
    const ox = (cw - IMG_W * s) / 2 + DOOR.x * IMG_W * s;
    const oy = (ch - IMG_H * s) / 2 + DOOR.y * IMG_H * s;
    canvas.style.transformOrigin = `${ox}px ${oy}px`;
    lastDrawn = -1;
    render();
  }

  function render() {
    const want = Math.round(state.frame);
    const i = nearestReady(want);
    if (i < 0 || i === lastDrawn) return;
    const img = frames[i];
    const W = canvas.width, H = canvas.height;
    const s = Math.max(W / IMG_W, H / IMG_H);
    const w = IMG_W * s, h = IMG_H * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    lastDrawn = i;
  }

  /* ------------------------------------------------------------------
     Loader
  ------------------------------------------------------------------ */
  const loader = $('#loader');
  const loaderYear = $('#loaderYear');
  const loaderBar = $('#loaderBar');
  const startTime = performance.now();
  let loaderClosed = false;

  function closeLoader() {
    if (loaderClosed) return;
    loaderClosed = true;
    const wait = Math.max(0, 1300 - (performance.now() - startTime));
    setTimeout(() => {
      loaderYear.textContent = '2026';
      loaderBar.style.width = '100%';
      loader.classList.add('is-done');
      introHero();
      setTimeout(() => loader.remove(), 1200);
    }, wait);
  }
  setTimeout(closeLoader, reduce ? 400 : 5000); // nunca bloquear más de 5 s

  loadFrames(i => {
    if (i === Math.round(state.frame) || !ready[lastDrawn]) { lastDrawn = -1; render(); }
    if (!firstPassDone) {
      const p = Math.min(1, loadedCount / firstPass);
      loaderYear.textContent = String(1918 + Math.round(108 * p));
      loaderBar.style.width = (p * 100).toFixed(1) + '%';
      if (loadedCount >= firstPass) { firstPassDone = true; closeLoader(); }
    } else {
      lastDrawn = -1; render();
    }
  });

  window.addEventListener('resize', () => { sizeCanvas(); });
  sizeCanvas();

  /* ------------------------------------------------------------------
     Navegación
  ------------------------------------------------------------------ */
  const nav = $('#nav');
  const navToggle = $('#navToggle');
  navToggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    if (lenis) open ? lenis.stop() : lenis.start();
  });

  let lastY = 0;
  function onScrollNav(y) {
    nav.classList.toggle('is-solid', y > 60);
    const goingDown = y > lastY + 2;
    const goingUp = y < lastY - 2;
    if (goingDown && y > window.innerHeight * 0.9 && !nav.classList.contains('is-open')) nav.classList.add('is-hidden');
    if (goingUp) nav.classList.remove('is-hidden');
    lastY = y;
  }

  /* ------------------------------------------------------------------
     Scroll suave (Lenis) + GSAP
  ------------------------------------------------------------------ */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', e => onScrollNav(e.scroll));
    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  } else {
    window.addEventListener('scroll', () => onScrollNav(window.scrollY), { passive: true });
  }

  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) { e.preventDefault(); return; }
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      if (lenis) { lenis.start(); lenis.scrollTo(id === '#inicio' ? 0 : target, { offset: -70, duration: 1.6 }); }
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ------------------------------------------------------------------
     La palabra MANZANO del pie ocupa exactamente el ancho disponible
  ------------------------------------------------------------------ */
  const footerWord = $('#footerWord');
  function fitFooter() {
    const box = footerWord.parentElement;
    const avail = box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) - parseFloat(getComputedStyle(box).paddingRight);
    footerWord.style.fontSize = '100px';
    footerWord.style.display = 'inline-block';
    const w = footerWord.getBoundingClientRect().width;
    footerWord.style.display = '';
    if (w > 0) footerWord.style.fontSize = (100 * avail / w * 0.995).toFixed(2) + 'px';
  }
  fitFooter();
  window.addEventListener('resize', fitFooter);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFooter);

  /* ------------------------------------------------------------------
     Botones magnéticos
  ------------------------------------------------------------------ */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px');
        el.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--bx', '0px'); el.style.setProperty('--by', '0px'); });
    });
  }

  /* ------------------------------------------------------------------
     Cursor propio: crece sobre enlaces y muestra una etiqueta en las zonas con data-cursor
  ------------------------------------------------------------------ */
  const cursorEl = $('#cursor');
  if (finePointer && cursorEl) {
    document.documentElement.classList.add('has-cursor');
    const cLabel = $('#cursorLabel');
    let mx = -100, my = -100, cx = -100, cy = -100, started = false;
    const INTERACTIVE = 'a, button, [role="button"], label, select, summary, .chip, .opt';
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!started) { cx = mx; cy = my; started = true; }
      cursorEl.classList.add('is-on');
      const t = e.target instanceof Element ? e.target : null;
      const zone = t && t.closest('[data-cursor]');
      const inter = t && t.closest(INTERACTIVE);
      // Un botón dentro de una zona con etiqueta (los nombres de equipos) conserva su etiqueta
      const useLabel = zone && (!inter || inter.hasAttribute('data-cursor') || !zone.contains(inter) || inter === zone);
      const isText = t && t.closest('input:not([type="radio"]):not([type="checkbox"]), textarea');
      cursorEl.classList.toggle('is-label', !!useLabel && !isText);
      cursorEl.classList.toggle('is-hover', !useLabel && !!inter && !isText);
      cursorEl.style.opacity = isText ? '0' : '';
      if (useLabel && cLabel.textContent !== zone.dataset.cursor) cLabel.textContent = zone.dataset.cursor;
    }, { passive: true });
    document.addEventListener('pointerdown', () => cursorEl.classList.add('is-down'));
    document.addEventListener('pointerup', () => cursorEl.classList.remove('is-down'));
    document.documentElement.addEventListener('pointerleave', () => cursorEl.classList.remove('is-on'));
    const loop = () => {
      const k = reduce ? 1 : 0.2;
      cx += (mx - cx) * k; cy += (my - cy) * k;
      cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Carruseles horizontales: se pueden arrastrar con el ratón
  $$('.drag-scroll').forEach(track => {
    let down = false, moved = false, sx = 0, sl = 0;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (moved) {
        // Al soltar, recupera el ajuste magnético y se coloca en la tarjeta más cercana
        const keep = track.scrollLeft;
        track.classList.remove('is-dragging');
        track.scrollLeft = keep;
      }
    });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', e => e.preventDefault());
  });

  /* ------------------------------------------------------------------
     Carruseles nativos (soluciones en móvil, testimonios)
  ------------------------------------------------------------------ */
  function wireScroller(track, prev, next, itemSel) {
    const step = dir => {
      const item = track.querySelector(itemSel);
      const gap = parseFloat(getComputedStyle(track.firstElementChild || track).columnGap || getComputedStyle(track).columnGap) || 24;
      const w = item ? item.getBoundingClientRect().width + gap : track.clientWidth;
      track.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' });
    };
    prev && prev.addEventListener('click', () => step(-1));
    next && next.addEventListener('click', () => step(1));
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
  }
  wireScroller($('#quotesTrack'), $('#qPrev'), $('#qNext'), '.quote');
  wireScroller($('#historyTrack'), $('#hPrev'), $('#hNext'), '.era');

  /* ------------------------------------------------------------------
     Filtros de proyectos
  ------------------------------------------------------------------ */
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
      if (hasGsap && !reduce) gsap.fromTo(shown, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
      if (hasGsap) ScrollTrigger.refresh();
    });
  });

  /* ------------------------------------------------------------------
     Formulario por pasos (demo, sin envío real)
  ------------------------------------------------------------------ */
  const form = $('#quoteForm');
  const fsteps = $$('.fstep', form);
  const btnNext = $('#formNext'), btnBack = $('#formBack'), btnSend = $('#formSend');
  const formError = $('#formError'), formBar = $('#formBar'), stepLabel = $('#formStepLabel');
  let fIndex = 0;

  function showStep(i) {
    fIndex = i;
    fsteps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    btnBack.hidden = i === 0;
    btnNext.hidden = i === fsteps.length - 1;
    btnSend.hidden = i !== fsteps.length - 1;
    formBar.style.width = ((i + 1) / fsteps.length * 100) + '%';
    stepLabel.textContent = `Paso ${i + 1} de ${fsteps.length}`;
    formError.textContent = '';
  }
  btnNext.addEventListener('click', () => showStep(Math.min(fIndex + 1, fsteps.length - 1)));
  btnBack.addEventListener('click', () => showStep(Math.max(fIndex - 1, 0)));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#nombre'), email = $('#email'), priv = $('#privacidad');
    [nombre, email].forEach(f => f.removeAttribute('aria-invalid'));
    let msg = '';
    if (!nombre.value.trim()) { msg = 'Escriba su nombre para que sepamos por quién preguntar.'; nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { msg = 'Revise el email: debe tener el formato nombre@empresa.es.'; email.setAttribute('aria-invalid', 'true'); email.focus(); }
    else if (!priv.checked) { msg = 'Marque la casilla de privacidad para poder tratar sus datos.'; priv.focus(); }
    if (msg) { formError.textContent = msg; return; }
    fsteps.forEach(s => s.classList.remove('is-active'));
    $('.form-actions', form).hidden = true;
    formError.textContent = '';
    stepLabel.textContent = 'Listo';
    formBar.style.width = '100%';
    $('#formDone').hidden = false;
  });

  /* ------------------------------------------------------------------
     Recorrido interactivo por la almazara
  ------------------------------------------------------------------ */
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
      tourScroller.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    if (i < 0 || reduce) { tourCanvas.style.transform = ''; tourCanvas.style.setProperty('--inv', '1'); return; }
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
  $('#tpCta').addEventListener('click', () => {
    const d = TOUR[tourIndex];
    if (d) { const r = document.getElementById(d.tipo); if (r) r.checked = true; }
    showStep(0);
  });
  window.addEventListener('resize', () => { if (tourIndex >= 0) zoomTo(tourIndex); });

  /* ------------------------------------------------------------------
     Utilidades de texto
  ------------------------------------------------------------------ */
  function splitLines(el) {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(p => `<span class="line-mask"><span>${p.trim()}</span></span>`).join('');
    return $$('.line-mask > span', el);
  }
  // Separa un título en líneas, palabras y letras. El lector de pantalla recibe el texto entero.
  function splitChars(el) {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const lines = splitLines(el);
    lines.forEach(line => {
      const words = line.textContent.trim().split(/\s+/);
      line.innerHTML = words.map(w => '<span class="wd">' + Array.from(w).map(ch => `<span class="ch">${ch}</span>`).join('') + '</span>').join(' ');
      line.setAttribute('aria-hidden', 'true');
    });
    el.setAttribute('aria-label', label);
    return $$('.ch', el);
  }
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    return $$('.w', el);
  }

  /* ------------------------------------------------------------------
     Intro del hero tras el loader
  ------------------------------------------------------------------ */
  let heroIntroLines = null;
  function introHero() {
    if (!hasGsap || reduce || !heroIntroLines) return;
    gsap.fromTo(heroIntroLines, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', delay: 0.35 });
    gsap.fromTo('.hero-kicker', { opacity: 0, y: 16 }, { opacity: 0.85, y: 0, duration: 1, ease: 'power3.out', delay: 0.6 });
    gsap.fromTo('#heroHint', { opacity: 0 }, { opacity: 0.85, duration: 1, delay: 1.1 });
  }

  /* ------------------------------------------------------------------
     Secuencia del vídeo de soldadura (sección Proceso)
  ------------------------------------------------------------------ */
  const P_COUNT = 120, P_W = 720, P_H = 1280, P_FOCUS_Y = 0.45;
  const pSrc = i => `frames-proceso/p${String(i + 1).padStart(3, '0')}.webp`;
  const pFrames = new Array(P_COUNT);
  const pReady = new Uint8Array(P_COUNT);
  const pCanvas = $('#procCanvas');
  const pCtx = pCanvas.getContext('2d');
  const pState = { frame: 0 };
  let pLast = -1;

  function pNearest(i) {
    if (pReady[i]) return i;
    for (let d = 1; d < P_COUNT; d++) {
      if (i - d >= 0 && pReady[i - d]) return i - d;
      if (i + d < P_COUNT && pReady[i + d]) return i + d;
    }
    return -1;
  }
  function pRender() {
    const i = pNearest(Math.round(pState.frame));
    if (i < 0 || i === pLast) return;
    const W = pCanvas.width, H = pCanvas.height;
    if (!W || !H) return;
    const s = Math.max(W / P_W, H / P_H);
    const w = P_W * s, h = P_H * s;
    const y = Math.min(0, Math.max(H - h, H * P_FOCUS_Y - h * P_FOCUS_Y));
    pCtx.drawImage(pFrames[i], (W - w) / 2, y, w, h);
    pLast = i;
  }
  function pSize() {
    const r = pCanvas.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    pCanvas.width = Math.round(r.width * d);
    pCanvas.height = Math.round(r.height * d);
    pLast = -1; pRender();
  }
  window.addEventListener('resize', pSize);
  pSize();

  let pLoading = false;
  function loadProcess() {
    if (pLoading) return;
    pLoading = true;
    const ord = [], seenP = new Set();
    const add = i => { if (!seenP.has(i)) { seenP.add(i); ord.push(i); } };
    add(0); add(P_COUNT - 1);
    [8, 4, 2, 1].forEach(st => { for (let i = 0; i < P_COUNT; i += st) add(i); });
    let cur = 0, act = 0;
    const next = () => {
      while (act < 4 && cur < ord.length) {
        const i = ord[cur++]; act++;
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => {
          act--;
          if (img.naturalWidth) { pFrames[i] = img; pReady[i] = 1; pLast = -1; pRender(); }
          next();
        };
        img.src = pSrc(i);
      }
    };
    next();
  }
  // Empieza a cargar cuando la sección se acerca, para no competir con el vídeo del hero
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadProcess(); io.disconnect(); } }, { rootMargin: '1500px 0px' });
    io.observe($('.process'));
  } else loadProcess();

  /* ------------------------------------------------------------------
     Sin GSAP o con movimiento reducido: estado final estático
  ------------------------------------------------------------------ */
  if (!hasGsap || reduce) {
    state.frame = FRAME_COUNT - 1;
    lastDrawn = -1; render();
    pState.frame = P_COUNT - 1; $('#procPoster').src = pSrc(P_COUNT - 1); pLast = -1; pRender();
    if (!hasGsap && !reduce) {
      document.querySelector('.hero').style.height = 'auto';
      $('.hero-sticky').style.position = 'relative';
      $('.step-1').style.display = 'none';
      $('.step-2').style.display = 'none';
      const s3 = $('.step-3'); s3.style.opacity = 1; s3.style.visibility = 'visible';
    }
    return;
  }

  /* ------------------------------------------------------------------
     Animaciones con GSAP + ScrollTrigger
  ------------------------------------------------------------------ */
  gsap.registerPlugin(ScrollTrigger);

  heroIntroLines = splitLines($('.step-1 .hero-title'));
  splitLines($('.step-3 .hero-title'));

  // --- Hero: vídeo controlado por scroll, textos en tres fases y entrada por la puerta
  const heroTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onUpdate: self => { document.body.classList.toggle('hero-done', self.progress > 0.97); }
    }
  });
  heroTl
    .to(state, { frame: FRAME_COUNT - 1, duration: 0.76, onUpdate: render }, 0)
    .to('#heroHint', { autoAlpha: 0, duration: 0.03 }, 0.02)
    .to('.step-1', { autoAlpha: 0, y: -60, duration: 0.07, ease: 'power1.in' }, 0.07)
    .fromTo('.step-2', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: 'power2.out' }, 0.2)
    .to('.step-2', { autoAlpha: 0, y: -60, duration: 0.07, ease: 'power1.in' }, 0.42)
    .fromTo('.step-3', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.58)
    .fromTo('.step-3 .line-mask > span', { yPercent: 110 }, { yPercent: 0, duration: 0.09, stagger: 0.025, ease: 'power3.out' }, 0.58)
    .fromTo(['.step-3 .hero-sub', '.step-3 .hero-ctas'], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.07, stagger: 0.02, ease: 'power2.out' }, 0.63)
    .to('.step-3', { autoAlpha: 0, y: -40, duration: 0.05, ease: 'power1.in' }, 0.8)
    .to('.hero-shade', { opacity: 0, duration: 0.06 }, 0.8)
    .to('#heroCanvas', { scale: 9, duration: 0.2, ease: 'power3.in' }, 0.8)
    .to('#heroFlood', { opacity: 1, duration: 0.07, ease: 'power1.in' }, 0.93);

  // --- Títulos de sección: revelado por líneas
  // Cada letra sube desde debajo de su línea y se ensancha (Archivo es variable: anchura 62 a 125)
  // Solo en los títulos principales (.reveal-chars); el resto entra por líneas
  $$('.reveal-lines:not(.reveal-chars)').forEach(el => {
    const lines = splitLines(el);
    gsap.from(lines, {
      yPercent: 110, duration: 1.1, stagger: 0.09, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });
  $$('.reveal-chars').forEach(el => {
    const chars = splitChars(el);
    gsap.fromTo(chars, { yPercent: 115, '--w': 62 }, {
      yPercent: 0, '--w': 125, duration: 1.15, stagger: 0.022, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // --- Manifiesto: palabras que se encienden con el scroll
  const words = splitWords($('#manifestText'));
  gsap.fromTo(words, { opacity: 0.16 }, {
    opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: '#manifestText', start: 'top 80%', end: 'bottom 45%', scrub: true }
  });

  // --- Contadores
  $$('.count').forEach(el => {
    const to = +el.dataset.to, from = +(el.dataset.from || 0), prefix = el.dataset.prefix || '';
    const o = { v: from };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.fromTo(o, { v: from }, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = prefix + Math.round(o.v); }, onComplete: () => { el.textContent = prefix + to; } })
    });
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    // Alianza: las dos mitades se unen
    gsap.fromTo('.half-m', { xPercent: -70 }, { xPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: '.alliance-stage', start: 'top 90%', end: 'center 55%', scrub: 0.6 } });
    gsap.fromTo('.half-f', { xPercent: 70 }, { xPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: '.alliance-stage', start: 'top 90%', end: 'center 55%', scrub: 0.6 } });
  });
  mm.add('(max-width: 900px)', () => {
    gsap.from('.half-m', { yPercent: -30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.alliance-stage', start: 'top 85%', once: true } });
    gsap.from('.half-f', { yPercent: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.alliance-stage', start: 'top 85%', once: true } });
  });

  // --- Nave interactiva: la imagen se asienta, se dibuja el contorno de cada equipo y aparecen los nombres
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

  // --- Proceso: el cordón de soldadura recorre los pasos
  const steps = $('.steps');
  const weld = $('.weld');
  const weldPath = $('#weldPath');
  const arc = $('#weldArc');
  const placeWeld = () => {
    weld.style.top = steps.offsetTop + 'px';
    weld.style.height = steps.offsetHeight + 'px';
    weld.style.bottom = 'auto';
  };
  placeWeld();
  weldPath.style.strokeDasharray = '1000';
  weldPath.style.strokeDashoffset = '1000';
  ScrollTrigger.create({
    trigger: steps, start: 'top 70%', end: 'bottom 55%', scrub: 0.4,
    onRefreshInit: placeWeld,
    onUpdate: self => {
      const p = self.progress;
      weldPath.style.strokeDashoffset = String(1000 * (1 - p));
      arc.style.top = (p * 100) + '%';
      arc.style.opacity = p > 0.002 && p < 0.998 ? (0.75 + Math.random() * 0.25).toFixed(2) : '0';
    }
  });
  $$('.step').forEach(step => {
    gsap.fromTo(step, { opacity: 0.32 }, { opacity: 1, duration: 0.4, scrollTrigger: { trigger: step, start: 'top 62%', toggleActions: 'play none none reverse' } });
  });
  gsap.from('.process-media', { clipPath: 'inset(10% 10% 10% 10% round 6px)', ease: 'none', scrollTrigger: { trigger: '.process', start: 'top 80%', end: 'top 25%', scrub: true } });
  const pScrub = self => { pState.frame = self.progress * (P_COUNT - 1); pRender(); };
  mm.add('(min-width: 861px)', () => {
    ScrollTrigger.create({ trigger: '.process-grid', start: 'top 60%', end: 'bottom 75%', scrub: 0.5, onUpdate: pScrub, onRefresh: () => { pSize(); } });
  });
  mm.add('(max-width: 860px)', () => {
    ScrollTrigger.create({ trigger: '.process-media', start: 'top 85%', end: 'bottom 25%', scrub: 0.5, onUpdate: pScrub, onRefresh: () => { pSize(); } });
  });

  // --- Historia: las etapas entran en orden
  const eraTl = gsap.timeline({ scrollTrigger: { trigger: '.history-track', start: 'top 82%', once: true } });
  eraTl
    .fromTo('.era-img', { clipPath: 'inset(0% 100% 0% 0% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.3, stagger: 0.14, ease: 'expo.inOut' }, 0)
    .fromTo('.era-img img', { scale: 1.35 }, { scale: 1, duration: 1.8, stagger: 0.14, ease: 'expo.out' }, 0.25)
    .fromTo('.era-year, .era p', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out' }, 0.5);

  // --- Proyectos
  $$('.tile').forEach((tile, k) => {
    const img = $('img', tile);
    gsap.timeline({ scrollTrigger: { trigger: tile, start: 'top 90%', once: true }, delay: (k % 2) * 0.12 })
      .fromTo(tile, { clipPath: 'inset(100% 0% 0% 0% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.25, ease: 'expo.inOut' }, 0)
      .fromTo(img, { scale: 1.45 }, { scale: 1.12, duration: 1.8, ease: 'expo.out' }, 0.15)
      .from($('.tile-info', tile), { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out' }, 0.7);
    gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: tile, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // --- Zoom al pasar el ratón por las fotos de proyectos e historia.
  // GSAP controla la escala de estas imágenes (revelado y parallax), así que el zoom también va por GSAP.
  const hoverZoom = (cardSel, imgSel, base, zoom) => $$(cardSel).forEach(card => {
    const img = $(imgSel, card);
    const to = s => gsap.to(img, { scale: s, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') to(zoom); });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') to(base); });
    card.addEventListener('focusin', () => to(zoom));
    card.addEventListener('focusout', () => to(base));
  });
  hoverZoom('.tile', 'img', 1.12, 1.2);
  hoverZoom('.era', '.era-img img', 1, 1.06);

  // --- Banda de texto: avanza sola y acelera e inclina con la velocidad del scroll
  const tTrack = $('#tickerTrack');
  if (tTrack) {
    let tx = 0, vel = 0, skew = 0, dir = 1, visible = false;
    const half = () => tTrack.scrollWidth / 2;
    ScrollTrigger.create({
      trigger: '.ticker', start: 'top bottom', end: 'bottom top',
      onToggle: self => { visible = self.isActive; },
      onUpdate: self => { vel = self.getVelocity(); if (self.direction) dir = self.direction; }
    });
    const skewTo = gsap.quickSetter(tTrack, 'skewX', 'deg');
    const xTo = gsap.quickSetter(tTrack, 'x', 'px');
    gsap.ticker.add((time, dt) => {
      vel *= 0.9;
      if (!visible) return;
      const boost = 1 + Math.min(Math.abs(vel) / 250, 8);
      tx -= 0.06 * dt * boost * dir;
      const w = half();
      if (w) { if (tx <= -w) tx += w; if (tx > 0) tx -= w; }
      skew += (gsap.utils.clamp(-12, 12, -vel / 180) - skew) * 0.12;
      xTo(tx); skewTo(skew);
    });
  }

  // --- Mapa
  const river = $('#mapRiver');
  const rl = river.getTotalLength();
  gsap.fromTo(river, { strokeDasharray: rl, strokeDashoffset: rl }, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', scrollTrigger: { trigger: '.map', start: 'top 80%', once: true } });
  gsap.from('.map-plant, .map-city', { opacity: 0, scale: 0.4, transformOrigin: 'center', duration: 0.8, stagger: 0.25, delay: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: '.map', start: 'top 80%', once: true } });

  // --- Footer: la palabra MANZANO emerge
  gsap.from('#footerWord', { yPercent: 70, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // Recalcular cuando estén las fuentes
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
