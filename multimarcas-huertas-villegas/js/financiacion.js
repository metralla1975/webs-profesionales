/* Financiación: cálculo de cuota (sistema francés) y TAE, y la calculadora de la sección. */
(function () {
  "use strict";

  const CONF = { tin: 7.99, comision: 3.0 }; // se sobrescribe con data/coches.json

  /* formato español con punto de miles siempre (Intl no agrupa los números de 4 cifras) */
  const eur = (v, dec = 0) => {
    const [ent, d] = Math.abs(v).toFixed(dec).split(".");
    return (v < 0 ? "-" : "") + ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d ? "," + d : "");
  };

  function cuota(capital, meses, tin = CONF.tin) {
    if (capital <= 0) return 0;
    const i = tin / 100 / 12;
    if (i === 0) return capital / meses;
    return (capital * i) / (1 - Math.pow(1 + i, -meses));
  }

  /* TAE: tipo que iguala lo recibido (capital − comisión) con las cuotas pagadas */
  function tae(capital, c, meses, comisionPct = CONF.comision) {
    const neto = capital * (1 - comisionPct / 100);
    let lo = 0, hi = 0.1;
    for (let k = 0; k < 100; k++) {
      const r = (lo + hi) / 2;
      const va = c * (1 - Math.pow(1 + r, -meses)) / r;
      if (va > neto) lo = r; else hi = r;
    }
    const r = (lo + hi) / 2;
    return (Math.pow(1 + r, 12) - 1) * 100;
  }

  function configurar(f) {
    if (f && f.tin) CONF.tin = f.tin;
    if (f && f.comision_apertura != null) CONF.comision = f.comision_apertura;
    actualizar();
  }

  const $ = (id) => document.getElementById(id);
  function relleno(r) {
    const p = ((r.value - r.min) / (r.max - r.min)) * 100;
    r.style.setProperty("--p", p + "%");
  }

  function actualizar() {
    const precio = $("c-precio"), entrada = $("c-entrada"), meses = $("c-meses");
    if (!precio) return;
    const P = +precio.value;
    entrada.max = Math.min(20000, Math.round(P * 0.6 / 100) * 100);
    if (+entrada.value > +entrada.max) entrada.value = entrada.max;
    const E = +entrada.value, n = +meses.value;
    const capital = P - E;
    const c = cuota(capital, n);
    const t = tae(capital, c, n);
    const comision = capital * CONF.comision / 100;
    const totalAdeudado = c * n + comision;
    [precio, entrada, meses].forEach(relleno);
    $("c-o-precio").textContent = eur(P) + " €";
    $("c-o-entrada").textContent = eur(E) + " €";
    $("c-o-meses").textContent = n + " meses";
    $("c-cuota").textContent = eur(Math.round(c));
    $("c-detalle").textContent = `Financias ${eur(capital)} € en ${n} meses · TIN ${eur(CONF.tin, 2)} % · TAE ${eur(t, 2)} %`;
    $("c-legal").textContent =
      `Cálculo orientativo, sin valor contractual. Ejemplo representativo: precio al contado ${eur(P)} €, ` +
      `entrada ${eur(E)} €, importe financiado ${eur(capital)} €, plazo ${n} meses, TIN ${eur(CONF.tin, 2)} %, ` +
      `TAE ${eur(t, 2)} %, comisión de apertura ${eur(CONF.comision, 2)} % (${eur(comision, 2)} €) pagada al inicio. ` +
      `${n} cuotas de ${eur(c, 2)} €. Importe total adeudado ${eur(totalAdeudado, 2)} €. ` +
      `Precio total a plazos ${eur(totalAdeudado + E, 2)} €. Financiación sujeta a estudio y aprobación por parte de la entidad financiera. ` +
      `Condiciones de ejemplo para la demo, pendientes de confirmar con la financiera del concesionario.`;
  }

  function fijarPrecio(p) {
    const precio = $("c-precio");
    if (!precio) return;
    precio.value = Math.min(+precio.max, Math.max(+precio.min, p));
    actualizar();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ["c-precio", "c-entrada", "c-meses"].forEach((id) => $(id) && $(id).addEventListener("input", actualizar));
    actualizar();
  });

  window.Fin = { cuota, tae, configurar, fijarPrecio, eur, conf: CONF };
})();
