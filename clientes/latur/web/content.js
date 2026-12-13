{
const $ = s => document.querySelector(s);

const models = [
  {k: 'plegable', n: 'Casa plegable', d: '36 m² · 6 × 6 m · 2 habitaciones, cocina y baño', p: '19.000 €', iva: 'IVA incluido', star: 1},
  {k: 'porche', n: 'Casa con porche', d: '48 m² · 2 habitaciones, cocina, baño y porche cubierto', p: '23.200 €', iva: ''},
  {k: 'bungalow', n: 'Bungalow compacto', d: '12,6 m² · para parejas, aseo o recepción de camping', p: '13.900 €', iva: 'IVA incluido'},
  {k: 'modulo', n: 'Módulo plegable', d: '5,8 × 2,48 m · con cocina y baño, se monta en menos de 30 minutos', p: 'Consultar', iva: ''}
];
$('#models').innerHTML = models.map(m => `<article class="model${m.star ? ' star' : ''}">
  <div class="shot"><img src="${(window.__BLOBS || {})[`assets/modelo-${m.k}.webp`] || `assets/modelo-${m.k}.webp`}" alt="Render de ${m.n}" loading="lazy" width="800" height="560">${m.star ? '<span class="tag">La más pedida</span>' : ''}</div>
  <div class="mb"><h3>${m.n}</h3><p>${m.d}</p>
  <div class="price">${m.p === 'Consultar' ? m.p : 'desde ' + m.p} <small>${m.iva}</small></div></div></article>`).join('');

$('#steps').innerHTML = [
  ['Paso 1', 'Eliges modelo', 'Nos dices el uso y dónde está el terreno, y te damos precio cerrado con el transporte.'],
  ['Paso 2', 'La fabricamos en Córdoba', 'Estructura de acero galvanizado, paneles sándwich e instalación eléctrica hecha en fábrica.'],
  ['Paso 3', 'La llevamos plegada', 'En camión grúa, a cualquier punto de la península y de las islas.'],
  ['Paso 4', 'Montaje en una jornada', 'Se descarga, se despliega y queda lista tras las conexiones.']
].map(([i, b, t]) => `<li><i>${i}</i><b>${b}</b><span>${t}</span></li>`).join('');

$('#spec').innerHTML = [
  ['Estructura', 'Tubo de acero galvanizado'],
  ['Paredes', 'Panel sándwich de lana de roca, 50 mm'],
  ['Puerta', 'De seguridad, de acero'],
  ['Ventanas', '2'],
  ['Electricidad', 'Instalación completa'],
  ['Medidas abierto', '5,8 × 2,48 × 2,5 m'],
  ['Montaje', 'Menos de 30 minutos']
].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

$('#uses').innerHTML = [
  ['Finca y campo', 'Vivienda o refugio en terreno rústico.'],
  ['Turismo rural', 'Bungalows para campings y alojamientos.'],
  ['Jardín', 'Estudio, cuarto de invitados o almacén.'],
  ['Obra', 'Oficina, vestuario o caseta con baño.']
].map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('');

$('#obra-list').innerHTML = [
  ['6 × 2,45 m', 'Módulo grande', 'Oficina de obra, vestuario o comedor.'],
  ['4 × 2,45 m', 'Módulo mediano', 'Oficina pequeña o almacén.'],
  ["10'", 'Caseta de vigilancia', 'Con WC, 2,43 × 2,59 m.']
].map(([b, h, t]) => `<div><b>${b}</b><h3>${h}</h3><p>${t}</p></div>`).join('');

$('#f-modelo').innerHTML = models.map(m => `<option>${m.n}</option>`).join('') + '<option>Módulo de obra</option><option>Alquiler</option>';
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const t = `Hola, soy ${f.get('nombre')}. Me interesa: ${f.get('modelo')}.` + (f.get('lugar') ? ` Terreno en ${f.get('lugar')}.` : '') + (f.get('msg') ? ` ${f.get('msg')}` : '');
  const a = $('#wa');
  a.href = 'https://wa.me/34653870935?text=' + encodeURIComponent(t);
  a.hidden = false;
  a.focus();
});

const nav = $('#nav');
const navState = () => nav.classList.toggle('solid', scrollY > $('#inicio').offsetHeight - innerHeight * 1.05);
addEventListener('scroll', navState, {passive: true});
navState();
}
