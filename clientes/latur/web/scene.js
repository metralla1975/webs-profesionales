{
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
const STILL = Q.get('still'); // solo para generar renders de los modelos

const hero = $('#inicio'), cv = $('#scene'), loader = $('#loader');
const stepsEl = [...document.querySelectorAll('.step')];
const stepAt = [0, .1, .4, .63, .9];
const done = () => { loader.classList.add('out'); document.documentElement.classList.add('ready'); };

let ok = false;
try { ok = typeof THREE !== 'undefined' && !!cv.getContext('webgl2') || !!cv.getContext('webgl'); } catch (e) { ok = false; }
if (!ok) { hero.classList.add('static'); done(); }
else {
const T = THREE;
const mobile = Math.min(innerWidth, innerHeight) < 700;
const r = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!STILL});
r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
r.outputEncoding = T.sRGBEncoding;
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = .74;
r.physicallyCorrectLights = true;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;

const scene = new T.Scene();
const cam = new T.PerspectiveCamera(36, 1, .1, 4000);

/* ---------- carga con progreso ---------- */
const mgr = new T.LoadingManager();
if (window.__BLOBS) mgr.setURLModifier(u => window.__BLOBS[u.replace(/^\.\//, '')] || u);
mgr.onProgress = (u, l, t) => { const p = Math.round(l / t * 100); $('#loaderBar').style.width = p + '%'; $('#loaderPct').textContent = p; };
const texL = new T.TextureLoader(mgr), gltfL = new T.GLTFLoader(mgr);
const tex = (n, srgb, rep = 1) => { const t = texL.load(`assets/tex/${n}.jpg`); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; };
const pbr = (n, rep, o = {}) => new T.MeshStandardMaterial(Object.assign({map: tex(n + '_diff', 1, rep), normalMap: tex(n + '_nor', 0, rep), roughnessMap: tex(n + '_rough', 0, rep)}, o));

/* cielo y suelo fotográficos */
/* los datos binarios (cielo HDR y modelos GLB) van empaquetados en assets/data/*.js */
const dataCache = {};
const loadData = key => dataCache[key] || (dataCache[key] = new Promise((res, rej) => {
  const dec = () => { const b = atob(window.__D[key]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); delete window.__D[key]; res(u.buffer); };
  if (window.__D && window.__D[key]) return setTimeout(dec);
  const s = document.createElement('script'); s.src = `assets/data/${key}.js`; s.onload = dec; s.onerror = () => rej(key); document.head.appendChild(s);
}));
mgr.itemStart('campo');
loadData('campo').then(buf => {
  const d = new T.RGBELoader().setDataType(T.HalfFloatType).parse(buf);
  const t = new T.DataTexture(d.data, d.width, d.height, T.RGBAFormat, d.type);
  Object.assign(t, {encoding: T.LinearEncoding, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, flipY: true, mapping: T.EquirectangularReflectionMapping});
  t.needsUpdate = true;
  scene.environment = t;
  const env = new T.GroundProjectedEnv(t);
  env.scale.setScalar(1500); env.height = 7; env.radius = 260;
  scene.add(env);
  mgr.itemEnd('campo');
});

/* sol en la misma dirección que en la foto del cielo */
const sunDir = new T.Vector3(.639, .613, .465).normalize();
const sun = new T.DirectionalLight(0xfff1de, 2.7);
sun.position.copy(sunDir).multiplyScalar(40);
sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 2048 : 4096, mobile ? 2048 : 4096);
Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 5, far: 90});
sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
scene.add(sun, sun.target);

/* ---------- utilidades de geometría ---------- */
const uvBox = (g, w, h, d) => {
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
  return g;
};
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent = scene, cast = true) => {
  const o = new T.Mesh(uvBox(new T.BoxGeometry(w, h, d), w, h, d), m);
  o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
};
const cyl = (rt, rb, h, m, seg = 24) => { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); o.castShadow = o.receiveShadow = true; return o; };

