import { leerEstado, guardarEstado, json, cuerpo, id, slotsLibres } from './_lib.js';

const soloDigitos = (t) => String(t || '').replace(/[^\d]/g, '');

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  try {
    const b = await cuerpo(req);
    const nombre = String(b.nombre || '').trim().slice(0, 80);
    const telefono = String(b.telefono || '').trim().slice(0, 30);
    const fecha = String(b.fecha || '');
    const hora = String(b.hora || '');
    const servicioId = String(b.servicioId || '');
    const disenoId = String(b.disenoId || '');
    if (nombre.length < 2) return json(res, 400, { error: 'Escribe tu nombre.' });
    if (soloDigitos(telefono).length < 7) return json(res, 400, { error: 'Escribe un teléfono válido.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora))
      return json(res, 400, { error: 'Elige un día y una hora.' });

    const estado = await leerEstado();
    const servicio = (estado.servicios || []).find((s) => s.id === servicioId && s.activo !== false);
    if (!servicio) return json(res, 400, { error: 'Ese servicio no está disponible.' });

    const diseno = disenoId
      ? (estado.disenos || []).find((d) => d.id === disenoId && d.activo !== false) || null
      : null;

    const slots = slotsLibres(estado, fecha);
    const slot = slots.find((s) => s.hora === hora);
    if (!slot) return json(res, 400, { error: 'Ese día no hay atención a esa hora.' });
    if (!slot.libre) return json(res, 409, { error: 'Ese horario se acaba de ocupar. Elige otro, por favor.' });

    const tel = soloDigitos(telefono);
    let clienta = (estado.clientas || []).find((c) => soloDigitos(c.telefono) === tel);
    if (!clienta) {
      clienta = { id: id('cli'), nombre, telefono, creada: new Date().toISOString(), notas: '' };
      estado.clientas = [...(estado.clientas || []), clienta];
    } else if (nombre.length > 2) {
      clienta.nombre = nombre;
    }

    const cita = {
      id: id('cita'),
      clientaId: clienta.id,
      nombre,
      telefono,
      servicioId: servicio.id,
      servicio: servicio.nombre,
      precio: servicio.precio,
      duracion: servicio.duracion,
      disenoId: diseno ? diseno.id : '',
      diseno: diseno ? String(diseno.nombre || '').trim() : '',
      disenoPrecio: diseno && diseno.precio != null && diseno.precio !== '' ? Number(diseno.precio) : null,
      fecha,
      hora,
      nota: String(b.nota || '').slice(0, 300),
      estado: 'pendiente',
      creada: new Date().toISOString(),
      origen: 'cliente',
    };
    estado.citas = [...(estado.citas || []), cita];
    await guardarEstado(estado);
    json(res, 200, { ok: true, cita, clienta: { id: clienta.id, nombre: clienta.nombre } });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: 'No pude guardar tu cita. Intenta de nuevo.' });
  }
}
