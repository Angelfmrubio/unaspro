const BASE = 'http://localhost:4321';
const hoy = new Date().toLocaleDateString('en-CA');
function sumar(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  f.setUTCDate(f.getUTCDate() + n);
  return f.toISOString().slice(0, 10);
}
async function admin(payload) {
  const r = await fetch(BASE + '/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clave: process.env.CLAVE_PANEL || '', ...payload }),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error);
  return d;
}

await admin({ accion: 'guardarAjustes', settings: {
  salon: 'Uñas de Ana', dueno: 'Ana Rangel', whatsapp: '584241234567',
  direccion: 'Calle 5 con avenida 4, Rubio', instagram: '@unasdeana',
  retoqueDias: 21, moneda: '$',
}});

const personas = [
  { nombre: 'Ana María Rangel', telefono: '04141234567', hace: 24, servicioId: 'srv-2' },
  { nombre: 'Yuliana Pérez', telefono: '04167654321', hace: 47, servicioId: 'srv-3' },
  { nombre: 'Carmen Rojas', telefono: '04241112233', hace: 6, servicioId: 'srv-4' },
  { nombre: 'Rosa Medina', telefono: '04145556677', hace: 73, servicioId: 'srv-1' },
  { nombre: 'Daniela Suárez', telefono: '04149876543', hace: null, servicioId: 'srv-5' },
];
for (const p of personas) {
  const c = await admin({ accion: 'guardarClienta', clienta: { nombre: p.nombre, telefono: p.telefono, notas: '' } });
  const clienta = c.estado.clientas.find((x) => x.telefono === p.telefono);
  if (p.hace !== null) {
    const fecha = sumar(hoy, -p.hace);
    const r = await admin({ accion: 'crearCita', cita: { clientaId: clienta.id, fecha, hora: '10:00', servicioId: p.servicioId } });
    const cita = r.estado.citas.filter((x) => x.clientaId === clienta.id).pop();
    await admin({ accion: 'cambiarEstadoCita', id: cita.id, estado: 'atendida' });
  }
}

const ids = {};
const est = await admin({ accion: 'estado' });
for (const cl of est.estado.clientas) ids[cl.nombre] = cl.id;

await admin({ accion: 'crearCita', cita: { clientaId: ids['Yuliana Pérez'], fecha: hoy, hora: '09:00', servicioId: 'srv-2' } });
await admin({ accion: 'crearCita', cita: { clientaId: ids['Carmen Rojas'], fecha: hoy, hora: '11:00', servicioId: 'srv-4' } });
await admin({ accion: 'crearCita', cita: { clientaId: ids['Daniela Suárez'], fecha: hoy, hora: '15:00', servicioId: 'srv-5' } });
await admin({ accion: 'crearCita', cita: { clientaId: ids['Ana María Rangel'], fecha: sumar(hoy, 2), hora: '10:00', servicioId: 'srv-2' } });
console.log('datos de ejemplo listos');