/* panel sándwich nervado (mapa de normales generado) */
const ribTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 4;
  const g = c.getContext('2d'), d = g.createImageData(128, 4);
  for (let x = 0; x < 128; x++) {
    const ph = x / 128, s = ph < .14 ? Math.sin(ph / .14 * Math.PI * 2) * .85 : 0;
    const n = [-s, 0, 1], l = Math.hypot(...n);
    for (let y = 0; y < 4; y++) { const i = (y * 128 + x) * 4; d.data[i] = (n[0] / l * .5 + .5) * 255; d.data[i + 1] = 128; d.data[i + 2] = (n[2] / l * .5 + .5) * 255; d.data[i + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / .5, 1); return t;
})();
const fadeTex = (radial) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = radial ? g.createRadialGradient(128, 128, 60, 128, 128, 128) : g.createLinearGradient(0, 0, 0, 256);
  if (radial) { gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); } else { gr.addColorStop(0, '#000'); gr.addColorStop(.3, '#fff'); gr.addColorStop(.7, '#fff'); gr.addColorStop(1, '#000'); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c);
};

/* ---------- materiales ---------- */
const M = {
  panel: new T.MeshStandardMaterial({color: 0xf3f3ef, roughness: .42, metalness: .12, normalMap: ribTex, normalScale: new T.Vector2(.9, .9)}),
  galv: new T.MeshStandardMaterial({color: 0xaeb4b9, metalness: .7, roughness: .34, roughnessMap: tex('metal_plate_rough', 0, .5)}),
  anth: new T.MeshStandardMaterial({color: 0x2a2e33, metalness: .55, roughness: .38}),
  roof: new T.MeshStandardMaterial({color: 0xc9ced2, metalness: .35, roughness: .5, normalMap: tex('corrugated_iron_02_nor', 0, .5), roughnessMap: tex('corrugated_iron_02_rough', 0, .5), transparent: true}),
  floor: pbr('laminate_floor_02', .5),
  glass: new T.MeshPhysicalMaterial({color: 0x1c2a33, metalness: .2, roughness: .03, clearcoat: 1, envMapIntensity: 1.6}),
  inner: new T.MeshStandardMaterial({color: 0xf6f5f1, roughness: .85}),
  lacq: new T.MeshStandardMaterial({color: 0xf2f1ec, roughness: .22, metalness: .05}),
  worktop: new T.MeshStandardMaterial({color: 0x8a6a4a, roughness: .5}),
  steel: new T.MeshStandardMaterial({color: 0xc9ccd0, metalness: .95, roughness: .22}),
  linen: new T.MeshStandardMaterial({color: 0xece6da, roughness: .95, normalMap: tex('fabric_pattern_07_nor', 0, 3)}),
  throw: new T.MeshStandardMaterial({color: 0xb8643f, roughness: .95, normalMap: tex('fabric_pattern_07_nor', 0, 3)}),
  rug: new T.MeshStandardMaterial({color: 0xcfc3ad, roughness: 1, normalMap: tex('fabric_pattern_07_nor', 0, 2)}),
  ceramic: new T.MeshStandardMaterial({color: 0xffffff, roughness: .15}),
  concrete: new T.MeshStandardMaterial({color: 0x6a655e, roughness: .9, normalMap: tex('gravel_nor', 0, .5), normalScale: new T.Vector2(.3, .3)}),
  paint: new T.MeshPhysicalMaterial({color: 0xf3f3f1, metalness: .2, roughness: .32, clearcoat: 1, clearcoatRoughness: .06}),
  orange: new T.MeshPhysicalMaterial({color: 0xe5501c, metalness: .25, roughness: .35, clearcoat: .8}),
  rubber: new T.MeshStandardMaterial({color: 0x181818, roughness: .92}),
  black: new T.MeshStandardMaterial({color: 0x101214, roughness: .5, metalness: .3}),
  light: new T.MeshStandardMaterial({color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.2}),
  cable: new T.MeshStandardMaterial({color: 0x222222, roughness: .6, metalness: .6})
};
const roofMats = [M.roof];

/* ---------- terreno ---------- */
const catcher = new T.Mesh(new T.PlaneGeometry(160, 160), new T.ShadowMaterial({opacity: .55}));
catcher.rotation.x = -Math.PI / 2; catcher.position.y = .003; catcher.receiveShadow = true; scene.add(catcher);
const vAlpha = (g, fn) => { const pos = g.attributes.position, c = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) { c.set([1, 1, 1, fn(pos.getX(i), pos.getY(i))], i * 4); }
  g.setAttribute('color', new T.BufferAttribute(c, 4)); return g; };
