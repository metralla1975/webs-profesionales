/* Formularios: tasación en 4 pasos y contacto rápido. En la demo NO se envía nada. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MATRICULA_ACTUAL = /^\d{4}[\s-]?[BCDFGHJKLMNPRSTVWXYZ]{3}$/i;
  const MATRICULA_ANTIGUA = /^[A-Z]{1,2}[\s-]?\d{4}[\s-]?[A-Z]{1,2}$/i;
  const TELEFONO = /^(\+34|0034)?[\s-]?[6789](\d[\s-]?){8}$/;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function marcar(input, msg) {
    const err = $(input.id + "-error") || $(input.getAttribute("aria-describedby")?.split(" ").find((x) => x.endsWith("-error")));
    if (msg) {
      input.setAttribute("aria-invalid", "true");
      if (err) err.textContent = msg;
    } else {
      input.removeAttribute("aria-invalid");
      if (err) err.textContent = "";
    }
    return !msg;
  }

  function aviso(el, errores) {
    if (!errores.length) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = errores.length === 1 ? errores[0] : `Revisa ${errores.length} campos: ${errores.join(" · ")}`;
  }

  /* ------------------------------------------------------------ tasación */
  const NOMBRES = ["Tu coche", "Año y kilómetros", "Estado", "Contacto"];
  let paso = 1;

  function validarPaso(n) {
    const errores = [];
    let primero = null;
    const fallo = (input, msg) => {
      marcar(input, msg);
      errores.push(msg);
      primero = primero || input;
    };
    if (n === 1) {
      const m = $("t-matricula"), ma = $("t-marca"), mo = $("t-modelo");
      const vm = m.value.trim(), vma = ma.value.trim(), vmo = mo.value.trim();
      [m, ma, mo].forEach((i) => marcar(i, ""));
      if (vm) {
        if (!MATRICULA_ACTUAL.test(vm) && !MATRICULA_ANTIGUA.test(vm)) fallo(m, "La matrícula no tiene un formato válido (ej.: 1234 BCD).");
      } else if (!vma && !vmo) {
        fallo(m, "Escribe la matrícula o, si lo prefieres, la marca y el modelo.");
      } else {
        if (!vma) fallo(ma, "Falta la marca.");
        if (!vmo) fallo(mo, "Falta el modelo.");
      }
    }
    if (n === 2) {
      const a = $("t-anio"), k = $("t-km");
      marcar(a, "");
      marcar(k, "");
      if (!a.value) fallo(a, "Elige el año de matriculación.");
      const kv = k.value.replace(/[.\s]/g, "");
      if (!kv) fallo(k, "Indica los kilómetros aproximados.");
      else if (!/^\d+$/.test(kv) || +kv > 999999) fallo(k, "Los kilómetros deben ser un número (ej.: 85000).");
    }
    if (n === 3) {
      const sel = document.querySelector('input[name="estado"]:checked');
      const e = $("t-estado-error");
      const grupo = document.querySelector(".estados");
      if (!sel) {
        e.textContent = "Elige el estado del coche.";
        grupo.setAttribute("aria-invalid", "true");
        errores.push("Elige el estado del coche.");
        primero = document.querySelector('input[name="estado"]');
      } else {
        e.textContent = "";
        grupo.removeAttribute("aria-invalid");
      }
      const f = $("t-fotos");
      if (f.files.length > 6) fallo(f, "Puedes añadir hasta 6 fotos.");
    }
    if (n === 4) {
      const no = $("t-nombre"), te = $("t-telefono"), em = $("t-email"), pr = $("t-privacidad");
      [no, te, em, pr].forEach((i) => marcar(i, ""));
      if (no.value.trim().length < 2) fallo(no, "Escribe tu nombre.");
      if (!TELEFONO.test(te.value.trim())) fallo(te, "Escribe un teléfono español válido (9 cifras).");
      if (em.value.trim() && !EMAIL.test(em.value.trim())) fallo(em, "El email no parece correcto.");
      if (!pr.checked) fallo(pr, "Necesitamos que aceptes la política de privacidad.");
    }
    aviso($("tas-aviso"), errores);
    if (primero) primero.focus();
    return !errores.length;
  }

  function irPaso(n) {
    paso = n;
    document.querySelectorAll("#tasacion-form [data-paso]").forEach((p) => (p.hidden = +p.dataset.paso !== n));
    const fin = n === 5;
    $("tas-barra").style.width = (fin ? 100 : n * 25) + "%";
    $("tas-indicador").textContent = fin ? "Tasación enviada (demo)" : `Paso ${n} de 4 · ${NOMBRES[n - 1]}`;
    $("tas-atras").hidden = n === 1 || fin;
    $("tas-siguiente").hidden = fin;
    $("tas-siguiente").textContent = n === 4 ? "Pedir tasación" : "Siguiente";
    aviso($("tas-aviso"), []);
    const actual = document.querySelector(`#tasacion-form [data-paso="${n}"]`);
    const foco = fin ? actual : actual.querySelector("input, select");
    if (foco) foco.focus({ preventScroll: true });
  }

  function resumen() {
    const v = (id) => $(id).value.trim();
    const est = document.querySelector('input[name="estado"]:checked');
    const filas = [
      ["Coche", v("t-matricula") ? v("t-matricula").toUpperCase() : `${v("t-marca")} ${v("t-modelo")}`],
      ["Año", v("t-anio")],
      ["Kilómetros", new Intl.NumberFormat("es-ES").format(+v("t-km").replace(/[.\s]/g, "")) + " km"],
      ["Estado", est ? est.value : ""],
      ["Fotos", $("t-fotos").files.length ? `${$("t-fotos").files.length} (no se envían en la demo)` : "Sin fotos"],
      ["Nombre", v("t-nombre")],
      ["Teléfono", v("t-telefono")],
    ];
    if (v("t-email")) filas.push(["Email", v("t-email")]);
    const dl = $("tas-datos");
    dl.innerHTML = "";
    filas.forEach(([k, val]) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = val;
      dl.append(dt, dd);
    });
  }

  function montarTasacion() {
    const f = $("tasacion-form");
    const anio = new Date().getFullYear();
    for (let a = anio; a >= anio - 25; a--) $("t-anio").add(new Option(a, a));
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validarPaso(paso)) return;
      if (paso === 4) {
        resumen();
        irPaso(5);
      } else irPaso(paso + 1);
    });
    $("tas-atras").addEventListener("click", () => irPaso(Math.max(1, paso - 1)));
    $("tas-otra").addEventListener("click", () => {
      f.reset();
      $("t-previas").innerHTML = "";
      irPaso(1);
    });
    $("t-matricula").addEventListener("input", (e) => {
      const p = e.target.selectionStart;
      e.target.value = e.target.value.toUpperCase();
      e.target.setSelectionRange(p, p);
    });
    $("t-fotos").addEventListener("change", (e) => {
      const ul = $("t-previas");
      ul.innerHTML = "";
      [...e.target.files].slice(0, 6).forEach((fi) => {
        if (!fi.type.startsWith("image/")) return;
        const li = document.createElement("li");
        const im = document.createElement("img");
        im.src = URL.createObjectURL(fi);
        im.alt = "Vista previa: " + fi.name;
        li.append(im);
        ul.append(li);
      });
      validarCampoSuelto(e.target);
    });
    // limpia el error de un campo en cuanto se corrige
    f.addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true") validarCampoSuelto(e.target);
    });
    f.addEventListener("change", (e) => {
      if (e.target.name === "estado") {
        $("t-estado-error").textContent = "";
        document.querySelector(".estados").removeAttribute("aria-invalid");
      }
    });
  }

  function validarCampoSuelto(i) {
    if (i.type === "checkbox") return marcar(i, i.checked ? "" : i.getAttribute("aria-invalid") ? "Necesitamos que aceptes la política de privacidad." : "");
    if (i.value.trim()) marcar(i, "");
  }

  /* ------------------------------------------------------------ contacto */
  function montarContacto() {
    const f = $("contacto-form");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const errores = [];
      let primero = null;
      const no = $("k-nombre"), te = $("k-telefono"), pr = $("k-privacidad");
      const chk = (input, ok, msg) => {
        marcar(input, ok ? "" : msg);
        if (!ok) {
          errores.push(msg);
          primero = primero || input;
        }
      };
      chk(no, no.value.trim().length >= 2, "Escribe tu nombre.");
      chk(te, TELEFONO.test(te.value.trim()), "Escribe un teléfono español válido (9 cifras).");
      chk(pr, pr.checked, "Necesitamos que aceptes la política de privacidad.");
      aviso($("contacto-aviso"), errores);
      if (primero) return primero.focus();
      const ok = $("contacto-ok");
      ok.hidden = false;
      ok.focus();
      setTimeout(() => {
        ok.hidden = true;
        f.reset();
      }, 6000);
    });
    f.addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true") validarCampoSuelto(e.target);
    });
    f.addEventListener("change", (e) => {
      if (e.target.type === "checkbox" && e.target.checked) marcar(e.target, "");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    montarTasacion();
    montarContacto();
  });
})();
