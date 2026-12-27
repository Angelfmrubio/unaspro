const app = document.getElementById('app');
const hoja = document.getElementById('hoja');
const hojaPanel = document.getElementById('hoja-panel');

const S = { clave: localStorage.getItem('unaspro-clave') || '', estado: null, fichas: [], tab: 'seguimiento', dia: null, busqueda: '', semana: false };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const ICONOS = {
  rayo: '<path d="M13 2.5 5.5 13.5h5l-1.5 8 7.5-11h-5z"/>',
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

function hoyISO() {
  return new Date().toLocaleDateString('en-CA');
}
function sumar(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  f.setUTCDate(f.getUTCDate() + n);
  return f.toISOString().slice(0, 10);
}
function entre(a, b) {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
}
function fechaLarga(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return DIAS[f.getDay()] + ' ' + d + ' de ' + MESES[m - 1];
}
function fechaCorta(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return DIAS[f.getDay()].slice(0, 3) + ' ' + d + '/' + m;
}
function precio(n) {
  const m = (S.estado && S.estado.settings.moneda) || '$';
  const v = Number(n) || 0;
  return m + (Number.isInteger(v) ? v : v.toFixed(2));
}
function wa(numero, texto) {
  const n = String(numero || '').replace(/[^\d]/g, '');
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto || '');
}
function primerNombre(n) {
  return String(n || '').split(' ')[0];
}
function mensajeRecordatorio(f) {
  const s = S.estado.settings;
  const dias = f.diasDesde == null ? '' : f.diasDesde;
  return String(s.mensajeRecordatorio || '')
    .replace(/\{nombre\}/g, primerNombre(f.nombre))
    .replace(/\{salon\}/g, s.salon)
    .replace(/\{dias\}/g, dias);
}

const DEMO = /[?&]demo=1/.test(location.search);

function fichasDemo(d) {
  const hoy = hoyISO();
  return (d.clientas || []).map((c) => {
    const suyas = (d.citas || []).filter((x) => x.clientaId === c.id && x.estado === 'atendida').sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
    const ultima = suyas[0] ? suyas[0].fecha : null;
    const proxima = ultima ? sumar(ultima, d.salon.retoqueDias || 21) : null;
    return {
      id: c.id, nombre: c.nombre, telefono: c.telefono, notas: c.notas || '',
      ultima, visitas: suyas.length, proxima,
      diasDesde: ultima ? entre(ultima, hoy) : null,
      ultimoRecordatorio: null,
    };
  });
}

function ingresos() {
  const hoy = hoyISO();
  const mes = hoy.slice(0, 7);
  const dow = new Date(hoy + 'T12:00:00').getDay();
  const inicioSemana = sumar(hoy, -((dow + 6) % 7));
  let mesTotal = 0, semTotal = 0, mesCitas = 0, semCitas = 0;
  for (const c of S.estado.citas || []) {
    if (c.estado !== 'atendida') continue;
    const f = c.fecha || '';
    const p = Number(c.precio) || 0;
    if (f.slice(0, 7) === mes) { mesTotal += p; mesCitas++; }
    if (f >= inicioSemana && f <= hoy) { semTotal += p; semCitas++; }
  }
  return { mesTotal, semTotal, mesCitas, semCitas };
}

function mensajeCita(c) {
  const s = S.estado.settings;
  return String(s.mensajeCita || 'Hola {nombre}, le recuerdo su cita de {servicio} mañana a las {hora} en {salon}. ¿Nos vemos?')
    .replace(/\{nombre\}/g, primerNombre(c.nombre))
    .replace(/\{servicio\}/g, c.servicio || '')
    .replace(/\{hora\}/g, c.hora || '')
    .replace(/\{salon\}/g, s.salon) +
    (c.diseno ? ' Diseño: ' + c.diseno + '.' : '');
}

async function api(accion, datos) {
  if (DEMO) throw new Error('Esto es una demostración: los cambios no se guardan.');
  const r = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accion, clave: S.clave, ...(datos || {}) }),
  });
  let d = {};
  try { d = await r.json(); } catch {}
  if (!r.ok || d.error) throw new Error(d.error || 'No pude guardar los cambios.');
  if (d.estado) { S.estado = d.estado; S.fichas = d.fichas || []; }
  return d;
}

/* ---------------- entrada ---------------- */
function pantallaEntrada(mensaje) {
  app.innerHTML = `
    <div class="entrada">
      <form class="caja entrada-oscura" id="form-entrada">
        <img class="logo-entrada" src="/assets/logo-blanco.png" alt="Eli Nails Beauty">
        <h1>Panel del salón</h1>
        <p>Solo para la manicurista. Entre con su clave.</p>
        <div id="aviso-entrada">${mensaje ? `<div class="aviso error">${esc(mensaje)}</div>` : ''}</div>
        <div class="campo">
          <label for="clave">Su clave</label>
          <input id="clave" type="password" inputmode="text" autocomplete="current-password" placeholder="••••" autofocus>
        </div>
        <button class="boton" type="submit">Entrar</button>
      </form>
    </div>`;
  document.getElementById('form-entrada').addEventListener('submit', async (e) => {
    e.preventDefault();
    const clave = document.getElementById('clave').value.trim();
    if (!clave) return;
    S.clave = clave;
    try {
      await api('entrar');
      localStorage.setItem('unaspro-clave', clave);
      S.tab = 'seguimiento';
      S.dia = hoyISO();
      pintarPanel();
    } catch (err) {
      document.getElementById('aviso-entrada').innerHTML = '<div class="aviso error">' + esc(err.message) + '</div>';
    }
  });
}