const scaleUV = (g, sx, sy) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return g; };
const gravel = pbr('gravel', .35, {transparent: true, vertexColors: true, color: 0xd8d0c2, depthWrite: false});
const pad = new T.Mesh(scaleUV(vAlpha(new T.RingGeometry(.01, 7.6, 72, 10), (x, y) => 1 - seg(Math.hypot(x, y), 4.6, 7.6)), 15.2, 15.2), gravel);
pad.rotation.x = -Math.PI / 2; pad.position.y = .01; pad.receiveShadow = true; scene.add(pad);
const dirt = pbr('dry_ground_01', .22, {transparent: true, vertexColors: true, color: 0xe6d6bb, depthWrite: false});
const track = new T.Mesh(scaleUV(vAlpha(new T.PlaneGeometry(200, 4.6, 1, 10), (x, y) => 1 - seg(Math.abs(y), 1.2, 2.3)), 200, 4.6), dirt);
track.rotation.x = -Math.PI / 2; track.position.set(0, .008, -4.8); track.receiveShadow = true; scene.add(track);
const near = pbr('dry_ground_01', .3, {transparent: true, vertexColors: true, color: 0xbf9f7c, depthWrite: false});
const nearG = new T.Mesh(scaleUV(vAlpha(new T.RingGeometry(.01, 46, 96, 16), (x, y) => 1 - seg(Math.hypot(x, y), 20, 46)), 92, 92), near);
nearG.rotation.x = -Math.PI / 2; nearG.position.y = .004; nearG.receiveShadow = true; nearG.renderOrder = -1; scene.add(nearG);
/* zapatas de hormigón */
const footings = new T.Group(); scene.add(footings);
[-2.7, 0, 2.7].forEach(x => [-2.7, 0, 2.7].forEach(z => box(.45, .26, .45, M.concrete, x, .12, z, footings)));

/* ---------- olivar (olivos renderizados como impostores) ---------- */
const trees = [];
const oliveMats = [0, 1, 2].map(i => new T.MeshBasicMaterial({color: 0xbdbdb6, map: (() => { const t = texL.load(`assets/olivo_${i}.webp`); t.encoding = T.sRGBEncoding; return t; })(), alphaTest: .45, side: T.DoubleSide}));
const shadowMats = oliveMats.map(m => { const s = m.clone(); s.colorWrite = false; s.depthWrite = false; return s; });
const treeGeo = new T.PlaneGeometry(1, .9); treeGeo.translate(0, .45, 0);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
  const x = i * 7.5 + (rnd() - .5) * 1.4, z = j * 7.5 + 3.2 + (rnd() - .5) * 1.4;
  const d = Math.hypot(x, z);
  if (d < 11 || d > 52 || Math.abs(z + 4.8) < 5) continue;
  const v = Math.floor(rnd() * 3), s = 4.6 + rnd() * 1.6;
  const bb = new T.Mesh(treeGeo, oliveMats[v]); bb.scale.setScalar(s); bb.position.set(x, 0, z); bb.receiveShadow = false; scene.add(bb);
  const sh = new T.Mesh(treeGeo, shadowMats[v]); sh.scale.setScalar(s); sh.position.set(x, 0, z); sh.castShadow = true;
  sh.rotation.y = Math.atan2(sunDir.x, sunDir.z); scene.add(sh);
  trees.push(bb);
}

/* ---------- modelos 3D ---------- */
/* fuerza a GLTFLoader a usar <img> (permitido por la política del visor) en vez de fetch */
const gltfParse = (buf, cb) => { const cib = window.createImageBitmap; window.createImageBitmap = undefined; try { gltfL.parse(buf, '', cb); } finally { window.createImageBitmap = cib; } };
let glbN = 0;
const glb = (n, fn) => { const id = n + '#' + glbN++; mgr.itemStart(id); loadData(n).then(buf => gltfParse(buf, g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); fn(g.scene); mgr.itemEnd(id); })); };
const fit = (o, size, axis = 'x') => { const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()); o.scale.multiplyScalar(size / s[axis]); return o; };
const place = (o, x, y, z, ry = 0, parent = scene) => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); const b = new T.Box3().setFromObject(o); o.position.y += y - b.min.y; return o; };

