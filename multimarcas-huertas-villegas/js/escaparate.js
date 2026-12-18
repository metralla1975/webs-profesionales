/* escaparate.js · el stock como un escaparate: un coche grande (recortado de su foto real) con el modelo en gigante detrás,
 * flechas, teclado, deslizar con el dedo y una tira de miniaturas para elegir. Comparte los filtros con la lista de js/stock.js:
 * lo que se filtra en una se ve en la otra. Los recortes los genera herramientas/recortar_coches.py (data/escaparate.json). */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const marco = $("esc-marco");
  if (!marco) return;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const imagen = (p) => (window.__IMG && window.__IMG[p]) || p; // en el archivo único las imágenes van dentro del HTML
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EASE = "cubic-bezier(.16, 1, .3, 1)";

  const escena = $("esc-escena"), info = $("esc-info"), tira = $("esc-tira"), cuenta = $("esc-cuenta");
  const tipos = $("esc-tipos"), vivo = $("esc-vivo"), ilus = $("esc-ilus");
  const st = { recortes: {}, lista: [], i: 0, id: null, matiz: 0, anim: [], espera: false, listo: false };

  /* ------------------------------------------------------------ pestañas: escaparate / lista con filtros */
  const tabs = [$("vista-esc"), $("vista-lista")], paneles = [$("escaparate"), $("lista")];
  function vista(k, foco) {
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", j === k);
      t.tabIndex = j === k ? 0 : -1;
    });
    paneles.forEach((p, j) => (p.hidden = j !== k));
    if (foco) tabs[k].focus();
  }
  tabs.forEach((t, k) => t.addEventListener("click", () => vista(k)));
  tabs[0].parentElement.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    vista(e.key === "ArrowLeft" || e.key === "Home" ? 0 : 1, true);
  });

  /* ------------------------------------------------------------ datos */
  async function cargarRecortes() {
    if (window.__ESC) return window.__ESC.coches || {};
    try {
      return (await (await fetch("data/escaparate.json")).json()).coches || {};
    } catch (e) {
      return {}; // sin recortes cada coche se enseña con su foto
    }
  }
  const recorte = (c) => st.recortes[c.id];
  const srcCoche = (c) => (recorte(c) ? imagen(`img/escaparate/${c.id}.webp`) : window.Stock.ruta(c, 1));
  const srcMini = (c) => (recorte(c) ? imagen(`img/escaparate/${c.id}-s.webp`) : window.Stock.ruta(c, 1, true));

  /* ------------------------------------------------------------ nombre gigante: se ajusta al ancho del escenario */
  const med = document.createElement("span");
  med.className = "esc__medir";
  med.setAttribute("aria-hidden", "true");
  marco.append(med);
  function ajustarNombre(capa) {
    const n = capa && capa.querySelector(".esc__nombre");
    const W = escena.clientWidth, H = escena.clientHeight;
    if (!n || !W) return;
    med.textContent = n.textContent;
    const a100 = med.getBoundingClientRect().width || 1;
    const movil = W < 700;
    const fs = Math.max(44, Math.min((W * (movil ? 0.92 : 0.8)) / a100 * 100, H * 0.58));
    n.style.fontSize = fs.toFixed(1) + "px";
    // el nombre se coloca respecto al coche: su centro cae a la altura del techo, así que el coche tapa la mitad de abajo
    // (mismas medidas que .esc__c en el CSS: 72% / 94% del ancho y 70% del alto; el suelo está al 10%)
    const ar = parseFloat(capa.querySelector(".esc__c").style.getPropertyValue("--ar")) || 1;
    const alto = Math.min(W * (movil ? 0.94 : 0.72), H * 0.7 * ar) / ar;
    const techo = H - H * 0.1 - alto;
    const centro = Math.max(techo + alto * 0.05, H * 0.14 + fs * 0.36); // sin pisar la marca de arriba
    n.style.top = (centro - fs * 0.48).toFixed(1) + "px";
  }
  const capaActual = () => escena.querySelector(".esc__capa:not(.saliendo)");
  const refit = () => ajustarNombre(capaActual());
  if ("ResizeObserver" in window) new ResizeObserver(refit).observe(escena);
  if (document.fonts) document.fonts.addEventListener("loadingdone", refit);

  /* ------------------------------------------------------------ piezas del escaparate */
  function crearCapa(c) {
    const S = window.Stock, r = recorte(c);
    // un modelo de 2-3 caracteres ("C3", "X1", "i30") queda tapado por el coche: con la marca delante el nombre se lee
    const corto = c.modelo.replace(/\s/g, "").length <= 3;
    const d = document.createElement("div");
    d.className = "esc__capa";
    d.innerHTML = `<div class="esc__n" aria-hidden="true"><div class="esc__np">
        ${corto ? "" : `<p class="esc__marca">${esc(c.marca)}</p>`}
        <p class="esc__nombre">${esc(corto ? `${c.marca} ${c.modelo}` : c.modelo)}</p>
      </div></div>
      <div class="esc__c" style="--ar:${(r ? r.w / r.h : 1).toFixed(3)}"><div class="esc__cp">
        ${r ? '<span class="esc__sombra"></span>' : ""}
        <a class="esc__coche${r ? "" : " esc__coche--foto"}" href="#coche/${esc(c.id)}" tabindex="-1" aria-label="Ver la ficha del ${esc(S.nombre(c))} de ${c.anio}">
          <img src="${esc(srcCoche(c))}" alt="${esc(S.nombre(c))} ${esc(c.version)}, ${c.anio}" width="${r ? r.w : 1080}" height="${r ? r.h : 1080}" decoding="async" draggable="false">
        </a>
      </div></div>`;
    return d;
  }

  function pintarInfo(c, anima) {
    const S = window.Stock;
    const dgt = c.etiqueta && c.etiqueta !== "Sin etiqueta"
      ? `<li class="esc__dgt" style="--c:${S.ETIQUETAS[c.etiqueta]}" title="Etiqueta DGT ${esc(S.etqTxt(c))}${c.etiqueta_estimada ? " (estimada)" : ""}"><span>${esc(c.etiqueta)}</span>DGT</li>` : "";
    info.innerHTML = `<p class="esc__version">${esc(c.version)}</p>
      <ul class="esc__datos"><li>${S.ICO.anio}${c.anio}</li><li>${S.ICO.km}${esc(S.km(c.km))}</li><li>${S.ICO.cambio}${esc(c.cambio)}</li><li>${S.ICO.comb}${esc(c.combustible)}</li>${dgt}</ul>
      <div class="esc__accion">
        ${S.conPrecio(c)
          ? `<p class="esc__precio"><b>${esc(S.eur(c.precio))} €</b><span>o ${esc(S.eur(S.cuotaTarjeta(c)))} €/mes*</span></p>`
          : '<p class="esc__precio esc__precio--c">Precio a consultar</p>'}
        <a class="btn btn--negro btn--grande" href="#coche/${esc(c.id)}">Ver ficha</a>
        <a class="btn btn--borde btn--grande" href="#contacto" data-cita="${esc(c.id)}">Pedir cita</a>
      </div>`;
    if (anima && !reducido) info.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: 180, easing: EASE, fill: "backwards" });
  }

  // "Pedir cita": como en la ficha, deja el coche elegido en el formulario de contacto
  info.addEventListener("click", (e) => {
    const a = e.target.closest("[data-cita]");
    if (!a) return;
    const c = st.lista.find((x) => x.id === a.dataset.cita);
    if (!c) return;
    $("k-coche").value = c.id;
    $("k-mensaje").value = $("k-mensaje").value || `Me gustaría ver el ${window.Stock.nombre(c)} ${c.version} (${c.anio}).`;
  });

  function pintarTipos() {
    const S = window.Stock, base = S.salvo("categoria"), act = S.tipoActual(), otros = S.estado.otros || 0;
    const chip = (t, txt, n) => `<button type="button" class="esc__tipo" data-tipo="${esc(t)}" aria-pressed="${act === t}"${n ? "" : " disabled"}>${esc(txt)}<small>${n}</small></button>`;
    tipos.innerHTML = chip("", "Todos", base.length) +
      S.porCategoria().map((t) => chip(t, S.PLURAL[t] || t, base.filter((c) => c.categoria === t).length)).join("") +
      (otros ? `<span class="esc__otros">${otros} ${otros === 1 ? "filtro más" : "filtros más"} · <button type="button" data-quitar>Quitar</button> · <button type="button" data-lista>Ver lista</button></span>` : "");
  }
  tipos.addEventListener("click", (e) => {
    const S = window.Stock, b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-quitar")) return S.aplicar({}, false);
    if (b.hasAttribute("data-lista")) return vista(1, true);
    S.soloTipo(b.dataset.tipo === S.tipoActual() ? "" : b.dataset.tipo);
  });

  function pintarTira() {
    const S = window.Stock;
    tira.innerHTML = st.lista.map((c, k) => `<button type="button" class="esc__mini" data-k="${k}" tabindex="-1" aria-label="${esc(S.nombre(c))}, ${c.anio}">
      <img src="${esc(srcMini(c))}" alt="" width="132" height="76" loading="lazy" draggable="false"><span>${esc(c.modelo)}</span></button>`).join("");
  }
  function marcarTira(sinAnim) {
    [...tira.children].forEach((b, k) => {
      const on = k === st.i;
      b.classList.toggle("activo", on);
      b.tabIndex = on ? 0 : -1;
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    const b = tira.children[st.i];
    if (b) tira.scrollTo({ left: b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: sinAnim || reducido ? "auto" : "smooth" });
    const n = st.lista.length;
    cuenta.innerHTML = n ? `<b>${String(st.i + 1).padStart(2, "0")}</b>/ ${String(n).padStart(2, "0")}` : "";
  }
  tira.addEventListener("click", (e) => {
    const b = e.target.closest(".esc__mini");
    if (b) mostrar(+b.dataset.k, +b.dataset.k > st.i ? 1 : -1);
  });

  // el fondo toma el tono del coche (los blancos, grises y negros lo dejan neutro)
  function tinte(c) {
    const r = recorte(c), t = r && r.tono;
    if (t) {
      let h = t.h;
      h += 360 * Math.round((st.matiz - h) / 360); // por el camino corto de la rueda de color
      st.matiz = h;
      marco.style.setProperty("--th", h);
      marco.style.setProperty("--ts", Math.round(30 + t.s * 55));
    } else marco.style.setProperty("--ts", 0);
  }

  /* ------------------------------------------------------------ animación de entrada y salida */
  function animar(el, frames, opts) {
    const a = el.animate(frames, Object.assign({ fill: "both", easing: EASE }, opts));
    st.anim.push(a);
    return a;
  }
  function entrar(capa, dir) {
    const n = capa.querySelector(".esc__n"), c = capa.querySelector(".esc__c");
    const nombre = animar(n, [{ opacity: 0, transform: `translateX(${-dir * 9}%)`, filter: "blur(12px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 1000 });
    const coche = animar(c, [{ opacity: 0, transform: `translateX(${dir * 26}%) scale(1.05)`, filter: "blur(10px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 850, delay: 70 });
    [nombre, coche].forEach((a) => (a.onfinish = () => a.cancel())); // al final el estado normal ya es el de destino
  }
  function salir(capa, dir) {
    capa.classList.add("saliendo");
    const n = capa.querySelector(".esc__n"), c = capa.querySelector(".esc__c");
    const a = animar(n, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: `translateX(${dir * 9}%)`, filter: "blur(10px)" }], { duration: 520, easing: "ease-in" });
    const b = animar(c, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: `translateX(${-dir * 22}%) scale(.96)`, filter: "blur(8px)" }], { duration: 520, easing: "ease-in" });
    Promise.all([a.finished, b.finished]).then(() => capa.remove(), () => capa.remove());
  }
  function terminarAnimaciones() {
    st.anim.forEach((a) => {
      try { a.finish(); } catch (e) { /* ya terminada */ }
    });
    st.anim = [];
    escena.querySelectorAll(".esc__capa.saliendo").forEach((c) => c.remove());
  }

  /* ------------------------------------------------------------ mostrar un coche */
  function mostrar(i, dir, anima = true) {
    const c = st.lista[i];
    if (!c) return;
    terminarAnimaciones();
    const vieja = capaActual();
    st.i = i;
    st.id = c.id;
    const capa = crearCapa(c);
    escena.insertBefore(capa, $("esc-ant"));
    ajustarNombre(capa);
    tinte(c);
    ilus.hidden = !(recorte(c) && recorte(c).origen === "ia"); // las imágenes de IA se avisan como ilustrativas
    pintarInfo(c, anima);
    marcarTira(!anima);
    vivo.textContent = `${window.Stock.nombre(c)} ${c.anio}, coche ${i + 1} de ${st.lista.length}`;
    if (!anima || reducido || st.espera) {
      if (vieja) vieja.remove();
    } else {
      entrar(capa, dir || 1);
      if (vieja) salir(vieja, dir || 1);
    }
    precargar(i);
  }
  const ir = (dir) => st.lista.length > 1 && mostrar((st.i + dir + st.lista.length) % st.lista.length, dir);

  // los vecinos se descargan antes de que se pidan
  function precargar(i) {
    const n = st.lista.length;
    [1, -1, 2].forEach((d) => {
      const c = st.lista[(i + d + n) % n];
      if (c) new Image().src = srcCoche(c);
    });
  }

  function vacio() {
    terminarAnimaciones();
    escena.querySelectorAll(".esc__capa, .esc__vacio").forEach((c) => c.remove());
    st.id = null;
    ilus.hidden = true;
    marco.classList.add("sin-coches");
    marco.style.setProperty("--ts", 0);
    info.innerHTML = "";
    tira.innerHTML = "";
    cuenta.innerHTML = "";
    const d = document.createElement("div");
    d.className = "esc__vacio";
    d.innerHTML = '<p>Ahora mismo no tenemos un coche con esos filtros.</p><button type="button" class="btn btn--negro">Quitar filtros</button>';
    d.querySelector("button").addEventListener("click", () => window.Stock.aplicar({}, false));
    escena.insertBefore(d, $("esc-ant"));
    vivo.textContent = "Ningún coche coincide con los filtros";
  }

  // la lista cambia (filtros o tipo): se mantiene el coche si sigue en ella; si no, empieza por el primero
  function alCambiarLista() {
    if (!st.listo) return;
    const S = window.Stock;
    st.lista = S.estado.lista || [];
    pintarTipos();
    pintarTira();
    escena.querySelectorAll(".esc__vacio").forEach((e) => e.remove());
    marco.classList.remove("sin-coches");
    if (!st.lista.length) return vacio();
    const k = st.lista.findIndex((c) => c.id === st.id);
    if (k >= 0) {
      st.i = k;
      marcarTira(true);
      return;
    }
    mostrar(0, 1, st.id !== null);
  }
  document.addEventListener("stock:pintado", alCambiarLista);

  /* ------------------------------------------------------------ mandos: flechas, teclado, deslizar, ratón */
  $("esc-ant").addEventListener("click", () => ir(-1));
  $("esc-sig").addEventListener("click", () => ir(1));
  marco.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k !== "ArrowLeft" && k !== "ArrowRight" && k !== "Home" && k !== "End") return;
    e.preventDefault();
    if (k === "Home") mostrar(0, -1);
    else if (k === "End") mostrar(st.lista.length - 1, 1);
    else ir(k === "ArrowRight" ? 1 : -1);
    if (e.target.closest(".esc__tira") && tira.children[st.i]) tira.children[st.i].focus({ preventScroll: true });
  });

  let arr = null, arrastro = false;
  escena.addEventListener("pointerdown", (e) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || e.target.closest(".esc__flecha")) return;
    arr = { x: e.clientX, y: e.clientY, id: e.pointerId, mov: false, dx: 0 };
  });
  escena.addEventListener("pointermove", (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
    if (!arr.mov) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; // lo vertical es del scroll de la página
      arr.mov = true;
      marco.classList.add("arrastra");
      try { escena.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    }
    arr.dx = dx;
    marco.style.setProperty("--dx", dx.toFixed(0));
  });
  const soltar = () => {
    if (!arr) return;
    const { dx, mov } = arr;
    arr = null;
    marco.classList.remove("arrastra");
    marco.style.setProperty("--dx", 0);
    if (mov) {
      arrastro = true;
      setTimeout(() => (arrastro = false), 0);
      if (Math.abs(dx) > 70) ir(dx < 0 ? 1 : -1);
    }
  };
  escena.addEventListener("pointerup", soltar);
  escena.addEventListener("pointercancel", soltar);
  escena.addEventListener("click", (e) => { // un arrastre no abre la ficha
    if (arrastro) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  escena.addEventListener("dragstart", (e) => e.preventDefault());

  if (!reducido && matchMedia("(hover: hover)").matches) { // el coche y el nombre se mueven un poco con el ratón (en sentidos contrarios)
    let raf = 0, mx = 0, my = 0;
    marco.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || arr) return;
      const r = escena.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      raf = raf || requestAnimationFrame(() => {
        raf = 0;
        marco.style.setProperty("--mx", mx.toFixed(3));
        marco.style.setProperty("--my", my.toFixed(3));
      });
    });
    marco.addEventListener("pointerleave", () => {
      marco.style.setProperty("--mx", 0);
      marco.style.setProperty("--my", 0);
    });
  }

  /* ------------------------------------------------------------ arranque */
  async function iniciar() {
    st.recortes = await cargarRecortes();
    const nota = marco.parentElement.querySelector(".esc__nota");
    if (nota && Object.values(st.recortes).some((r) => r.origen === "ia")) {
      nota.textContent = "Imágenes ilustrativas generadas con IA a partir de las fotos de cada coche; las fotos reales están en su ficha. Precio a consultar salvo que se indique.";
    }
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
    st.listo = true;
    // la primera vez, el coche "llega" cuando el escaparate entra en pantalla
    st.espera = !reducido && "IntersectionObserver" in window;
    marco.classList.toggle("espera", st.espera);
    alCambiarLista();
    if (!st.espera) return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const capa = capaActual();
      st.espera = false;
      if (!capa) return marco.classList.remove("espera");
      const img = capa.querySelector("img");
      Promise.race([img.decode ? img.decode() : Promise.resolve(), new Promise((r) => setTimeout(r, 700))]).catch(() => {}).then(() => {
        entrar(capa, 1); // la animación toma el relevo del estado oculto en el mismo instante: sin parpadeo
        pintarInfo(st.lista[st.i], true);
        marco.classList.remove("espera");
      });
    }, { threshold: 0.3 });
    io.observe(marco);
  }
  document.addEventListener("stock:listo", iniciar);
})();