/* ---------------- panel ---------------- */
function pintarPanel() {
  const s = S.estado.settings;
  const pendientes = clasificar().paraEscribir.length;
  app.innerHTML = `
    <header class="cabecera"><div class="firma-barra"><span class="rayo-mini"><svg class="ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2.5 5.5 13.5h5l-1.5 8 7.5-11h-5z"/></svg></span> Unas Pro · AngelStudi07</div><div class="contenedor cabecera-fila">
      <div class="marca"><img class="logo-marca chico" src="/assets/logo-mark.png" alt="${esc(s.salon)}"><span class="nombre">${esc(s.salon)}<small>Panel del salón</small></span></div>
      <div style="display:flex;gap:10px;align-items:center">
        <a class="enlace-suave" href="/" target="_blank" rel="noopener">Mi página</a>
        <button class="enlace-suave" id="salir" style="background:none;border:0;font-size:14px">Salir</button>
      </div>
    </div></header>
    <div class="contenedor">
      ${DEMO ? '<div class="aviso demo">Está viendo una demostración. Los cambios no se guardan. <a href="/admin">Entrar al panel real</a></div>' : ''}
      <div class="cinta" id="cinta">
        <button data-tab="seguimiento" class="${S.tab === 'seguimiento' ? 'activo' : ''}">Hoy${pendientes ? ' · ' + pendientes : ''}</button>
        <button data-tab="agenda" class="${S.tab === 'agenda' ? 'activo' : ''}">Agenda</button>
        <button data-tab="clientas" class="${S.tab === 'clientas' ? 'activo' : ''}">Mis clientas</button>
        <button data-tab="trabajos" class="${S.tab === 'trabajos' ? 'activo' : ''}">Mis fotos</button>
        <button data-tab="disenos" class="${S.tab === 'disenos' ? 'activo' : ''}">Mis diseños</button>
        <button data-tab="compartir" class="${S.tab === 'compartir' ? 'activo' : ''}">Mi página</button>
        <button data-tab="ajustes" class="${S.tab === 'ajustes' ? 'activo' : ''}">Mis datos</button>
      </div>
      <div id="contenido"></div>
      <div class="firma-panel"><svg class="ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2.5 5.5 13.5h5l-1.5 8 7.5-11h-5z"/></svg> una app de AngelStudi07</div>
    </div>`;
  document.getElementById('salir').addEventListener('click', () => {
    localStorage.removeItem('unaspro-clave');
    S.clave = '';
    pantallaEntrada();
  });
  document.querySelectorAll('#cinta [data-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      S.tab = b.dataset.tab;
      pintarPanel();
    });
  });
  if (S.tab === 'seguimiento') vistaSeguimiento();
  else if (S.tab === 'agenda') vistaAgenda();
  else if (S.tab === 'clientas') vistaClientas();
  else if (S.tab === 'trabajos') vistaTrabajos();
  else if (S.tab === 'disenos') vistaDisenos();
  else if (S.tab === 'compartir') vistaCompartir();
  else vistaAjustes();
}

function clasificar() {
  const hoy = hoyISO();
  const paraEscribir = [], proximas = [], perdidas = [], nuevas = [];
  for (const f of S.fichas) {
    if (!f.ultima) { nuevas.push(f); continue; }
    if (f.proxima && f.proxima <= hoy) {
      const tarde = entre(f.proxima, hoy);
      if (tarde > 30) perdidas.push(f);
      else paraEscribir.push(f);
    } else if (f.proxima) {
      const faltan = entre(hoy, f.proxima);
      if (faltan <= 7) proximas.push(f);
    }
  }
  paraEscribir.sort((a, b) => (a.proxima < b.proxima ? -1 : 1));
  perdidas.sort((a, b) => (a.ultima < b.ultima ? -1 : 1));
  proximas.sort((a, b) => (a.proxima < b.proxima ? -1 : 1));
  return { paraEscribir, proximas, perdidas, nuevas };
}

function filaCliente(f, tipo) {
  const hoy = hoyISO();
  const escritoHoy = f.ultimoRecordatorio === hoy;
  let pildora = '';
  if (tipo === 'tarde') pildora = `<span class="pildora tarde">Toca hace ${entre(f.proxima, hoy)} días</span>`;
  if (tipo === 'proxima') pildora = `<span class="pildora pronto">Toca en ${entre(hoy, f.proxima)} días</span>`;
  if (tipo === 'perdida') pildora = `<span class="pildora tarde">Sin volver hace ${f.diasDesde} días</span>`;
  if (tipo === 'nueva') pildora = '<span class="pildora gris">Sin visitas aún</span>';
  const detalle = f.ultima
    ? `Última visita: ${fechaCorta(f.ultima)} · ${f.visitas} ${f.visitas === 1 ? 'visita' : 'visitas'}`
    : 'Todavía no le ha atendido';
  return `<div class="tarjeta" style="padding:16px">
    <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
      <div style="min-width:0"><b style="font-size:17px">${esc(f.nombre)}</b>
        <div style="color:var(--suave);font-size:14px">${esc(detalle)}</div>
        ${f.telefono ? `<div style="color:var(--suave);font-size:14px">${esc(f.telefono)}</div>` : ''}
      </div>
      ${pildora}
    </div>
    <div class="barra-acciones">
      ${f.telefono ? `<a class="boton chico wsp" style="background:#E7F6EC;border:2px solid #CFEBD8;color:#1F7A44" href="${wa(f.telefono, mensajeRecordatorio(f))}" target="_blank" rel="noopener" data-escrito="${esc(f.id)}">${icono('whatsapp', 18)} Escribirle</a>` : '<span style="font-size:14px;color:var(--suave)">Sin teléfono</span>'}
      ${f.telefono ? `<button data-marcar="${esc(f.id)}" class="${escritoHoy ? 'hecho' : ''}">${escritoHoy ? icono('check', 16) + ' Escrita hoy' : 'Ya le escribí'}</button>` : ''}
      <button data-agendar="${esc(f.id)}">Dar cita</button>
    </div>
  </div>`;
}

