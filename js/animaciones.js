// Vantex · animaciones al hacer scroll (GSAP + ScrollTrigger)
// Si el visitante tiene desactivadas las animaciones, o GSAP no carga, la web se ve completa y estática.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ok = window.gsap && window.ScrollTrigger && !reduce;

  // Secuencia de Manzano: 31 imágenes del olivar a la fábrica
  const FRAMES = 31;
  const seqCanvas = document.getElementById('seq');
  const seqCtx = seqCanvas ? seqCanvas.getContext('2d') : null;
  const frames = [];
  let framesPedidos = false;
  let frameActual = 0;
  const pintar = i => {
    const img = frames[i];
    if (seqCtx && img && img.complete && img.naturalWidth) {
      seqCtx.drawImage(img, 0, 0, seqCanvas.width, seqCanvas.height);
      frameActual = i;
    }
  };
  const pedirFrames = () => {
    if (framesPedidos || !seqCanvas) return;
    framesPedidos = true;
    for (let i = 0; i < FRAMES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = `img/manzano-secuencia/${String(i + 1).padStart(2, '0')}.webp`;
      if (i === 0) img.onload = () => pintar(frameActual);
      frames.push(img);
    }
  };

  if (ok) {
    gsap.registerPlugin(ScrollTrigger);

    // Divide los títulos en palabras
    const partir = el => {
      [...el.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            const w = document.createElement('span');
            w.className = 'wd';
            const inner = document.createElement('span');
            inner.textContent = t;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) partir(n);
      });
    };
    document.querySelectorAll('.split').forEach(partir);

    // Barra de progreso de lectura
    gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

    // 1 · Portada: el logo se monta al cargar y se separa al bajar
    const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
    intro
      .from('.hero h1 .wd>span', { yPercent: 110, duration: 1, stagger: 0.05 })
      .from('.hero__logo .m-v', { y: -70, opacity: 0, duration: 1.2 }, 0.15)
      .from('.hero__logo .m-a', { y: 70, opacity: 0, duration: 1.2 }, 0.3)
      .from('.hero__ring', { scale: 0.7, opacity: 0, duration: 1.4 }, 0.2)
      .from('.hero__lead, .hero__ctas, .hero__facts li, .hero__cue', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.5);

    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero__logo .m-v', { y: -60, rotate: -8, transformOrigin: '50% 50%', ease: 'none' }, 0)
      .to('.hero__logo .m-a', { y: 60, rotate: 8, transformOrigin: '50% 50%', ease: 'none' }, 0)
      .to('.hero__ring', { scale: 1.25, opacity: 0, ease: 'none' }, 0)
      .to('.hero__copy', { y: -60, opacity: 0.2, ease: 'none' }, 0);

    // 2 · Así nace una web (sección fija mientras se construye)
    const steps = [...document.querySelectorAll('#buildSteps li')];
    const marcar = p => {
      const n = p < 0.27 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3;
      steps.forEach((li, i) => li.classList.toggle('on', i === n));
    };
    const imgBox = 'inset(20% 5% 14% 56% round 0.6cqw)';
    gsap.set('.cv .d', { opacity: 0 });
    gsap.set('.d-img', { clipPath: imgBox, opacity: 0 });
    gsap.set('.cv__grid', { opacity: 1 });
    gsap.set('.cv__grid i', { scaleY: 0 });
    gsap.set('#buildBar', { scaleX: 0 });

    const mm = gsap.matchMedia();
    mm.add({ grande: '(min-width: 961px)', peque: '(max-width: 960px)' }, ctx => {
      const { grande } = ctx.conditions;

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: '.build',
          start: 'top top',
          end: grande ? '+=2600' : '+=1800',
          scrub: 0.6,
          pin: '.build__pin',
          onUpdate: s => { marcar(s.progress); gsap.set('#buildBar', { scaleX: s.progress }); }
        }
      });
      tl
        // Boceto
        .to('.cv__grid i', { scaleY: 1, duration: 0.6, stagger: 0.03 })
        .to('.cv .w', { opacity: 1, duration: 0.4, stagger: 0.06 }, '-=0.3')
        .from('.cv .w', { scale: 0.85, duration: 0.4, stagger: 0.06 }, '<')
        .to({}, { duration: 0.4 })
        // Diseño
        .to('.d-bg', { opacity: 1, duration: 0.6 })
        .to('.cv .w:not(.w-img)', { opacity: 0, duration: 0.4 }, '<0.2')
        .to('.d-nav', { opacity: 1, duration: 0.4 }, '<')
        .fromTo('.d-h1', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5 }, '<0.1')
        .fromTo('.d-p', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, '<0.15')
        .fromTo('.d-btns', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, '<0.1')
        .to('.w-img', { opacity: 0.25, duration: 0.3 }, '<')
        .to({}, { duration: 0.4 })
        // Fotos y vida
        .to('.d-img', { opacity: 1, duration: 0.3 })
        .to('.w-img', { opacity: 0, duration: 0.2 }, '<')
        .to('.d-img', { clipPath: 'inset(0% 0% 0% 0% round 0cqw)', duration: 1, ease: 'power3.inOut' })
        .to('.d-shade', { opacity: 1, duration: 0.6 }, '<0.3')
        .to('.cv__grid', { opacity: 0, duration: 0.5 }, '<')
        .to({}, { duration: 0.4 })
        // Publicada
        .fromTo('.d-badge', { opacity: 0, scale: 0.6, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2)' })
        .to({}, { duration: 0.5 });
      return () => tl.kill();
    });

    // 3 · Para quién: la escala crece
    gsap.from('.tier', { y: (i) => 120 - i * 30, opacity: 0, stagger: 0.12, ease: 'none',
      scrollTrigger: { trigger: '.scale', start: 'top 95%', end: 'top 45%', scrub: true } });
    gsap.from('.tier__ic rect', { scaleY: 0, transformOrigin: '50% 100%', stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: '.scale', start: 'top 85%', end: 'top 35%', scrub: true } });

    // 4 · Trabajos: galería horizontal (escritorio) o vertical (móvil)
    const lumImg = document.getElementById('lumImg');
    ScrollTrigger.create({ trigger: '#trabajos', start: 'top bottom+=800', onEnter: pedirFrames });

    mm.add({ grande: '(min-width: 961px)', peque: '(max-width: 960px)' }, ctx => {
      const { grande } = ctx.conditions;
      const track = document.getElementById('workTrack');
      const caseManzano = track.querySelectorAll('.case')[0];
      const caseLumiere = track.querySelectorAll('.case')[1];
      const alFrame = p => pintar(Math.min(FRAMES - 1, Math.round(p * (FRAMES - 1))));

      if (grande) {
        const distancia = () => track.scrollWidth - window.innerWidth;
        const h = gsap.to(track, {
          x: () => -distancia(), ease: 'none',
          scrollTrigger: { trigger: '.work', start: 'top top', end: () => '+=' + distancia(), pin: '.work__pin', scrub: 0.6, invalidateOnRefresh: true }
        });
        ScrollTrigger.create({ trigger: caseManzano, containerAnimation: h, start: 'left 85%', end: 'right 40%', scrub: true,
          onUpdate: s => alFrame(s.progress) });
        gsap.fromTo(lumImg, { scale: 1.18 }, { scale: 1, ease: 'none',
          scrollTrigger: { trigger: caseLumiere, containerAnimation: h, start: 'left right', end: 'center center', scrub: true } });
        // El portátil se abre al entrar Manzano; el móvil de Lumière gira con el scroll
        gsap.fromTo('.laptop__lid', { rotateX: -82, filter: 'brightness(.35)' }, { rotateX: 0, filter: 'brightness(1)', ease: 'power2.out',
          scrollTrigger: { trigger: '.work', start: 'top 75%', end: 'top top', scrub: true } });
        gsap.fromTo('#lumPhone', { rotateY: -55, rotateZ: 8, xPercent: 60, yPercent: 10, opacity: 0 }, { rotateY: -12, rotateZ: 2, xPercent: 0, yPercent: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: caseLumiere, containerAnimation: h, start: 'left 80%', end: 'center 45%', scrub: true } });
        gsap.from('.panel .case__txt > *', { y: 30, opacity: 0, stagger: 0.06, ease: 'none',
          scrollTrigger: { trigger: caseManzano, containerAnimation: h, start: 'left 90%', end: 'left 40%', scrub: true } });
      } else {
        ScrollTrigger.create({ trigger: caseManzano, start: 'top 80%', end: 'bottom 20%', scrub: true,
          onUpdate: s => alFrame(s.progress) });
        gsap.fromTo(lumImg, { scale: 1.18 }, { scale: 1, ease: 'none',
          scrollTrigger: { trigger: caseLumiere, start: 'top bottom', end: 'center center', scrub: true } });
        gsap.fromTo('.laptop__lid', { rotateX: -82, filter: 'brightness(.35)' }, { rotateX: 0, filter: 'brightness(1)', ease: 'power2.out',
          scrollTrigger: { trigger: caseManzano, start: 'top 90%', end: 'top 35%', scrub: true } });
        gsap.fromTo('#lumPhone', { rotateY: -55, rotateZ: 8, xPercent: 40, opacity: 0 }, { rotateY: -12, rotateZ: 2, xPercent: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: caseLumiere, start: 'top 85%', end: 'top 30%', scrub: true } });
      }
    });

    // 5 · Detalles: títulos palabra a palabra, servicios, proceso y precios
    document.querySelectorAll('.split').forEach(h => {
      if (h.closest('.hero')) return;
      gsap.from(h.querySelectorAll('.wd>span'), { yPercent: 110, duration: 0.9, stagger: 0.06, ease: 'power4.out',
        scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    gsap.from('.svc > div', { y: 50, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.svc', start: 'top 80%' } });
    gsap.fromTo('#stepsFill', { scaleX: 0 }, { scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '#steps', start: 'top 75%', end: 'top 35%', scrub: true } });
    gsap.from('#steps li', { y: 40, opacity: 0, stagger: 0.15, ease: 'none',
      scrollTrigger: { trigger: '#steps', start: 'top 85%', end: 'top 40%', scrub: true } });
    gsap.from('#plans .plan', { y: 80, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '#plans', start: 'top 80%' } });
    gsap.from('.faq__list details', { y: 24, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out',
      scrollTrigger: { trigger: '.faq__list', start: 'top 85%' } });
    gsap.from('.form', { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: '.contact', start: 'top 75%' } });

    // Recalcula cuando cargan fuentes e imágenes
    window.addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  } else {
    // Sin animaciones: muestra la última imagen de la secuencia de Manzano
    pedirFrames();
    if (frames[FRAMES - 1]) frames[FRAMES - 1].onload = () => pintar(FRAMES - 1);
  }
}