/* ---------- la casa plegable ---------- */
const HT = 2.5, FT = .14;
const buildHouse = ({L = 6, CW = 2.2, WW = 1.9, porch = 0, interior = true, extras = true} = {}) => {
  const H = new T.Group();
  const roofParts = [];
  /* núcleo */
  box(CW, FT, L, M.galv, 0, FT / 2, 0, H);
  box(CW - .04, .012, L - .04, M.floor, 0, FT + .006, 0, H, false);
  const coreRoof = new T.Group(); H.add(coreRoof);
  box(CW, .12, L + .24, M.roof, 0, HT + .06, 0, coreRoof);
  roofParts.push(coreRoof);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(.12, HT, .12, M.galv, a * (CW / 2 - .06), HT / 2, b * (L / 2 - .06), H));
  [-1, 1].forEach(b => box(CW - .24, HT - FT, .07, M.panel, 0, FT + (HT - FT) / 2, b * (L / 2 - .035), H));
  const opening = (parent, s, z, y, w, h, door) => {
    const g = new T.Group(); g.position.set(-s * .04, y, z); parent.add(g);
    box(.1, h + .08, w + .08, M.anth, 0, 0, 0, g);
    if (door) { box(.12, h, w, M.anth, 0, 0, 0, g); box(.16, .04, .14, M.steel, 0, -.05, w / 2 - .12, g); box(.14, .5, .04, M.steel, 0, -.05, w / 2 - .1, g); }
    else { box(.12, h, w, M.glass, 0, 0, 0, g); box(.13, .04, w, M.anth, 0, 0, 0, g); box(.24, .04, w + .12, M.anth, 0, -h / 2 - .05, 0, g); }
    return g;
  };
  const wings = [];
  if (WW > 0) [-1, 1].forEach(s => {
    const fp = new T.Group(); fp.position.set(s * CW / 2, 0, 0); H.add(fp);
    box(WW, FT, L, M.galv, s * WW / 2, FT / 2, 0, fp);
    box(WW - .04, .012, L - .04, M.floor, s * WW / 2, FT + .006, 0, fp, false);
    const wp = new T.Group(); wp.position.set(s * WW, FT, 0); fp.add(wp);
    box(.08, HT - FT, L, M.panel, -s * .04, (HT - FT) / 2, 0, wp);
    box(.1, .12, L, M.galv, -s * .04, .06, 0, wp);
    const ops = [];
    if (L >= 5) {
      ops.push(opening(wp, s, -L / 2 + 1.2, 1.4, 1.2, 1.0));
      ops.push(s < 0 ? opening(wp, s, 1.2, 1.03, .95, 2.05, true) : opening(wp, s, 1.2, 1.4, 1.2, 1.0));
    } else ops.push(s < 0 ? opening(wp, s, .4, 1.03, .9, 2.05, true) : opening(wp, s, 0, 1.4, 1.1, 1.0));
    const rp = new T.Group(); rp.position.set(s * (CW / 2 + .02), HT + .06, 0); H.add(rp);
    box(WW + .12, .12, L + .24, M.roof, s * (WW + .12) / 2, 0, 0, rp);
    box(.12, .14, L + .3, M.anth, s * (WW + .14), -.04, 0, rp);
    roofParts.push(rp);
    const ends = [-1, 1].map(b => box(WW - .02, HT - FT, .07, M.panel, s * (CW / 2 + WW / 2), FT + (HT - FT) / 2, b * (L / 2 - .035), H));
    const posts = [-1, 1].map(b => box(.12, HT - FT, .12, M.galv, s * (CW / 2 + WW - .06), FT + (HT - FT) / 2, b * (L / 2 - .06), H));
    wings.push({s, fp, wp, rp, ops, ends: ends.concat(posts)});
  });
  else [-1, 1].forEach(s => {
    const wp = new T.Group(); wp.position.set(s * CW / 2, FT, 0); H.add(wp);
    box(.08, HT - FT, L, M.panel, -s * .04, (HT - FT) / 2, 0, wp);
    if (s < 0) { opening(wp, s, -1.4, 1.4, 1.1, 1.0); opening(wp, s, .9, 1.03, .9, 2.05, true); } else opening(wp, s, 0, 1.4, 1.1, 1.0);
  });
  /* porche */
  if (porch) {
    const W = CW + 2 * WW;
    box(W, .1, porch, M.worktop, 0, .2, L / 2 + porch / 2, H);
    box(W + .2, .1, porch + .1, M.roof, 0, HT + .02, L / 2 + porch / 2, H);
    [-1, 1].forEach(a => box(.1, HT - .2, .1, M.anth, a * (W / 2 - .1), (HT + .2) / 2, L / 2 + porch - .1, H));
  }
  /* interior */
  const inner = new T.Group(); H.add(inner);
  if (interior && WW > 0 && L >= 5) {
    const wall = (w, d, x, z) => box(w, HT - FT - .02, d, M.inner, x, FT + (HT - FT) / 2, z, inner);
    wall(1.0, .08, -2.5, -.6); wall(2.4, .08, 0, -.6); wall(1.0, .08, 2.5, -.6);
    wall(.08, 2.4, 0, -1.8);
    wall(.08, .3, 1.4, 1.15); wall(.08, .9, 1.4, 2.55); wall(1.6, .08, 2.2, 1.0);
    const bed = x => {
      box(1.45, .32, 2, M.anth, x, .32, -1.95, inner);
      box(1.4, .22, 1.95, M.linen, x, .58, -1.95, inner);
      box(1.42, .05, 1.2, M.throw, x, .71, -1.5, inner);
      [-.35, .35].forEach(o => box(.55, .14, .32, M.linen, x + o, .76, -2.72, inner));
      box(1.5, .9, .06, M.worktop, x, .6, -2.94, inner);
      box(.4, .45, .38, M.worktop, x + (x < 0 ? -1.0 : 1.0), .37, -2.65, inner);
    };
    bed(-1.55); bed(1.55);
    box(.62, .86, 2.6, M.lacq, -2.65, .57, 1.45, inner);
    box(.64, .04, 2.62, M.worktop, -2.65, 1.02, 1.45, inner);
    box(.5, .02, .4, M.steel, -2.62, 1.045, 1.9, inner);
    box(.66, 1.95, .66, M.steel, -2.64, 1.115, -.15, inner);
    box(2.2, .01, 1.5, M.rug, .35, FT + .02, 2.1, inner, false);
    box(.9, .02, .9, M.ceramic, 2.45, FT + .05, 2.45, inner);
    box(.02, 1.9, .9, M.glass, 2.0, 1.1, 2.45, inner);
    box(.38, .4, .55, M.ceramic, 1.75, .35, 2.65, inner);
    box(.5, .5, .42, M.lacq, 2.7, .55, 1.35, inner);
    box(.4, .06, .34, M.ceramic, 2.7, .83, 1.35, inner);
    glb('sofa_02', o => { o.traverse(m => { if (m.isMesh) m.material = new T.MeshStandardMaterial({color: 0x8d969d, roughness: .95, normalMap: M.linen.normalMap}); }); fit(o, 1.8); place(o, .35, FT, 2.45, Math.PI, inner); o.userData.y = o.position.y; });
    glb('WoodenTable_01', o => { fit(o, 1.1); place(o, -.95, FT, .5, Math.PI / 2, inner); o.userData.y = o.position.y; });
    glb('WoodenChair_01', o => { fit(o, .45); place(o, -.95, FT, -.1, 0, inner); o.userData.y = o.position.y;
      const c2 = o.clone(); place(c2, -.95, FT, 1.1, Math.PI, inner); c2.userData.y = c2.position.y; });
  }
  inner.children.forEach(c => { c.userData.y = c.position.y; });
  /* exterior */
  const ext = new T.Group(); H.add(ext);
  if (extras && WW > 0) {
    const sx = -(CW / 2 + WW);
    box(.5, .16, 1.2, M.concrete, sx - .3, .08 - .26, L >= 5 ? 1.2 : .4, ext);
    box(.7, .55, .3, M.lacq, sx - .2, .55, -2.2, ext);
    box(.06, .38, .22, M.black, sx - .58, .55, -2.2, ext);
    box(.1, .1, .16, M.light, sx - .05, 2.3, L >= 5 ? 1.95 : 1.1, ext, false);
  }
  return {H, wings, roofParts, inner, coreRoof, ext};
};

