/* Seq · secuencia de fotogramas WebP dibujada en un <canvas>.
 *
 *   const s = new Seq(canvas, "frames/hero", 160, "cover", { zoom: 1, alignY: 0.5 });
 *   s.cargar(alProgresar);   // primero el fotograma 1 y luego pasadas cada vez más finas
 *   s.dibujar(37.4);         // dibuja el fotograma cargado más cercano
 *
 * Opciones:
 *   zoom      multiplica la escala "cover" (1 = cubre todo el lienzo)
 *   alignY    0 arriba … 1 abajo cuando la imagen sobra o falta en vertical
 *   vertical  { ancho, alignY }  en pantallas verticales: la imagen ocupa `ancho` veces el ancho
 *             de la pantalla (zoom < 1 respecto a cover) y se funde con el fondo por arriba y abajo
 *   paso      carga solo 1 de cada `paso` fotogramas (en móvil, para ahorrar datos)
 *   fondo     color con el que se funde en los bordes
 *   respaldo  { src, alignY, zoom: [de, a] }  foto fija que se usa mientras no existan los fotogramas
 *             (si falla el primero): se dibuja con un acercamiento lento ligado al scroll
 *   sinFotogramas  true = ir directamente al respaldo, sin pedir ningún fotograma
 */
(function () {
  "use strict";

  class Seq {
    constructor(canvas, carpeta, n, modo = "cover", opc = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.carpeta = carpeta;
      this.n = n;
      this.modo = modo;
      this.opc = Object.assign({ zoom: 1, alignY: 0.5, vertical: null, paso: 1, fondo: "#050506", ext: "webp" }, opc);
      this.imgs = new Array(n + 1);
      this.ok = new Uint8Array(n + 1);
      this.cargados = 0;
      this.total = 0;
      this.actual = 1;
      this.rect = { x: 0, y: 0, w: 0, h: 0 };
      this._pend = null;
      this.redimensionar = this.redimensionar.bind(this);
      window.addEventListener("resize", this.redimensionar, { passive: true });
      this.redimensionar();
    }

    url(i) {
      return `${this.carpeta}/${String(i).padStart(3, "0")}.${this.opc.ext}`;
    }

    /* orden de carga: 1, último, y luego pasadas 32, 16, 8, 4, 2, 1 */
    orden() {
      const paso = this.opc.paso;
      const visto = new Set();
      const lista = [];
      const add = (i) => {
        if (i < 1 || i > this.n || visto.has(i)) return;
        if ((i - 1) % paso !== 0 && i !== this.n) return;
        visto.add(i);
        lista.push(i);
      };
      add(1);
      for (const s of [32, 16, 8, 4, 2, 1]) {
        if (s < paso) continue;
        for (let i = 1; i <= this.n; i += s) add(i);
      }
      add(this.n);
      return lista;
    }

    cargar(alProgresar, soloEstos) {
      if (this.opc.sinFotogramas && this.opc.respaldo) {
        this.total = 1;
        return new Promise((resolver) => (this.fija ? resolver() : this._respaldo(resolver, alProgresar)));
      }
      const lista = soloEstos || this.orden();
      this.total = lista.length;
      let siguiente = 0;
      const concurrentes = 6;
      return new Promise((resolver) => {
        const lanzar = () => {
          if (siguiente >= lista.length) return;
          const i = lista[siguiente++];
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            this.imgs[i] = img;
            this.ok[i] = 1;
            this.cargados++;
            if (i === 1 || Math.abs(i - this.actual) < 3) this.dibujar(this.actual);
            alProgresar && alProgresar(this.cargados / this.total, i);
            if (this.cargados >= this.total) resolver();
            lanzar();
          };
          img.onerror = () => {
            if (i === lista[0] && this.opc.respaldo && !this.fija) return this._respaldo(resolver, alProgresar);
            this.cargados++;
            alProgresar && alProgresar(this.cargados / this.total, i);
            if (this.cargados >= this.total) resolver();
            lanzar();
          };
          img.src = this.url(i);
        };
        for (let c = 0; c < concurrentes; c++) lanzar();
      });
    }

    /* sin fotogramas: una sola foto fija */
    _respaldo(resolver, alProgresar) {
      const r = this.opc.respaldo;
      const img = new Image();
      img.onload = img.onerror = () => {
        if (img.naturalWidth) {
          this.fija = img;
          this.opc.alignY = r.alignY ?? this.opc.alignY;
          this.opc.vertical = null;
          this._iw = img.naturalWidth;
          this._ih = img.naturalHeight;
          this._rect(this._iw, this._ih);
          this.dibujar(this.actual, true);
        }
        this.cargados = this.total;
        alProgresar && alProgresar(1, 1);
        resolver();
      };
      img.src = r.src;
    }

    progreso() {
      return this.total ? this.cargados / this.total : 0;
    }

    cercano(f) {
      const i = Math.min(this.n, Math.max(1, Math.round(f)));
      if (this.ok[i]) return i;
      for (let d = 1; d < this.n; d++) {
        if (i - d >= 1 && this.ok[i - d]) return i - d;
        if (i + d <= this.n && this.ok[i + d]) return i + d;
      }
      return 0;
    }

    redimensionar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      this.cw = w;
      this.ch = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingQuality = "high";
      this._rect();
      this.dibujar(this.actual, true);
    }

    _rect(iw = 1280, ih = 720) {
      const W = this.cw, H = this.ch;
      let s = this.modo === "contain" ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
      s *= this.opc.zoom;
      let alignY = this.opc.alignY;
      this.vertical = false;
      if (this.opc.vertical && W / H < 0.9) {
        const sv = (W * this.opc.vertical.ancho) / iw;
        if (sv < s) {
          s = sv;
          this.vertical = true;
          alignY = this.opc.vertical.alignY;
        }
      }
      const w = iw * s, h = ih * s;
      this.rect = { x: (W - w) / 2, y: (H - h) * alignY, w, h };
    }

    dibujar(f, forzar) {
      this.actual = f;
      if (this.fija) return this._dibujarFija(f);
      const i = this.cercano(f);
      if (!i) return;
      if (i === this._ultimo && !forzar) return;
      this._ultimo = i;
      const img = this.imgs[i];
      if (img.naturalWidth && (this._iw !== img.naturalWidth || this._ih !== img.naturalHeight)) {
        this._iw = img.naturalWidth;
        this._ih = img.naturalHeight;
        this._rect(this._iw, this._ih);
      }
      const { x, y, w, h } = this.rect;
      const c = this.ctx;
      c.fillStyle = this.opc.fondo;
      c.fillRect(0, 0, this.cw, this.ch);
      c.drawImage(img, x, y, w, h);
      if (this.vertical) {
        // fundido con el fondo en los bordes superior e inferior de la imagen
        const fd = Math.min(h * 0.22, 140);
        let g = c.createLinearGradient(0, y, 0, y + fd);
        g.addColorStop(0, this.opc.fondo);
        g.addColorStop(1, "rgba(5,5,6,0)");
        c.fillStyle = g;
        c.fillRect(0, y - 1, this.cw, fd + 1);
        g = c.createLinearGradient(0, y + h - fd, 0, y + h);
        g.addColorStop(0, "rgba(5,5,6,0)");
        g.addColorStop(1, this.opc.fondo);
        c.fillStyle = g;
        c.fillRect(0, y + h - fd, this.cw, fd + 1);
      }
    }

    _dibujarFija(f) {
      const t = Math.min(1, Math.max(0, (f - 1) / (this.n - 1)));
      const [z0, z1] = this.opc.respaldo.zoom || [1, 1.18];
      const z = z0 + (z1 - z0) * t;
      const { x, y, w, h } = this.rect;
      const c = this.ctx;
      c.fillStyle = this.opc.fondo;
      c.fillRect(0, 0, this.cw, this.ch);
      c.drawImage(this.fija, x - (w * (z - 1)) / 2, y - (h * (z - 1)) * this.opc.alignY, w * z, h * z);
    }

    /* convierte coordenadas normalizadas del render (0..1) a píxeles CSS del lienzo */
    punto(nx, ny) {
      const r = this.rect;
      return [r.x + nx * r.w, r.y + ny * r.h];
    }
  }

  window.Seq = Seq;
})();
