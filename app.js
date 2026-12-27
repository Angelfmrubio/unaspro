const DEMO = /[?&]demo=1/.test(location.search);
// ---- instalar en el teléfono ----
let promptInstalar = null;
const CLAVE_INSTALAR = 'unaspro-instalar';
function yaInstalada() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function avisoInstalarOculto() {
  return yaInstalada() || localStorage.getItem(CLAVE_INSTALAR) === 'no';
}
function comoInstalar() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return 'Toque Compartir (el cuadro con la flecha) y luego «Agregar a inicio».';
  if (/Android/.test(ua)) return 'Toque el menú de tres puntos y luego «Agregar a pantalla de inicio».';
  return 'En el menú del navegador, elija «Instalar app» o «Agregar a pantalla de inicio».';
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; });
window.addEventListener('appinstalled', () => { localStorage.setItem(CLAVE_INSTALAR, 'no'); document.querySelectorAll('.instalar').forEach((n) => n.remove()); });

const EJEMPLOS = [1, 2, 3, 4, 5, 6].map((n) => ({ url: '/assets/ejemplos/ejemplo-' + n + '.jpg', ejemplo: true }));
const estado = { salon: null, servicios: [], trabajos: [], disenos: [], dias: [], listo: false };
const sel = { servicioId: null, fecha: null, hora: null, disenoId: null };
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
  brillo: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  gota: '<path d="M12 3.2s6 6.3 6 10.3a6 6 0 0 1-12 0c0-4 6-10.3 6-10.3z"/>',
  gema: '<path d="M12 3.5l7.5 5.2L12 20.5 4.5 8.7z"/><path d="M4.5 8.7h15"/>',
  pie: '<path d="M10 20c-2.2 0-3.6-1.8-3.6-4 0-2 .7-3.2.7-5.6C7.1 7 8.4 4 10.4 4c1.6 0 2.5 1.5 2.5 3.8 0 2-.4 3.3-.4 5.2 0 1.5.8 2.1.8 3.6 0 2-1.3 3.4-3.3 3.4z"/><circle cx="16.4" cy="7.2" r="1.3"/><circle cx="18.4" cy="10.4" r="1.1"/>',
  corazon: '<path d="M12 20.2S4.6 15.6 4.6 10.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.4 3c0 5-7.4 9.6-7.4 9.6z"/>',
  movil: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.5h3"/>',
  rayo: '<path d="M13 2.5 5.5 13.5h5l-1.5 8 7.5-11h-5z"/>',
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
  if (DEMO) {
    const d = datosDemo();
    Object.assign(estado, { salon: d.salon, servicios: d.servicios, trabajos: d.trabajos, disenos: d.disenos || [], dias: diasDemo(), listo: true });
    document.getElementById('marca-nombre').innerHTML = esc(d.salon.nombre) + '<small>Demostración</small>';
    document.title = 'Demostración — ' + d.salon.nombre;
    pintar();
    return;
  }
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

function diasDemo() {
  const salida = [];
  const hoy = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(hoy);
    d.setDate(d.getDate() + i);
    const dow = d.getDay();
    salida.push({
      fecha: d.toISOString().slice(0, 10),
      abierto: [1, 2, 3, 4, 5, 6].includes(dow),
      slots: [],
    });
  }
  return salida;
}

