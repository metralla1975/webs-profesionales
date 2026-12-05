// Genera la textura del plano azul (papel cianotipo, trazo blanco) en N pasos de dibujo.
// Uso: node plano_textura.js plano.svg ph/plano 45
const { chromium } = require('playwright');
const fs = require('fs');
const [,, html, out, nArg] = process.argv;
const N = +nArg || 45;
const src = fs.readFileSync(html, 'utf8');
let svg = src.slice(src.indexOf('<svg viewBox="0 0 640 900"'), src.indexOf('</svg>') + 6);
// fuera la foto, el escaneo y la rejilla de la web: aquí el papel lleva la suya
svg = svg.replace(/<image[^>]*\/>/, '').replace(/<g class="bp-scan"[\s\S]*?<\/g>/, '');
const page = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:1440px;height:2025px;overflow:hidden}
body{background:radial-gradient(ellipse at 40% 35%,#2763ad,#1b4b8c 60%,#163f78);font-family:"DejaVu Sans Mono",monospace}
.sheet{position:absolute;inset:44px;border:3px solid rgba(235,243,255,.85)}
.sheet::after{content:"";position:absolute;inset:10px;border:1px solid rgba(235,243,255,.55)}
.bp{position:absolute;left:44px;top:44px;width:1352px;height:1937px;color:#eef5ff}
.bp-draw{fill:none;stroke:#eef5ff;stroke-width:2.2;stroke-linecap:butt;stroke-linejoin:round}
.bp-bold{stroke-width:3.4}.bp-thin{stroke-width:1.3;opacity:.85}.bp-axis{stroke-dasharray:22 6 3 6}
.bp-red{stroke:#ffd0d0;stroke-width:3}
.bp-txt{fill:#eef5ff;font-size:11px;letter-spacing:.08em}.bp-sm{font-size:8.5px}.bp-lbl{fill:#fff}
.bp-grid{opacity:.5}
</style></head><body><div class="sheet"></div>${svg}</body></html>`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 2025 } });
  await p.setContent(page);
  await p.evaluate(() => {
    const s = document.querySelector('svg');
    s.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    s.setAttribute('class', 'bp');
    document.querySelectorAll('.bp-draw').forEach(el => {
      if (el.classList.contains('bp-axis')) { el.dataset.len = 0; return; }
      const L = el.getTotalLength(); el.dataset.len = L; el.style.strokeDasharray = L;
    });
    const grp = el => el.closest('.bp-main') ? 0 : el.closest('.bp-dim') ? 1 : 2;
    const ranges = [[0, .62], [.45, .8], [.68, 1]];
    window.setP = (p) => {
      const els = [...document.querySelectorAll('.bp-draw')];
      [0, 1, 2].forEach(g => {
        const list = els.filter(e => grp(e) === g);
        const [a, z] = ranges[g];
        list.forEach((el, i) => {
          const t0 = a + (z - a) * (i / list.length) * 0.6, t1 = t0 + (z - a) * 0.4;
          const k = Math.min(1, Math.max(0, (p - t0) / (t1 - t0)));
          const L = +el.dataset.len;
          if (L) el.style.strokeDashoffset = L * (1 - k);
          else el.style.opacity = k;
        });
      });
      document.querySelectorAll('[marker-start]').forEach(el => el.style.opacity = p > .6 ? 1 : 0);
      document.querySelectorAll('.bp-dim text').forEach(el => el.style.opacity = Math.min(1, Math.max(0, (p - .7) / .1)));
      document.querySelectorAll('.bp-labels text, .bp-block text').forEach(el => el.style.opacity = Math.min(1, Math.max(0, (p - .85) / .12)));
      document.querySelector('.sheet').style.opacity = 1;
    };
  });
  for (let k = 0; k < N; k++) {
    await p.evaluate(v => setP(v), k / (N - 1));
    await p.screenshot({ path: `${out}/${String(k + 1).padStart(3, '0')}.png` });
  }
  await b.close();
  console.log('OK', N);
})();