function vistaSeguimiento() {
  const c = clasificar();
  const hoy = hoyISO();
  const citasHoy = (S.estado.citas || []).filter((x) => x.fecha === hoy && x.estado !== 'cancelada');
  const contenido = document.getElementById('contenido');
  const ing = ingresos();
  const manana = sumar(hoy, 1);
  const citasManana = (S.estado.citas || [])
    .filter((x) => x.fecha === manana && x.estado !== 'cancelada')
    .sort((a, b) => (a.hora < b.hora ? -1 : 1));
  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Hoy</h1></div>
    <p class="bajada">Lo que toca hoy, de un vistazo.</p>

    <div class="ingresos">
      <div class="bloque">
        <span class="rotulo">Este mes</span>
        <b class="cifra">${precio(ing.mesTotal)}</b>
        <span class="pie">${ing.mesCitas} ${ing.mesCitas === 1 ? 'cita atendida' : 'citas atendidas'}</span>
      </div>
      <div class="bloque semana">
        <span class="rotulo">Esta semana</span>
        <b class="cifra">${precio(ing.semTotal)}</b>
        <span class="pie">${ing.semCitas} ${ing.semCitas === 1 ? 'cita' : 'citas'}</span>
      </div>
    </div>

    ${citasManana.length ? `<div class="seccion"><h2>Mañana</h2></div>
      <div class="tarjeta">
        ${citasManana.map((c) => `<div class="recordatorio">
          <div class="datos"><b>${esc(c.hora)} · ${esc(c.nombre)}</b><small>${esc(c.servicio)}${c.diseno ? ' · ' + esc(c.diseno) : ''}</small></div>
          ${c.telefono ? `<a class="boton chico wsp-mini" href="${wa(c.telefono, mensajeCita(c))}" target="_blank" rel="noopener">${icono('whatsapp', 17)} Recordarle</a>` : '<span style="font-size:14px;color:var(--suave)">Sin teléfono</span>'}
        </div>`).join('')}
      </div>` : ''}

    <div class="tarjeta" style="background:linear-gradient(150deg,#FCEFF1,#F8E7E4);border:0">
      <h2 style="font-size:20px;margin-bottom:6px">${c.paraEscribir.length ? 'Hoy hay ' + c.paraEscribir.length + (c.paraEscribir.length === 1 ? ' clienta' : ' clientas') + ' para escribirle' : 'Hoy no hay nadie atrasada'}</h2>
      <p style="color:#6B5652;font-size:14px;margin:0">${c.paraEscribir.length ? 'Un mensajito hoy es una clienta que vuelve. El mensaje ya está escrito: solo dele enviar.' : 'Su agenda de hoy: ' + citasHoy.length + (citasHoy.length === 1 ? ' cita' : ' citas') + '. Revise abajo las que tocan esta semana.'}</p>
    </div>

    ${c.paraEscribir.length ? `<div class="seccion"><h2>Para escribirle hoy</h2></div>${c.paraEscribir.map((f) => filaCliente(f, 'tarde')).join('')}` : ''}
    ${c.proximas.length ? `<div class="seccion"><h2>Tocan esta semana</h2></div>${c.proximas.map((f) => filaCliente(f, 'proxima')).join('')}` : ''}
    ${c.perdidas.length ? `<div class="seccion"><h2>No han vuelto</h2></div><p style="color:var(--suave);font-size:14px;margin-top:-6px">Se pasaron del retoque por más de un mes. Vale un mensaje con cariño.</p>${c.perdidas.map((f) => filaCliente(f, 'perdida')).join('')}` : ''}
    ${c.nuevas.length ? `<div class="seccion"><h2>Clientas sin primera visita</h2></div>${c.nuevas.map((f) => filaCliente(f, 'nueva')).join('')}` : ''}
    ${!c.paraEscribir.length && !c.proximas.length && !c.perdidas.length && !c.nuevas.length ? '<div class="tarjeta lista-vacia">Cuando atienda a su primera clienta, aquí le aparece a quién escribirle.</div>' : ''}`;

  contenido.querySelectorAll('[data-marcar]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await api('marcarRecordatorio', { clientaId: b.dataset.marcar, fecha: hoyISO() });
        pintarPanel();
      } catch (e) { alert(e.message); }
    });
  });
  contenido.querySelectorAll('[data-agendar]').forEach((b) => {
    b.addEventListener('click', () => hojaCita({ clientaId: b.dataset.agendar }));
  });
}

/* ---------------- agenda ---------------- */
function vistaAgenda() {
  if (!S.dia) S.dia = hoyISO();
  const contenido = document.getElementById('contenido');
  const citas = (S.estado.citas || [])
    .filter((x) => x.fecha === S.dia && x.estado !== 'cancelada')
    .sort((a, b) => (a.hora < b.hora ? -1 : 1));

  const semana = [];
  for (let i = 0; i < 7; i++) {
    const f = sumar(hoyISO(), i);
    const n = (S.estado.citas || []).filter((x) => x.fecha === f && x.estado !== 'cancelada').length;
    semana.push({ fecha: f, n });
  }

  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Agenda</h1><button class="boton chico" id="nueva-cita">${icono('mas', 18)} Cita</button></div>
    <div class="cinta" style="margin-bottom:12px">
      ${semana.map((d) => `<button data-dia="${d.fecha}" class="${d.fecha === S.dia ? 'activo' : ''}">${fechaCorta(d.fecha)}${d.n ? ' · ' + d.n : ''}</button>`).join('')}
    </div>
    <div class="tarjeta">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <button class="boton chico secundario" id="dia-antes">${icono('izquierda', 18)}</button>
        <div style="text-align:center"><b style="font-family:Georgia,serif;font-size:20px">${esc(fechaLarga(S.dia))}</b>
          <div style="font-size:14px;color:var(--suave)">${citas.length} ${citas.length === 1 ? 'cita' : 'citas'}</div></div>
        <button class="boton chico secundario" id="dia-despues">${icono('derecha', 18)}</button>
      </div>
      ${citas.length ? citas.map((c) => filaCita(c)).join('') : '<div class="lista-vacia">No hay citas este día.</div>'}
    </div>`;

  contenido.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => { S.dia = b.dataset.dia; vistaAgenda(); }));
  document.getElementById('dia-antes').addEventListener('click', () => { S.dia = sumar(S.dia, -1); vistaAgenda(); });
  document.getElementById('dia-despues').addEventListener('click', () => { S.dia = sumar(S.dia, 1); vistaAgenda(); });
  document.getElementById('nueva-cita').addEventListener('click', () => hojaCita({ fecha: S.dia }));
  engancharCitas(contenido);
}