/* ---------- casa principal ---------- */
const house = buildHouse();
scene.add(house.H);
house.H.rotation.y = Math.PI / 2;

/* exterior: mesa y sillas, arbustos */
const outdoor = new T.Group(); scene.add(outdoor);
glb('outdoor_table_chair_set_01', o => { fit(o, 1.9); place(o, -1.9, .01, 5.6, .3, outdoor); });
[[5.2, 3.9, 'shrub_02', 1.2], [-5.6, 3.2, 'shrub_04', 1.4], [4.6, -1.5, 'shrub_04', 1.1], [-6.2, -1.2, 'shrub_02', 1.5], [7.5, 6.5, 'shrub_02', 1.3], [-8.4, 7.2, 'shrub_04', 1.6]].forEach(([x, z, n, s]) =>
  glb(n, o => { fit(o, s); place(o, x, 0, z, x * 3); }));

/* ---------- camión grúa ---------- */
const truck = new T.Group(); scene.add(truck);
{
  const t = truck;
  box(2.3, 2.3, 2.45, M.paint, 5.25, 1.95, 0, t);
  box(2.32, .14, 2.47, M.orange, 5.25, 1.45, 0, t);
  box(.05, .95, 2.15, M.glass, 6.41, 2.45, 0, t);
  [-1, 1].forEach(s => { box(1.1, .75, .03, M.glass, 5.65, 2.5, s * 1.236, t); box(.06, .35, .2, M.black, 6.3, 2.55, s * 1.42, t); box(.4, .04, .04, M.black, 6.25, 2.75, s * 1.33, t); });
  box(.12, .42, 2.5, M.black, 6.45, .82, 0, t);
  box(.05, .55, 1.6, M.black, 6.42, 1.35, 0, t);
  [-1, 1].forEach(s => box(.05, .16, .38, M.light, 6.44, 1.05, s * .9, t, false));
  box(8.6, .32, .95, M.black, .6, .72, 0, t);
  box(7.4, .16, 2.45, M.galv, -.5, 1.01, 0, t);
  [-1, 1].forEach(s => box(7.4, .22, .06, M.orange, -.5, 1.0, s * 1.24, t));
  const tank = cyl(.28, .28, .9, M.steel); tank.rotation.z = Math.PI / 2; tank.position.set(3.4, .75, -.95); t.add(tank);
  [[5.2, 1], [-1.4, 1.1], [-2.6, 1.1]].forEach(([x, w]) => [-1, 1].forEach(s => {
    const tire = cyl(.52, .52, .36, M.rubber, 32); tire.rotation.x = Math.PI / 2; tire.position.set(x, .52, s * 1.02); t.add(tire);
    const rim = cyl(.3, .3, .38, M.steel, 24); rim.rotation.x = Math.PI / 2; rim.position.set(x, .52, s * 1.02); t.add(rim);
  }));
  box(2.9, .06, 2.5, M.black, -2, 1.12, 0, t, false);
}
/* grúa telescópica */
const craneBase = new T.Group(); craneBase.position.set(3.65, 1.1, 0); truck.add(craneBase);
box(.7, .35, 2.3, M.orange, 0, .17, 0, craneBase);
const column = cyl(.26, .3, 1.25, M.orange); column.position.y = .9; craneBase.add(column);
const slew = new T.Group(); slew.position.y = 1.55; craneBase.add(slew);
box(.55, .45, .55, M.orange, 0, 0, 0, slew);
const luff = new T.Group(); slew.add(luff);
const boomOuter = box(3.3, .42, .36, M.orange, 1.65, 0, 0, luff);
const boomInner = box(3.2, .32, .27, M.galv, 1.7, 0, 0, luff);
const hookBlock = box(.28, .38, .22, M.orange, 0, 0, 0, scene);
const cableGeo = new T.CylinderGeometry(.012, .012, 1, 6);
const cables = [0, 1, 2, 3, 4].map(() => { const c = new T.Mesh(cableGeo, M.cable); c.castShadow = true; scene.add(c); return c; });
const BOOM0 = 3.3;
const stretch = (c, a, b) => { c.position.copy(a).add(b).multiplyScalar(.5); c.scale.set(1, a.distanceTo(b), 1); c.lookAt(b); c.rotateX(Math.PI / 2); };

