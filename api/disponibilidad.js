import { leerEstado, json, slotsLibres } from './_lib.js';

export default async function handler(req, res) {
  try {
    const fecha = String((req.query && req.query.fecha) || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json(res, 400, { error: 'Fecha inválida' });
    const estado = await leerEstado();
    const slots = slotsLibres(estado, fecha);
    json(res, 200, { fecha, abierto: slots.length > 0, slots });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: 'No pude revisar los horarios. Intenta de nuevo.' });
  }
}
