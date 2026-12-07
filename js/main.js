// Vantex · scripts de la web
{
  // Paquetes de precios: cambia aquí precios y contenidos
  const planes = [
    { nombre: 'Presencia', para: 'Bar, peluquería, autónomo', precio: '450 €',
      incluye: ['Web de una página', 'Adaptada al móvil', 'Botón de WhatsApp y mapa', 'Formulario de contacto'], plazo: 'En unos 7 días' },
    { nombre: 'Negocio', para: 'Comercio, taller, academia', precio: '850 €',
      incluye: ['Hasta 5 secciones', 'Diseño adaptado a tu marca', 'Preparada para Google', 'Ficha de Google Business'], plazo: '2 a 3 semanas' },
    { nombre: 'Profesional', para: 'Clínica, despacho, inmobiliaria', precio: '1.500 €',
      incluye: ['Diseño 100 % a medida', 'Hasta 8 secciones', 'Test, reservas o galerías interactivas', 'SEO básico incluido'], plazo: '3 a 4 semanas', ejemplo: 'Como Lumière' },
    { nombre: 'Tienda online', para: 'Quien vende por internet', precio: '1.800 €',
      incluye: ['Catálogo de hasta 50 productos', 'Pago con tarjeta y Bizum', 'Gestión de envíos', 'Panel para tus pedidos'], plazo: '4 a 6 semanas' },
    { nombre: 'Premium', para: 'Empresa e industria', precio: '3.500 €', oscuro: true,
      incluye: ['Animaciones al hacer scroll', 'Recorridos interactivos', 'Historia y proyectos', 'Fotografía e imágenes trabajadas'], plazo: '4 a 6 semanas', ejemplo: 'Como Calderería Manzano' }
  ];

  const plans = document.getElementById('plans');
  if (plans) {
    plans.innerHTML = planes.map(p => `
      <article class="plan${p.oscuro ? ' plan--dark' : ''}">
        <div><h3>${p.nombre}</h3><p class="plan__for">${p.para}</p></div>
        <p class="plan__price"><small>desde</small>${p.precio}</p>
        <ul>${p.incluye.map(i => `<li>${i}</li>`).join('')}<li>${p.plazo}</li></ul>
        <p class="plan__ex">${p.ejemplo || ''}</p>
        <a href="#contacto" class="btn ${p.oscuro ? 'btn--acc' : 'btn--line'}" data-plan="${p.nombre}">Lo quiero</a>
      </article>`).join('');
  }

  // Menú móvil
  const toggle = document.getElementById('toggle');
  const menu = document.getElementById('menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
    menu.addEventListener('click', e => {
      if (e.target.closest('a')) {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Al pulsar "Lo quiero" en un paquete, lo preselecciona en el formulario
  const tipo = document.getElementById('f-tipo');
  const mapa = { 'Presencia': 0, 'Negocio': 1, 'Profesional': 2, 'Tienda online': 3, 'Premium': 4 };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-plan]');
    if (b && tipo && b.dataset.plan in mapa) tipo.selectedIndex = mapa[b.dataset.plan];
  });

  // Datos de contacto (se leen de <body data-email data-whatsapp>)
  const email = document.body.dataset.email;
  const wa = document.body.dataset.whatsapp;
  const waLink = document.getElementById('waLink');
  const mailLink = document.getElementById('mailLink');
  if (waLink) {
    waLink.href = 'https://wa.me/' + wa;
    waLink.textContent = wa.replace(/^34/, '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  }
  if (mailLink) { mailLink.href = 'mailto:' + email; mailLink.textContent = email; }

  // Formulario: prepara el mensaje y abre WhatsApp o el correo
  const form = document.getElementById('form');
  const err = document.getElementById('err');
  const ok = document.getElementById('ok');
  let via = 'wa';
  form?.querySelectorAll('[data-via]').forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    if (!v('f-nombre')) { err.hidden = false; document.getElementById('f-nombre').focus(); return; }
    err.hidden = true;
    const texto = `Hola, soy ${v('f-nombre')}${v('f-negocio') ? ' de ' + v('f-negocio') : ''}.\n` +
      `Me interesa: ${v('f-tipo')}.\n${v('f-msg')}`;
    const url = via === 'wa'
      ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(texto)
      : 'mailto:' + email + '?subject=' + encodeURIComponent('Presupuesto web · ' + (v('f-negocio') || v('f-nombre'))) + '&body=' + encodeURIComponent(texto);
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
    ok.hidden = false;
  });
}
