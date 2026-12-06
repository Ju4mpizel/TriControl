import { newRecord } from './repo/records.js';
import { defaultDistances } from '../domain/modalities.js';
import { ageInYear, categoryFor } from '../domain/categories.js';

/**
 * Datos de prueba (SPEC §1.1):
 * - Evento 1 con una sola distancia Sprint, categorías por género y edad y dos oleadas.
 * - Evento 2 con dos distancias (Olímpico y Súper Sprint) para probar la mini navbar.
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
const DEPARTAMENTAL_WAVE_1 = [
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
const DEPARTAMENTAL_WAVE_2 = [
  ['047', 'Ricardo', 'Peña', 'M', 1985, 'Club Tunari'],
  ['051', 'Elena', 'Santos', 'F', 1992, null],
  ['055', 'Fernanda', 'Aguilar', 'F', 1984, 'Tri Cocha'],
  ['058', 'Luis', 'Camacho', 'M', 1991, null],
  ['061', 'Mariana', 'Rocha', 'F', 1997, 'Club Tunari'],
  ['063', 'Pablo', 'Quiroga', 'M', 1987, null],
  ['066', 'Hugo', 'Vaca', 'M', 1980, 'Tri Cocha'],
  ['069', 'Sara', 'Montaño', 'F', 1995, null],
  ['072', 'Andrés', 'Pinto', 'M', 1990, 'Club Tunari'],
  ['074', 'Lorena', 'Suárez', 'F', 1986, null],
  ['077', 'Rodrigo', 'Ayala', 'M', 1994, 'Tri Cocha'],
  ['080', 'Iván', 'Romero', 'M', 1982, null],
];
const VALLE_OLYMPIC = [
  ['101', 'Valeria', 'Arce', 'F', 1991, 'Tri Cocha'],
  ['102', 'Mauricio', 'Lino', 'M', 1989, null],
  ['103', 'Camila', 'Zeballos', 'F', 1996, 'Club Tunari'],
  ['104', 'Gonzalo', 'Terrazas', 'M', 1985, null],
  ['105', 'Renata', 'Saavedra', 'F', 1993, null],
  ['106', 'Felipe', 'Antelo', 'M', 1998, 'Tri Cocha'],
];
const VALLE_SUPER_SPRINT = [
  ['201', 'Abril', 'Coca', 'F', 2004, null],
  ['202', 'Bruno', 'Galarza', 'M', 2002, 'Club Tunari'],
  ['203', 'Inés', 'Medrano', 'F', 1999, null],
  ['204', 'Óscar', 'Villca', 'M', 1995, 'Tri Cocha'],
  ['205', 'Julia', 'Rivero', 'F', 2001, null],
  ['206', 'Tadeo', 'Encinas', 'M', 2003, null],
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
  const year = new Date(at).getFullYear();
  const out = {
    users: [],
    events: [],
    eventStaff: [],
    races: [],
    categories: [],
    waves: [],
    participants: [],
    registrations: [],
    laneAssignments: [],
    timingEvents: [],
  };

  out.users = USERS.map(({ staffRole: _role, ...u }) => rec(u));

  const addEvent = (name, location) => {
    const event = rec({ name, date: localDate(at), location, status: 'scheduled' });
    out.events.push(event);
    USERS.forEach((u, i) => {
      if (u.staffRole) {
        out.eventStaff.push(rec({ eventId: event.id, userId: out.users[i].id, role: u.staffRole }));
      }
    });
    return event;
  };

  const addRace = (event, name, modality, pool) => {
    const race = rec({
      eventId: event.id,
      name,
      modality,
      ...defaultDistances(modality),
      swimType: 'pool',
      lanes: 6,
      maxPerLane: 5,
      ...pool,
    });
    out.races.push(race);
    return race;
  };

  const addCategories = (race, defs) =>
    defs.map(([name, gender, ageMin, ageMax]) => {
      const c = rec({
        raceId: race.id,
        name,
        gender,
        ...(ageMin != null ? { ageMin } : {}),
        ...(ageMax != null ? { ageMax } : {}),
      });
      out.categories.push(c);
      return c;
    });

  const waveOrder = {};
  const addWave = (event, race, defaultCapColor, [hh, mm]) => {
    waveOrder[event.id] = (waveOrder[event.id] ?? 0) + 1;
    const order = waveOrder[event.id];
    const w = rec({
      eventId: event.id,
      raceId: race.id,
      name: `Oleada ${order}`,
      order,
      defaultCapColor,
      countdownSeconds: 5,
      scheduledStartAt: atLocalTime(at, hh, mm),
      status: 'idle',
      attempt: 1,
    });
    out.waves.push(w);
    return w;
  };

  const enroll = (event, race, categories, wave, rows) => {
    for (const [bib, firstName, lastName, gender, birthYear, club] of rows) {
      const p = rec({ firstName, lastName, gender, birthYear, ...(club ? { club } : {}) });
      out.participants.push(p);
      const category = categoryFor(categories, { gender, age: ageInYear(birthYear, year) });
      out.registrations.push(
        rec({
          eventId: event.id,
          raceId: race.id,
          participantId: p.id,
          categoryId: category.id,
          waveId: wave.id,
          bib,
          status: 'registered',
        }),
      );
    }
  };

  // Evento 1: una sola distancia (la interfaz no muestra el nivel de distancia).
  const departamental = addEvent('Triatlón Departamental', 'Cochabamba');
  const sprint = addRace(departamental, 'Sprint', 'sprint', {
    poolLength: 50,
    minLengthSeconds: 20,
  });
  const sprintCats = addCategories(sprint, [
    ['Damas 18–29', 'F', 18, 29],
    ['Damas 30–39', 'F', 30, 39],
    ['Damas 40+', 'F', 40, null],
    ['Varones 18–29', 'M', 18, 29],
    ['Varones 30–39', 'M', 30, 39],
    ['Varones 40+', 'M', 40, null],
  ]);
  const w1 = addWave(departamental, sprint, 'Amarillo', [7, 0]);
  const w2 = addWave(departamental, sprint, 'Naranja', [7, 20]);
  enroll(departamental, sprint, sprintCats, w1, DEPARTAMENTAL_WAVE_1);
  enroll(departamental, sprint, sprintCats, w2, DEPARTAMENTAL_WAVE_2);

  // Evento 2: dos distancias, y una de ellas en piscina de 25 m.
  const valle = addEvent('Copa Valle', 'Sacaba');
  const olympic = addRace(valle, 'Olímpico', 'olympic', { poolLength: 50, minLengthSeconds: 20 });
  const superSprint = addRace(valle, 'Súper Sprint', 'super_sprint', {
    poolLength: 25,
    minLengthSeconds: 10,
  });
  const olyCats = addCategories(olympic, [
    ['Damas', 'F'],
    ['Varones', 'M'],
  ]);
  const ssCats = addCategories(superSprint, [
    ['Damas', 'F'],
    ['Varones', 'M'],
  ]);
  const w3 = addWave(valle, olympic, 'Verde', [8, 0]);
  const w4 = addWave(valle, superSprint, 'Celeste', [9, 0]);
  enroll(valle, olympic, olyCats, w3, VALLE_OLYMPIC);
  enroll(valle, superSprint, ssCats, w4, VALLE_SUPER_SPRINT);

  return out;
}
