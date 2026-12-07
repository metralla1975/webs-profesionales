/* Stock: carga data/coches.json, pinta filtros, tarjetas y ficha (galería + giro 360°),
 * y genera los datos estructurados schema.org/Car. */
(function () {
  "use strict";

  const WA = "34608174961";
  const TIENDA = "Huertas Premium Cars";
  const ETIQUETAS = { "0": "#1d6fd8", "ECO": "#2c9f8e", "C": "#2f9e44", "B": "#e2b100", "Sin etiqueta": "#6b6f78" };
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => [...document.querySelectorAll(sel)];
  const eur = (v) => window.Fin.eur(v);
  const km = (v) => window.Fin.eur(v) + " km";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const st = { coches: [], conf: {}, f: {} };
  const ruta = (c, n, peque) => `img/coches/${c.id}/${String(n).padStart(2, "0")}${peque ? "-s" : ""}.webp`;
  const nombre = (c) => `${c.marca} ${c.modelo}`;
  const conPrecio = (c) => typeof c.precio === "number" && c.precio > 0;
  const precioTxt = (c) => (conPrecio(c) ? eur(c.precio) + " €" : "Consultar precio");
  const cuotaTarjeta = (c) => {
    const f = st.conf;
    return Math.round(window.Fin.cuota(c.precio - (f.entrada_tarjeta || 0), f.meses_tarjeta || 84));
  };
  const esNuevo = (c) => !!c.alta && (Date.now() - new Date(c.alta).getTime()) / 864e5 < 7;

  async function iniciar() {
    let datos;
    try {
      const r = await fetch("data/coches.json");
      datos = await r.json();
    } catch (e) {
      $("stock-resumen").textContent = "No se ha podido cargar el stock. Llámanos al 608 174 961.";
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
    st.coches.forEach((c) => sel.add(new Option(`${nombre(c)} ${c.version} · ${c.anio}`, c.id)));
    const cont = $("contador-stock");
    if (cont) cont.dataset.hasta = st.coches.length;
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
    // con menos de 3 precios publicados el filtro de precio no tiene sentido: se oculta
    const precios = cs.filter(conPrecio).map((c) => c.precio);
    st.filtroPrecio = precios.length >= 3;
    $("f-precio-campo").hidden = !st.filtroPrecio;
    if (!precios.length) $$("#f-orden option[value^=precio]").forEach((o) => o.remove());
    const pmax = precios.length ? Math.ceil(Math.max(...precios) / 1000) * 1000 : 0;
    const pmin = precios.length ? Math.floor(Math.min(...precios) / 1000) * 1000 : 0;
    Object.assign($("f-precio"), { min: pmin, max: pmax, value: pmax });
    const kmax = Math.ceil(Math.max(...cs.map((c) => c.km)) / 10000) * 10000;
    Object.assign($("f-km"), { min: 10000, max: kmax, value: kmax });
    const chips = (id, vals, nom) => {
      const fs = $(id);
      fs.hidden = vals.length < 2; // una sola opción no filtra nada
      vals.forEach((v) => {
        const l = document.createElement("label");
        l.className = "chip";
        l.innerHTML = `<input type="checkbox" name="${nom}" value="${esc(v)}"><span>${esc(v === "0" ? "0 emisiones" : v)}</span>`;
        fs.append(l);
      });
    };
    const ordenCat = ["Turismo", "SUV y 4x4", "Todoterreno", "Furgoneta"];
    chips("f-categoria", uniq("categoria").sort((a, b) => ordenCat.indexOf(a) - ordenCat.indexOf(b)), "categoria");
    chips("f-combustible", uniq("combustible"), "combustible");
    chips("f-cambio", uniq("cambio"), "cambio");
    chips("f-etiqueta", ["0", "ECO", "C", "B", "Sin etiqueta"].filter((e) => cs.some((c) => c.etiqueta === e)), "etiqueta");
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
      categoria: marcados("categoria"), combustible: marcados("combustible"), cambio: marcados("cambio"), etiqueta: marcados("etiqueta"), orden: $("f-orden").value,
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
    const precioOk = (c) => !st.filtroPrecio || !conPrecio(c) || c.precio <= f.precio;
    $("o-km").textContent = km(f.km);
    let lista = st.coches.filter((c) =>
      (!f.marca || c.marca === f.marca) && c.anio >= f.anio && precioOk(c) && c.km <= f.km &&
      (!f.categoria.length || f.categoria.includes(c.categoria)) &&
      (!f.combustible.length || f.combustible.includes(c.combustible)) &&
      (!f.cambio.length || f.cambio.includes(c.cambio)) &&
      (!f.etiqueta.length || f.etiqueta.includes(c.etiqueta)));
    const ord = {
      "novedad": (a, b) => (b.ref || 0) - (a.ref || 0) || new Date(b.alta || 0) - new Date(a.alta || 0),
      // los coches sin precio publicado van al final
      "precio-asc": (a, b) => (conPrecio(a) ? a.precio : Infinity) - (conPrecio(b) ? b.precio : Infinity),
      "precio-desc": (a, b) => (conPrecio(b) ? b.precio : -1) - (conPrecio(a) ? a.precio : -1),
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
        <button class="tarjeta__boton" type="button" data-id="${esc(c.id)}" data-cursor="Ver" aria-label="Ver ficha: ${esc(nombre(c))} ${esc(c.version)}, ${c.anio}, ${esc(precioTxt(c))}">
          <div class="tarjeta__foto">
            <img src="${ruta(c, 1, true)}" alt="${esc(nombre(c))} ${esc(c.version)}" loading="lazy" width="540" height="540">
            <span class="tarjeta__etiqueta" style="--c:${ETIQUETAS[c.etiqueta]}" title="Etiqueta DGT ${esc(c.etiqueta)}${c.etiqueta_estimada ? " (estimada)" : ""}">${esc(c.etiqueta === "Sin etiqueta" ? "—" : c.etiqueta)}</span>
            <span class="tarjeta__tipo">${esc(c.categoria || "")}</span>
            ${esNuevo(c) ? '<span class="tarjeta__nuevo">Recién llegado</span>' : ""}
          </div>
          <div class="tarjeta__cuerpo">
            <h3 class="tarjeta__titulo">${esc(nombre(c))}</h3>
            <p class="tarjeta__version">${esc(c.version)}</p>
            <ul class="chips-info"><li>${km(c.km)}</li><li>${c.anio}</li><li>${esc(c.combustible)}</li><li>${esc(c.cambio)}</li></ul>
            <div class="tarjeta__precios">
              ${conPrecio(c)
                ? `<span class="precio">${eur(c.precio)} €</span><span class="cuota">${eur(cuotaTarjeta(c))} €<small>/mes*</small></span>`
                : `<span class="precio precio--consultar">Consultar precio</span><span class="cuota cuota--texto">Financiación a medida</span>`}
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
    $("ficha-kicker").textContent = [c.categoria, c.historial && c.historial.origen === "Nacional" ? "Nacional" : ""].filter(Boolean).join(" · ");
    $("ficha-titulo").textContent = nombre(c);
    $("ficha-version").textContent = c.version;
    $("ficha-precio").textContent = precioTxt(c);
    $("ficha-precio-nota").textContent = conPrecio(c) ? "al contado" : "llámanos o escríbenos";
    $("ficha-cuota-caja").hidden = !conPrecio(c);
    if (conPrecio(c)) $("ficha-cuota").textContent = eur(cuotaTarjeta(c)) + " €/mes";
    const etq = c.etiqueta === "Sin etiqueta" ? "Sin etiqueta DGT" : `Etiqueta ${c.etiqueta === "0" ? "0 emisiones" : c.etiqueta}`;
    $("ficha-chips").innerHTML = [km(c.km), c.anio, c.combustible, c.cambio, c.cv && `${c.cv} CV`,
      etq + (c.etiqueta_estimada ? " (estimada)" : ""), c.plazas && `${c.plazas} plazas`, c.puertas && `${c.puertas} puertas`]
      .filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join("");
    $("ficha-resumen").textContent = c.resumen || "";
    $("ficha-resumen").hidden = !c.resumen;
    $("ficha-equipo").innerHTML = c.equipamiento.map((e) => `<li>${esc(e)}</li>`).join("");
    const h = c.historial;
    $("ficha-historial").innerHTML = [["Propietarios", h.propietarios], ["Mantenimiento", h.libro_revisiones], ["ITV", h.itv],
      ["Kilometraje", h.kilometraje], ["Origen", h.origen], ["Siniestros", h.accidentes]]
      .filter(([, v]) => v != null).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
    $("ficha-garantia").textContent = `${c.garantia_meses} meses de garantía incluida. Vehículo revisado antes de la entrega, con envío disponible a toda España.`;
    const txt = `Hola, me interesa el ${nombre(c)} ${c.version} (${c.anio}, ${km(c.km)})` +
      (conPrecio(c) ? ` de ${eur(c.precio)} €` : "") + " que he visto en la web. ¿Me podéis dar más información?";
    $("ficha-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
    // galería
    const minis = $("ficha-minis");
    minis.innerHTML = "";
    for (let i = 1; i <= c.fotos; i++) {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" data-foto="${i}" aria-label="Foto ${i} de ${c.fotos}"><img src="${ruta(c, i, true)}" alt="" loading="lazy" width="540" height="540"></button>`;
      minis.append(li);
    }
    verFoto(1);
    // la pestaña 360° solo aparece si el coche tiene fotos de giro
    $("ficha-modos").hidden = !(c.giro360 > 0);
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
    img.alt = `${nombre(c)} ${c.version}, foto ${ficha.foto} de ${c.fotos}`;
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
    img.alt = `${nombre(c)}, vista 360°, posición ${g.i + 1} de ${n}`;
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
      $("k-mensaje").value = $("k-mensaje").value || `Me gustaría ver el ${nombre(ficha.c)} ${ficha.c.version} (${ficha.c.anio}).`;
      d.close();
    });
  }

  /* ------------------------------------------------------------ schema.org/Car */
  function ldJson() {
    const base = location.origin && location.origin !== "null" ? location.origin + location.pathname.replace(/[^/]*$/, "") : "";
    const limpio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
    const items = st.coches.map((c) => limpio({
      "@context": "https://schema.org",
      "@type": "Car",
      name: `${nombre(c)} ${c.version}`,
      brand: { "@type": "Brand", name: c.marca },
      model: c.modelo,
      vehicleConfiguration: c.version,
      bodyType: c.categoria,
      vehicleModelDate: String(c.anio),
      mileageFromOdometer: { "@type": "QuantitativeValue", value: c.km, unitCode: "KMT" },
      fuelType: c.combustible,
      vehicleTransmission: c.cambio,
      seatingCapacity: c.plazas,
      itemCondition: "https://schema.org/UsedCondition",
      image: base + ruta(c, 1),
      offers: limpio({
        "@type": "Offer", price: conPrecio(c) ? c.precio : null, priceCurrency: "EUR", availability: "https://schema.org/InStock",
        seller: { "@type": "AutoDealer", name: TIENDA },
      }),
    }));
    $("ld-coches").textContent = JSON.stringify(items);
  }

  document.addEventListener("DOMContentLoaded", () => {
    montarFicha();
    iniciar();
  });
  window.Stock = { abrir, estado: st };
})();
