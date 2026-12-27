import crypto from 'node:crypto';

const RUTA_ESTADO = 'datos/estado.bin';
const TOKEN_BLOB = process.env.BLOB_READ_WRITE_TOKEN;
const RUTA_LOCAL = '/tmp/unaspro-estado.json';
const API_BLOB = 'https://blob.vercel-storage.com';

export function estadoInicial() {
  return {
    settings: {
      salon: 'Estudio de Uñas',
      dueno: '',
      whatsapp: '',
      direccion: '',
      instagram: '',
      moneda: '$',
      retoqueDias: 21,
      horario: { dias: [1, 2, 3, 4, 5, 6], inicio: '09:00', fin: '18:00', turno: 60 },
      cerrados: [],
      clave: '',
      mensajeRecordatorio:
        'Hola {nombre}, soy {salon}. Ya pasaron {dias} días desde tu última visita y esas uñas piden cariño otra vez. ¿Te agendo esta semana?',
      sonidoBienvenida: true,
      audioBienvenida: '',
      mensajeCita: 'Hola {nombre}, le recuerdo su cita de {servicio} mañana a las {hora} en {salon}. ¿Nos vemos?',
      mensajeGracias: 'Gracias por venir, {nombre}. Nos vemos en la próxima.',
    },
    servicios: [
      { id: 'srv-1', nombre: 'Manicura básica', descripcion: 'Limpieza, forma y esmalte tradicional.', precio: 8, duracion: 45, activo: true },
      { id: 'srv-2', nombre: 'Semipermanente', descripcion: 'Esmalte en gel que dura hasta 3 semanas.', precio: 12, duracion: 60, activo: true },
      { id: 'srv-3', nombre: 'Uñas acrílicas', descripcion: 'Extensión con acrílico y forma a tu gusto.', precio: 20, duracion: 90, activo: true },
      { id: 'srv-4', nombre: 'Retoque de acrílicas', descripcion: 'Relleno y mantenimiento de tus acrílicas.', precio: 12, duracion: 60, activo: true },
      { id: 'srv-5', nombre: 'Pedicura', descripcion: 'Cuidado completo de pies y uñas.', precio: 10, duracion: 60, activo: true },
      { id: 'srv-6', nombre: 'Diseño y arte', descripcion: 'Decoración a mano, piedras o líneas.', precio: 5, duracion: 30, activo: true },
    ],
    trabajos: [],
    disenos: [],
    clientas: [],
    citas: [],
    recordatorios: [],
    fotos: [],
  };
}

function claveCifrado() {
  const k = process.env.CLAVE_DATOS;
  if (!k) return null;
  const buf = Buffer.from(k, 'hex');
  return buf.length === 32 ? buf : null;
}

function cifrar(texto) {
  const k = claveCifrado();
  if (!k) return Buffer.from('PLANO:' + texto, 'utf8');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const cifrado = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from('CIF:'), iv, c.getAuthTag(), cifrado]);
}

function descifrar(buf) {
  const cinco = buf.subarray(0, 5).toString('utf8');
  if (cinco === 'PLANO') return buf.subarray(6).toString('utf8');
  const cuatro = buf.subarray(0, 4).toString('utf8');
  if (cuatro === 'CIF:') {
    const k = claveCifrado();
    if (!k) throw new Error('Falta la clave de cifrado');
    const iv = buf.subarray(4, 16);
    const tag = buf.subarray(16, 32);
    const datos = buf.subarray(32);
    const d = crypto.createDecipheriv('aes-256-gcm', k, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
  }
  throw new Error('Formato de datos desconocido');
}

async function leerBytes() {
  if (!TOKEN_BLOB) {
    try {
      const fs = await import('node:fs/promises');
      return await fs.readFile(RUTA_LOCAL);
    } catch {
      return null;
    }
  }
  // 1) lectura autenticada: no pasa por el CDN público
  const directa = await fetch(API_BLOB + '/' + RUTA_ESTADO + '?v=' + Date.now() + Math.random().toString(36).slice(2), {
    headers: { Authorization: 'Bearer ' + TOKEN_BLOB, 'x-api-version': '7' },
    cache: 'no-store',
  });
  if (directa.ok) return Buffer.from(await directa.arrayBuffer());
  // 2) respaldo: URL pública del blob
  const lista = await fetch(API_BLOB + '?prefix=' + encodeURIComponent(RUTA_ESTADO) + '&limit=1', {
    headers: { Authorization: 'Bearer ' + TOKEN_BLOB },
    cache: 'no-store',
  });
  if (!lista.ok) throw new Error('No pude leer los datos guardados (' + lista.status + ')');
  const datos = await lista.json();
  const blob = (datos.blobs || [])[0];
  if (!blob) return null;
  const r = await fetch(blob.url + '?nocache=' + Date.now() + Math.random(), { cache: 'no-store' });
  if (!r.ok) throw new Error('No pude descargar los datos guardados (' + r.status + ')');
  return Buffer.from(await r.arrayBuffer());
}

async function escribirBytes(buf) {
  if (!TOKEN_BLOB) {
    const fs = await import('node:fs/promises');
    await fs.writeFile(RUTA_LOCAL, buf);
    return;
  }
  const r = await fetch(API_BLOB + '/' + RUTA_ESTADO, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer ' + TOKEN_BLOB,
      'x-content-type': 'application/octet-stream',
      'x-add-random-suffix': '0',
      'x-allow-overwrite': '1',
      'x-cache-control-max-age': '0',
      'x-api-version': '7',
    },
    body: buf,
  });
  if (!r.ok) throw new Error('No pude guardar los datos (' + r.status + '): ' + (await r.text()).slice(0, 200));
}