/* ---------- etiquetas del interior ---------- */
const anchors = {h1: [-1.55, 1.1, -1.9], h2: [1.55, 1.1, -1.9], sa: [.4, 1.1, 2.3], co: [-2.5, 1.4, 1.3], ba: [2.35, 1.1, 2.2]};
const labels = [...document.querySelectorAll('#labels span')];

/* ---------- cámara ---------- */
const K = [
  [0, [-26, 2.6, 8], [-12, 1.9, -4.8]],
  [.1, [5, 4.2, 15], [2, 2.4, -3.6]],
  [.24, [13, 7, 11], [1.5, 2.2, -2.4]],
  [.4, [10, 3.6, 12], [0, 1.4, 0]],
  [.62, [-11, 4.6, 11], [0, 1.2, 0]],
  [.75, [-3.5, 16, 7], [0, .4, 0]],
  [.87, [5, 15.5, -6.5], [0, .4, 0]],
  [.94, [15, 7, 6], [0, 1.2, 0]],
  [1, [13.5, 2.5, 12.5], [0, 1.5, 0]]
];
const camAt = p => {
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const t = ease(seg(p, K[i][0], K[i + 1][0]));
  return [K[i][1].map((x, k) => lerp(x, K[i + 1][1][k], t)), K[i][2].map((x, k) => lerp(x, K[i + 1][2][k], t))];
};

