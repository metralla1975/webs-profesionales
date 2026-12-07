/* Stock: carga data/coches.json, pinta filtros, tarjetas y ficha (galería + giro 360°),
 * y genera los datos estructurados schema.org/Car. */
(function () {
  "use strict";

  const WA = "34600000412";
  const ETIQUETAS = { "0": "#1d6fd8", "ECO": "#2c9f8e", "C": "#2f9e44", "B": "#e2b100" };
  const $ = (id) => document.getElementById(id);
  const eur = (v) => new Intl.NumberFormat("es-ES").format(v);
  const km = (v) => new Intl.NumberFormat("es-ES").format(v) + " km";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const st = { coches: [], conf: {}, f: {} };
  const ruta = (c, n, peque) => `img/coches/${c.id}/${String(n).padStart(2, "0")}${peque ? "-s" : ""}.webp`;
  const nombre = (c) => `${c.marca} ${c.modelo}`;
  const cuotaTarjeta = (c) => {
    const f = st.conf;
    return Math.round(window.Fin.cuota(c.precio - (f.entrada_tarjeta || 0), f.meses_tarjeta || 84));
  };
  const esNuevo = (c) => (Date.now() - new Date(c.alta).getTime()) / 864e5 < 10;

  async function iniciar() {
    let datos;
    try {
      const r = await fetch("data/coches.json");
      datos = await r.json();
    } catch (e) {
      $("stock-resumen").textContent = "No se ha podido cargar el stock. Llámanos al 983 000 412.";
      return;
    }
    st.coches = datos.coches;
    st.conf = datos.financiacion || {};
    window.Fin.configurar(st.conf);
    montarFiltros();
    pintar();
    ldJson();
    // selector del formulario de contacto y marcas para la tasación
    const sel = $("k-coche");
    st.coches.forEach((c) => sel.add(new Option(`${nombre(c)} · ${eur(c.precio)} €`, c.id)));
    const dl = $("lista-marcas");
    ["Audi", "BMW", "Citroën", "Dacia", "Fiat", "Ford", "Honda", "Hyundai", "Kia", "Mazda", "Mercedes-Benz", "Nissan", "Opel",
      "Peugeot", "Renault", "Seat", "Skoda", "Tesla", "Toyota", "Volkswagen", "Volvo"].forEach((m) => dl.append(new Option(m)));
    document.dispatchEvent(new CustomEvent("stock:listo"));
  }

  /* ------------------------------------------------------------ filtros */
  function montarFiltros() {
    const cs = st.coches;
    const uniq = (k) => [...new Set(cs.map((c) => c[k]))];
    uniq("marca").sort().forEach((m) => $("f-marca").add(new Option(m, m)));
    uniq("anio").sort((a, b) => b - a).forEach((a) => $("f-anio").add(new Option(a, a)));
    const pmax = Math.ceil(Math.max(...cs.map((c) => c.precio)) / 1000) * 1000;
    const pmin = Math.floor(Math.min(...cs.map((c) => c.precio)) / 1000) * 1000;
    Object.assign($("f-precio"), { min: pmin, max: pmax, value: pmax });
    const kmax = Math.ceil(Math.max(...cs.map((c) => c.km)) / 10000) * 10000;
    Object.assign($("f-km"), { min: 10000, max: kmax, value: kmax });
    const chips = (id, vals, nom) => {
      const fs = $(id);
      vals.forEach((v) => {
        const l = document.createElement("label");
        l.className = "chip";
        l.innerHTML = `<input type="checkbox" name="${nom}" value="${esc(v)}"><span>${esc(v === "0" ? "0 emisiones" : v)}</span>`;
        fs.append(l);
      });
    };
    chips("f-combustible", uniq("combustible"), "combustible");
    chips("f-cambio", uniq("cambio"), "cambio");
    chips("f-etiqueta", ["0", "ECO", "C", "B"].filter((e) => cs.some((c) => c.etiqueta === e)), "etiqueta");
    $("filtros").addEventListener("input", pintar);
    $("filtros").addEventListener("change", pintar);
    $("f-limpiar").addEventListener("click", () => {
      $("filtros").reset();
      $("f-precio").value = $("f-precio").max;
      $("f-km").value = $("f-km").max;
      pintar();
    });
  }

  function leerFiltros() {
    const marcados = (n) => [...document.querySelectorAll(`input[name="${n}"]:checked`)].map((i) => i.value);
    return {
      marca: $("f-marca").value, anio: +$("f-anio").value || 0, precio: +$("f-precio").value, km: +$("f-km").value,
      combustible: marcados("combustible"), cambio: marcados("cambio"), etiqueta: marcados("etiqueta"), orden: $("f-orden").value,
    };
  }

  function relleno(r) {
    r.style.setProperty("--p", ((r.value - r.min) / (r.max - r.min || 1)) * 100 + "%");
  }

  /* ------------------------------------------------------------ rejilla */
  function pintar() {
    const f = leerFiltros();
    relleno($("f-precio"));
    relleno($("f-km"));
    $("o-precio").textContent = eur(f.precio) + " €";
    $("o-km").textContent = km(f.km);
    let lista = st.coches.filter((c) =>
      (!f.marca || c.marca === f.marca) && c.anio >= f.anio && c.precio <= f.precio && c.km <= f.km &&
      (!f.combustible.length || f.combustible.includes(c.combustible)) &&
      (!f.cambio.length || f.cambio.includes(c.cambio)) &&
      (!f.etiqueta.length || f.etiqueta.includes(c.etiqueta)));
    const ord = {
      "novedad": (a, b) => new Date(b.alta) - new Date(a.alta),
      "precio-asc": (a, b) => a.precio - b.precio,
      "precio-desc": (a, b) => b.precio - a.precio,
      "km-asc": (a, b) => a.km - b.km,
    }[f.orden];
    lista.sort(ord);
    const n = lista.length;
    $("stock-resumen").textContent = n
      ? `${n} ${n === 1 ? "coche disponible" : "coches disponibles"}`
      : "Ningún coche coincide con los filtros.";
    const ul = $("rejilla");
    ul.innerHTML = "";
    if (!n) {
      ul.innerHTML = `<li class="vacio">No tenemos ahora mismo un coche con esos filtros.<br>Cuéntanos qué buscas y te avisamos cuando entre: <a href="#contacto" data-offset="72">contacto</a>.</li>`;
      return;
    }
    const frag = document.createDocumentFragment();
    lista.forEach((c) => {
      const li = document.createElement("li");
      li.className = "tarjeta";
      li.innerHTML = `
        <button class="tarjeta__boton" type="button" data-id="${esc(c.id)}" data-cursor="Ver" aria-label="Ver ficha: ${esc(nombre(c))}, ${eur(c.precio)} euros">
          <div class="tarjeta__foto">
            <img src="${ruta(c, 1, true)}" alt="${esc(nombre(c))} ${esc(c.color)} (imagen de ejemplo)" loading="lazy" width="720" height="480">
            <span class="tarjeta__etiqueta" style="--c:${ETIQUETAS[c.etiqueta]}" title="Etiqueta DGT ${esc(c.etiqueta)}">${esc(c.etiqueta)}</span>
            ${esNuevo(c) ? '<span class="tarjeta__nuevo">Recién llegado</span>' : ""}
          </div>
          <div class="tarjeta__cuerpo">
            <h3 class="tarjeta__titulo">${esc(nombre(c))}</h3>
            <p class="tarjeta__version">${esc(c.version)}</p>
            <ul class="chips-info"><li>${km(c.km)}</li><li>${c.anio}</li><li>${esc(c.combustible)}</li><li>${esc(c.cambio)}</li></ul>
            <div class="tarjeta__precios">
              <span class="precio">${eur(c.precio)} €</span>
              <span class="cuota">${eur(cuotaTarjeta(c))} €<small>/mes*</small></span>
            </div>
          </div>
        </button>`;
      frag.append(li);
    });
    ul.append(frag);
  }

  /* ------------------------------------------------------------ ficha */
  const ficha = { c: null, foto: 1, giro: { imgs: [], i: 0, cargado: false } };

  function abrir(id) {
    const c = st.coches.find((x) => x.id === id);
    if (!c) return;
    ficha.c = c;
    $("ficha-kicker").textContent = `${c.carroceria} · ${c.color}`;
    $("ficha-titulo").textContent = nombre(c);
    $("ficha-version").textContent = c.version;
    $("ficha-precio").textContent = eur(c.precio) + " €";
    $("ficha-cuota").textContent = eur(cuotaTarjeta(c)) + " €/mes";
    $("ficha-chips").innerHTML = [km(c.km), c.anio, c.combustible, c.cambio, `${c.cv} CV`, `Etiqueta ${c.etiqueta === "0" ? "0 emisiones" : c.etiqueta}`,
      `${c.puertas} puertas`].map((t) => `<li>${esc(t)}</li>`).join("");
    $("ficha-equipo").innerHTML = c.equipamiento.map((e) => `<li>${esc(e)}</li>`).join("");
    const h = c.historial;
    $("ficha-historial").innerHTML = [["Propietarios", h.propietarios], ["Revisiones", h.libro_revisiones], ["ITV", h.itv],
      ["Kilometraje", h.kilometraje], ["Origen", h.origen], ["Siniestros", h.accidentes]]
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
    $("ficha-garantia").textContent = `${c.garantia_meses} meses de garantía incluida (motor, caja de cambios y electrónica), ampliable hasta 36 meses. Devolución en 14 días o 1.000 km.`;
    const txt = `Hola, me interesa el ${nombre(c)} ${c.version} (${c.anio}, ${km(c.km)}) de ${eur(c.precio)} € que he visto en la web.`;
    $("ficha-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
    // galería
    const minis = $("ficha-minis");
    minis.innerHTML = "";
    for (let i = 1; i <= c.fotos; i++) {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" data-foto="${i}" aria-label="Foto ${i} de ${c.fotos}"><img src="${ruta(c, i, true)}" alt="" loading="lazy" width="720" height="480"></button>`;
      minis.append(li);
    }
    verFoto(1);
    modo("galeria");
    ficha.giro = { imgs: [], i: 0, cargado: false };
    $("giro").classList.remove("usado");
    $("giro-img").removeAttribute("src");
    const d = $("ficha");
    d.showModal();
    $("ficha-cerrar").focus();
    document.documentElement.classList.add("modal-abierto");
    window.Lenis && window.__lenis && window.__lenis.stop();
  }

  function verFoto(i) {
    const c = ficha.c;
    ficha.foto = ((i - 1 + c.fotos) % c.fotos) + 1;
    const img = $("ficha-foto");
    img.src = ruta(c, ficha.foto);
    img.alt = `${nombre(c)}, foto ${ficha.foto} de ${c.fotos} (imagen de ejemplo)`;
    document.querySelectorAll("#ficha-minis button").forEach((b) => b.setAttribute("aria-current", +b.dataset.foto === ficha.foto ? "true" : "false"));
  }

  function modo(m) {
    $("ficha-galeria").hidden = m !== "galeria";
    $("ficha-giro").hidden = m !== "giro";
    $("tab-galeria").setAttribute("aria-selected", m === "galeria");
    $("tab-giro").setAttribute("aria-selected", m === "giro");
    if (m === "giro") cargarGiro();
  }

  function cargarGiro() {
    const c = ficha.c, g = ficha.giro;
    if (g.cargado) return;
    g.cargado = true;
    let listos = 0;
    const barra = $("giro-carga").firstElementChild;
    barra.style.width = "0";
    for (let i = 1; i <= c.giro360; i++) {
      const im = new Image();
      im.onload = im.onerror = () => {
        listos++;
        barra.style.width = (listos / c.giro360) * 100 + "%";
        if (listos === c.giro360) setTimeout(() => (barra.style.width = "0"), 400);
      };
      im.src = `img/coches/${c.id}/360/${String(i).padStart(2, "0")}.webp`;
      g.imgs[i - 1] = im;
    }
    verGiro(0);
  }

  function verGiro(i) {
    const c = ficha.c, g = ficha.giro;
    const n = c.giro360;
    g.i = ((Math.round(i) % n) + n) % n;
    const img = $("giro-img");
    img.src = g.imgs[g.i] ? g.imgs[g.i].src : `img/coches/${c.id}/360/${String(g.i + 1).padStart(2, "0")}.webp`;
    img.alt = `${nombre(c)}, vista 360°, posición ${g.i + 1} de ${n} (imagen de ejemplo)`;
  }

  function montarFicha() {
    $("rejilla").addEventListener("click", (e) => {
      const b = e.target.closest(".tarjeta__boton");
      if (b) abrir(b.dataset.id);
    });
    const d = $("ficha");
    const cerrar = () => d.close();
    $("ficha-cerrar").addEventListener("click", cerrar);
    d.addEventListener("click", (e) => { if (e.target === d) cerrar(); });
    d.addEventListener("close", () => {
      document.documentElement.classList.remove("modal-abierto");
      window.__lenis && window.__lenis.start();
    });
    $("foto-ant").addEventListener("click", () => verFoto(ficha.foto - 1));
    $("foto-sig").addEventListener("click", () => verFoto(ficha.foto + 1));
    $("ficha-minis").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) verFoto(+b.dataset.foto);
    });
    // deslizar la foto en móvil
    let x0 = null;
    $("ficha-foto").addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    $("ficha-foto").addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) verFoto(ficha.foto + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    document.querySelectorAll(".ficha__modos button").forEach((b) => b.addEventListener("click", () => modo(b.dataset.modo)));
    $("ficha").addEventListener("keydown", (e) => {
      if (!$("ficha-galeria").hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight") && e.target.tagName !== "SUMMARY") {
        verFoto(ficha.foto + (e.key === "ArrowRight" ? 1 : -1));
      }
    });
    // giro 360: arrastrar con ratón o dedo
    const giro = $("giro");
    let arrastre = null;
    giro.addEventListener("pointerdown", (e) => {
      arrastre = { x: e.clientX, i: ficha.giro.i };
      giro.setPointerCapture(e.pointerId);
      giro.classList.add("usado");
    });
    giro.addEventListener("pointermove", (e) => {
      if (!arrastre) return;
      const paso = giro.clientWidth / ficha.c.giro360 / 1.1;
      verGiro(arrastre.i - (e.clientX - arrastre.x) / paso);
    });
    const fin = () => (arrastre = null);
    giro.addEventListener("pointerup", fin);
    giro.addEventListener("pointercancel", fin);
    giro.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        giro.classList.add("usado");
        verGiro(ficha.giro.i + (e.key === "ArrowRight" ? 1 : -1));
      }
    });
    $("ficha-visita").addEventListener("click", () => {
      $("k-coche").value = ficha.c.id;
      $("k-mensaje").value = $("k-mensaje").value || `Me gustaría ver el ${nombre(ficha.c)}.`;
      d.close();
    });
  }

  /* ------------------------------------------------------------ schema.org/Car */
  function ldJson() {
    const base = location.origin && location.origin !== "null" ? location.origin + location.pathname.replace(/[^/]*$/, "") : "";
    const items = st.coches.map((c) => ({
      "@context": "https://schema.org",
      "@type": "Car",
      name: `${nombre(c)} ${c.version}`,
      brand: { "@type": "Brand", name: c.marca },
      model: c.modelo,
      vehicleConfiguration: c.version,
      bodyType: c.carroceria,
      color: c.color,
      vehicleModelDate: String(c.anio),
      mileageFromOdometer: { "@type": "QuantitativeValue", value: c.km, unitCode: "KMT" },
      fuelType: c.combustible,
      vehicleTransmission: c.cambio,
      numberOfDoors: c.puertas,
      seatingCapacity: c.plazas,
      itemCondition: "https://schema.org/UsedCondition",
      image: base + ruta(c, 1),
      offers: {
        "@type": "Offer", price: c.precio, priceCurrency: "EUR", availability: "https://schema.org/InStock",
        seller: { "@type": "AutoDealer", name: "Vértice Motor" },
      },
    }));
    $("ld-coches").textContent = JSON.stringify(items);
  }

  document.addEventListener("DOMContentLoaded", () => {
    montarFicha();
    iniciar();
  });
  window.Stock = { abrir, estado: st };
})();
