{
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- contenido de las secciones ---------- */
const models = [
  {n: 'Casa plegable', d: '36 m² · 6 × 6 m · 2 habitaciones, cocina y baño', p: '19.000 €', iva: 'IVA incluido', w: 6, porch: 0, win: 2, star: 1},
  {n: 'Casa con porche', d: '48 m² · 2 habitaciones, cocina, baño y porche cubierto', p: '23.200 €', iva: '', w: 6, porch: 2, win: 2},
  {n: 'Bungalow compacto', d: '12,6 m² · para parejas, aseo o recepción de camping', p: '13.900 €', iva: 'IVA incluido', w: 3.6, porch: 0, win: 1},
  {n: 'Módulo plegable', d: '5,8 × 2,48 m · con cocina y baño, se monta en menos de 30 minutos', p: 'Consultar', iva: '', w: 5.8, porch: 0, win: 2}
];
const S = 26; // px por metro en los alzados
const elev = m => {
  const W = 8.4 * S, H = 3.6 * S, g = H - 8, h = 2.5 * S, x0 = 8, w = m.w * S, pw = m.porch * S;
  let s = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  s += `<rect class="el-wall" x="${x0}" y="${g - h}" width="${w}" height="${h}"/>`;
  s += `<rect class="el-roof" x="${x0 - 4}" y="${g - h - 7}" width="${w + pw + 8}" height="8"/>`;
  if (pw) s += `<rect class="el-post" x="${x0 + w + pw - 6}" y="${g - h}" width="5" height="${h}"/>`;
  s += `<rect class="el-door" x="${x0 + w * .62}" y="${g - 2 * S}" width="${.9 * S}" height="${2 * S}"/>`;
  for (let i = 0; i < m.win; i++) s += `<rect class="el-win" x="${x0 + w * (m.win > 1 ? .1 + i * .78 * (1 / m.win) : .14)}" y="${g - 1.95 * S}" width="${.95 * S}" height="${.9 * S}"/>`;
  s += `<line class="el-gnd" x1="0" y1="${g}" x2="${W}" y2="${g}"/></svg>`;
  return s;
};
$('#models').innerHTML = models.map(m => `<article class="model${m.star ? ' star' : ''}">
  ${m.star ? '<span class="tag">La más pedida</span>' : ''}${elev(m)}
  <h3>${m.n}</h3><p>${m.d}</p>
  <div class="price">${m.p === 'Consultar' ? m.p : 'desde ' + m.p} <small>${m.iva}</small></div></article>`).join('');

$('#steps').innerHTML = [
  ['Paso 1', 'Eliges modelo', 'Nos dices el uso y dónde está el terreno, y te damos precio cerrado con el transporte.'],
  ['Paso 2', 'La fabricamos en Córdoba', 'Estructura de acero galvanizado, paneles sándwich e instalación eléctrica hecha en fábrica.'],
  ['Paso 3', 'La llevamos plegada', 'En camión, a cualquier punto de la península y de las islas.'],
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

/* ---------- escena 3D ---------- */
const hero = $('#inicio'), cv = $('#scene');
const stepsEl = [...document.querySelectorAll('.step')];
const stepAt = [0, .14, .35, .64, .9];
let gl = null;
try { gl = typeof THREE !== 'undefined' && cv.getContext('webgl') ? 1 : null; } catch (e) { gl = null; }

if (!gl) hero.classList.add('static');
else {
const T = THREE;
const r = new T.WebGLRenderer({canvas: cv, antialias: true});
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
r.outputEncoding = T.sRGBEncoding;

const scene = new T.Scene();
const sky = document.createElement('canvas'); sky.width = 4; sky.height = 512;
{ const c = sky.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#5f9bd0'); g.addColorStop(.55, '#a9cbe6'); g.addColorStop(1, '#f4dfb8');
  c.fillStyle = g; c.fillRect(0, 0, 4, 512); }
const skyTex = new T.CanvasTexture(sky); skyTex.encoding = T.sRGBEncoding;
scene.background = skyTex;
scene.fog = new T.Fog(0xe9d6b2, 45, 140);

const cam = new T.PerspectiveCamera(38, 1, .1, 400);
scene.add(new T.HemisphereLight(0xcfe0ee, 0x8a6a3a, .5));
const sun = new T.DirectionalLight(0xfff1d6, .85);
sun.position.set(14, 22, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70});
sun.shadow.bias = -.0005;
scene.add(sun);

const mat = c => new T.MeshLambertMaterial({color: c});
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent = scene) => {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
};

/* terreno */
const ground = new T.Mesh(new T.PlaneGeometry(500, 500), mat(0xa98448));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const track = new T.Mesh(new T.PlaneGeometry(200, 4.2), mat(0xc4ab7c));
track.rotation.x = -Math.PI / 2; track.position.set(0, .01, 4.6); track.receiveShadow = true; scene.add(track);
const pad = new T.Mesh(new T.PlaneGeometry(9, 9), mat(0x9c958a));
pad.rotation.x = -Math.PI / 2; pad.position.y = .015; pad.receiveShadow = true; scene.add(pad);
[[-60, -90, 40, 0xb58d52], [30, -110, 55, 0xc7a874], [110, -80, 45, 0xb99258], [-130, -60, 50, 0xcfb588]].forEach(([x, z, s, c]) => {
  const h = new T.Mesh(new T.SphereGeometry(s, 24, 12), mat(c)); h.scale.y = .22; h.position.set(x, 0, z); scene.add(h);
});
/* olivos */
const trunkG = new T.CylinderGeometry(.12, .2, 1.2, 6), crownG = new T.IcosahedronGeometry(1, 1);
const trunkM = mat(0x6b5a45), crownM = mat(0x5f6f36);
for (let i = -7; i <= 7; i++) for (let j = -5; j <= 3; j++) {
  const x = i * 7 + (j % 2) * 3.5, z = j * 7 - 4;
  if (Math.abs(z - 4.6) < 4 || (Math.abs(x) < 9 && z > -12)) continue;
  const t = new T.Mesh(trunkG, trunkM); t.position.set(x, .6, z); t.castShadow = true; scene.add(t);
  const c = new T.Mesh(crownG, crownM); c.position.set(x, 1.7, z); c.scale.set(1.5, 1, 1.5);
  c.rotation.y = i * j; c.castShadow = true; scene.add(c);
}

/* casa plegable (local: ancho en x, largo en z) */
const white = mat(0xeef0ef), frame = mat(0x2b3035), wood = mat(0xc49a68), glass = mat(0x3b5466);
const roofM = new T.MeshLambertMaterial({color: 0x30353a, transparent: true});
const house = new T.Group(); scene.add(house);
house.rotation.y = Math.PI / 2;
const L = 6, CW = 2.2, WW = 1.9, HT = 2.5, FT = .12;
box(CW, FT, L, wood, 0, FT / 2, 0, house);
const coreRoof = box(CW, .14, L + .2, roofM, 0, HT + .07, 0, house);
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(.1, HT, .1, frame, a * (CW / 2 - .05), HT / 2, b * (L / 2 - .05), house));
[-1, 1].forEach(b => box(CW, HT - FT, .06, white, 0, FT + (HT - FT) / 2, b * (L / 2 - .03), house));

