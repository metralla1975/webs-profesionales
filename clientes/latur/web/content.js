{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const img = p => (window.__BLOBS || {})[p] || p;

/* ---------- datos ---------- */
const ico = {
  rapido: '<path d="M24 6a18 18 0 1 0 0 36 18 18 0 0 0 0-36Z"/><path d="M24 14v10l7 5"/>',
  precio: '<rect x="8" y="10" width="32" height="28" rx="2"/><path d="M8 18h32M16 26h8M16 31h14"/>',
  aislar: '<path d="M6 22 24 8l18 14"/><path d="M11 19v21h26V19"/><path d="M17 28h14M17 33h14"/>',
  taller: '<path d="M6 40V20l10 6v-6l10 6v-6l10 6V8h6v32Z"/>',
  diseno: '<path d="M8 40h32M12 40V12h24v28M12 22h24M24 12v28"/>',
  verde: '<path d="M24 42V22"/><path d="M24 26c-9 0-14-6-14-14 9 0 14 5 14 14Zm0-4c0-8 5-13 14-13 0 8-5 13-14 13Z"/>'
};
const ventajas = [
  ['rapido', 'Semanas, no años', 'La casa se fabrica mientras preparas la parcela. El montaje se hace en una jornada.', 'w2'],
  ['precio', 'Precio cerrado', 'Lo que firmas es lo que pagas. Sin certificaciones de obra ni partidas que crecen.', ''],
  ['aislar', 'Aislamiento real', 'Panel sándwich de lana de roca: fresca en verano y cálida en invierno, con menos consumo.', ''],
  ['taller', 'Calidad de taller', 'Se construye bajo techo, con plantillas y controles, sin depender del tiempo ni de improvisar.', ''],
  ['diseno', 'A tu medida', 'Elige acabados, distribución, porche y orientación sobre una base probada.', ''],
  ['verde', 'Menos huella', 'Fabricar en taller genera menos residuos y casi ningún transporte de escombros.', 'w2']
];
const cmp = [
  ['Plazo hasta la entrega', 'Aprox. 12–18 meses', 100, 'Unas semanas', 12],
  ['Desvío de presupuesto', 'Habitual', 80, 'Precio cerrado', 4],
  ['Residuos en la parcela', 'Escombros y contenedores', 90, 'Mínimos', 14],
  ['Retrasos por lluvia', 'Frecuentes', 70, 'Ninguno: se fabrica bajo techo', 4]
];
const pasos = [
  ['Diseño', 'Elegimos juntos el modelo, la distribución y los acabados. Recibes plano y precio cerrado.', 'Reunión de diseño con planos'],
  ['Fabricación en taller', 'Estructura de acero galvanizado, paneles, instalaciones y acabados, en nuestro taller de Córdoba.', 'Taller con módulos en fabricación'],
  ['Transporte', 'Tu casa viaja plegada en camión grúa a cualquier punto de la península y las islas.', 'Camión grúa en carretera'],
  ['Montaje en parcela', 'Se descarga sobre las zapatas y se despliega en una jornada. Solo quedan las conexiones.', 'Montaje en parcela'],
  ['Entrega de llaves', 'Revisamos todo contigo y te damos las llaves. Ya puedes vivir en ella.', 'Familia recibiendo las llaves']
];
const models = [
  {k: 'plegable', n: 'Casa plegable', m2: '36', hab: '2 habitaciones · cocina · baño', p: '19.000 €', iva: 'IVA incluido', star: 1},
  {k: 'porche', n: 'Casa con porche', m2: '48', hab: '2 habitaciones · porche cubierto', p: '23.200 €', iva: ''},
  {k: 'bungalow', n: 'Bungalow compacto', m2: '12,6', hab: 'Estudio · ideal parejas o turismo', p: '13.900 €', iva: 'IVA incluido'},
  {k: 'modulo', n: 'Módulo plegable', m2: '14,4', hab: 'Cocina y baño · 5,8 × 2,48 m', p: '', iva: ''}
];
const quotes = [
  ['Teníamos el terreno de mis padres y ninguna gana de obra. En un mes estábamos durmiendo en nuestra casa.', 'Laura y Javier', 'Primera vivienda · Montilla (Córdoba)'],
  ['Lo que más valoro es que el precio no se movió ni un euro. Lo que firmamos fue lo que pagamos.', 'Antonio R.', 'Casa de campo · Sierra de Cazorla (Jaén)'],
  ['La montaron en un día delante de nosotros. Los niños no se lo creían.', 'Familia Moreno', 'Segunda residencia · Huelva']
];
const spec = [['Estructura', 'Tubo de acero galvanizado'], ['Paredes', 'Panel sándwich de lana de roca, 50 mm'], ['Puerta', 'De seguridad, de acero'],
  ['Electricidad', 'Instalación completa'], ['Medidas módulo abierto', '5,8 × 2,48 × 2,5 m'], ['Montaje del módulo', 'Menos de 30 minutos']];
const obra = [['6 × 2,45 m', 'Módulo grande', 'Oficina de obra, vestuario o comedor.'], ['4 × 2,45 m', 'Módulo mediano', 'Oficina pequeña o almacén.'], ["10'", 'Caseta de vigilancia', 'Con WC, 2,43 × 2,59 m.']];
const provincias = ['Córdoba', 'Sevilla', 'Málaga', 'Granada', 'Jaén', 'Almería', 'Cádiz', 'Huelva', 'A Coruña', 'Álava', 'Albacete', 'Alicante', 'Asturias', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres', 'Cantabria', 'Castellón', 'Ciudad Real', 'Cuenca', 'Girona', 'Guadalajara', 'Guipúzcoa', 'Huesca', 'La Rioja', 'Las Palmas', 'León', 'Lleida', 'Lugo', 'Madrid', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Segovia', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Vizcaya', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla'];

/* ---------- pintar ---------- */
const tape = 'Precio cerrado · Montaje en una jornada · Fabricada en taller · Aislamiento de lana de roca · Envío a toda la península e islas · ';
$('#tape').innerHTML = `<span>${tape.repeat(3)}</span><span>${tape.repeat(3)}</span>`;

$('#bento').innerHTML = ventajas.map(([i, t, d, w], n) => `<article class="vt ${w} rv" style="--d:${n * 60}ms">
  <svg viewBox="0 0 48 48" aria-hidden="true">${ico[i]}</svg><h3>${t}</h3><p>${d}</p></article>`).join('');

$('#cmp').innerHTML = `<div class="cmp__h"><span></span><span>Obra tradicional</span><span>Latur</span></div>` + cmp.map(([k, a, wa, b, wb]) => `<div class="cmp__r rv">
  <span class="cmp__k">${k}</span>
  <div class="cmp__c"><i class="tr" style="--w:${wa}%"></i><b>${a}</b></div>
  <div class="cmp__c"><i class="lt" style="--w:${wb}%"></i><b>${b}</b></div></div>`).join('');

$('#pro').innerHTML = pasos.map(([t, d, ph], i) => `<li class="ps">
  <span class="ps__n">${String(i + 1).padStart(2, '0')}</span>
  <div class="ps__b"><h3>${t}</h3><p>${d}</p></div>
  <div class="ph ps__img"><span>Imagen · ${ph}</span></div></li>`).join('');

$('#models').innerHTML = models.map(m => `<article class="model${m.star ? ' star' : ''} rv">
  <div class="shot"><img src="${img(`assets/modelo-${m.k}.webp`)}" alt="Render del modelo ${m.n}" loading="lazy" width="800" height="560">${m.star ? '<span class="tag">El más pedido</span>' : ''}</div>
  <div class="mb"><div class="mrow"><h3>${m.n}</h3><span class="m2">${m.m2}<small> m²</small></span></div>
  <p>${m.hab}</p>
  <div class="price">${m.p ? `<small>desde</small> ${m.p} <small>${m.iva}</small>` : 'Precio a consultar'}</div>
  <a class="more" href="#contacto" data-model="${m.n}">Pedir precio de este modelo <span aria-hidden="true">→</span></a></div></article>`).join('');

$('#quotes').innerHTML = quotes.map(([q, n, w], i) => `<figure class="q rv q${i}" style="--d:${i * 90}ms">
  <blockquote>«${q}»</blockquote>
  <figcaption><span class="ph av" aria-hidden="true"></span><span><b>${n}</b>${w}</span></figcaption>
  <span class="q__tag">Testimonio de ejemplo</span></figure>`).join('');

$('#spec').innerHTML = spec.map(([a, b]) => `<div class="rv"><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('#obra-list').innerHTML = obra.map(([b, h, t]) => `<div class="rv"><b>${b}</b><h3>${h}</h3><p>${t}</p></div>`).join('');
$('#f-modelo').innerHTML = models.map(m => `<option>${m.n}</option>`).join('') + '<option>Aún no lo sé</option><option>Módulo de obra o alquiler</option>';
$('#f-prov').innerHTML = provincias.map(p => `<option>${p}</option>`).join('');

/* ---------- formulario ---------- */
$$('.more').forEach(a => a.addEventListener('click', () => { $('#f-modelo').value = a.dataset.model; }));
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.get('email') || '');
  const bad = !f.get('nombre') || (f.get('tel') || '').replace(/\D/g, '').length < 9 || !okEmail;
  $('#ferr').hidden = !bad;
  if (bad) return;
  const t = `Hola, soy ${f.get('nombre')} (${f.get('tel')}, ${f.get('email')}). Me interesa: ${f.get('modelo')}. ` +
    `Terreno: ${f.get('terreno')}. Provincia: ${f.get('provincia')}.` + (f.get('msg') ? ` ${f.get('msg')}` : '');
  $('#wa').href = 'https://wa.me/34653870935?text=' + encodeURIComponent(t);
  $('#mail').href = 'mailto:info@latur.es?subject=' + encodeURIComponent('Presupuesto casa modular') + '&body=' + encodeURIComponent(t);
  $('#fok').hidden = false;
  $('#wa').focus();
});

/* ---------- navegación ---------- */
const nav = $('#nav');
const navState = () => nav.classList.toggle('solid', scrollY > $('#inicio').offsetHeight - innerHeight * 1.05);

/* ---------- apariciones ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
$$('.rv, .cmp__r, .ps').forEach(el => reduce ? el.classList.add('in') : io.observe(el));

/* contadores */
const fmt = n => n.toLocaleString('es-ES');
const countIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; countIO.unobserve(e.target);
  e.target.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = reduce ? 1 : 1400;
    const tick = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - (1 - k) ** 3)); el.textContent = fmt(v) + suf; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}), {threshold: .4});
countIO.observe($('#figs'));

/* ---------- parallax y línea del proceso ---------- */
const par = $$('[data-speed]'), pro = $('#proceso'), meter = $('#proMeter'), steps = $$('.ps');
let ticking = false;
const onScroll = () => {
  ticking = false; navState();
  const vh = innerHeight;
  const wide = innerWidth > 820;
  if (!reduce) par.forEach(el => {
    if (!wide) { el.style.setProperty('--py', '0px'); return; }
    const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
    el.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * -+el.dataset.speed).toFixed(1) + 'px');
  });
  const r = pro.getBoundingClientRect(), k = Math.min(1, Math.max(0, (vh * .55 - r.top) / r.height));
  meter.style.transform = `scaleY(${k})`;
  steps.forEach(s => { const b = s.getBoundingClientRect(); s.classList.toggle('on', b.top < vh * .6); });
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});
addEventListener('resize', onScroll);
onScroll();

/* ---------- microinteracciones ---------- */
if (fine && !reduce) {
  $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 10 + 'px'); b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 8 + 'px'); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });
  $$('.model, .vt').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
      c.style.setProperty('--gx', (x + .5) * 100 + '%'); c.style.setProperty('--gy', (y + .5) * 100 + '%'); });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}
}