const tmp = new T.Vector3(), tip = new T.Vector3(), basePos = new T.Vector3();
/* oculta los olivos que tapan la vista entre la cámara y la casa */
const blocks = (t, c, g) => {
  const ax = g[0] - c.x, az = g[2] - c.z, L2 = ax * ax + az * az;
  const u = clamp(((t.x - c.x) * ax + (t.z - c.z) * az) / L2, 0, 1.2);
  return Math.hypot(c.x + ax * u - t.x, c.z + az * u - t.z) < 3.4 && u < 1;
};
const PARK = 1.2, TZ = -4.8;
const pose = p => {
  /* camión */
  const tx = p < .1 ? lerp(-55, PARK, ease(seg(p, 0, .1))) : lerp(PARK, 70, ease(seg(p, .32, .4)) ** 1.4);
  truck.position.set(tx, 0, TZ);
  /* módulo */
  const lift = ease(seg(p, .13, .17)), swing = ease(seg(p, .17, .24)), down = ease(seg(p, .24, .29));
  const mx = p < .13 ? tx - 1.2 : 0, mz = lerp(TZ, 0, swing);
  const my = p < .13 ? 1.09 : lerp(lerp(1.09, 2.9, lift), .26, down);
  house.H.position.set(mx, my, mz);
  /* grúa: plegada sobre el módulo o trabajando */
  truck.updateMatrixWorld(); craneBase.updateMatrixWorld();
  slew.getWorldPosition(basePos);
  const work = ease(seg(p, .1, .13)) * (1 - ease(seg(p, .29, .32)));
  const stowTip = tmp.set(tx - 1.6, basePos.y + 1.0, TZ);
  tip.set(mx, my + HT + 2.0, mz).lerp(stowTip, 1 - work);
  const dx = tip.x - basePos.x, dz = tip.z - basePos.z, dy = tip.y - basePos.y, hd = Math.hypot(dx, dz);
  slew.rotation.y = Math.atan2(-dz, dx);
  luff.rotation.z = Math.atan2(dy, hd);
  const Lb = Math.hypot(hd, dy);
  boomInner.position.x = Math.max(1.7, Lb - 1.6);
  /* gancho y eslingas */
  const hv = work > .02;
  const hook = new T.Vector3(tip.x, lerp(tip.y - .4, my + HT + 1.2, work), tip.z);
  hookBlock.position.copy(hook); hookBlock.visible = hv;
  slew.updateMatrixWorld(true);
  const tipW = new T.Vector3(); boomInner.localToWorld(tipW.set(1.6, 0, 0));
  stretch(cables[0], tipW, hook); cables[0].visible = hv;
  house.H.updateMatrixWorld();
  [[-.9, -2.7], [-.9, 2.7], [.9, -2.7], [.9, 2.7]].forEach(([lx, lz], i) => {
    const a = house.H.localToWorld(new T.Vector3(lx, HT + .12, lz));
    stretch(cables[i + 1], a, hook); cables[i + 1].visible = hv && work > .98;
  });
  /* despliegue */
  const roofT = ease(seg(p, .4, .46)), floorT = ease(seg(p, .46, .53)), wallT = ease(seg(p, .53, .59)), endT = ease(seg(p, .58, .63));
  house.wings.forEach(w => {
    w.rp.rotation.z = -w.s * Math.PI / 2 * (1 - roofT);
    w.fp.rotation.z = w.s * Math.PI / 2 * (1 - floorT);
    w.wp.rotation.z = w.s * Math.PI / 2 * (1 - wallT);
    w.ops.forEach(o => { o.visible = endT > .01; o.scale.setScalar(Math.max(.001, endT)); });
    w.ends.forEach(e => { e.visible = endT > .01; e.scale.y = Math.max(.001, endT); e.position.y = FT + (HT - FT) / 2 * endT; });
  });
  house.ext.visible = endT > .5;
  /* corte del techo */
  const cut = ease(seg(p, .65, .71)) * (1 - ease(seg(p, .87, .93)));
  house.roofParts.forEach(g => { g.position.y = (g === house.coreRoof ? 0 : HT + .06) + 6 * cut; g.visible = cut < .99; });
  M.roof.opacity = 1 - cut * .9;
  const fur = ease(seg(p, .68, .76));
  house.inner.visible = fur > .001;
  house.inner.children.forEach((c, i) => { c.position.y = (c.userData.y ?? 0) + (1 - ease(clamp(fur * 1.6 - (i % 7) * .08))) * 2.5; });
  outdoor.visible = p > .86;
  footings.visible = p > .22;
  /* cámara */
  const [cp, ct] = camAt(p);
  const asp = cv.clientWidth / Math.max(1, cv.clientHeight);
  const k = 1 + Math.max(0, 1.35 - asp) * 1.15;
  cam.position.set(ct[0] + (cp[0] - ct[0]) * k, ct[1] + (cp[1] - ct[1]) * k, ct[2] + (cp[2] - ct[2]) * k);
  cam.lookAt(ct[0], ct[1], ct[2]);
  cam.updateMatrixWorld();
  sun.target.position.set(ct[0], 0, ct[2]); sun.position.copy(sunDir).multiplyScalar(40).add(sun.target.position);
  trees.forEach(t => { t.rotation.y = Math.atan2(cam.position.x - t.position.x, cam.position.z - t.position.z); t.visible = !blocks(t.position, cam.position, ct); });
  /* etiquetas */
  const lo = seg(p, .71, .75) * (1 - seg(p, .84, .87));
  labels.forEach(el => {
    const a = anchors[el.dataset.k];
    tmp.set(a[0], a[1], a[2]); house.H.localToWorld(tmp); tmp.project(cam);
    el.style.opacity = lo;
    el.style.transform = `translate(${(tmp.x * .5 + .5) * cv.clientWidth}px,${(-tmp.y * .5 + .5) * cv.clientHeight}px) translate(-50%,-50%)`;
  });
};

