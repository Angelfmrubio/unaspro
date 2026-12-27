import { leerEstado, json, hoyISO, sumarDias, slotsDelDia } from './_lib.js';

export default async function handler(req, res) {
  try {
    const estado = await leerEstado();
    const s = estado.settings;
    const hoy = hoyISO();
    const dias = [];
    for (let i = 0; i < 21; i++) {
      const fecha = sumarDias(hoy, i);
      dias.push({ fecha, abierto: slotsDelDia(estado, fecha).length > 0 });
    }
    json(res, 200, {
      salon: {
        nombre: s.salon,
        whatsapp: s.whatsapp,
        direccion: s.direccion,
        instagram: s.instagram,
        moneda: s.moneda,
        horario: s.horario,
        sonidoBienvenida: s.sonidoBienvenida !== false,
        audioBienvenida: s.audioBienvenida || '',
      },
      servicios: (estado.servicios || []).filter((x) => x.activo !== false),
      trabajos: (estado.trabajos || []).slice().reverse(),
      disenos: (estado.disenos || []).filter((x) => x.activo !== false),
      dias,
    });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: 'No pude cargar la información. Intenta de nuevo.' });
  }
}
