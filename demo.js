/* Datos de ejemplo para la demostración. No tocan los datos reales del salón. */
function datosDemo() {
  const hoy = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const sumarDias = (n) => { const d = new Date(hoy); d.setDate(d.getDate() + n); return iso(d); };
  const citas = [];
  const nombres = [
    ['Valentina Ríos', '0414 2233441'],
    ['Camila Torres', '0424 7781122'],
    ['Andrea Pérez', '0412 5566778'],
    ['Génesis Mora', '0416 3344556'],
    ['Daniela Suárez', '0422 9988776'],
    ['Mariangel Ortiz', '0414 1122334'],
    ['Sofía Bravo', '0424 6677889'],
    ['Isabella Romero', '0412 4455667'],
  ];
  const servicios = [
    { id: 'srv-1', nombre: 'Semipermanente unicolor', descripcion: '', precio: 5, duracion: 60, activo: true },
    { id: 'srv-2', nombre: 'Jelly tips', descripcion: '', precio: 10, duracion: 90, activo: true },
    { id: 'srv-3', nombre: 'Polygel', descripcion: '', precio: 12, duracion: 120, activo: true },
    { id: 'srv-4', nombre: 'Pies', descripcion: '', precio: 5, duracion: 45, activo: true },
  ];
  const clientas = [];
  nombres.forEach((n, i) => {
    const id = 'cli-' + (i + 1);
    clientas.push({ id, nombre: n[0], telefono: n[1], notas: '', creada: sumarDias(-90) });
    // visitas repartidas
    const diasAtras = [26, 24, 22, 20, 18, 15, 9, 4][i];
    for (let k = 0; k < (i % 3) + 1; k++) {
      const s = servicios[(i + k) % servicios.length];
      const fecha = sumarDias(-diasAtras - k * 21);
      citas.push({
        id: 'cita-' + i + '-' + k, clientaId: id, nombre: n[0], telefono: n[1],
        servicioId: s.id, servicio: s.nombre, precio: s.precio, fecha, hora: ['09:00', '11:00', '14:00', '16:00'][(i + k) % 4],
        estado: 'atendida', nota: '',
      });
    }
  });
  // citas de esta semana (para los ingresos) y de mañana
  const extras = [
    { d: 0, h: '10:00', i: 0, s: 1, e: 'atendida' },
    { d: 0, h: '12:00', i: 1, s: 2, e: 'confirmada' },
    { d: -1, h: '15:00', i: 2, s: 3, e: 'atendida' },
    { d: -2, h: '09:00', i: 3, s: 0, e: 'atendida' },
    { d: 1, h: '11:00', i: 4, s: 2, e: 'confirmada' },
    { d: 1, h: '16:00', i: 5, s: 0, e: 'pendiente' },
  ];
  extras.forEach((x, k) => {
    const c = clientas[x.i];
    const s = servicios[x.s];
    citas.push({
      id: 'cita-x' + k, clientaId: c.id, nombre: c.nombre, telefono: c.telefono,
      servicioId: s.id, servicio: s.nombre, precio: s.precio,
      fecha: sumarDias(x.d), hora: x.h, estado: x.e, nota: '',
    });
  });
  return {
    salon: {
      nombre: 'Eli Nails Beauty', dueno: 'Eli', whatsapp: '584222684224', direccion: '', instagram: '@elinailsbeauty',
      moneda: '$', retoqueDias: 21,
      horario: { dias: [1, 2, 3, 4, 5, 6], inicio: '09:00', fin: '19:00', turno: 60 },
      cerrados: [],
      mensajeRecordatorio: 'Hola {nombre}, soy {salon}. Ya pasaron {dias} días desde tu última visita y esas uñas piden cariño otra vez. ¿Te agendo esta semana?',
      mensajeCita: 'Hola {nombre}, le recuerdo su cita de {servicio} mañana a las {hora} en {salon}. ¿Nos vemos?',
      mensajeGracias: 'Gracias por venir, {nombre}. Nos vemos en la próxima.',
    },
    servicios,
    trabajos: [],
    disenos: [
      { id: 'dsn-d1', foto: '/assets/ejemplos/ejemplo-1.jpg', nombre: 'Francesa con pedrería', precio: 12, duracion: 90, activo: true },
      { id: 'dsn-d2', foto: '/assets/ejemplos/ejemplo-2.jpg', nombre: 'Jelly tips doradas', precio: 15, duracion: 100, activo: true },
      { id: 'dsn-d3', foto: '/assets/ejemplos/ejemplo-3.jpg', nombre: 'Verde con hojas', precio: 10, duracion: 80, activo: true },
      { id: 'dsn-d4', foto: '/assets/ejemplos/ejemplo-4.jpg', nombre: 'Rojo con brillo', precio: 14, duracion: 90, activo: true },
      { id: 'dsn-d5', foto: '/assets/ejemplos/ejemplo-5.jpg', nombre: 'Encaje en negro', precio: 13, duracion: 90, activo: true },
      { id: 'dsn-d6', foto: '/assets/ejemplos/ejemplo-6.jpg', nombre: 'Clásica en rojo', precio: 8, duracion: 60, activo: true },
    ],
    clientas,
    citas,
    recordatorios: [],
    fotos: [],
  };
}