function bienvenida() {
  const s = estado.salon || {};
  if (s.sonidoBienvenida === false) return;
  try {
    if (s.audioBienvenida) {
      const a = new Audio(s.audioBienvenida);
      a.volume = 0.35;
      a.play().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notas = [
      { f: 587.33, t: 0.0 },
      { f: 880.0, t: 0.16 },
      { f: 1174.66, t: 0.32 },
    ];
    const maestro = ctx.createGain();
    maestro.gain.value = 0.055;
    maestro.connect(ctx.destination);
    notas.forEach((n) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = n.f;
      const t0 = ctx.currentTime + n.t;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(1, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      osc.connect(g);
      g.connect(maestro);
      osc.start(t0);
      osc.stop(t0 + 1.6);
    });
    setTimeout(() => ctx.close().catch(() => {}), 2600);
  } catch (e) {}
}

function horarioTexto() {
  const h = (estado.salon && estado.salon.horario) || {};
  const nombres = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const dias = (h.dias || []).map((d) => nombres[d]).join(', ');
  return dias ? dias + ' · ' + h.inicio + ' a ' + h.fin : '';
}

function avisoInstalar() {
  if (avisoInstalarOculto()) return '';
  return `<div class="instalar" id="aviso-instalar">
    <div class="instalar-texto"><b>Lleva la magia contigo</b></div>
    <button class="instalar-boton" id="boton-instalar">${icono('movil', 18)} Instalar</button>
    <button class="instalar-cerrar" id="cerrar-instalar" aria-label="Cerrar">${icono('cerrar', 16)}</button>
    <p class="instalar-como" id="instalar-como" hidden>${comoInstalar()}</p>
  </div>`;
}

function engancharInstalar() {
  const caja = document.getElementById('aviso-instalar');
  if (!caja) return;
  const como = document.getElementById('instalar-como');
  document.getElementById('cerrar-instalar').addEventListener('click', () => {
    localStorage.setItem(CLAVE_INSTALAR, 'no');
    caja.remove();
  });
  document.getElementById('boton-instalar').addEventListener('click', async () => {
    if (promptInstalar) {
      promptInstalar.prompt();
      try { await promptInstalar.userChoice; } catch (e) {}
      promptInstalar = null;
      return;
    }
    como.hidden = !como.hidden;
  });
}

function fotosVisibles() {
  return estado.trabajos && estado.trabajos.length ? estado.trabajos : EJEMPLOS;
}

/* ---------------- diseños (catálogo) ---------------- */
function disenosVisibles() {
  return (estado.disenos || []).filter((d) => d.activo !== false && d.foto);
}
function disenoElegido() {
  if (!sel.disenoId) return null;
  return (estado.disenos || []).find((d) => d.id === sel.disenoId) || null;
}
function nombreDiseno(d) {
  const n = String((d && d.nombre) || '').trim();
  return n || 'Diseño';
}
function precioDiseno(d) {
  const v = d && d.precio;
  if (v === null || v === undefined || v === '') return 'Precio a confirmar';
  return precio(v);
}
function tarjetaDiseno(d) {
  return `<article class="tarjeta-diseno revela">
    <div class="foto-diseno"><img loading="lazy" src="${esc(d.foto)}" alt="${esc(nombreDiseno(d))}"></div>
    <div class="cuerpo-diseno">
      <h3>${esc(nombreDiseno(d))}</h3>
      <div class="precio-grande">${precioDiseno(d)}</div>
      ${d.duracion ? `<span class="dur">${icono('reloj', 13)} ${esc(d.duracion)} min</span>` : ''}
      <button class="boton" data-diseno="${esc(d.id)}">${icono('corazon', 18)} Quiero este</button>
    </div>
  </article>`;
}
function engancharDisenos() {
  document.querySelectorAll('[data-diseno]').forEach((b) => {
    b.addEventListener('click', () => {
      sel.disenoId = b.dataset.diseno;
      location.hash = '#/cita';
    });
  });
}

function pintar() {
  const r = ruta();
  document.querySelectorAll('#barra a').forEach((a) => {
    a.classList.toggle('activo', a.dataset.ruta === r);
  });
  if (r === 'servicios') return vistaServicios();
  if (r === 'trabajos') return vistaTrabajos();
  if (r === 'catalogo') return vistaCatalogo();
  if (r === 'cita') return vistaCita();
  return vistaInicio();
}

function iconoServicio(nombre) {
  const n = String(nombre || '').toLowerCase();
  let k = 'brillo';
  if (/pie|pedic/.test(n)) k = 'pie';
  else if (/jelly|tip/.test(n)) k = 'gota';
  else if (/poly|acril|gema/.test(n)) k = 'gema';
  else if (/semi|permanente|esmalte/.test(n)) k = 'brillo';
  else if (/dise|arte|decor/.test(n)) k = 'corazon';
  return icono(k, 28);
}

function tarjetaServicio(s, conBoton) {
  return `<article class="tarjeta-servicio revela"${conBoton ? ` data-servicio="${esc(s.id)}" role="button" tabindex="0"` : ''}>
    <div class="icono-servicio">${iconoServicio(s.nombre)}</div>
    <h3>${esc(s.nombre)}</h3>
    <div class="precio-grande">${precio(s.precio)}</div>
    <span class="dur">${icono('reloj', 13)} ${esc(s.duracion || 45)} min</span>
  </article>`;
}

function revelar() {
  const items = document.querySelectorAll('.revela:not(.entra)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('entra'));
    return;
  }
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('entra');
        obs.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => obs.observe(el));
}