function filaCita(c) {
  const etiquetas = { pendiente: 'Por confirmar', confirmada: 'Confirmada', atendida: 'Atendida', 'no-vino': 'No vino', cancelada: 'Cancelada' };
  const clase = { pendiente: 'e-pendiente', confirmada: 'e-confirmada', atendida: 'e-atendida', 'no-vino': 'e-novino', cancelada: 'e-cancelada' };
  const mensaje = `Hola ${primerNombre(c.nombre)}, le escribo de ${S.estado.settings.salon} por su cita de ${c.servicio}${c.diseno ? ' (diseño ' + c.diseno + ')' : ''} el ${fechaLarga(c.fecha)} a las ${c.hora}.`;
  return `<div class="cita">
    <div class="hora">${esc(c.hora)}</div>
    <div class="datos">
      <b>${esc(c.nombre)}</b>
      <small>${esc(c.servicio)}${c.diseno ? ' · ' + esc(c.diseno) : ''} · ${precio(c.precio)}</small>
      ${c.telefono ? `<small>${esc(c.telefono)}</small>` : ''}
      ${c.nota ? `<small>📝 ${esc(c.nota)}</small>` : ''}
      <span class="etiqueta-estado ${clase[c.estado] || 'e-pendiente'}">${etiquetas[c.estado] || c.estado}</span>
      <div class="acciones-cita">
        ${c.estado === 'pendiente' ? `<button data-estado="confirmada" data-id="${esc(c.id)}">Confirmar</button>` : ''}
        ${c.estado !== 'atendida' ? `<button class="principal" data-estado="atendida" data-id="${esc(c.id)}">${icono('check', 16)} Atendida</button>` : ''}
        ${c.estado !== 'no-vino' && c.estado !== 'atendida' ? `<button data-estado="no-vino" data-id="${esc(c.id)}">No vino</button>` : ''}
        ${c.telefono ? `<a class="boton chico wsp" style="min-height:40px;font-size:14px;padding:0 12px;border:2px solid #CFEBD8;background:#E7F6EC;color:#1F7A44;box-shadow:none" href="${wa(c.telefono, mensaje)}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${icono('whatsapp', 18)}</a>` : ''}
        <button data-borrar-cita="${esc(c.id)}">Borrar</button>
      </div>
    </div>
  </div>`;
}

function engancharCitas(contenedor) {
  contenedor.querySelectorAll('[data-estado]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await api('cambiarEstadoCita', { id: b.dataset.id, estado: b.dataset.estado });
        if (S.tab === 'agenda') vistaAgenda(); else pintarPanel();
      } catch (e) { alert(e.message); }
    });
  });
  contenedor.querySelectorAll('[data-borrar-cita]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('¿Borrar esta cita?')) return;
      try {
        await api('borrarCita', { id: b.dataset.borrarCita });
        if (S.tab === 'agenda') vistaAgenda(); else pintarPanel();
      } catch (e) { alert(e.message); }
    });
  });
}

/* ---------------- clientas ---------------- */
function vistaClientas() {
  const contenido = document.getElementById('contenido');
  const q = S.busqueda.toLowerCase();
  const lista = S.fichas
    .filter((f) => !q || (f.nombre || '').toLowerCase().includes(q) || (f.telefono || '').includes(q))
    .sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));

  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Mis clientas<span class="contador" style="background:#F0EEEE;color:#8B7672">${S.fichas.length}</span></h1>
      <button class="boton chico" id="nueva-clienta">${icono('mas', 18)} Clienta</button></div>
    <div class="buscador"><input id="buscar" placeholder="Buscar por nombre o teléfono" value="${esc(S.busqueda)}"></div>
    <div class="tarjeta">
      ${lista.length ? lista.map((f) => {
        const hoy = hoyISO();
        let p = '<span class="pildora gris">Sin visitas</span>';
        if (f.ultima) {
          if (f.proxima <= hoy) p = `<span class="pildora tarde">Toca hace ${entre(f.proxima, hoy)} d</span>`;
          else p = `<span class="pildora">Toca en ${entre(hoy, f.proxima)} d</span>`;
        }
        return `<div class="cliente" data-ver="${esc(f.id)}" role="button" tabindex="0">
          <div class="datos"><b>${esc(f.nombre)}</b><small>${f.ultima ? 'Última: ' + fechaCorta(f.ultima) : 'Nunca atendida'}${f.telefono ? ' · ' + esc(f.telefono) : ''}</small></div>
          ${p}
        </div>`;
      }).join('') : '<div class="lista-vacia">Todavía no tiene clientas. Se agregan solas cuando piden cita.</div>'}
    </div>`;

  document.getElementById('buscar').addEventListener('input', (e) => {
    S.busqueda = e.target.value;
    const pos = e.target.selectionStart;
    vistaClientas();
    const b = document.getElementById('buscar');
    b.focus();
    b.setSelectionRange(pos, pos);
  });
  document.getElementById('nueva-clienta').addEventListener('click', () => hojaClienta(null));
  contenido.querySelectorAll('[data-ver]').forEach((el) => {
    el.addEventListener('click', () => hojaClienteDetalle(el.dataset.ver));
  });
}