const wings = [-1, 1].map(s => {
  const fp = new T.Group(); fp.position.set(s * CW / 2, 0, 0); house.add(fp);
  box(WW, FT, L, wood, s * WW / 2, FT / 2, 0, fp);
  const wp = new T.Group(); wp.position.set(s * WW, FT, 0); fp.add(wp);
  box(.08, HT - FT, L, white, -s * .04, (HT - FT) / 2, 0, wp);
  const ops = [];
  const hole = (z, y, w, h, m) => ops.push(box(.1, h, w, m, -s * .03, y, z, wp));
  hole(-1.8, 1.45, 1.2, 1, glass);
  if (s > 0) hole(1.2, 1.0, .95, 2, frame); else hole(1.2, 1.45, 1.2, 1, glass);
  const rp = new T.Group(); rp.position.set(s * (CW / 2 + .07), HT + .07, 0); house.add(rp);
  box(WW + .1, .14, L + .2, roofM, s * (WW + .1) / 2, 0, 0, rp);
  const ends = [-1, 1].map(b => { const e = box(WW, HT - FT, .06, white, s * (CW / 2 + WW / 2), FT + (HT - FT) / 2, b * (L / 2 - .03), house); return e; });
  return {s, fp, wp, rp, ops, ends};
});

/* interior */
const inner = new T.Group(); house.add(inner);
const pmat = mat(0xf7f7f4);
box(6, 2.3, .08, pmat, 0, 1.27, -.6, inner);
box(.08, 2.3, 2.4, pmat, 0, 1.27, -1.8, inner);
box(.08, 2.3, 2, pmat, 1.4, 1.27, 2, inner);
box(1.6, 2.3, .08, pmat, 2.2, 1.27, 1, inner);
const bed = (x) => { box(1.4, .4, 1.9, mat(0xf2f2ee), x, .32, -2, inner); box(1.4, .06, 1.3, mat(0xe0733f), x, .55, -1.7, inner); box(1.1, .14, .35, white, x, .6, -2.7, inner); };
bed(-1.6); bed(1.6);
box(.6, .9, 2.6, mat(0xd9d4ca), -2.65, .57, 1.5, inner);
box(.6, 1.9, .65, mat(0xbfc4c6), -2.65, 1.07, -.1, inner);
box(.9, .05, .9, wood, -.5, .85, 1.4, inner);
box(1.8, .5, .75, mat(0x56708a), .2, .37, 2.5, inner);
box(.8, .06, .8, mat(0xdfe6ea), 2.5, .15, 2.5, inner);
box(.4, .45, .55, white, 1.8, .35, 2.6, inner);
box(.55, .2, .4, white, 2.6, .85, 1.3, inner);
inner.children.forEach(c => { c.userData.y = c.position.y; });
const anchors = {h1: [-1.6, 1, -2], h2: [1.6, 1, -2], sa: [.2, 1, 2.2], co: [-2.4, 1.3, 1.3], ba: [2.2, 1, 2.2]};
const labels = [...document.querySelectorAll('#labels span')];

