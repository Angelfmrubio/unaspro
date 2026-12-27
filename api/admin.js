import {
  leerEstado,
  guardarEstado,
  json,
  cuerpo,
  id,
  fichaClientas,
  slotsLibres,
} from './_lib.js';

const soloDigitos = (t) => String(t || '').replace(/[^\d]/g, '');

function limpio(estado) {
  return { estado, fichas: fichaClientas(estado) };
}

async function subirImagen(dataUrl) {
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('La foto no llegó en un formato válido.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4_500_000) throw new Error('La foto es muy pesada. Usa una más liviana.');
  const nombre = 'trabajos/' + id('foto') + '.jpg';
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    const fs = await import('node:fs/promises');
    await fs.mkdir('/tmp/unaspro-img', { recursive: true });
    const archivo = nombre.replace('trabajos/', '');
    await fs.writeFile('/tmp/unaspro-img/' + archivo, buf);
    return '/img/' + archivo;
  }
  const r = await fetch('https://blob.vercel-storage.com/' + nombre, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer ' + token,
      'x-content-type': 'image/jpeg',
      'x-add-random-suffix': '1',
      'x-cache-control-max-age': '31536000',
      'x-api-version': '7',
    },
    body: buf,
  });
  if (!r.ok) throw new Error('No pude subir la foto (' + r.status + ')');
  const datos = await r.json();
  return datos.url;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  try {
    const b = await cuerpo(req);
    const accion = String(b.accion || '');
    const estado = await leerEstado();

    if (accion === 'entrar' || accion === 'estado') {
      if (!estado.settings.clave) {
        const nueva = String(b.clave || '').trim();
        if (accion === 'entrar' && nueva.length >= 4) {
          estado.settings.clave = nueva;
          await guardarEstado(estado);
          return json(res, 200, { ok: true, ...limpio(estado) });
        }
        return json(res, 401, { error: 'Cree la clave del panel (mínimo 4 caracteres).' });
      }
      if (String(b.clave || '') !== String(estado.settings.clave || '')) {
        return json(res, 401, { error: 'Esa clave no es. Prueba otra vez.' });
      }
      return json(res, 200, { ok: true, ...limpio(estado) });
    }

    if (String(b.clave || '') !== String(estado.settings.clave || '')) {
      return json(res, 401, { error: 'La clave cambió. Vuelve a entrar.' });
    }

    switch (accion) {
      case 'guardarServicio': {
        const s = b.servicio || {};
        const nombre = String(s.nombre || '').trim().slice(0, 60);
        if (nombre.length < 2) return json(res, 400, { error: 'El servicio necesita un nombre.' });
        const datos = {
          nombre,
          descripcion: String(s.descripcion || '').slice(0, 160),
          precio: Number(s.precio) || 0,
          duracion: Number(s.duracion) || 45,
          activo: s.activo !== false,
        };
        if (s.id) {
          const i = estado.servicios.findIndex((x) => x.id === s.id);
          if (i >= 0) estado.servicios[i] = { ...estado.servicios[i], ...datos };
        } else {
          estado.servicios = [...(estado.servicios || []), { id: id('srv'), ...datos }];
        }
        break;
      }
      case 'borrarServicio': {
        estado.servicios = (estado.servicios || []).filter((x) => x.id !== b.id);
        break;
      }
      case 'guardarClienta': {
        const c = b.clienta || {};
        const nombre = String(c.nombre || '').trim().slice(0, 80);
        if (nombre.length < 2) return json(res, 400, { error: 'La clienta necesita un nombre.' });
        const datos = {
          nombre,
          telefono: String(c.telefono || '').slice(0, 30),
          notas: String(c.notas || '').slice(0, 400),
        };
        if (c.id) {
          const i = estado.clientas.findIndex((x) => x.id === c.id);
          if (i >= 0) estado.clientas[i] = { ...estado.clientas[i], ...datos };
        } else {
          estado.clientas = [
            ...(estado.clientas || []),
            { id: id('cli'), ...datos, creada: new Date().toISOString() },
          ];
        }
        break;
      }
      case 'borrarClienta': {
        estado.clientas = (estado.clientas || []).filter((x) => x.id !== b.id);
        estado.citas = (estado.citas || []).filter((x) => x.clientaId !== b.id);
        break;
      }
      case 'crearCita': {
        const c = b.cita || {};
        const nombre = String(c.nombre || '').trim().slice(0, 80);
        const telefono = String(c.telefono || '').slice(0, 30);
        const fecha = String(c.fecha || '');
        const hora = String(c.hora || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora))
          return json(res, 400, { error: 'Pon el día y la hora de la cita.' });
        const choque = (estado.citas || []).find(
          (x) => x.fecha === fecha && x.hora === hora && x.estado !== 'cancelada'
        );
        if (choque) return json(res, 409, { error: 'Ya hay una cita a esa hora (' + choque.nombre + ').' });
        let clienta = c.clientaId
          ? estado.clientas.find((x) => x.id === c.clientaId)
          : estado.clientas.find((x) => soloDigitos(x.telefono) === soloDigitos(telefono) && soloDigitos(telefono).length > 6);
        if (!clienta) {
          if (nombre.length < 2) return json(res, 400, { error: 'Escribe el nombre de la clienta.' });
          clienta = { id: id('cli'), nombre, telefono, creada: new Date().toISOString(), notas: '' };
          estado.clientas = [...(estado.clientas || []), clienta];
        }
        const servicio = (estado.servicios || []).find((x) => x.id === c.servicioId) || {};
        estado.citas = [
          ...(estado.citas || []),
          {
            id: id('cita'),
            clientaId: clienta.id,
            nombre: clienta.nombre,
            telefono: clienta.telefono,
            servicioId: servicio.id || '',
            servicio: servicio.nombre || String(c.servicio || 'Cita'),
            precio: servicio.precio || Number(c.precio) || 0,
            duracion: servicio.duracion || 60,
            fecha,
            hora,
            nota: String(c.nota || '').slice(0, 300),
            estado: 'confirmada',
            creada: new Date().toISOString(),
            origen: 'panel',
          },
        ];
        break;
      }
      case 'cambiarEstadoCita': {
        const cita = (estado.citas || []).find((x) => x.id === b.id);
        if (!cita) return json(res, 404, { error: 'No encontré esa cita.' });
        const permitidos = ['pendiente', 'confirmada', 'atendida', 'no-vino', 'cancelada'];
        if (!permitidos.includes(b.estado)) return json(res, 400, { error: 'Estado inválido' });
        cita.estado = b.estado;
        if (b.estado === 'atendida') cita.atendida = new Date().toISOString();
        break;
      }
      case 'borrarCita': {
        estado.citas = (estado.citas || []).filter((x) => x.id !== b.id);
        break;
      }
      case 'marcarRecordatorio': {
        const fecha = String(b.fecha || new Date().toISOString().slice(0, 10));
        estado.recordatorios = [
          ...(estado.recordatorios || []).filter((r) => r.clientaId !== b.clientaId || r.fecha !== fecha),
          { clientaId: b.clientaId, fecha, canal: 'whatsapp' },
        ];
        break;
      }
      case 'subirTrabajo': {
        const url = await subirImagen(b.imagen);
        estado.trabajos = [
          ...(estado.trabajos || []),
          {
            id: id('trb'),
            url,
            titulo: String(b.titulo || '').slice(0, 80),
            creado: new Date().toISOString(),
          },
        ];
        break;
      }
      case 'ponerTrabajos': {
        // Reemplaza la galería completa en una sola escritura (evita pisarse entre subidas).
        const lista = Array.isArray(b.imagenes) ? b.imagenes.slice(0, 12) : [];
        if (!lista.length) return json(res, 400, { error: 'No llegaron fotos.' });
        const nuevas = [];
        for (const img of lista) {
          const url = await subirImagen(img);
          nuevas.push({
            id: id('trb'),
            url,
            titulo: String(b.titulo || '').slice(0, 80),
            creado: new Date().toISOString(),
          });
        }
        estado.trabajos = nuevas;
        break;
      }
      case 'guardarDiseno': {
        const d = b.diseno || {};
        let foto = String(d.foto || '');
        if (/^data:image\//.test(foto)) foto = await subirImagen(foto);
        const datos = {
          nombre: String(d.nombre || '').trim().slice(0, 60),
          precio: d.precio === '' || d.precio == null ? null : Number(d.precio) || 0,
          duracion: d.duracion === '' || d.duracion == null ? null : Number(d.duracion) || null,
          foto,
          activo: d.activo !== false,
        };
        if (d.id) {
          const i = (estado.disenos || []).findIndex((x) => x.id === d.id);
          if (i < 0) return json(res, 400, { error: 'No encontré ese diseño.' });
          estado.disenos[i] = { ...estado.disenos[i], ...datos };
        } else {
          if (!foto) return json(res, 400, { error: 'El diseño necesita una foto.' });
          estado.disenos = [
            ...(estado.disenos || []),
            { id: id('dsn'), ...datos, creado: new Date().toISOString() },
          ];
        }
        break;
      }
      case 'borrarDiseno': {
        estado.disenos = (estado.disenos || []).filter((x) => x.id !== b.id);
        break;
      }
      case 'sembrarDisenos': {
        if ((estado.disenos || []).length) return json(res, 400, { error: 'Ya hay diseños.' });
        estado.disenos = (estado.trabajos || []).map((t) => ({
          id: id('dsn'),
          foto: t.url,
          nombre: '',
          precio: null,
          duracion: null,
          activo: true,
          creado: new Date().toISOString(),
        }));
        break;
      }
      case 'subirAudio': {
        const m = /^data:audio\/(mpeg|mp3|wav|ogg|webm|mp4);base64,(.+)$/.exec(String(b.audio || ''));
        if (!m) return json(res, 400, { error: 'El audio no llegó en un formato válido (use MP3).' });
        const buf = Buffer.from(m[2], 'base64');
        if (buf.length > 4_000_000) return json(res, 400, { error: 'El audio es muy pesado (máximo 4 MB).' });
        const nombre = 'audio/' + id('audio') + '.mp3';
        const token = process.env.BLOB_READ_WRITE_TOKEN;
        if (!token) return json(res, 500, { error: 'No hay almacenamiento configurado.' });
        const r = await fetch('https://blob.vercel-storage.com/' + nombre, {
          method: 'PUT',
          headers: {
            Authorization: 'Bearer ' + token,
            'x-content-type': 'audio/mpeg',
            'x-add-random-suffix': '1',
            'x-cache-control-max-age': '31536000',
            'x-api-version': '7',
          },
          body: buf,
        });
        if (!r.ok) return json(res, 500, { error: 'No pude subir el audio (' + r.status + ')' });
        const datos = await r.json();
        estado.settings.audioBienvenida = datos.url;
        break;
      }
      case 'subirFotoClienta': {
        const clientaId = String(b.clientaId || '');
        const tipo = b.tipo === 'antes' ? 'antes' : 'despues';
        if (!estado.clientas.some((c) => c.id === clientaId)) {
          return json(res, 400, { error: 'No encontré esa clienta.' });
        }
        const url = await subirImagen(b.imagen);
        estado.fotos = [...(estado.fotos || []), { id: id('fcli'), clientaId, tipo, url, fecha: new Date().toISOString().slice(0, 10) }];
        break;
      }
      case 'borrarFotoClienta': {
        estado.fotos = (estado.fotos || []).filter((x) => x.id !== b.id);
        break;
      }
      case 'borrarTrabajo': {
        estado.trabajos = (estado.trabajos || []).filter((x) => x.id !== b.id);
        break;
      }
      case 'guardarAjustes': {
        const s = b.settings || {};
        const actual = estado.settings;
        estado.settings = {
          ...actual,
          salon: String(s.salon || actual.salon).slice(0, 60),
          dueno: String(s.dueno ?? actual.dueno).slice(0, 60),
          whatsapp: String(s.whatsapp ?? actual.whatsapp).slice(0, 30),
          direccion: String(s.direccion ?? actual.direccion).slice(0, 120),
          instagram: String(s.instagram ?? actual.instagram).slice(0, 60),
          moneda: String(s.moneda || actual.moneda).slice(0, 6),
          retoqueDias: Math.min(120, Math.max(7, Number(s.retoqueDias) || actual.retoqueDias)),
          mensajeRecordatorio: String(s.mensajeRecordatorio || actual.mensajeRecordatorio).slice(0, 400),
          sonidoBienvenida: s.sonidoBienvenida === undefined ? actual.sonidoBienvenida !== false : Boolean(s.sonidoBienvenida),
          audioBienvenida: String(s.audioBienvenida !== undefined ? s.audioBienvenida : actual.audioBienvenida || '').slice(0, 300),
          mensajeCita: String(s.mensajeCita || actual.mensajeCita || 'Hola {nombre}, le recuerdo su cita de {servicio} mañana a las {hora} en {salon}. ¿Nos vemos?').slice(0, 300),
          mensajeGracias: String(s.mensajeGracias || actual.mensajeGracias).slice(0, 300),
          horario: {
            dias: Array.isArray(s.horario && s.horario.dias) ? s.horario.dias.map(Number) : actual.horario.dias,
            inicio: String((s.horario && s.horario.inicio) || actual.horario.inicio),
            fin: String((s.horario && s.horario.fin) || actual.horario.fin),
            turno: Number((s.horario && s.horario.turno) || actual.horario.turno) || 60,
          },
          cerrados: Array.isArray(s.cerrados) ? s.cerrados.slice(0, 200) : actual.cerrados,
        };
        if (s.clave) {
          const nueva = String(s.clave).trim();
          if (nueva.length < 4) return json(res, 400, { error: 'La clave debe tener al menos 4 caracteres.' });
          estado.settings.clave = nueva;
        }
        break;
      }
      default:
        return json(res, 400, { error: 'Acción desconocida' });
    }

    await guardarEstado(estado);
    json(res, 200, { ok: true, ...limpio(estado) });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: e.message || 'No pude guardar los cambios.' });
  }
}
