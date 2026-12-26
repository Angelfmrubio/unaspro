const estado = { salon: null, servicios: [], trabajos: [], dias: [], listo: false };
const sel = { servicioId: null, fecha: null, hora: null };
const vista = document.getElementById('vista');

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const ICONOS = {
  inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  precio: '<path d="M3 12.5 12 3.5h8.5V12L11.5 21z"/><circle cx="16.5" cy="7.5" r="1.3"/>',
  trabajos: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.5 9.5c0 3 2 5 5 5l1.5-1.5-2-1.5-1 1c-.8-.4-1.4-1-1.8-1.8l1-1-1.5-2z" fill="currentColor" stroke="none"/>',
  camara: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.2"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  lapiz: '<path d="M4 20h4l10-10-4-4L4 16v4z"/>',
  basura: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  izquierda: '<path d="M15 5l-7 7 7 7"/>',
  derecha: '<path d="M9 5l7 7-7 7"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
};
function icono(nombre, tam) {
  const t = tam || 20;
  return '<svg class="ico" width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[nombre] || '') + '</svg>';
}

function fechaLarga(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return DIAS[f.getDay()] + ' ' + d + ' de ' + MESES[m - 1];
}
function fechaCorta(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return { dia: DIAS[f.getDay()].slice(0, 3), num: d, mes: MESES[m - 1].slice(0, 3) };
}
function precio(n) {
  const m = (estado.salon && estado.salon.moneda) || '$';
  const v = Number(n) || 0;
  return m + (Number.isInteger(v) ? v : v.toFixed(2));
}
function wa(numero, texto) {
  const n = String(numero || '').replace(/[^\d]/g, '');
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto || '');
}
function ruta() {
  return (location.hash || '#/').replace(/^#\/?/, '').split('?')[0];
}

async function cargar() {
  try {
    const r = await fetch('/api/publico', { cache: 'no-store' });
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    Object.assign(estado, d, { listo: true });
    document.getElementById('marca-nombre').innerHTML =
      esc(d.salon.nombre) + '<small>Citas y precios</small>';
    const logo = document.querySelector('.logo-marca');
    if (logo) logo.alt = d.salon.nombre;
    document.title = d.salon.nombre + ' — Citas';
  } catch (e) {
    vista.innerHTML = '<div class="aviso error">No pude cargar la página. Revisa tu internet y vuelve a intentar.</div>';
    return;
  }
  pintar();
}

function horarioTexto() {
  const h = (estado.salon && estado.salon.horario) || {};
  const nombres = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const dias = (h.dias || []).map((d) => nombres[d]).join(', ');
  return dias ? dias + ' · ' + h.inicio + ' a ' + h.fin : '';
}

function pintar() {
  const r = ruta();
  document.querySelectorAll('#barra a').forEach((a) => {
    a.classList.toggle('activo', a.dataset.ruta === r);
  });
  if (r === 'servicios') return vistaServicios();
  if (r === 'trabajos') return vistaTrabajos();
  if (r === 'cita') return vistaCita();
  return vistaInicio();
}

function tarjetaServicio(s, conBoton) {
  return `<div class="tarjeta servicio">
    <div class="info">
      <h3>${esc(s.nombre)}</h3>
      <p>${esc(s.descripcion || '')}</p>
      ${conBoton ? `<div class="acciones" style="margin-top:10px"><button class="boton chico" data-servicio="${esc(s.id)}">Pedir esta</button></div>` : ''}
    </div>
    <div>
      <div class="precio">${precio(s.precio)}</div>
      <span class="dur">${esc(s.duracion || 45)} min</span>
    </div>
  </div>`;
}

function vistaInicio() {
  const s = estado.salon;
  const servicios = estado.servicios.slice(0, 3).map((x) => tarjetaServicio(x, false)).join('');
  const fotos = estado.trabajos.slice(0, 4);
  const galeria = fotos.length
    ? `<div class="galeria">${fotos.map((f) => `<figure><img loading="lazy" src="${esc(f.url)}" alt="${esc(f.titulo || 'Trabajo')}" data-foto="${esc(f.url)}"></figure>`).join('')}</div>`
    : `<div class="aviso-fotos">Muy pronto aquí las fotos de los trabajos.</div>`;
  vista.innerHTML = `
    <section class="hero">
      <span class="etiqueta">Citas abiertas</span>
      <h1>${esc(s.nombre)}</h1>
      <p>Uñas cuidadas, con calma y con cariño. Pide tu cita en un minuto y te confirmo por WhatsApp.</p>
      <div class="acciones">
        <a class="boton" href="#/cita">${icono('calendario')} Pedir mi cita</a>
        <a class="boton secundario" href="#/trabajos">Ver trabajos</a>
      </div>
    </section>

    <div class="seccion"><h2>Servicios y precios</h2><a href="#/servicios">Ver todos</a></div>
    ${servicios || '<div class="lista-vacia">Todavía no hay servicios cargados.</div>'}

    <div class="seccion"><h2>Trabajos</h2><a href="#/trabajos">Ver galería</a></div>
    ${galeria}

    <footer class="pie-oscuro">
      <img class="logo-pie" src="/assets/logo-blanco.png" alt="${esc(s.nombre)}">
      <div class="pie-datos">
        ${s.direccion ? `<div><strong>Dónde:</strong> ${esc(s.direccion)}</div>` : ''}
        <div><strong>Horario:</strong> ${esc(horarioTexto())}</div>
        ${s.instagram ? `<div><strong>Instagram:</strong> ${esc(s.instagram)}</div>` : ''}
      </div>
      ${s.whatsapp ? `<a class="boton claro" href="${wa(s.whatsapp, 'Hola, quiero información sobre las uñas.')}" target="_blank" rel="noopener">${icono('whatsapp')} Escribir por WhatsApp</a>` : ''}
    </footer>`;
  engancharGaleria();
  engancharBotonesServicio();
}

function vistaServicios() {
  vista.innerHTML = `
    <div class="titulo-pantalla" style="margin-top:14px"><h1>Servicios y precios</h1></div>
    ${estado.servicios.map((s) => tarjetaServicio(s, true)).join('') || '<div class="lista-vacia">Todavía no hay servicios cargados.</div>'}
    <a class="boton" href="#/cita" style="margin-top:10px">${icono('calendario')} Pedir mi cita</a>`;
  engancharBotonesServicio();
}

function vistaTrabajos() {
  const fotos = estado.trabajos;
  vista.innerHTML = `
    <div class="titulo-pantalla" style="margin-top:14px"><h1>Trabajos</h1></div>
    ${fotos.length
      ? `<div class="galeria">${fotos.map((f) => `<figure><img loading="lazy" src="${esc(f.url)}" alt="${esc(f.titulo || 'Trabajo')}" data-foto="${esc(f.url)}"></figure>`).join('')}</div>`
      : `<div class="aviso-fotos">Muy pronto aquí las fotos de los trabajos.</div>`}
    <a class="boton" href="#/cita" style="margin-top:18px">${icono('calendario')} Pedir mi cita</a>`;
  engancharGaleria();
}

function engancharGaleria() {
  document.querySelectorAll('[data-foto]').forEach((img) => {
    img.addEventListener('click', () => {
      document.getElementById('lightbox-img').src = img.dataset.foto;
      document.getElementById('lightbox').classList.add('abierto');
    });
  });
}
function engancharBotonesServicio() {
  document.querySelectorAll('[data-servicio]').forEach((b) => {
    b.addEventListener('click', () => {
      sel.servicioId = b.dataset.servicio;
      location.hash = '#/cita';
    });
  });
}
document.getElementById('lightbox').addEventListener('click', () => {
  document.getElementById('lightbox').classList.remove('abierto');
});

/* ---------------- pedir cita ---------------- */
function vistaCita() {
  if (!sel.servicioId && estado.servicios[0]) sel.servicioId = estado.servicios[0].id;
  vista.innerHTML = `
    <div class="titulo-pantalla" style="margin-top:14px"><h1>Pedir mi cita</h1></div>
    <div id="aviso-cita"></div>

    <section class="paso">
      <h2><span class="numero">1</span>¿Qué te vas a hacer?</h2>
      <div id="paso-servicios"></div>
    </section>

    <section class="paso">
      <h2><span class="numero">2</span>¿Qué día?</h2>
      <div class="chips" id="paso-dias"></div>
    </section>

    <section class="paso">
      <h2><span class="numero">3</span>¿A qué hora?</h2>
      <div id="paso-horas"><p class="ayuda" style="color:var(--suave);font-size:15px">Primero elige el día.</p></div>
    </section>

    <section class="paso">
      <h2><span class="numero">4</span>Tus datos</h2>
      <div class="campo">
        <label for="f-nombre">Tu nombre</label>
        <input id="f-nombre" autocomplete="name" placeholder="Ej: María Pérez">
      </div>
      <div class="campo">
        <label for="f-tel">Tu WhatsApp</label>
        <input id="f-tel" inputmode="tel" autocomplete="tel" placeholder="Ej: 0414 1234567">
        <div class="ayuda">Ahí te confirmo la cita.</div>
      </div>
      <div class="campo">
        <label for="f-nota">¿Algo que deba saber? (opcional)</label>
        <textarea id="f-nota" placeholder="Ej: vengo con mi hija, tengo las uñas cortas…"></textarea>
      </div>
      <button class="boton" id="btn-confirmar">Confirmar mi cita</button>
      <div class="ayuda" style="text-align:center;margin-top:10px">No se paga nada por aquí. El pago es en el salón.</div>
    </section>`;
  pintarServicios();
  pintarDias();
  if (sel.fecha) cargarHoras(sel.fecha);
  document.getElementById('btn-confirmar').addEventListener('click', confirmar);
}

function pintarServicios() {
  const caja = document.getElementById('paso-servicios');
  caja.innerHTML = estado.servicios.map((s) => `
    <div class="opcion-servicio ${s.id === sel.servicioId ? 'elegido' : ''}" data-elegir="${esc(s.id)}" role="button" tabindex="0">
      <div style="min-width:0">
        <b style="font-size:17px">${esc(s.nombre)}</b>
        <div style="font-size:14px;color:var(--suave)">${esc(s.duracion || 45)} min${s.descripcion ? ' · ' + esc(s.descripcion) : ''}</div>
      </div>
      <div class="precio" style="font-family:Georgia,serif;font-size:21px;color:var(--rosa-fuerte);white-space:nowrap">${precio(s.precio)}</div>
    </div>`).join('');
  caja.querySelectorAll('[data-elegir]').forEach((el) => {
    el.addEventListener('click', () => {
      sel.servicioId = el.dataset.elegir;
      sel.hora = null;
      pintarServicios();
      if (sel.fecha) cargarHoras(sel.fecha);
    });
  });
}

function pintarDias() {
  const caja = document.getElementById('paso-dias');
  const abiertos = estado.dias.filter((d) => d.abierto);
  if (!abiertos.length) {
    caja.innerHTML = '<div class="aviso info">No hay días abiertos por ahora. Escríbeme por WhatsApp.</div>';
    return;
  }
  if (!sel.fecha) sel.fecha = abiertos[0].fecha;
  caja.innerHTML = estado.dias.map((d) => {
    const c = fechaCorta(d.fecha);
    return `<button class="chip ${d.fecha === sel.fecha ? 'activo' : ''}" ${d.abierto ? '' : 'disabled'} data-dia="${d.fecha}">
      <small>${c.dia}</small><b>${c.num}</b><small>${c.mes}</small>
    </button>`;
  }).join('');
  caja.querySelectorAll('[data-dia]').forEach((b) => {
    b.addEventListener('click', () => {
      sel.fecha = b.dataset.dia;
      sel.hora = null;
      pintarDias();
      cargarHoras(sel.fecha);
    });
  });
}

async function cargarHoras(fecha) {
  const caja = document.getElementById('paso-horas');
  caja.innerHTML = '<div class="cargando" style="padding:14px 0">Buscando horarios…</div>';
  try {
    const r = await fetch('/api/disponibilidad?fecha=' + fecha, { cache: 'no-store' });
    const d = await r.json();
    const libres = (d.slots || []).filter((s) => s.libre);
    if (!libres.length) {
      caja.innerHTML = '<div class="aviso info">Ese día ya no queda cupo. Prueba otro día.</div>';
      return;
    }
    caja.innerHTML = `<div class="horas">${libres.map((s) => `<button class="hora ${s.hora === sel.hora ? 'activo' : ''}" data-hora="${s.hora}">${s.hora}</button>`).join('')}</div>`;
    caja.querySelectorAll('[data-hora]').forEach((b) => {
      b.addEventListener('click', () => {
        sel.hora = b.dataset.hora;
        caja.querySelectorAll('.hora').forEach((x) => x.classList.toggle('activo', x.dataset.hora === sel.hora));
      });
    });
  } catch (e) {
    caja.innerHTML = '<div class="aviso error">No pude ver los horarios. Intenta otra vez.</div>';
  }
}

async function confirmar() {
  const aviso = document.getElementById('aviso-cita');
  aviso.innerHTML = '';
  const nombre = document.getElementById('f-nombre').value.trim();
  const telefono = document.getElementById('f-tel').value.trim();
  const nota = document.getElementById('f-nota').value.trim();
  if (!sel.servicioId) return (aviso.innerHTML = '<div class="aviso error">Elige un servicio.</div>');
  if (!sel.fecha || !sel.hora) return (aviso.innerHTML = '<div class="aviso error">Elige el día y la hora.</div>');
  if (nombre.length < 2) return (aviso.innerHTML = '<div class="aviso error">Escribe tu nombre.</div>');
  if (telefono.replace(/\D/g, '').length < 7)
    return (aviso.innerHTML = '<div class="aviso error">Escribe tu WhatsApp completo.</div>');

  const btn = document.getElementById('btn-confirmar');
  btn.disabled = true;
  btn.textContent = 'Guardando…';
  try {
    const r = await fetch('/api/cita', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, telefono, nota, servicioId: sel.servicioId, fecha: sel.fecha, hora: sel.hora }),
    });
    const d = await r.json();
    if (!r.ok || d.error) throw new Error(d.error || 'No pude guardar tu cita.');
    const c = d.cita;
    const texto = `Hola, soy ${c.nombre}. Acabo de pedir cita para ${c.servicio} el ${fechaLarga(c.fecha)} a las ${c.hora}. ¿Me la confirma, por favor?`;
    vista.innerHTML = `
      <div class="tarjeta confirmacion">
        <div class="sello">${icono('check', 34)}</div>
        <h1>Quedó pedida</h1>
        <p style="color:var(--suave)">${esc(c.nombre)}, tu cita quedó anotada. Te confirmo por WhatsApp.</p>
        <div class="resumen">
          <div><span>Servicio</span><strong>${esc(c.servicio)}</strong></div>
          <div><span>Día</span><strong>${fechaLarga(c.fecha)}</strong></div>
          <div><span>Hora</span><strong>${c.hora}</strong></div>
          <div><span>Precio</span><strong>${precio(c.precio)}</strong></div>
        </div>
        ${estado.salon.whatsapp ? `<a class="boton verde" href="${wa(estado.salon.whatsapp, texto)}" target="_blank" rel="noopener">${icono('whatsapp')} Confirmar por WhatsApp</a>` : ''}
        <a class="boton secundario" href="#/" style="margin-top:10px">Volver al inicio</a>
      </div>`;
    sel.hora = null;
    window.scrollTo(0, 0);
  } catch (e) {
    btn.disabled = false;
    btn.textContent = 'Confirmar mi cita';
    aviso.innerHTML = '<div class="aviso error">' + esc(e.message) + '</div>';
    if (String(e.message).includes('ocup')) cargarHoras(sel.fecha);
  }
}

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  if (estado.listo) pintar();
});
cargar();
