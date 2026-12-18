/* Stock: carga data/coches.json, buscador de la portada, accesos por tipo, filtros, tarjetas,
 * ficha de cada coche (#coche/<id>) con galería y visor, y datos estructurados schema.org/Car. */
(function () {
  "use strict";

  const WA = "34605023994";
  const TIENDA = "Multimarcas Huertas Villegas";
  const ETIQUETAS = { "0": "#1d6fd8", "ECO": "#2c9f8e", "C": "#2f9e44", "B": "#e2b100", "Sin etiqueta": "#9a9a9a" };
  const ORDEN_CAT = ["Turismo", "SUV y 4x4", "Todoterreno", "Furgoneta"];
  const PLURAL = { "Turismo": "Turismos", "SUV y 4x4": "SUV y 4x4", "Todoterreno": "Todoterrenos", "Furgoneta": "Furgonetas" };
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, c = document) => [...c.querySelectorAll(sel)];
  const eur = (v) => window.Fin.eur(v);
  const km = (v) => window.Fin.eur(v) + " km";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICO = {
    anio: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    km: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 17 4-5"/></svg>',
    cambio: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/></svg>',
    comb: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M4 20h11M5 10h9M14 8l3 3v6a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg>',
  };

  const PAGINA = 6; // coches por tanda; "Mostrar más" carga la siguiente
  const st = { coches: [], conf: {}, listo: false, limite: PAGINA, vistos: new Set() };
  const ruta = (c, n, peque) => `img/coches/${c.id}/${String(n).padStart(2, "0")}${peque ? "-s" : ""}.webp`;
  const nombre = (c) => `${c.marca} ${c.modelo}`;
  const conPrecio = (c) => typeof c.precio === "number" && c.precio > 0;
  const precioTxt = (c) => (conPrecio(c) ? eur(c.precio) + " €" : "Consultar precio");
  const cuotaTarjeta = (c) => Math.round(window.Fin.cuota(c.precio - (st.conf.entrada_tarjeta || 0), st.conf.meses_tarjeta || 84));
  const etqTxt = (c) => (c.etiqueta === "Sin etiqueta" ? "Sin etiqueta" : c.etiqueta === "0" ? "0 emisiones" : c.etiqueta);

  async function iniciar() {
    let datos = window.__DATOS;
    if (!datos) {
      try {
        datos = await (await fetch("data/coches.json")).json();
      } catch (e) {
        $("stock-resumen").textContent = "No se ha podido cargar el stock. Llámanos al 605 023 994.";
        return;
      }
    }
    st.coches = datos.coches;
    st.conf = datos.financiacion || {};
    window.Fin.configurar(st.conf);
    montarBuscador();
    pintarTipos();
    montarFiltros();
    pintar();
    ldJson();
    const sel = $("k-coche");
    st.coches.forEach((c) => sel.add(new Option(`${nombre(c)} ${c.version} · ${c.anio}`, c.id)));
    const dl = $("lista-marcas");
    if (dl) ["Audi", "BMW", "Citroën", "Dacia", "Fiat", "Ford", "Honda", "Hyundai", "Kia", "Land Rover", "Mazda", "Mercedes-Benz", "Nissan", "Opel",
      "Peugeot", "Renault", "Seat", "Skoda", "Toyota", "Volkswagen", "Volvo"].forEach((m) => dl.append(new Option(m)));
    [$("contador-stock"), $("dato-stock")].forEach((el) => el && ((el.dataset.hasta = st.coches.length), (el.textContent = st.coches.length)));
    st.listo = true;
    document.dispatchEvent(new CustomEvent("stock:listo"));
  }

  const uniq = (k) => [...new Set(st.coches.map((c) => c[k]).filter((v) => v != null))];
  const porCategoria = () => uniq("categoria").sort((a, b) => ORDEN_CAT.indexOf(a) - ORDEN_CAT.indexOf(b));

  /* ------------------------------------------------------------ portada: buscador y tipos */
  function montarBuscador() {
    if (!$("buscador")) return; // la portada ya no lleva buscador
    uniq("marca").sort().forEach((m) => $("b-marca").add(new Option(m, m)));
    porCategoria().forEach((t) => $("b-tipo").add(new Option(PLURAL[t] || t, t)));
    uniq("anio").sort((a, b) => b - a).forEach((a) => $("b-anio").add(new Option(a, a)));
    const contar = () => {
      const m = $("b-marca").value, t = $("b-tipo").value, a = +$("b-anio").value || 0;
      const n = st.coches.filter((c) => (!m || c.marca === m) && (!t || c.categoria === t) && c.anio >= a).length;
      $("b-ir").textContent = n ? `Ver ${n} ${n === 1 ? "coche" : "coches"}` : "Sin resultados";
    };
    $("buscador").addEventListener("change", contar);
    $("buscador").addEventListener("submit", (e) => {
      e.preventDefault();
      aplicar({ marca: $("b-marca").value, categoria: $("b-tipo").value, anio: $("b-anio").value });
    });
    contar();
  }

  // siluetas de perfil hechas a mano: genéricas, sin ninguna marca reconocible
  const SIL = {
    todos: '<rect x="8" y="4" width="18" height="14" rx="3"/><rect x="34" y="4" width="18" height="14" rx="3"/><rect x="8" y="26" width="18" height="14" rx="3"/><rect x="34" y="26" width="18" height="14" rx="3"/>',
    Turismo: '<path d="M8 36v-7c0-3 2-4 6-5l18-2 13-9c2-1 4-2 7-2h22c4 0 6 1 9 4l9 8 13 2c4 1 5 3 5 7v4"/><path d="M42 22h52"/><path d="M66 13v9"/>',
    "SUV y 4x4": '<path d="M8 36V25c0-3 2-4 5-4l17-1 11-11c1-1 3-2 5-2h36c3 0 5 1 6 3l8 10 12 2c3 1 4 3 4 6v8"/><path d="M38 20h60"/><path d="M64 9v11"/><path d="M42 6h40"/>',
    Todoterreno: '<path d="M10 36V20c0-2 1-3 3-3h15l6-11h52c2 0 3 1 4 3l4 8h12c2 0 3 1 3 3v16"/><path d="M28 17h74"/><path d="M60 6v11"/><path d="M4 21h6v12H4z"/>',
    Furgoneta: '<path d="M8 36V9c0-2 2-4 4-4h68c4 0 6 1 9 4l12 12 11 3c3 1 4 3 4 6v6"/><path d="M80 5v16h21"/><path d="M50 5v31"/>',
  };
  const silueta = (k) => `<svg class="tipo__silueta" viewBox="0 0 120 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${SIL[k] || SIL.todos}${k === "todos" ? "" : '<circle class="rueda" cx="30" cy="37" r="7"/><circle class="rueda" cx="94" cy="37" r="7"/>'}</svg>`;
  const FLECHA = '<span class="tipo__flecha" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';

  function pintarTipos() {
    if (!$("tipos-lista")) return; // tampoco las tarjetas de tipo
    const n = (k) => `${k} ${k === 1 ? "vehículo" : "vehículos"}`;
    const item = (t, txt, cant) => `<li data-aparece><a class="tipo" href="#coches" data-tipo="${esc(t)}">
        ${silueta(t || "todos")}
        <span class="tipo__txt"><span><b>${esc(txt)}</b><small>${n(cant)}</small></span>${FLECHA}</span></a></li>`;
    $("tipos-lista").innerHTML = item("", "Todos", st.coches.length) +
      porCategoria().map((t) => item(t, PLURAL[t] || t, st.coches.filter((c) => c.categoria === t).length)).join("");
    $("tipos-lista").addEventListener("click", (e) => {
      const a = e.target.closest("[data-tipo]");
      if (!a) return;
      e.preventDefault();
      aplicar({ categoria: a.dataset.tipo });
    });
  }
  function marcarTipo() {
    const cats = $$('input[name="categoria"]:checked').map((i) => i.value);
    const actual = cats.length === 1 ? cats[0] : cats.length ? null : "";
    $$("#tipos-lista .tipo").forEach((a) => a.classList.toggle("activo", a.dataset.tipo === actual));
  }

  // fija los filtros desde fuera (buscador, tipos) y baja al stock
  function aplicar({ marca = "", categoria = "", anio = "" }, ir = true) {
    $("filtros").reset();
    $("f-km").value = $("f-km").max;
    $("f-precio").value = $("f-precio").max;
    $("f-marca").value = marca;
    $("f-anio").value = anio;
    $$('input[name="categoria"]').forEach((i) => (i.checked = i.value === categoria));
    st.limite = PAGINA;
    pintar();
    if (!ir) return;
    if (location.hash !== "#coches") history.pushState(null, "", "#coches");
    // con el escaparate a la vista se baja directamente a él (el coche y sus filtros), no al título de la sección
    document.dispatchEvent(new CustomEvent("ir", { detail: $("esc-marco") && !$("escaparate").hidden ? "esc-marco" : "coches" }));
  }

  /* ------------------------------------------------------------ filtros */
  function montarFiltros() {
    const cs = st.coches;
    uniq("marca").sort().forEach((m) => $("f-marca").add(new Option(m, m)));
    uniq("anio").sort((a, b) => b - a).forEach((a) => $("f-anio").add(new Option(a, a)));
    const precios = cs.filter(conPrecio).map((c) => c.precio);
    st.filtroPrecio = precios.length >= 3;
    $("f-precio-campo").hidden = !st.filtroPrecio;
    if (!precios.length) $$("#f-orden option[value^=precio]").forEach((o) => o.remove());
    const pmax = precios.length ? Math.ceil(Math.max(...precios) / 1000) * 1000 : 0;
    Object.assign($("f-precio"), { min: precios.length ? Math.floor(Math.min(...precios) / 1000) * 1000 : 0, max: pmax, value: pmax });
    const kmax = Math.ceil(Math.max(...cs.map((c) => c.km)) / 10000) * 10000;
    Object.assign($("f-km"), { min: 10000, max: kmax, value: kmax });
    const grupo = (id, vals, nom, txt = (v) => v) => {
      const fs = $(id);
      fs.hidden = vals.length < 2;
      vals.forEach((v) => {
        const l = document.createElement("label");
        l.className = "opcion";
        l.innerHTML = `<input type="checkbox" name="${nom}" value="${esc(v)}"><span>${esc(txt(v))}</span><span class="num" data-num="${nom}:${esc(v)}"></span>`;
        fs.append(l);
      });
    };
    grupo("f-categoria", porCategoria(), "categoria", (v) => PLURAL[v] || v);
    grupo("f-cambio", uniq("cambio"), "cambio");
    grupo("f-combustible", uniq("combustible"), "combustible");
    grupo("f-etiqueta", ["0", "ECO", "C", "B", "Sin etiqueta"].filter((e) => cs.some((c) => c.etiqueta === e)), "etiqueta", (v) => (v === "0" ? "0 emisiones" : v));
    // al filtrar o reordenar la lista cambia de largo y el navegador te deja más abajo, fuera del catálogo:
    // si el principio de los resultados ya no se ve, volvemos a él
    const verResultados = () => requestAnimationFrame(() => {
      const el = document.querySelector(".stock");
      if (!el || el.closest("[hidden]")) return;
      if (el.getBoundingClientRect().top < 96) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
    const repintar = () => ((st.limite = PAGINA), pintar(), verResultados());
    $("filtros").addEventListener("input", repintar);
    $("filtros").addEventListener("change", repintar);
    $("f-orden").addEventListener("change", repintar);
    $("f-mas").addEventListener("click", () => {
      const primero = st.limite;
      st.limite += PAGINA;
      pintar();
      const a = $$("#rejilla .coche")[primero];
      if (a) a.focus({ preventScroll: true });
    });
    $("f-limpiar").addEventListener("click", () => aplicar({}));
    // panel de filtros en móvil
    const panel = $("filtros-panel");
    const abrirPanel = (si) => {
      panel.classList.toggle("abierto", si);
      document.documentElement.style.overflow = si ? "hidden" : "";
      if (si) $("f-cerrar").focus();
    };
    $("f-abrir").addEventListener("click", () => abrirPanel(true));
    $("f-cerrar").addEventListener("click", () => abrirPanel(false));
    $("f-ver").addEventListener("click", () => {
      abrirPanel(false);
      verResultados();
    });
    panel.addEventListener("keydown", (e) => e.key === "Escape" && abrirPanel(false));
  }

  function leerFiltros() {
    const marcados = (n) => $$(`input[name="${n}"]:checked`).map((i) => i.value);
    return {
      texto: $("f-texto").value.trim().toLowerCase(), marca: $("f-marca").value, anio: +$("f-anio").value || 0,
      precio: +$("f-precio").value, km: +$("f-km").value, categoria: marcados("categoria"), combustible: marcados("combustible"),
      cambio: marcados("cambio"), etiqueta: marcados("etiqueta"), orden: $("f-orden").value,
    };
  }

  function relleno(r) {
    r.style.setProperty("--p", ((r.value - r.min) / (r.max - r.min || 1)) * 100 + "%");
  }

  // filtra con todos los criterios menos `salvo` (para contar las opciones de cada grupo)
  function filtrar(f, salvo) {
    return st.coches.filter((c) =>
      (!f.texto || `${c.marca} ${c.modelo} ${c.version}`.toLowerCase().includes(f.texto)) &&
      (!f.marca || c.marca === f.marca) && c.anio >= f.anio && c.km <= f.km &&
      (!st.filtroPrecio || !conPrecio(c) || c.precio <= f.precio) &&
      ["categoria", "combustible", "cambio", "etiqueta"].every((k) => k === salvo || !f[k].length || f[k].includes(c[k])));
  }

  function pintar() {
    const f = leerFiltros();
    relleno($("f-precio"));
    relleno($("f-km"));
    $("o-precio").textContent = eur(f.precio) + " €";
    $("o-km").textContent = km(f.km);
    const lista = filtrar(f);
    marcarTipo();
    ["categoria", "combustible", "cambio", "etiqueta"].forEach((k) => {
      const base = filtrar(f, k);
      $$(`[data-num^="${k}:"]`).forEach((s) => (s.textContent = base.filter((c) => String(c[k]) === s.dataset.num.slice(k.length + 1)).length));
    });
    const ord = {
      "novedad": (a, b) => (b.ref || 0) - (a.ref || 0),
      "precio-asc": (a, b) => (conPrecio(a) ? a.precio : Infinity) - (conPrecio(b) ? b.precio : Infinity),
      "precio-desc": (a, b) => (conPrecio(b) ? b.precio : -1) - (conPrecio(a) ? a.precio : -1),
      "km-asc": (a, b) => a.km - b.km,
      "anio-desc": (a, b) => b.anio - a.anio || a.km - b.km,
    }[f.orden];
    lista.sort(ord);
    const n = lista.length;
    $("stock-resumen").innerHTML = n ? `<b>${n}</b> ${n === 1 ? "vehículo" : "vehículos"} disponibles` : "Ningún vehículo coincide con los filtros";
    $("f-ver").textContent = n ? `Ver ${n} ${n === 1 ? "vehículo" : "vehículos"}` : "Sin resultados";
    const mostrados = lista.slice(0, st.limite);
    const resto = n - st.limite;
    $("stock-mas").hidden = resto <= 0;
    $("f-mas").textContent = `Mostrar ${Math.min(resto, PAGINA)} más (${resto} restantes)`;
    $("rejilla").innerHTML = n
      ? lista.slice(0, st.limite).map((c) => tarjeta(c, !st.vistos.has(c.id))).join("")
      : `<li class="vacio">Ahora mismo no tenemos un coche con esos filtros.<br>Cuéntanos qué buscas y te avisamos cuando entre: <a href="#contacto">contacto</a>.</li>`;
    st.vistos = new Set(mostrados.map((c) => c.id));
    // el escaparate (js/escaparate.js) enseña la misma lista; los filtros que no son el tipo los cuenta aparte
    st.lista = lista;
    st.otros = [f.texto, f.marca, f.anio, f.km < +$("f-km").max, st.filtroPrecio && f.precio < +$("f-precio").max,
      f.categoria.length > 1, f.combustible.length, f.cambio.length, f.etiqueta.length].filter(Boolean).length;
    document.dispatchEvent(new CustomEvent("stock:pintado"));
  }

  function tarjeta(c, anima) {
    const dgt = `<span class="pastilla pastilla--dgt" style="--c:${ETIQUETAS[c.etiqueta]}" title="Etiqueta DGT ${esc(etqTxt(c))}${c.etiqueta_estimada ? " (estimada)" : ""}">${esc(c.etiqueta === "Sin etiqueta" ? "–" : c.etiqueta)}</span>`;
    return `<li${anima === true ? " data-aparece" : ""}><a class="coche" href="#coche/${esc(c.id)}" aria-label="${esc(nombre(c))} ${esc(c.version)}, ${c.anio}, ${esc(km(c.km))}, ${esc(precioTxt(c))}">
      <div class="coche__foto">
        <img src="${ruta(c, 1, true)}" alt="" loading="lazy" width="540" height="540">
        <div class="coche__etiquetas"><span class="pastilla">${esc(c.categoria || "")}</span>${dgt}</div>
      </div>
      <div class="coche__cuerpo">
        <h3 class="coche__titulo">${esc(nombre(c))}</h3>
        <p class="coche__version">${esc(c.version)}</p>
        <ul class="coche__datos">
          <li>${ICO.anio}${c.anio}</li><li>${ICO.km}${km(c.km)}</li><li>${ICO.cambio}${esc(c.cambio)}</li>
        </ul>
        <div class="coche__pie">
          ${conPrecio(c)
            ? `<span class="precio">${eur(c.precio)} €</span><span class="cuota">o <b>${eur(cuotaTarjeta(c))} €</b>/mes*</span>`
            : `<span class="precio precio--consultar">Consultar precio</span><span class="coche__ver">Ver coche →</span>`}
        </div>
      </div></a></li>`;
  }

  /* ------------------------------------------------------------ ficha */
  const visor = { c: null, i: 1 };

  function mostrarFicha(id) {
    const c = st.coches.find((x) => x.id === id);
    if (!c) return false;
    visor.c = c;
    document.title = `${nombre(c)} ${c.version} (${c.anio}) · ${TIENDA}`;
    $("ficha-miga").textContent = nombre(c);
    $("ficha-kicker").textContent = [c.categoria, c.historial && c.historial.origen === "Nacional" ? "Nacional" : "", c.historial && c.historial.propietarios === "Único propietario" ? "Único propietario" : ""].filter(Boolean).join(" · ");
    $("ficha-titulo").textContent = nombre(c);
    $("ficha-version").textContent = c.version;
    // galería en mosaico: 1 grande + 4 pequeñas
    const n = c.fotos;
    $("ficha-galeria").dataset.n = Math.min(n, 5);
    $("ficha-galeria").innerHTML = Array.from({ length: Math.min(n, 5) }, (_, k) =>
      `<button type="button" data-foto="${k + 1}" aria-label="Ver foto ${k + 1} de ${n}"><img src="${ruta(c, k + 1, k > 0)}" alt="${esc(nombre(c))}, foto ${k + 1}" width="${k ? 540 : 1080}" height="${k ? 540 : 1080}">${k === Math.min(n, 5) - 1 ? `<span class="galeria__todas">Ver las ${n} fotos</span>` : ""}</button>`).join("");
    const specs = [["Año", c.anio], ["Kilómetros", km(c.km)], ["Combustible", c.combustible], ["Cambio", c.cambio],
      ["Potencia", c.cv ? `${c.cv} CV` : null], ["Plazas", c.plazas], ["Etiqueta DGT", etqTxt(c) + (c.etiqueta_estimada ? "*" : "")], ["Garantía", `${c.garantia_meses} meses`]];
    $("ficha-specs").innerHTML = specs.filter(([, v]) => v != null).map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join("");
    $("ficha-resumen").textContent = c.resumen || "";
    $("ficha-resumen").hidden = !c.resumen;
    $("ficha-equipo").innerHTML = c.equipamiento.map((e) => `<li>${esc(e)}</li>`).join("");
    $("ficha-equipo").closest(".bloque").hidden = !c.equipamiento.length;
    const h = c.historial || {};
    $("ficha-historial").innerHTML = [["Propietarios", h.propietarios], ["Mantenimiento", h.libro_revisiones], ["Kilometraje", h.kilometraje], ["Origen", h.origen], ["ITV", h.itv], ["Siniestros", h.accidentes]]
      .filter(([, v]) => v != null).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("ficha-garantia").textContent = `${c.garantia_meses} meses de garantía incluida. Vehículo revisado antes de la entrega, con envío disponible a toda España.` +
      (c.etiqueta_estimada ? " *La etiqueta DGT es una estimación por combustible y año: te la confirmamos." : "");
    $("ficha-precio").textContent = precioTxt(c);
    $("ficha-precio-nota").textContent = conPrecio(c) ? "Precio al contado, IVA incluido" : "Llámanos o escríbenos y te lo decimos al momento";
    $("ficha-cuota-caja").hidden = $("ficha-cuota-nota").hidden = !conPrecio(c);
    if (conPrecio(c)) $("ficha-cuota").textContent = eur(cuotaTarjeta(c)) + " €/mes";
    const txt = `Hola, me interesa el ${nombre(c)} ${c.version} (${c.anio}, ${km(c.km)})` + (conPrecio(c) ? ` de ${eur(c.precio)} €` : "") + " que he visto en la web. ¿Me podéis dar más información?";
    $("ficha-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
    // similares: misma categoría, luego el resto
    const otros = st.coches.filter((x) => x !== c).sort((a, b) => (b.categoria === c.categoria) - (a.categoria === c.categoria) || Math.abs(a.anio - c.anio) - Math.abs(b.anio - c.anio)).slice(0, 3);
    $("ficha-similares").innerHTML = otros.map((c) => tarjeta(c)).join("");
    return true;
  }

  function verFoto(i) {
    const c = visor.c;
    visor.i = ((i - 1 + c.fotos) % c.fotos) + 1;
    $("visor-img").src = ruta(c, visor.i);
    $("visor-img").alt = `${nombre(c)} ${c.version}, foto ${visor.i} de ${c.fotos}`;
    $("visor-cuenta").textContent = `${visor.i} / ${c.fotos}`;
  }

  function montarFicha() {
    const d = $("visor");
    $("ficha-galeria").addEventListener("click", (e) => {
      const b = e.target.closest("[data-foto]");
      if (!b) return;
      verFoto(+b.dataset.foto);
      d.showModal();
    });
    $("visor-cerrar").addEventListener("click", () => d.close());
    $("visor-ant").addEventListener("click", () => verFoto(visor.i - 1));
    $("visor-sig").addEventListener("click", () => verFoto(visor.i + 1));
    d.addEventListener("click", (e) => e.target === d && d.close());
    d.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") verFoto(visor.i - 1);
      if (e.key === "ArrowRight") verFoto(visor.i + 1);
    });
    let x0 = null;
    d.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    d.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) verFoto(visor.i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    $("ficha-visita").addEventListener("click", () => {
      const c = visor.c;
      $("k-coche").value = c.id;
      $("k-mensaje").value = $("k-mensaje").value || `Me gustaría ver el ${nombre(c)} ${c.version} (${c.anio}).`;
    });
    $("ficha-compartir").addEventListener("click", async () => {
      const url = location.href, t = `${nombre(visor.c)} ${visor.c.version} · ${TIENDA}`;
      const span = $("ficha-compartir").querySelector("span");
      try {
        if (navigator.share) await navigator.share({ title: t, url });
        else {
          await navigator.clipboard.writeText(url);
          span.textContent = "Enlace copiado";
          setTimeout(() => (span.textContent = "Compartir"), 2000);
        }
      } catch (e) { /* cancelado */ }
    });
  }

  /* ------------------------------------------------------------ schema.org/Car */
  function ldJson() {
    const base = location.origin && location.origin !== "null" ? location.origin + location.pathname.replace(/[^/]*$/, "") : "";
    const limpio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
    const items = st.coches.map((c) => limpio({
      "@context": "https://schema.org", "@type": "Car",
      name: `${nombre(c)} ${c.version}`, brand: { "@type": "Brand", name: c.marca }, model: c.modelo,
      vehicleConfiguration: c.version, bodyType: c.categoria, vehicleModelDate: String(c.anio),
      mileageFromOdometer: { "@type": "QuantitativeValue", value: c.km, unitCode: "KMT" },
      fuelType: c.combustible, vehicleTransmission: c.cambio, seatingCapacity: c.plazas,
      itemCondition: "https://schema.org/UsedCondition", image: base + ruta(c, 1), url: base + "#coche/" + c.id,
      offers: limpio({ "@type": "Offer", price: conPrecio(c) ? c.precio : null, priceCurrency: "EUR", availability: "https://schema.org/InStock", seller: { "@type": "AutoDealer", name: TIENDA } }),
    }));
    $("ld-coches").textContent = JSON.stringify(items);
  }

  document.addEventListener("DOMContentLoaded", () => {
    montarFicha();
    iniciar();
  });
  // el tipo se elige desde el escaparate: deja marcada solo esa categoría (o ninguna) y repinta la lista
  const soloTipo = (cat) => {
    $$('input[name="categoria"]').forEach((i) => (i.checked = !!cat && i.value === cat));
    st.limite = PAGINA;
    pintar();
  };
  const tipoActual = () => {
    const c = $$('input[name="categoria"]:checked').map((i) => i.value);
    return c.length === 1 ? c[0] : "";
  };
  window.Stock = {
    mostrarFicha, estado: st, aplicar, ruta, nombre, PLURAL, ICO, ETIQUETAS, eur, km, conPrecio, precioTxt, cuotaTarjeta, etqTxt,
    porCategoria, soloTipo, tipoActual, salvo: (k) => filtrar(leerFiltros(), k),
  };
})();