/* camión */
const truck = new T.Group(); scene.add(truck);
box(2.3, 2.5, 2.4, mat(0xf4f4f2), 5.3, 1.75, 0, truck);
box(.06, 1, 2.1, glass, 6.46, 2.35, 0, truck);
box(7.6, .35, 2.4, frame, -.6, .8, 0, truck);
box(7.6, .12, 2.4, mat(0x6d757b), -.6, 1.03, 0, truck);
const wheelG = new T.CylinderGeometry(.5, .5, .4, 18);
[5.2, -1.4, -2.7].forEach(x => [-1.05, 1.05].forEach(z => { const w = new T.Mesh(wheelG, frame); w.rotation.x = Math.PI / 2; w.position.set(x, .5, z); w.castShadow = true; truck.add(w); }));
truck.position.z = 4.6;

/* gancho de grúa */
const hook = new T.Group(); scene.add(hook);
box(.05, 40, .05, frame, 0, 20, 0, hook);
box(.5, .3, .5, mat(0xf2b01b), 0, 0, 0, hook);
const slings = [[-2.6, -.9], [-2.6, .9], [2.6, -.9], [2.6, .9]].map(([x, z]) => {
  const l = new T.Mesh(new T.CylinderGeometry(.02, .02, 1, 4), frame); scene.add(l); return {l, x, z};
});

/* cámara por fotogramas clave */
const K = [
  [0, [-15, 6, 21], [-6, 1.8, 3]],
  [.14, [9, 5, 18], [0, 2, 2]],
  [.34, [12, 7, 13], [0, 1.6, 0]],
  [.6, [-12, 6.5, 11], [0, 1.2, 0]],
  [.74, [-3, 15, 6], [0, .4, 0]],
  [.88, [4, 14, -5], [0, .4, 0]],
  [1, [13, 4.6, 11], [0, 1.4, 0]]
];
const v = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const camAt = p => {
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const t = ease(seg(p, K[i][0], K[i + 1][0]));
  return [v(K[i][1], K[i + 1][1], t), v(K[i][2], K[i + 1][2], t)];
};

