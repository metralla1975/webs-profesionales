// Vantex · portada en 3D: rejilla de plano en perspectiva, resplandor y logo de metal
// Si el navegador no tiene WebGL o el visitante prefiere menos movimiento, se queda el logo plano.
{
  const cv = document.getElementById('hero3d');
  const hero = document.querySelector('.hero');
  const caja = document.querySelector('.hero__logo');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer = null;
  if (cv && hero && caja && window.THREE && !reduce) {
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { renderer = null; }
  }

  if (renderer) {
    const T = THREE;
    const TINTA = 0x0f0f13, PAPEL = 0xf6f5f1, BERMELLON = 0xff4321;
    const movil = window.matchMedia('(max-width: 960px)').matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 1.75));
    renderer.setClearColor(TINTA, 1);
    renderer.outputEncoding = T.sRGBEncoding;

    const scene = new T.Scene();
    scene.fog = new T.Fog(TINTA, 12, 46);
    const camera = new T.PerspectiveCamera(40, 1, 0.1, 200);
    const CAM = { x: 0, y: 1.6, z: 14 };
    camera.position.set(CAM.x, CAM.y, CAM.z);

    // Textura de resplandor (degradado radial dibujado en un canvas)
    const brillo = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,90,50,1)');
      r.addColorStop(0.25, 'rgba(255,67,33,.55)');
      r.addColorStop(0.6, 'rgba(255,67,33,.12)');
      r.addColorStop(1, 'rgba(255,67,33,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return t;
    })();

    // Rejilla del suelo: fina + una más ancha en bermellón
    const suelo = new T.Group();
    suelo.position.y = -3.4;
    scene.add(suelo);
    // Líneas solo por delante de la cámara (algunas tarjetas gráficas fallan con líneas que pasan por detrás)
    const malla = (paso, color, opacidad) => {
      const pts = [], ancho = 80, lejos = -96, cerca = 6;
      for (let x = -ancho; x <= ancho; x += paso) pts.push(x, 0, lejos, x, 0, cerca);
      for (let z = lejos; z <= cerca; z += paso) pts.push(-ancho, 0, z, ancho, 0, z);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      return new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity: opacidad }));
    };
    const rejilla = malla(2, 0x3a3a46, 0.95);
    suelo.add(rejilla);
    const rejillaAcc = malla(16, BERMELLON, 0.3);
    rejillaAcc.position.y = 0.01;
    suelo.add(rejillaAcc);

    // Resplandor en el horizonte y detrás del logo
    const horizonte = new T.Sprite(new T.SpriteMaterial({ map: brillo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: false }));
    horizonte.scale.set(70, 14, 1);
    horizonte.position.set(0, -3, -40);
    scene.add(horizonte);

    // Logo: la V y la V invertida como piezas extruidas
    const S = 0.05;                         // 100 unidades del SVG = 5 unidades 3D
    const P = (x, y) => new T.Vector2((x - 50) * S, -(y - 50) * S);
    const cruce = (p, d, q, e) => {         // intersección de p + t·d y q + u·e
      const den = d.x * e.y - d.y * e.x;
      const t = ((q.x - p.x) * e.y - (q.y - p.y) * e.x) / den;
      return new T.Vector2(p.x + d.x * t, p.y + d.y * t);
    };
    const chevron = (a, b, c, h) => {
      const d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize();
      const n1 = new T.Vector2(-d1.y, d1.x).multiplyScalar(h), n2 = new T.Vector2(-d2.y, d2.x).multiplyScalar(h);
      const jp = cruce(a.clone().add(n1), d1, b.clone().add(n2), d2);
      const jm = cruce(a.clone().sub(n1), d1, b.clone().sub(n2), d2);
      return new T.Shape([a.clone().add(n1), jp, c.clone().add(n2), c.clone().sub(n2), jm, a.clone().sub(n1)]);
    };
    const opciones = { depth: 0.42, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.045, bevelSegments: 4, curveSegments: 1 };
    const pieza = (forma, mat) => {
      const g = new T.ExtrudeGeometry(forma, opciones);
      g.translate(0, 0, -opciones.depth / 2);
      return new T.Mesh(g, mat);
    };
    const matV = new T.MeshStandardMaterial({ color: PAPEL, metalness: 0.45, roughness: 0.26, transparent: true, opacity: 0 });
    const matA = new T.MeshStandardMaterial({ color: BERMELLON, metalness: 0.35, roughness: 0.32, emissive: 0x4a0d03, transparent: true, opacity: 0 });
    const v = pieza(chevron(P(10, 14), P(50, 66), P(90, 14), 6.5 * S), matV);
    const a = pieza(chevron(P(10, 86), P(50, 34), P(90, 86), 6.5 * S), matA);
    a.position.z = -0.18;
    v.position.z = 0.18;

    const logo = new T.Group();
    const giro = new T.Group();             // giro por ratón y scroll
    giro.add(v, a);
    logo.add(giro);
    scene.add(logo);

    const halo = new T.Sprite(new T.SpriteMaterial({ map: brillo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
    halo.scale.set(11, 11, 1);
    halo.position.z = -1.6;
    logo.add(halo);

    // Luces
    scene.add(new T.AmbientLight(0xffffff, 0.32));
    const clave = new T.DirectionalLight(0xffffff, 1.5);
    clave.position.set(5, 6, 9);
    scene.add(clave);
    const calida = new T.PointLight(BERMELLON, 3.2, 22);
    calida.position.set(-4.5, -2.5, 4);
    scene.add(calida);
    const contra = new T.PointLight(0xffffff, 1.2, 20);
    contra.position.set(2, 4, -5);
    scene.add(contra);

    // Coloca el logo donde está la caja .hero__logo en la página
    let W = 1, H = 1, escalaBase = 1;
    const base = new T.Vector3();
    const colocar = () => {
      W = hero.clientWidth; H = hero.clientHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.position.set(CAM.x, CAM.y, CAM.z);
      camera.lookAt(0, 0.3, 0);
      camera.updateProjectionMatrix();
      const rh = hero.getBoundingClientRect(), rc = caja.getBoundingClientRect();
      const cx = rc.left - rh.left + rc.width / 2, cy = rc.top - rh.top + rc.height / 2;
      const ndc = new T.Vector3((cx / W) * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(camera);
      const dir = ndc.sub(camera.position).normalize();
      const t = -camera.position.z / dir.z;
      base.copy(camera.position).add(dir.multiplyScalar(t));
      const dist = camera.position.distanceTo(base);
      const altoVisible = 2 * dist * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      escalaBase = (rc.width * 0.72 / H * altoVisible) / 5;
      logo.position.copy(base);
      logo.scale.setScalar(escalaBase);
    };

    // Estado animado (lo mueven la entrada, el ratón y el scroll)
    const st = { abrir: 1, op: 0, halo: 0, p: 0, mx: 0, my: 0, rx: 0, ry: 0 };
    const entrada = () => {
      if (window.gsap) {
        gsap.timeline({ delay: 0.15 })
          .to(st, { op: 1, duration: 0.8, ease: 'power2.out' }, 0)
          .to(st, { abrir: 0, duration: 1.6, ease: 'power4.out' }, 0)
          .to(st, { halo: 1, duration: 1.4, ease: 'power2.out' }, 0.4);
      } else { st.abrir = 0; st.op = 1; st.halo = 1; }
    };

    window.addEventListener('pointermove', e => {
      st.mx = (e.clientX / window.innerWidth) * 2 - 1;
      st.my = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    // Bucle de dibujo: solo mientras la portada está a la vista
    let visible = true, corriendo = false, t0 = performance.now(), deriva = 0;
    const reloj = new T.Clock();
    const frame = () => {
      if (!visible || document.hidden) { corriendo = false; return; }
      corriendo = true;
      const dt = Math.min(reloj.getDelta(), 0.05);
      const tiempo = (performance.now() - t0) / 1000;
      st.p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));

      // Rejilla: avanza sola despacio y más rápido al bajar
      deriva += dt * 0.9;
      const z = deriva + st.p * 26;
      rejilla.position.z = z % 2;
      rejillaAcc.position.z = (z % 16) - 16;

      // Cámara: entra hacia delante al bajar y se inclina con el ratón
      st.rx += (st.my - st.rx) * 0.05;
      st.ry += (st.mx - st.ry) * 0.05;
      camera.position.set(CAM.x + st.ry * 0.6, CAM.y - st.rx * 0.35 - st.p * 0.8, CAM.z - st.p * 5);
      camera.lookAt(0, 0.3 - st.p * 0.6, 0);

      // Logo: se monta, flota, sigue al ratón y se abre al bajar
      const sep = st.abrir * 2.6 + st.p * 1.6;
      v.position.y = sep;
      a.position.y = -sep;
      v.rotation.z = st.abrir * -0.5 + st.p * -0.25;
      a.rotation.z = st.abrir * 0.5 + st.p * 0.25;
      giro.rotation.y = Math.sin(tiempo * 0.5) * 0.18 + st.ry * 0.35 + st.p * 0.9;
      giro.rotation.x = st.rx * -0.2 + Math.sin(tiempo * 0.4) * 0.05;
      logo.position.set(base.x, base.y + Math.sin(tiempo * 0.9) * 0.07, base.z);
      matV.opacity = matA.opacity = st.op * (1 - st.p * 0.6);
      halo.material.opacity = st.halo * (0.75 + Math.sin(tiempo * 1.3) * 0.08) * (1 - st.p * 0.5);

      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    };
    const arrancar = () => { if (!corriendo) { reloj.getDelta(); requestAnimationFrame(frame); } };

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arrancar(); }).observe(hero);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) arrancar(); });
    new ResizeObserver(() => colocar()).observe(hero);
    if (document.fonts) document.fonts.ready.then(colocar);

    hero.classList.add('hero--3d');
    colocar();
    entrada();
    arrancar();
  }
}