function hojaClienteDetalle(id) {
  const f = S.fichas.find((x) => x.id === id);
  if (!f) return;
  const citas = (S.estado.citas || []).filter((c) => c.clientaId === id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const hoy = hoyISO();
  abrirHoja(`
    <div class="cerrar"><h2>${esc(f.nombre)}</h2><button id="cerrar-hoja" aria-label="Cerrar">${icono('cerrar', 20)}</button></div>
    <div class="tarjeta">
      <div class="dato"><span>Teléfono</span><b>${esc(f.telefono || '—')}</b></div>
      <div class="dato"><span>Visitas</span><b>${f.visitas}</b></div>
      <div class="dato"><span>Última visita</span><b>${f.ultima ? fechaCorta(f.ultima) : '—'}</b></div>
      <div class="dato"><span>Vuelve</span><b>${f.proxima ? fechaCorta(f.proxima) : '—'}</b></div>
      ${f.notas ? `<div class="dato"><span>Notas</span><b style="text-align:right;max-width:60%">${esc(f.notas)}</b></div>` : ''}
    </div>
    <div class="barra-acciones" style="margin-bottom:14px">
      ${f.telefono ? `<a class="boton chico" style="background:#E7F6EC;border:2px solid #CFEBD8;color:#1F7A44;box-shadow:none" href="${wa(f.telefono, mensajeRecordatorio(f))}" target="_blank" rel="noopener">${icono('whatsapp', 18)} WhatsApp</a>` : ''}
      <button class="boton chico secundario" id="agendar-cliente">${icono('calendario', 18)} Dar cita</button>
      <button class="boton chico secundario" id="editar-cliente">${icono('lapiz', 18)} Editar</button>
      <button class="boton chico secundario" id="borrar-cliente" style="color:var(--alerta)">${icono('basura', 18)} Borrar</button>
    </div>
    <div class="seccion"><h2>Sus uñas</h2></div>
    <div class="tarjeta">
      <div class="fotos-clienta">
        ${(S.estado.fotos || []).filter((x) => x.clientaId === id).map((f) => `<figure class="foto-clienta">
          <img src="${esc(f.url)}" alt="${f.tipo === 'antes' ? 'Antes' : 'Después'}">
          <figcaption>${f.tipo === 'antes' ? 'Antes' : 'Después'} · ${fechaCorta(f.fecha)}</figcaption>
          <button data-borrar-foto-cli="${esc(f.id)}" aria-label="Borrar">${icono('cerrar', 14)}</button>
        </figure>`).join('') || '<div class="lista-vacia">Suba la foto de antes y la de después.</div>'}
      </div>
      <div class="barra-acciones">
        <label class="boton chico secundario">${icono('camara', 17)} Foto de antes
          <input type="file" accept="image/*" data-foto-cli="antes" hidden>
        </label>
        <label class="boton chico secundario">${icono('camara', 17)} Foto de después
          <input type="file" accept="image/*" data-foto-cli="despues" hidden>
        </label>
      </div>
    </div>

    <div class="seccion"><h2>Historial</h2></div>
    <div class="tarjeta">
      ${citas.length ? citas.map((c) => `<div class="dato"><span>${fechaCorta(c.fecha)} ${esc(c.hora)}<br><small style="color:var(--suave)">${esc(c.servicio)}</small></span><b>${c.estado === 'atendida' ? '✓ atendida' : esc(c.estado)}</b></div>`).join('') : '<div class="lista-vacia">Sin citas todavía.</div>'}
    </div>`);
  document.getElementById('cerrar-hoja').addEventListener('click', cerrarHoja);
  const ag = document.getElementById('agendar-cliente');
  if (ag) ag.addEventListener('click', () => hojaCita({ clientaId: id, fecha: f.proxima && f.proxima > hoy ? f.proxima : hoy }));
  const hojaActual = document.getElementById('hoja-panel');
  hojaActual.querySelectorAll('[data-foto-cli]').forEach((inp) => {
    inp.addEventListener('change', async (e) => {
      const archivo = (e.target.files || [])[0];
      if (!archivo) return;
      try {
        const imagen = await comprimir(archivo);
        await api('subirFotoClienta', { clientaId: id, tipo: inp.dataset.fotoCli, imagen });
        hojaClienteDetalle(id);
      } catch (err) { alert(err.message); }
    });
  });
  hojaActual.querySelectorAll('[data-borrar-foto-cli]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('¿Borrar esta foto?')) return;
      try { await api('borrarFotoClienta', { id: b.dataset.borrarFotoCli }); hojaClienteDetalle(id); } catch (e) { alert(e.message); }
    });
  });
  document.getElementById('editar-cliente').addEventListener('click', () => hojaClienta(f));
  document.getElementById('borrar-cliente').addEventListener('click', async () => {
    if (!confirm('¿Borrar a ' + f.nombre + ' y su historial?')) return;
    try { await api('borrarClienta', { id }); cerrarHoja(); vistaClientas(); } catch (e) { alert(e.message); }
  });
}

function hojaClienta(c) {
  const editando = Boolean(c && c.id);
  abrirHoja(`
    <div class="cerrar"><h2>${editando ? 'Editar clienta' : 'Nueva clienta'}</h2><button id="cerrar-hoja" aria-label="Cerrar">${icono('cerrar', 20)}</button></div>
    <div class="campo"><label for="c-nombre">Nombre</label><input id="c-nombre" value="${esc(c ? c.nombre : '')}"></div>
    <div class="campo"><label for="c-tel">WhatsApp</label><input id="c-tel" inputmode="tel" value="${esc(c ? c.telefono : '')}"></div>
    <div class="campo"><label for="c-notas">Notas</label><textarea id="c-notas">${esc(c ? c.notas || '' : '')}</textarea></div>
    <button class="boton" id="guardar-clienta">Guardar</button>`);
  document.getElementById('cerrar-hoja').addEventListener('click', cerrarHoja);
  document.getElementById('guardar-clienta').addEventListener('click', async () => {
    try {
      await api('guardarClienta', {
        clienta: {
          id: c && c.id,
          nombre: document.getElementById('c-nombre').value,
          telefono: document.getElementById('c-tel').value,
          notas: document.getElementById('c-notas').value,
        },
      });
      cerrarHoja();
      if (S.tab === 'clientas') vistaClientas(); else pintarPanel();
    } catch (e) { alert(e.message); }
  });
}

function hojaCita(opts) {
  const o = opts || {};
  const clienta = o.clientaId ? S.fichas.find((x) => x.id === o.clientaId) : null;
  const servicios = (S.estado.servicios || []).filter((s) => s.activo !== false);
  abrirHoja(`
    <div class="cerrar"><h2>Agendar cita</h2><button id="cerrar-hoja" aria-label="Cerrar">${icono('cerrar', 20)}</button></div>
    ${clienta
      ? `<div class="aviso info">Para ${esc(clienta.nombre)}</div>`
      : `<div class="campo"><label for="k-nombre">Nombre de la clienta</label><input id="k-nombre" placeholder="Ej: María Pérez"></div>
         <div class="campo"><label for="k-tel">WhatsApp</label><input id="k-tel" inputmode="tel" placeholder="0414 1234567"></div>`}
    <div class="campo"><label for="k-servicio">Servicio</label>
      <select id="k-servicio">${servicios.map((s) => `<option value="${esc(s.id)}">${esc(s.nombre)} — ${precio(s.precio)}</option>`).join('')}</select></div>
    <div class="campo"><label for="k-fecha">Día</label><input id="k-fecha" type="date" value="${esc(o.fecha || S.dia || hoyISO())}"></div>
    <div class="campo"><label for="k-hora">Hora</label><input id="k-hora" type="time" value="${esc(o.hora || '09:00')}">
      <div class="ayuda">Los horarios son: ${(S.estado.settings.horario.inicio || '09:00')} a ${(S.estado.settings.horario.fin || '18:00')}.</div></div>
    <div class="campo"><label for="k-nota">Nota (opcional)</label><textarea id="k-nota"></textarea></div>
    <button class="boton" id="guardar-cita">Guardar cita</button>`);
  document.getElementById('cerrar-hoja').addEventListener('click', cerrarHoja);
  document.getElementById('guardar-cita').addEventListener('click', async () => {
    try {
      await api('crearCita', {
        cita: {
          clientaId: clienta ? clienta.id : null,
          nombre: clienta ? clienta.nombre : document.getElementById('k-nombre').value,
          telefono: clienta ? clienta.telefono : document.getElementById('k-tel').value,
          servicioId: document.getElementById('k-servicio').value,
          fecha: document.getElementById('k-fecha').value,
          hora: document.getElementById('k-hora').value,
          nota: document.getElementById('k-nota').value,
        },
      });
      cerrarHoja();
      if (S.tab === 'agenda') { S.dia = document.getElementById('k-fecha') ? S.dia : S.dia; vistaAgenda(); } else pintarPanel();
    } catch (e) { alert(e.message); }
  });
}

