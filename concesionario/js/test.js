/* test.js · "¿Qué coche te encaja?": 4 preguntas, puntúa los coches del stock y enseña los 3 que mejor
 * encajan. Desde el resultado se filtra el stock o se pide que llamen con la búsqueda ya escrita. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    ciudad: svg('<path d="M4 21V9l5-3v15M9 21V4l7 3v14M16 21v-9l4 2v7M3 21h18"/>'),
    familia: svg('<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20a5 5 0 0 1 10 0M13.5 20a3.5 3.5 0 0 1 7 0"/>'),
    campo: svg('<path d="m3 19 6-10 4 6 3-4 5 8z"/>'),
    trabajo: svg('<path d="M3 8h12v9H3zM15 11h4l2 3v3h-6"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>'),
    uno: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
    cinco: svg('<circle cx="7" cy="8" r="2.6"/><circle cx="17" cy="8" r="2.6"/><circle cx="12" cy="6" r="2.6"/><path d="M2 19a5 5 0 0 1 10 0M12 19a5 5 0 0 1 10 0"/>'),
    siete: svg('<path d="M4 18V8h16v10M4 13h16M9 8v10M15 8v10"/>'),
    manual: svg('<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/>'),
    auto: svg('<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M12 7v4"/>'),
    igual: svg('<path d="M5 9h14M5 15h14"/>'),
    km: svg('<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 17 4-5"/>'),
    nuevo: svg('<path d="m12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/>'),
    potencia: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    consumo: svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  };
  const PREGUNTAS = [
    { k: "uso", t: "¿Para qué lo vas a usar sobre todo?", ops: [
      ["ciudad", "Ciudad y día a día", "Fácil de aparcar y que gaste poco"],
      ["familia", "Familia y viajes", "Espacio, maletero y comodidad"],
      ["campo", "Campo, caminos o remolque", "Tracción 4×4 y robustez"],
      ["trabajo", "Trabajo y carga", "Furgoneta o pick-up"]] },
    { k: "plazas", t: "¿Cuántos viajáis normalmente?", ops: [
      ["uno", "Yo solo o en pareja", ""],
      ["cinco", "Hasta 5 personas", ""],
      ["siete", "6 o 7 personas", ""]] },
    { k: "cambio", t: "¿Qué cambio prefieres?", ops: [
      ["manual", "Manual", ""],
      ["auto", "Automático", ""],
      ["igual", "Me da igual", ""]] },
    { k: "prio", t: "¿Qué es lo más importante para ti?", ops: [
      ["km", "Pocos kilómetros", ""],
      ["nuevo", "Que sea lo más nuevo posible", ""],
      ["potencia", "Potencia y prestaciones", ""],
      ["consumo", "Que gaste poco", ""]] },
  ];
  const TXT = {
    uso: { ciudad: "ciudad y día a día", familia: "familia y viajes", campo: "campo, caminos o remolque", trabajo: "trabajo y carga" },
    plazas: { uno: "una o dos personas", cinco: "hasta 5 personas", siete: "6 o 7 personas" },
    cambio: { manual: "manual", auto: "automático", igual: "cualquier cambio" },
    prio: { km: "pocos kilómetros", nuevo: "que sea lo más nuevo posible", potencia: "potencia", consumo: "que gaste poco" },
  };

  let paso = 0;
  const resp = {};

  const pickup = (c) => /hilux|navara|ranger|l200|amarok|d-max/i.test(c.modelo);
  const es4x4 = (c) => pickup(c) || c.categoria === "Todoterreno" || /4x4|4×4|4wd|awd|tracción (total|4)/i.test([c.version, c.resumen, ...(c.equipamiento || [])].join(" "));

  function puntuar(c, rango) {
    let p = 0;
    const suv = c.categoria === "SUV y 4x4" && !pickup(c);
    p += { // uso: hasta 45
      ciudad: c.categoria === "Turismo" ? 45 : suv && (c.cv || 0) <= 140 ? 25 : 0,
      familia: suv ? 45 : c.categoria === "Todoterreno" ? 32 : c.categoria === "Turismo" ? 25 : 0,
      campo: es4x4(c) ? 45 : suv ? 15 : 0,
      trabajo: c.categoria === "Furgoneta" ? 45 : pickup(c) ? 40 : 0,
    }[resp.uso];
    p += { uno: 15, cinco: c.plazas >= 5 ? 15 : 0, siete: c.plazas >= 7 ? 15 : c.plazas >= 5 ? 3 : 0 }[resp.plazas]; // hasta 15
    p += resp.cambio === "igual" || (resp.cambio === "auto") === (c.cambio === "Automático") ? 15 : 0; // hasta 15
    const r = (v, k, inv) => { const [a, b] = rango[k]; const x = b > a ? (v - a) / (b - a) : 1; return 25 * (inv ? 1 - x : x); };
    p += { km: r(c.km, "km", true), nuevo: r(c.anio, "anio"), potencia: r(c.cv || 0, "cv"), consumo: r(c.cv || 0, "cv", true) }[resp.prio]; // hasta 25
    return Math.round(p);
  }

  function progreso() {
    [...$("test-progreso").children].forEach((li, i) => li.classList.toggle("hecho", i < paso));
  }

  function pregunta() {
    const q = PREGUNTAS[paso];
    $("test-caja").innerHTML = `<div class="aparece-paso">
      <p class="test__num">Pregunta ${paso + 1} de ${PREGUNTAS.length}</p>
      <h3 class="test__pregunta" id="test-q" tabindex="-1">${q.t}</h3>
      <div class="test__opciones" role="group" aria-labelledby="test-q">
        ${q.ops.map(([v, t, s]) => `<button type="button" class="test__op" data-v="${v}" aria-pressed="${resp[q.k] === v}">${I[v]}<span>${t}${s ? `<small>${s}</small>` : ""}</span></button>`).join("")}
      </div>
      <div class="test__nav">${paso ? '<button type="button" class="test__atras" id="test-atras">← Anterior</button>' : "<span></span>"}</div>
    </div>`;
    progreso();
  }

  function resultado() {
    const cs = window.Stock.estado.coches;
    const rango = {};
    ["km", "anio", "cv"].forEach((k) => { const v = cs.map((c) => c[k] || 0); rango[k] = [Math.min(...v), Math.max(...v)]; });
    const top = cs.map((c) => ({ c, p: puntuar(c, rango) })).sort((a, b) => b.p - a.p || b.c.anio - a.c.anio).slice(0, 3);
    const S = window.Stock, cat = top[0].c.categoria;
    const perfil = `Buscas un coche para <b>${TXT.uso[resp.uso]}</b>, para <b>${TXT.plazas[resp.plazas]}</b>, con <b>${TXT.cambio[resp.cambio]}</b>, y lo más importante es <b>${TXT.prio[resp.prio]}</b>.`;
    $("test-caja").innerHTML = `<div class="aparece-paso">
      <p class="test__num">Tu resultado</p>
      <h3 class="test__pregunta" id="test-q" tabindex="-1">Estos son los que mejor te encajan</h3>
      <p class="test__perfil">${perfil}</p>
      <ol class="test__res">${top.map(({ c, p }) => `<li><a class="test__coche" href="#coche/${esc(c.id)}">
        <img src="${S.ruta(c, 1, true)}" alt="" width="108" height="81" loading="lazy">
        <span><b>${esc(S.nombre(c))}</b><small>${esc(c.version)} · ${c.anio} · ${window.Fin.eur(c.km)} km · ${esc(c.cambio)}</small></span>
        <span class="test__afin">${p}%<small>de afinidad</small></span></a></li>`).join("")}</ol>
      <div class="test__acciones">
        <button type="button" class="btn btn--rojo" id="test-ver">Ver todos: ${esc(S.PLURAL[cat] || cat)}</button>
        <button type="button" class="btn btn--borde" id="test-llamar">Que me llaméis con esta búsqueda</button>
        <button type="button" class="test__atras" id="test-otra">Repetir el test</button>
      </div>
      <p class="test__aviso">La afinidad se calcula con tus respuestas y los datos de cada coche del stock actual.</p>
    </div>`;
    paso = PREGUNTAS.length;
    progreso();
    $("test-ver").onclick = () => S.aplicar({ categoria: cat });
    $("test-llamar").onclick = () => {
      $("k-coche").value = top[0].c.id;
      $("k-mensaje").value = `He hecho el test de la web. Busco un coche para ${TXT.uso[resp.uso]}, ${TXT.plazas[resp.plazas]}, ${TXT.cambio[resp.cambio]}, y priorizo ${TXT.prio[resp.prio]}. Me interesan: ${top.map(({ c }) => S.nombre(c)).join(", ")}.`;
      location.hash = "contacto";
      setTimeout(() => $("k-nombre").focus({ preventScroll: true }), 600);
    };
    $("test-otra").onclick = () => { paso = 0; Object.keys(resp).forEach((k) => delete resp[k]); pregunta(); $("test-q").focus({ preventScroll: true }); };
  }

  function montar() {
    if (!$("test-caja")) return;
    pregunta();
    $("test-caja").addEventListener("click", (e) => {
      const op = e.target.closest(".test__op");
      if (op) {
        resp[PREGUNTAS[paso].k] = op.dataset.v;
        [...op.parentNode.children].forEach((b) => b.setAttribute("aria-pressed", b === op));
        setTimeout(() => {
          paso++;
          paso < PREGUNTAS.length ? pregunta() : resultado();
          $("test-q").focus({ preventScroll: true });
        }, 220);
      }
      if (e.target.id === "test-atras") { paso--; pregunta(); $("test-q").focus({ preventScroll: true }); }
    });
  }
  if (window.Stock && window.Stock.estado.listo) montar();
  else document.addEventListener("stock:listo", montar, { once: true });
})();