export async function leerEstado() {
  const bytes = await leerBytes();
  if (!bytes) return estadoInicial();
  try {
    const estado = JSON.parse(descifrar(bytes));
    return { ...estadoInicial(), ...estado, settings: { ...estadoInicial().settings, ...(estado.settings || {}) } };
  } catch (e) {
    console.error('Estado ilegible:', e.message);
    if (String(e.message).includes('Formato de datos desconocido')) return estadoInicial();
    throw new Error('No pude leer los datos guardados: ' + e.message);
  }
}

export async function guardarEstado(estado) {
  await escribirBytes(cifrar(JSON.stringify(estado)));
}

export function json(res, codigo, cuerpo) {
  res.statusCode = codigo;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(cuerpo));
}

export async function cuerpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const partes = [];
  for await (const p of req) partes.push(p);
  const texto = Buffer.concat(partes).toString('utf8');
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    return {};
  }
}

export function id(prefijo) {
  return prefijo + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

export function hoyISO(tz = 'America/Caracas') {
  return new Date().toLocaleDateString('en-CA', { timeZone: tz });
}

export function sumarDias(fechaISO, dias) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  f.setUTCDate(f.getUTCDate() + dias);
  return f.toISOString().slice(0, 10);
}

export function diaSemana(fechaISO) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

export function minutos(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
}

export function hhmm(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function slotsDelDia(estado, fechaISO) {
  const { horario, cerrados } = estado.settings;
  if (!horario || !fechaISO) return [];
  if ((cerrados || []).includes(fechaISO)) return [];
  if (!(horario.dias || []).includes(diaSemana(fechaISO))) return [];
  const turno = Number(horario.turno) || 60;
  const salida = [];
  for (let t = minutos(horario.inicio); t + turno <= minutos(horario.fin); t += turno) salida.push(hhmm(t));
  return salida;
}

export function citasDelDia(estado, fechaISO) {
  return (estado.citas || []).filter((c) => c.fecha === fechaISO && c.estado !== 'cancelada');
}

export function slotsLibres(estado, fechaISO) {
  const ocupados = new Set(citasDelDia(estado, fechaISO).map((c) => c.hora));
  const ahora = new Date();
  const esHoy = fechaISO === hoyISO();
  return slotsDelDia(estado, fechaISO).map((hora) => {
    let libre = !ocupados.has(hora);
    if (libre && esHoy) {
      const [h, m] = hora.split(':').map(Number);
      const horaFecha = new Date();
      horaFecha.setHours(h, m, 0, 0);
      if (horaFecha.getTime() < ahora.getTime()) libre = false;
    }
    return { hora, libre };
  });
}

export function proximaVisita(estado, clientaId) {
  const atendidas = (estado.citas || [])
    .filter((c) => c.clientaId === clientaId && c.estado === 'atendida' && c.fecha)
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const ultima = atendidas[0];
  if (!ultima) return { ultima: null, proxima: null, diasDesde: null };
  const dias = Math.floor(
    (Date.parse(hoyISO() + 'T12:00:00Z') - Date.parse(ultima.fecha + 'T12:00:00Z')) / 86400000
  );
  const retoque = Number(estado.settings.retoqueDias) || 21;
  return { ultima: ultima.fecha, proxima: sumarDias(ultima.fecha, retoque), diasDesde: dias };
}

export function fichaClientas(estado) {
  return (estado.clientas || []).map((cl) => {
    const p = proximaVisita(estado, cl.id);
    const citas = (estado.citas || []).filter((c) => c.clientaId === cl.id);
    const visitas = citas.filter((c) => c.estado === 'atendida').length;
    const ultimoRecordatorio = (estado.recordatorios || [])
      .filter((r) => r.clientaId === cl.id)
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0];
    return {
      ...cl,
      ultima: p.ultima,
      proxima: p.proxima,
      diasDesde: p.diasDesde,
      visitas,
      citas: citas.length,
      ultimoRecordatorio: ultimoRecordatorio ? ultimoRecordatorio.fecha : null,
    };
  });
}