const size = () => {
  const w = cv.clientWidth, h = cv.clientHeight;
  r.setSize(w, h, false); cam.aspect = w / h;
  if (STILL) cam.clearViewOffset(); else if (w / h > 1.15) cam.setViewOffset(w, h, -w * .15, 0, w, h); else cam.setViewOffset(w, h, 0, -h * .13, w, h);
  cam.updateProjectionMatrix();
};
let cur = 0, goal = 0, raf = 0, lastStep = -1, ready = false;
const progress = () => {
  if (hero.classList.contains('static')) return 1;
  const b = hero.getBoundingClientRect();
  return clamp(-b.top / Math.max(1, b.height - innerHeight));
};
const draw = () => {
  raf = 0;
  if (!ready) return;
  cur += (goal - cur) * (reduce ? 1 : .1);
  if (Math.abs(goal - cur) < .0004) cur = goal;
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
const ro = new ResizeObserver(() => { size(); if (ready) { pose(cur); r.render(scene, cam); } });
ro.observe(cv);
size();
mgr.onLoad = () => {
  ready = true;
  r.compile(scene, cam);
  goal = cur = progress(); draw();
  done();
  window.__ready = true;
};
window.__pose = p => { goal = cur = p; pose(p); r.render(scene, cam); };

/* renders de los modelos para las tarjetas (?still=...) */
if (STILL) {
  window.__still = (k) => {
    const v = {plegable: {}, porche: {porch: 2.4}, bungalow: {L: 3.6, WW: .65}, modulo: {L: 5.8, CW: 2.48, WW: 0}}[k];
    truck.visible = hookBlock.visible = false; cables.forEach(c => c.visible = false); house.H.visible = false; outdoor.visible = k === 'plegable';
    const h = buildHouse(Object.assign({interior: false}, v)); h.H.rotation.y = Math.PI / 2; h.H.position.y = .26; scene.add(h.H);
    const L = v.L || 6;
    cam.position.set(8.2 + L * .3, 1.9, 8.6 + L * .3); cam.lookAt(0, 1.3, 0); cam.fov = 30; cam.updateProjectionMatrix();
    trees.forEach(t => { t.rotation.y = Math.atan2(cam.position.x - t.position.x, cam.position.z - t.position.z); });
    r.render(scene, cam); scene.remove(h.H);
  };
}
}
}
