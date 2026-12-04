import { newRecord } from './repo/records.js';

/**
 * Datos de prueba: un evento de hoy listo para cronometrar la natación.
 * Los correos terminan en `.test` para que nunca se confundan con cuentas reales.
 */

const USERS = [
  { name: 'Vania Soria', email: 'admin@tricontrol.test', globalRole: 'admin', staffRole: null },
  {
    name: 'Ana Mendoza',
    email: 'ana@tricontrol.test',
    globalRole: 'user',
    staffRole: 'head_judge',
  },
  { name: 'Carla Ríos', email: 'carla@tricontrol.test', globalRole: 'user', staffRole: 'judge' },
  { name: 'Marco Torrez', email: 'marco@tricontrol.test', globalRole: 'user', staffRole: 'judge' },
  { name: 'Paola Rivas', email: 'paola@tricontrol.test', globalRole: 'user', staffRole: 'judge' },
  { name: 'Luis Choque', email: 'luis@tricontrol.test', globalRole: 'user', staffRole: 'judge' },
];

// [dorsal, nombre, apellido, género, año de nacimiento, club]
const SUPER_SPRINT = [
  ['007', 'Andrea', 'Vargas', 'F', 1998, 'Tri Cocha'],
  ['011', 'Tomás', 'Gutiérrez', 'M', 2001, null],
  ['015', 'Lucía', 'Pérez', 'F', 1995, 'Tri Cocha'],
  ['019', 'Paula', 'Ibáñez', 'F', 2003, null],
  ['022', 'Carlos', 'Rojas', 'M', 1990, 'Club Tunari'],
  ['024', 'Martín', 'Salazar', 'M', 1999, null],
  ['028', 'Sergio', 'Ramos', 'M', 1997, 'Club Tunari'],
  ['031', 'Natalia', 'Flores', 'F', 2000, null],
  ['033', 'Gabriela', 'Mamani', 'F', 1994, 'Tri Cocha'],
  ['036', 'Diego', 'Herrera', 'M', 1993, null],
  ['038', 'Jorge', 'Céspedes', 'M', 1988, 'Club Tunari'],
  ['042', 'María', 'Fernández', 'F', 1996, null],
  ['044', 'Daniela', 'Ortiz', 'F', 2002, 'Tri Cocha'],
];
const SPRINT = [
  ['047', 'Ricardo', 'Peña', 'M', 1985, 'Club Tunari'],
  ['051', 'Elena', 'Santos', 'F', 1992, null],
  ['055', 'Fernanda', 'Aguilar', 'F', 1989, 'Tri Cocha'],
  ['058', 'Luis', 'Camacho', 'M', 1991, null],
  ['061', 'Mariana', 'Rocha', 'F', 1997, 'Club Tunari'],
  ['063', 'Pablo', 'Quiroga', 'M', 1987, null],
  ['066', 'Hugo', 'Vaca', 'M', 1983, 'Tri Cocha'],
  ['069', 'Sara', 'Montaño', 'F', 1995, null],
  ['072', 'Andrés', 'Pinto', 'M', 1990, 'Club Tunari'],
  ['074', 'Lorena', 'Suárez', 'F', 1986, null],
  ['077', 'Rodrigo', 'Ayala', 'M', 1994, 'Tri Cocha'],
  ['080', 'Iván', 'Romero', 'M', 1989, null],
];

/**
 * Fecha local `YYYY-MM-DD` (no UTC: a las 21:00 en Bolivia sigue siendo "hoy").
 * @param {number} ms
 */
export function localDate(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Milisegundos de una hora local del mismo día que `ms`.
 * @param {number} ms
 * @param {number} hours
 * @param {number} minutes
 */
export function atLocalTime(ms, hours, minutes) {
  const d = new Date(ms);
  d.setHours(hours, minutes, 0, 0);
  return d.getTime();
}

/**
 * Arma todos los registros del seed sin tocar la base.
 * @param {number} at Hora de referencia (de `lib/clock.js`).
 */
export function buildSeed(at) {
  const rec = (fields) => newRecord(fields, at);

  const users = USERS.map(({ staffRole: _role, ...u }) => rec(u));
  const event = rec({
    name: 'Triatlón Departamental',
    date: localDate(at),
    location: 'Cochabamba',
    status: 'scheduled',
  });
  const eventStaff = USERS.flatMap((u, i) =>
    u.staffRole ? [rec({ eventId: event.id, userId: users[i].id, role: u.staffRole })] : [],
  );

  const pool = { swimType: 'pool', poolLength: 50, lanes: 6, maxPerLane: 5, minLengthSeconds: 20 };
  const superSprint = rec({ eventId: event.id, name: 'Súper Sprint', swimDistance: 300, ...pool });
  const sprint = rec({ eventId: event.id, name: 'Sprint', swimDistance: 750, ...pool });

  const wave = (order, category, defaultCapColor, [hh, mm]) =>
    rec({
      eventId: event.id,
      name: `Oleada ${order}`,
      categoryIds: [category.id],
      order,
      defaultCapColor,
      countdownSeconds: 5,
      scheduledStartAt: atLocalTime(at, hh, mm),
      status: 'idle',
      attempt: 1,
    });
  const wave1 = wave(1, superSprint, 'Amarillo', [7, 0]);
  const wave2 = wave(2, sprint, 'Naranja', [7, 20]);

  const participants = [];
  const registrations = [];
  const enroll = (rows, category, w) => {
    for (const [bib, firstName, lastName, gender, birthYear, club] of rows) {
      const p = rec({ firstName, lastName, gender, birthYear, ...(club ? { club } : {}) });
      participants.push(p);
      registrations.push(
        rec({
          eventId: event.id,
          participantId: p.id,
          categoryId: category.id,
          waveId: w.id,
          bib,
          status: 'registered',
        }),
      );
    }
  };
  enroll(SUPER_SPRINT, superSprint, wave1);
  enroll(SPRINT, sprint, wave2);

  return {
    users,
    events: [event],
    eventStaff,
    categories: [superSprint, sprint],
    waves: [wave1, wave2],
    participants,
    registrations,
    laneAssignments: [],
    timingEvents: [],
  };
}