/* ---------------- trabajos ---------------- */
function vistaTrabajos() {
  const contenido = document.getElementById('contenido');
  const fotos = (S.estado.trabajos || []).slice().reverse();
  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Mis fotos</h1></div>
    <p style="color:var(--suave);font-size:14px;margin-top:-8px">Estas fotos las ve la clienta en su página. Suba las de sus mejores uñas.</p>
    <label class="boton" style="margin-bottom:16px">${icono('camara', 20)} Subir fotos
      <input id="archivos" type="file" accept="image/*" multiple hidden>
    </label>
    <div id="aviso-fotos"></div>
    ${fotos.length ? `<div class="fotos-admin">${fotos.map((f) => `<figure><img src="${esc(f.url)}" alt="${esc(f.titulo || '')}"><button data-borrar-foto="${esc(f.id)}" aria-label="Borrar foto">${icono('cerrar', 16)}</button></figure>`).join('')}</div>` : '<div class="aviso-fotos">Todavía no hay fotos. Suba la primera.</div>'}`;

  document.getElementById('archivos').addEventListener('change', async (e) => {
    const archivos = Array.from(e.target.files || []);
    if (!archivos.length) return;
    const aviso = document.getElementById('aviso-fotos');
    for (const a of archivos) {
      aviso.innerHTML = '<div class="aviso info">Subiendo ' + esc(a.name) + '…</div>';
      try {
        const dataUrl = await comprimir(a);
        await api('subirTrabajo', { imagen: dataUrl, titulo: '' });
      } catch (err) {
        aviso.innerHTML = '<div class="aviso error">' + esc(err.message) + '</div>';
        return;
      }
    }
    vistaTrabajos();
  });
  contenido.querySelectorAll('[data-borrar-foto]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('¿Borrar esta foto?')) return;
      try { await api('borrarTrabajo', { id: b.dataset.borrarFoto }); vistaTrabajos(); } catch (e) { alert(e.message); }
    });
  });
}

function comprimir(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1100;
        let { width, height } = img;
        const escala = Math.min(1, max / Math.max(width, height));
        width = Math.round(width * escala);
        height = Math.round(height * escala);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('No pude leer esa foto.'));
      img.src = lector.result;
    };
    lector.onerror = () => reject(new Error('No pude leer esa foto.'));
    lector.readAsDataURL(archivo);
  });
}

/* ---------------- mis diseños ---------------- */
function vistaDisenos() {
  const contenido = document.getElementById('contenido');
  const disenos = S.estado.disenos || [];
  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Mis diseños</h1><button class="boton chico" id="nuevo-diseno">${icono('mas', 18)} Diseño</button></div>
    <p class="bajada">Cada diseño lleva su foto, su nombre y su precio. La clienta los ve en «Diseños» y pide cita con el que le guste.</p>
    <div id="aviso-disenos"></div>
    ${disenos.some((d) => !String(d.nombre || '').trim() || d.precio == null || d.precio === '')
      ? '<div class="aviso info">Los diseños sin nombre o sin precio se ven en la app como «Diseño» y «Precio a confirmar». Póngales nombre y precio cuando pueda.</div>'
      : ''}
    ${disenos.length
      ? `<div class="lista-disenos">${disenos.map(fichaDiseno).join('')}</div>`
      : `<div class="aviso info">Todavía no hay diseños. Toque «+ Diseño» para hacer el primero.</div>`}`;

  document.getElementById('nuevo-diseno').addEventListener('click', () => hojaDiseno(null));
  contenido.querySelectorAll('[data-editar-diseno]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = (S.estado.disenos || []).find((x) => x.id === b.dataset.editarDiseno);
      if (d) hojaDiseno(d);
    });
  });
  contenido.querySelectorAll('[data-ocultar-diseno]').forEach((b) => {
    b.addEventListener('click', async () => {
      const d = (S.estado.disenos || []).find((x) => x.id === b.dataset.ocultarDiseno);
      if (!d) return;
      try {
        await api('guardarDiseno', { diseno: { ...d, activo: d.activo === false } });
        vistaDisenos();
      } catch (e) { alert(e.message); }
    });
  });
}

function fichaDiseno(d) {
  const nombre = String(d.nombre || '').trim();
  const p = d.precio == null || d.precio === '' ? 'Sin precio' : precio(d.precio);
  return `<div class="diseno-admin ${d.activo === false ? 'oculto' : ''}">
    <img src="${esc(d.foto)}" alt="${esc(nombre || 'Diseño')}">
    <div class="cuerpo">
      <b>${esc(nombre || 'Sin nombre')}</b>
      <small>${esc(p)}${d.duracion ? ' · ' + esc(d.duracion) + ' min' : ''}</small>
      <div class="acciones">
        <button class="boton chico secundario" data-editar-diseno="${esc(d.id)}">${icono('lapiz', 16)} Editar</button>
        <button class="boton chico secundario" data-ocultar-diseno="${esc(d.id)}">${d.activo === false ? 'Mostrar' : 'Ocultar'}</button>
      </div>
    </div>
  </div>`;
}