function vistaInicio() {
  const s = estado.salon;
  const todas = fotosVisibles();
  const disenos = disenosVisibles();
  const foto = { url: '/assets/portada.jpg', titulo: 'Nuestro salón' };
  const servicios = estado.servicios.slice(0, 4).map((x) => tarjetaServicio(x, false)).join('');
  const fotos = todas.slice(0, 4);
  const galeria = fotos.length
    ? `<div class="galeria">${fotos.map((f) => `<figure class="revela"><img loading="lazy" src="${esc(f.url)}" alt="${esc(f.titulo || 'Trabajo')}" data-foto="${esc(f.url)}">${f.ejemplo ? '<span class="marca-ejemplo">Ejemplo</span>' : ''}</figure>`).join('')}</div>`
    : `<div class="galeria-vacia revela">${icono('camara', 30)}<span>Fotos pronto</span></div>`;
  vista.innerHTML = `
    ${avisoInstalar()}
    <section class="portada${foto ? ' con-foto' : ''}">
      ${foto ? `<img class="portada-foto" src="${esc(foto.url)}" alt="">` : '<div class="portada-textura"></div>'}
      <div class="portada-texto">
        <img class="portada-logo" src="${foto ? '/assets/logo-blanco.png' : '/assets/logo-lockup.png'}" alt="${esc(s.nombre)}">
        <span class="etiqueta">Citas abiertas</span>
        <div class="portada-marcas">
          <span>${icono('calendario', 17)} Cita en un minuto</span>
          <span>${icono('whatsapp', 17)} Te confirmo por WhatsApp</span>
        </div>
        <a class="boton" href="#/cita">${icono('calendario')} Pedir mi cita</a>
      </div>
    </section>

    <div class="seccion"><h2>Servicios</h2><a href="#/servicios">Ver todos</a></div>
    <div class="rejilla-servicios">${servicios || '<div class="lista-vacia">Sin servicios todavía.</div>'}</div>

    ${disenos.length ? `<div class="seccion"><h2>Diseños</h2><a href="#/catalogo">Ver catálogo</a></div>
    <div class="rejilla-disenos">${disenos.slice(0, 2).map(tarjetaDiseno).join('')}</div>` : ''}

    <div class="seccion"><h2>Trabajos</h2><a href="#/trabajos">Ver galería</a></div>
    ${galeria}

    <footer class="pie-oscuro">
      <img class="logo-pie" src="/assets/logo-blanco.png" alt="${esc(s.nombre)}">
      <div class="pie-datos">
        ${s.direccion ? `<div>${icono('inicio', 15)} ${esc(s.direccion)}</div>` : ''}
        <div>${icono('reloj', 15)} ${esc(horarioTexto())}</div>
        ${s.instagram ? `<div>${esc(s.instagram)}</div>` : ''}
      </div>
      ${s.whatsapp ? `<a class="boton claro" href="${wa(s.whatsapp, 'Hola, quiero información sobre las uñas.')}" target="_blank" rel="noopener">${icono('whatsapp')} Escribir por WhatsApp</a>` : ''}
      <a class="pie-demo" href="${DEMO ? '/' : '/?demo=1'}">${DEMO ? 'Salir de la demostración' : 'Ver una demostración'}</a>
      <div class="firma">${icono('rayo', 15)} una app de AngelStudi07</div>
    </footer>`;
  engancharGaleria();
  engancharDisenos();
  engancharBotonesServicio();
  engancharInstalar();
  revelar();
}