const tmp = new T.Vector3();
const pose = p => {
  /* camión: llega, espera, se va */
  const tx = p < .12 ? -48 + 48 * ease(seg(p, 0, .12)) : 50 * ease(seg(p, .22, .34));
  truck.position.x = tx;
  /* módulo: sobre el camión, se eleva, baja */
  const lift = ease(seg(p, .15, .21)), down = ease(seg(p, .27, .34));
  const onTruck = p < .15;
  house.position.set(onTruck ? tx - .6 : 0, onTruck ? 1.09 : 1.09 + 2.4 * lift - 3.49 * down, onTruck ? 4.6 : 4.6 - 4.6 * ease(seg(p, .21, .27)));
  /* gancho */
  const hv = p > .12 && p < .37;
  hook.visible = hv;
  const top = house.position.y + HT + 2.2;
  hook.position.set(house.position.x, top + (p < .15 ? 6 * (1 - ease(seg(p, .12, .15))) : 0) + (p > .34 ? 8 * ease(seg(p, .34, .37)) : 0), house.position.z);
  slings.forEach(o => {
    o.l.visible = hv && p > .145 && p < .345;
    house.updateMatrixWorld();
    const a = house.localToWorld(new T.Vector3(o.z, HT + .14, o.x));
    const b = hook.position;
    o.l.position.copy(a).add(b).multiplyScalar(.5);
    o.l.scale.y = a.distanceTo(b);
    o.l.lookAt(b); o.l.rotateX(Math.PI / 2);
  });
  /* despliegue */
  const roofT = ease(seg(p, .36, .44)), floorT = ease(seg(p, .44, .52)), wallT = ease(seg(p, .52, .58)), endT = ease(seg(p, .57, .62));
  wings.forEach(w => {
    w.rp.rotation.z = -w.s * Math.PI / 2 * (1 - roofT);
    w.fp.rotation.z = w.s * Math.PI / 2 * (1 - floorT);
    w.wp.rotation.z = w.s * Math.PI / 2 * (1 - wallT);
    w.ops.forEach(o => o.scale.setScalar(Math.max(.001, endT)));
    w.ends.forEach(e => { e.scale.y = Math.max(.001, endT); e.position.y = FT + (HT - FT) / 2 * endT; });
  });
  /* corte del techo para ver el interior */
  const cut = ease(seg(p, .64, .71)) * (1 - ease(seg(p, .87, .94)));
  coreRoof.position.y = HT + .07 + 5 * cut;
  wings.forEach(w => { w.rp.position.y = HT + .07 + 5 * cut; });
  roofM.opacity = 1 - cut;
  coreRoof.visible = cut < .99; wings.forEach(w => { w.rp.visible = cut < .99; });
  const fur = ease(seg(p, .6, .7));
  inner.visible = fur > .001;
  inner.children.forEach(c => { c.position.y = c.userData.y + (1 - fur) * 3; });
  /* cámara */
  const [cp, ct] = camAt(p);
  const asp = cv.clientWidth / Math.max(1, cv.clientHeight);
  const k = 1 + Math.max(0, 1.3 - asp) * .75;
  cam.position.set(ct[0] + (cp[0] - ct[0]) * k, ct[1] + (cp[1] - ct[1]) * k, ct[2] + (cp[2] - ct[2]) * k);
  cam.lookAt(ct[0], ct[1], ct[2]);
  cam.updateMatrixWorld();
  /* etiquetas */
  const lo = seg(p, .7, .74) * (1 - seg(p, .84, .87));
  labels.forEach(el => {
    const a = anchors[el.dataset.k];
    tmp.set(a[0], a[1], a[2]); house.localToWorld(tmp); tmp.project(cam);
    el.style.opacity = lo;
    el.style.transform = `translate(${(tmp.x * .5 + .5) * cv.clientWidth}px,${(-tmp.y * .5 + .5) * cv.clientHeight}px) translate(-50%,-50%)`;
  });
};

const size = () => {
  const w = cv.clientWidth, h = cv.clientHeight;
  r.setSize(w, h, false); cam.aspect = w / h;
  if (w / h > 1.1) cam.setViewOffset(w, h, -w * .16, 0, w, h); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
};
let cur = reduce ? 1 : 0, goal = cur, raf = 0, lastStep = -1;
const progress = () => {
  if (hero.classList.contains('static')) return 1;
  const b = hero.getBoundingClientRect();
  return clamp(-b.top / Math.max(1, b.height - innerHeight));
};
const draw = () => {
  raf = 0;
  cur += (goal - cur) * (reduce ? 1 : .14);
  if (Math.abs(goal - cur) < .0005) cur = goal;
  pose(cur);
  r.render(scene, cam);
  $('#bar').style.width = (cur * 100).toFixed(2) + '%';
  $('#cue').style.opacity = cur > .02 ? 0 : 1;
  let si = 0; stepAt.forEach((a, i) => { if (cur >= a) si = i; });
  if (si !== lastStep) { stepsEl.forEach((e, i) => e.classList.toggle('on', i === si)); lastStep = si; }
  if (cur !== goal) raf = requestAnimationFrame(draw);
};
const kick = () => { goal = progress(); if (!raf) raf = requestAnimationFrame(draw); };
if (reduce) hero.classList.add('static');
addEventListener('scroll', kick, {passive: true});
const ro = new ResizeObserver(() => { size(); kick(); if (!raf) raf = requestAnimationFrame(draw); });
ro.observe(cv);
size(); goal = progress(); cur = goal; draw();
window.__pose = p => { goal = cur = p; draw(); };
}
}