function hojaDiseno(d) {
  const esNuevo = !d;
  const dis = d || { nombre: '', precio: null, duracion: null, foto: '', activo: true };
  let foto = dis.foto || '';
  abrirHoja(`
    <h2>${esNuevo ? 'Nuevo diseño' : 'Editar diseño'}</h2>
    <div id="aviso-diseno"></div>
    <div class="campo">
      <label>Foto del diseño</label>
      <div class="caja-foto-diseno">
        <img id="vista-foto" src="${esc(foto)}" alt="" ${foto ? '' : 'hidden'}>
        <label class="boton secundario">${icono('camara', 20)} ${foto ? 'Cambiar foto' : 'Poner foto'}
          <input id="archivo-diseno" type="file" accept="image/*" hidden>
        </label>
      </div>
    </div>
    <div class="campo"><label for="d-nombre">Nombre del diseño</label>
      <input id="d-nombre" value="${esc(dis.nombre || '')}" placeholder="Ej: Francesa con pedrería"></div>
    <div class="campo"><label for="d-precio">Precio</label>
      <input id="d-precio" inputmode="decimal" value="${dis.precio == null ? '' : esc(dis.precio)}" placeholder="Ej: 10">
      <div class="ayuda">Si lo deja vacío, la clienta ve «Precio a confirmar».</div></div>
    <div class="campo"><label for="d-duracion">Duración en minutos</label>
      <input id="d-duracion" inputmode="numeric" value="${dis.duracion == null ? '' : esc(dis.duracion)}" placeholder="Ej: 90"></div>
    <button class="boton" id="guardar-diseno">Guardar</button>
    ${esNuevo ? '' : '<button class="boton secundario" id="borrar-diseno">Borrar este diseño</button>'}
    <button class="boton secundario" id="cerrar-hoja">Cerrar</button>`);

  document.getElementById('cerrar-hoja').addEventListener('click', cerrarHoja);
  document.getElementById('archivo-diseno').addEventListener('change', async (e) => {
    const a = (e.target.files || [])[0];
    if (!a) return;
    try {
      foto = await comprimir(a);
      const img = document.getElementById('vista-foto');
      img.src = foto;
      img.hidden = false;
    } catch (err) {
      document.getElementById('aviso-diseno').innerHTML = '<div class="aviso error">' + esc(err.message) + '</div>';
    }
  });
  document.getElementById('guardar-diseno').addEventListener('click', async () => {
    const aviso = document.getElementById('aviso-diseno');
    aviso.innerHTML = '';
    const nombre = document.getElementById('d-nombre').value.trim();
    const precioTxt = document.getElementById('d-precio').value.trim().replace(',', '.');
    const durTxt = document.getElementById('d-duracion').value.trim();
    if (!foto) return (aviso.innerHTML = '<div class="aviso error">Ponga una foto del diseño.</div>');
    const boton = document.getElementById('guardar-diseno');
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    try {
      await api('guardarDiseno', {
        diseno: {
          id: esNuevo ? '' : dis.id,
          nombre,
          precio: precioTxt === '' ? null : Number(precioTxt),
          duracion: durTxt === '' ? null : Number(durTxt),
          foto,
          activo: dis.activo !== false,
        },
      });
      cerrarHoja();
      vistaDisenos();
    } catch (err) {
      boton.disabled = false;
      boton.textContent = 'Guardar';
      aviso.innerHTML = '<div class="aviso error">' + esc(err.message) + '</div>';
    }
  });
  const borrar = document.getElementById('borrar-diseno');
  if (borrar) borrar.addEventListener('click', async () => {
    if (!confirm('¿Borrar este diseño?')) return;
    try { await api('borrarDiseno', { id: dis.id }); cerrarHoja(); vistaDisenos(); } catch (e) { alert(e.message); }
  });
}