function vistaCatalogo() {
  const disenos = disenosVisibles();
  vista.innerHTML = `
    <div class="titulo-pantalla revela"><h1>Diseños</h1></div>
    <p class="bajada-cliente revela">Elija el que más le guste y pida su cita con él.</p>
    ${disenos.length
      ? `<div class="rejilla-disenos">${disenos.map(tarjetaDiseno).join('')}</div>`
      : `<div class="galeria-vacia revela">${icono('corazon', 30)}<span>Diseños pronto</span></div>`}
    <a class="boton" href="#/cita" style="margin-top:18px">${icono('calendario')} Pedir mi cita</a>`;
  engancharDisenos();
  revelar();
}

function vistaServicios() {
  vista.innerHTML = `
    <div class="titulo-pantalla revela"><h1>Servicios</h1></div>
    <div class="rejilla-servicios">${estado.servicios.map((s) => tarjetaServicio(s, true)).join('') || '<div class="lista-vacia">Sin servicios todavía.</div>'}</div>
    <a class="boton" href="#/cita" style="margin-top:18px">${icono('calendario')} Pedir mi cita</a>`;
  engancharBotonesServicio();
  revelar();
}

function vistaTrabajos() {
  const fotos = fotosVisibles();
  const sonEjemplo = !(estado.trabajos && estado.trabajos.length);
  vista.innerHTML = `
    <div class="titulo-pantalla revela"><h1>Trabajos</h1></div>
    ${sonEjemplo ? '<p class="nota-ejemplo">Fotos de ejemplo. Cuando el salón suba las suyas, se cambian solas.</p>' : ''}
    <div class="galeria">${fotos.map((f) => `<figure class="revela"><img loading="lazy" src="${esc(f.url)}" alt="${esc(f.titulo || 'Trabajo')}" data-foto="${esc(f.url)}">${f.ejemplo ? '<span class="marca-ejemplo">Ejemplo</span>' : ''}</figure>`).join('')}</div>
    <a class="boton" href="#/cita" style="margin-top:18px">${icono('calendario')} Pedir mi cita</a>`;
  engancharGaleria();
  revelar();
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
    ${bloqueDisenoElegido()}

    <section class="paso">
      <h2><span class="numero">1</span>¿Qué te haces?</h2>
      <div id="paso-servicios"></div>
    </section>

    <section class="paso">
      <h2><span class="numero">2</span>¿Qué día?</h2>
      <div class="chips" id="paso-dias"></div>
    </section>

    <section class="paso">
      <h2><span class="numero">3</span>¿A qué hora?</h2>
      <div id="paso-horas"><p class="ayuda" style="color:var(--suave);font-size:14px">Primero elige el día.</p></div>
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
        
      </div>
      <div class="campo">
        <label for="f-nota">¿Algo que deba saber? (opcional)</label>
        <textarea id="f-nota" placeholder="Ej: vengo con mi hija, tengo las uñas cortas…"></textarea>
      </div>
      <button class="boton" id="btn-confirmar">Confirmar mi cita</button>
      <div class="ayuda centro">Pago en el salón</div>
    </section>`;
  pintarServicios();
  pintarDias();
  if (sel.fecha) cargarHoras(sel.fecha);
  document.getElementById('btn-confirmar').addEventListener('click', confirmar);
  const quitar = document.getElementById('quitar-diseno');
  if (quitar) quitar.addEventListener('click', () => { sel.disenoId = null; vistaCita(); });
}

function bloqueDisenoElegido() {
  const d = disenoElegido();
  if (!d) return '';
  return `<div class="diseno-elegido">
    <img src="${esc(d.foto)}" alt="${esc(nombreDiseno(d))}">
    <div class="datos-diseno">
      <small>Diseño elegido</small>
      <b>${esc(nombreDiseno(d))}</b>
      <span>${precioDiseno(d)}</span>
    </div>
    <button class="boton chico secundario" id="quitar-diseno">Quitar</button>
  </div>`;
}

function pintarServicios() {
  const caja = document.getElementById('paso-servicios');
  caja.innerHTML = estado.servicios.map((s) => `
    <div class="opcion-servicio ${s.id === sel.servicioId ? 'elegido' : ''}" data-elegir="${esc(s.id)}" role="button" tabindex="0">
      <div style="min-width:0">
        <b style="font-size:17px">${esc(s.nombre)}</b>
        <div style="font-size:14px;color:var(--suave)">${esc(s.duracion || 45)} min${s.descripcion ? ' · ' + esc(s.descripcion) : ''}</div>
      </div>
      <div class="precio" style="font-family:Georgia,serif;font-size:20px;color:var(--rosa-fuerte);white-space:nowrap">${precio(s.precio)}</div>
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

async function pintarConfirmacion(c, demo) {
  const nombreElegido = c.diseno || (c.disenoId ? 'Diseño' : '');
  const texto = `Hola, soy ${c.nombre}. Acabo de pedir cita para ${c.servicio} el ${fechaLarga(c.fecha)} a las ${c.hora}.` +
    (nombreElegido ? ` Elegí el diseño ${nombreElegido}.` : '') +
    ' ¿Me la confirma, por favor?';
  vista.innerHTML = `
    <div class="tarjeta confirmacion">
      <div class="sello">${icono('check', 34)}</div>
      <h1>Quedó pedida</h1>
      <p style="color:var(--suave)">${esc(c.nombre)}, tu cita quedó anotada. Te confirmo por WhatsApp.</p>
      <div class="resumen">
        <div><span>Servicio</span><strong>${esc(c.servicio)} · ${precio(c.precio)}</strong></div>
        ${nombreElegido ? `<div><span>Diseño</span><strong>${esc(nombreElegido)}${c.disenoPrecio != null ? ' · ' + precio(c.disenoPrecio) : ''}</strong></div>` : ''}
        <div><span>Día</span><strong>${fechaLarga(c.fecha)}</strong></div>
        <div><span>Hora</span><strong>${esc(c.hora)}</strong></div>
      </div>
      ${demo ? '<div class="aviso info">Esto es una demostración: no se guardó ninguna cita.</div>' : ''}
      ${estado.salon.whatsapp && !demo ? `<a class="boton verde" href="${wa(estado.salon.whatsapp, texto)}" target="_blank" rel="noopener">${icono('whatsapp')} Confirmar por WhatsApp</a>` : ''}
      <a class="boton secundario" href="#/" style="margin-top:10px">Volver al inicio</a>
    </div>`;
  sel.hora = null;
  window.scrollTo(0, 0);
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
  if (DEMO) {
    const s = estado.servicios.find((x) => x.id === sel.servicioId) || { nombre: '', precio: 0 };
    const dd = disenoElegido();
    pintarConfirmacion({ nombre, servicio: s.nombre, precio: s.precio, fecha: sel.fecha, hora: sel.hora,
      diseno: dd ? String(dd.nombre || '').trim() : '', disenoId: dd ? dd.id : '',
      disenoPrecio: dd && dd.precio != null && dd.precio !== '' ? Number(dd.precio) : null }, true);
    return;
  }
  try {
    const r = await fetch('/api/cita', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, telefono, nota, servicioId: sel.servicioId, fecha: sel.fecha, hora: sel.hora, disenoId: sel.disenoId || '' }),
    });
    const d = await r.json();
    if (!r.ok || d.error) throw new Error(d.error || 'No pude guardar tu cita.');
    pintarConfirmacion(d.cita, false);
  } catch (e) {
    btn.disabled = false;
    btn.textContent = 'Confirmar mi cita';
    aviso.innerHTML = '<div class="aviso error">' + esc(e.message) + '</div>';
    if (String(e.message).includes('ocup')) cargarHoras(sel.fecha);
  }
}

let yaSono = false;
function primerToque() {
  if (yaSono || DEMO) return;
  yaSono = true;
  bienvenida();
}
['pointerdown', 'touchstart', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, primerToque, { once: true, passive: true })
);

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  if (estado.listo) pintar();
});
cargar();