/* ---------------- compartir ---------------- */
function vistaCompartir() {
  const url = location.origin + '/';
  const contenido = document.getElementById('contenido');
  const texto = 'Mira mi página de citas: ' + url;
  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Mi página</h1></div>
    <p class="bajada">Mándela por WhatsApp o pegue el QR en el local.</p>
    <div class="tarjeta">
      <div class="enlace-caja"><span>${esc(url)}</span><button class="boton chico secundario" id="copiar">Copiar</button></div>
      <a class="boton verde" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">${icono('whatsapp')} Enviar por WhatsApp</a>
      <div class="qr-caja"><div id="qr"></div></div>
      <p class="ayuda centro">Péguelo en el local: la clienta lo escanea y cae en su página.</p>
      <a class="boton secundario" id="bajar-qr" download="qr-salon.svg">Descargar el QR</a>
    </div>`;
  try {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    document.getElementById('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    const svg = document.querySelector('#qr svg');
    if (svg) { svg.setAttribute('width', '100%'); svg.setAttribute('height', 'auto'); }
    const blob = new Blob([qr.createSvgTag({ cellSize: 8, margin: 3 })], { type: 'image/svg+xml' });
    document.getElementById('bajar-qr').href = URL.createObjectURL(blob);
  } catch (e) {
    document.getElementById('qr').textContent = 'No pude dibujar el QR.';
  }
  document.getElementById('copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      document.getElementById('copiar').textContent = 'Copiado';
    } catch (e) {}
  });
}

/* ---------------- ajustes ---------------- */
function vistaAjustes() {
  const s = S.estado.settings;
  const contenido = document.getElementById('contenido');
  const nombresDias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  contenido.innerHTML = `
    <div class="titulo-pantalla"><h1>Mis datos</h1></div>
    <p class="bajada">Aquí cambia el nombre, el WhatsApp, el horario y la clave.</p>
    <div id="aviso-ajustes"></div>
    <div class="tarjeta">
      <div class="campo"><label for="a-salon">Nombre del salón</label><input id="a-salon" value="${esc(s.salon)}"></div>
      <div class="campo"><label for="a-dueno">Su nombre</label><input id="a-dueno" value="${esc(s.dueno || '')}"></div>
      <div class="campo"><label for="a-wsp">Su WhatsApp (con código del país)</label><input id="a-wsp" inputmode="tel" value="${esc(s.whatsapp || '')}" placeholder="584241234567">
        <div class="ayuda">Así: 584241234567. Es el número que abre la clienta cuando toca "Escribir por WhatsApp".</div></div>
      <div class="campo"><label for="a-dir">Dirección</label><input id="a-dir" value="${esc(s.direccion || '')}"></div>
      <div class="campo"><label for="a-ig">Instagram (opcional)</label><input id="a-ig" value="${esc(s.instagram || '')}" placeholder="@misunas"></div>
      <div class="campo"><label for="a-moneda">Símbolo del precio</label><input id="a-moneda" value="${esc(s.moneda || '$')}"></div>
    </div>

    <div class="seccion"><h2>Horario</h2></div>
    <div class="tarjeta">
      <div class="fila-check">${nombresDias.map((n, i) => `<label><input type="checkbox" data-dia-h="${i}" ${(s.horario.dias || []).includes(i) ? 'checked' : ''}>${n}</label>`).join('')}</div>
      <div style="display:flex;gap:10px">
        <div class="campo" style="flex:1"><label for="a-inicio">Abre</label><input id="a-inicio" type="time" value="${esc(s.horario.inicio)}"></div>
        <div class="campo" style="flex:1"><label for="a-fin">Cierra</label><input id="a-fin" type="time" value="${esc(s.horario.fin)}"></div>
      </div>
      <div class="campo"><label for="a-turno">Cada cuánto es una cita</label>
        <select id="a-turno">
          ${[30, 45, 60, 90, 120].map((m) => `<option value="${m}" ${Number(s.horario.turno) === m ? 'selected' : ''}>${m} minutos</option>`).join('')}
        </select></div>
    </div>

    <div class="seccion"><h2>Recordatorio de retoque</h2></div>
    <div class="tarjeta">
      <div class="campo"><label for="a-retoque">Días para volver</label><input id="a-retoque" type="number" min="7" max="120" value="${esc(s.retoqueDias)}">
        <div class="ayuda">Desde la última visita. Lo normal son 21 días.</div></div>
      <div class="campo"><label for="a-mensaje">Mensaje para las que ya les toca volver</label><textarea id="a-mensaje" rows="4">${esc(s.mensajeRecordatorio)}</textarea>
        <div class="ayuda">Puede usar {nombre}, {salon} y {dias}. Usted lo envía desde su WhatsApp, la app no envía sola.</div></div>
    </div>

    <div class="seccion"><h2>Recordatorio de la cita</h2></div>
    <div class="tarjeta">
      <div class="campo"><label for="a-mensaje-cita">Mensaje del día antes</label><textarea id="a-mensaje-cita" rows="3">${esc(s.mensajeCita || 'Hola {nombre}, le recuerdo su cita de {servicio} mañana a las {hora} en {salon}. ¿Nos vemos?')}</textarea>
        <div class="ayuda">Puede usar {nombre}, {servicio}, {hora} y {salon}.</div></div>
    </div>

    <div class="seccion"><h2>Sonido de bienvenida</h2></div>
    <div class="tarjeta">
      <div class="fila-check"><label><input type="checkbox" id="a-sonido" ${s.sonidoBienvenida !== false ? 'checked' : ''}>Suena al entrar a la página</label></div>
      <div class="ayuda" style="margin-bottom:10px">Suena una sola vez, bajito, cuando la clienta toca la pantalla. Si sube su audio, suena ese.</div>
      <div class="barra-acciones">
        <label class="boton chico secundario">${icono('camara', 17)} Subir mi audio (MP3)
          <input id="a-audio" type="file" accept="audio/*" hidden>
        </label>
        ${s.audioBienvenida ? '<button class="boton chico secundario" id="quitar-audio">Quitar audio</button>' : ''}
      </div>
      ${s.audioBienvenida ? '<div class="ayuda" style="margin-top:10px">Audio propio cargado.</div>' : ''}
    </div>

    <div class="seccion"><h2>Seguridad</h2></div>
    <div class="tarjeta">
      <div class="campo"><label for="a-clave">Clave nueva (déjela vacía para no cambiarla)</label><input id="a-clave" type="text" placeholder="Mínimo 4 caracteres"></div>
    </div>

    <button class="boton" id="guardar-ajustes">Guardar todo</button>`;

  const inpAudio = document.getElementById('a-audio');
  if (inpAudio) {
    inpAudio.addEventListener('change', async (e) => {
      const archivo = (e.target.files || [])[0];
      if (!archivo) return;
      if (archivo.size > 4_000_000) return alert('El audio es muy pesado (máximo 4 MB).');
      try {
        const dataUrl = await new Promise((res, rej) => {
          const l = new FileReader();
          l.onload = () => res(l.result);
          l.onerror = () => rej(new Error('No pude leer el audio.'));
          l.readAsDataURL(archivo);
        });
        await api('subirAudio', { audio: dataUrl });
        vistaAjustes();
      } catch (err) { alert(err.message); }
    });
  }
  const quitar = document.getElementById('quitar-audio');
  if (quitar) {
    quitar.addEventListener('click', async () => {
      try {
        await api('guardarAjustes', { settings: { audioBienvenida: '', sonidoBienvenida: document.getElementById('a-sonido').checked } });
        vistaAjustes();
      } catch (e) { alert(e.message); }
    });
  }

  document.getElementById('guardar-ajustes').addEventListener('click', async () => {
    const dias = Array.from(document.querySelectorAll('[data-dia-h]'))
      .filter((c) => c.checked)
      .map((c) => Number(c.dataset.diaH));
    try {
      await api('guardarAjustes', {
        settings: {
          salon: document.getElementById('a-salon').value,
          dueno: document.getElementById('a-dueno').value,
          whatsapp: document.getElementById('a-wsp').value,
          direccion: document.getElementById('a-dir').value,
          instagram: document.getElementById('a-ig').value,
          moneda: document.getElementById('a-moneda').value,
          retoqueDias: document.getElementById('a-retoque').value,
          mensajeRecordatorio: document.getElementById('a-mensaje').value,
          mensajeCita: document.getElementById('a-mensaje-cita').value,
          horario: {
            dias,
            inicio: document.getElementById('a-inicio').value,
            fin: document.getElementById('a-fin').value,
            turno: document.getElementById('a-turno').value,
          },
          sonidoBienvenida: document.getElementById('a-sonido').checked,
          audioBienvenida: S.estado.settings.audioBienvenida || '',
          clave: document.getElementById('a-clave').value,
        },
      });
      const nueva = document.getElementById('a-clave').value.trim();
      if (nueva) { S.clave = nueva; localStorage.setItem('unaspro-clave', nueva); }
      document.getElementById('aviso-ajustes').innerHTML = '<div class="aviso bien">Guardado.</div>';
      setTimeout(() => pintarPanel(), 700);
    } catch (e) {
      document.getElementById('aviso-ajustes').innerHTML = '<div class="aviso error">' + esc(e.message) + '</div>';
    }
  });
}

/* ---------------- hoja ---------------- */
function abrirHoja(html) {
  hojaPanel.innerHTML = html;
  hoja.classList.add('abierta');
  document.body.style.overflow = 'hidden';
}
function cerrarHoja() {
  hoja.classList.remove('abierta');
  hojaPanel.innerHTML = '';
  document.body.style.overflow = '';
}
hoja.addEventListener('click', (e) => { if (e.target === hoja) cerrarHoja(); });

/* ---------------- arranque ---------------- */
(async function inicio() {
  if (DEMO) {
    const d = datosDemo();
    S.estado = {
      settings: { ...d.salon, salon: d.salon.nombre, clave: '' },
      servicios: d.servicios,
      trabajos: d.trabajos,
      disenos: d.disenos || [],
      clientas: d.clientas,
      citas: d.citas,
      fotos: d.fotos || [],
      recordatorios: [],
    };
    S.fichas = fichasDemo(d);
    S.dia = hoyISO();
    pintarPanel();
    return;
  }
  if (!S.clave) return pantallaEntrada();
  try {
    await api('estado');
    S.dia = hoyISO();
    pintarPanel();
  } catch (e) {
    pantallaEntrada('Vuelva a entrar con su clave.');
  }
})();
