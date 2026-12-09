import { defaultDistances } from '../domain/modalities.js';
import { ageInYear, categoryFor } from '../domain/categories.js';
import { localDate } from '../domain/dates.js';
import { newId } from '../lib/ids.js';
import { toRow } from './repo/rows.js';

/*
 * "Crear evento de prueba" (SPEC §1.1): un evento como el Triatlón Departamental, marcado
 * como prueba, con quien lo crea como juez principal. Reemplaza al seed local.
 */

// [dorsal, nombre, apellido, género, año de nacimiento, club]
const SWIMMERS = [
  [7, 'Andrea', 'Vargas', 'F', 1998, 'Tri Cocha'],
  [11, 'Tomás', 'Gutiérrez', 'M', 2001, null],
  [15, 'Lucía', 'Pérez', 'F', 1995, 'Tri Cocha'],
  [19, 'Paula', 'Ibáñez', 'F', 2003, null],
  [22, 'Carlos', 'Rojas', 'M', 1990, 'Club Tunari'],
  [24, 'Martín', 'Salazar', 'M', 1999, null],
  [28, 'Sergio', 'Ramos', 'M', 1997, 'Club Tunari'],
  [31, 'Natalia', 'Flores', 'F', 2000, null],
  [33, 'Gabriela', 'Mamani', 'F', 1994, 'Tri Cocha'],
  [36, 'Diego', 'Herrera', 'M', 1993, null],
  [38, 'Jorge', 'Céspedes', 'M', 1988, 'Club Tunari'],
  [42, 'María', 'Fernández', 'F', 1996, null],
  [44, 'Daniela', 'Ortiz', 'F', 2002, 'Tri Cocha'],
  [47, 'Ricardo', 'Peña', 'M', 1985, 'Club Tunari'],
  [51, 'Elena', 'Santos', 'F', 1992, null],
  [55, 'Fernanda', 'Aguilar', 'F', 1984, 'Tri Cocha'],
  [58, 'Luis', 'Camacho', 'M', 1991, null],
  [61, 'Mariana', 'Rocha', 'F', 1997, 'Club Tunari'],
  [63, 'Pablo', 'Quiroga', 'M', 1987, null],
  [66, 'Hugo', 'Vaca', 'M', 1980, 'Tri Cocha'],
  [69, 'Sara', 'Montaño', 'F', 1995, null],
  [72, 'Andrés', 'Pinto', 'M', 1990, 'Club Tunari'],
  [74, 'Lorena', 'Suárez', 'F', 1986, null],
  [77, 'Rodrigo', 'Ayala', 'M', 1994, 'Tri Cocha'],
  [80, 'Iván', 'Romero', 'M', 1982, null],
];

// [nombre, género, edad mínima, edad máxima]
const CATEGORIES = [
  ['Damas 18–29', 'F', 18, 29],
  ['Damas 30–39', 'F', 30, 39],
  ['Damas 40+', 'F', 40, null],
  ['Varones 18–29', 'M', 18, 29],
  ['Varones 30–39', 'M', 30, 39],
  ['Varones 40+', 'M', 40, null],
];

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
 * Arma el evento de prueba en objetos de la app, sin tocar la base.
 * @param {{ at: number, userId: string }} input `at`: hora de referencia (de `lib/clock.js`).
 */
export function buildTestEvent({ at, userId }) {
  const year = new Date(at).getFullYear();
  const event = {
    id: newId(),
    name: 'Triatlón Departamental',
    date: localDate(at),
    location: 'Cochabamba',
    status: 'scheduled',
    isTest: true,
  };
  const race = {
    id: newId(),
    eventId: event.id,
    name: 'Sprint',
    modality: 'sprint',
    ...defaultDistances('sprint'),
    swimType: 'pool',
    poolLength: 50,
    laneNumbers: [1, 2, 3, 4, 5, 6],
    maxPerLane: 5,
    minSplitSeconds: 20,
    scheduledStartAt: atLocalTime(at, 7, 0),
    countdownSeconds: 5,
  };
  const categories = CATEGORIES.map(([name, gender, ageMin, ageMax]) => ({
    id: newId(),
    raceId: race.id,
    name,
    gender,
    ageMin,
    ...(ageMax != null ? { ageMax } : {}),
  }));
  const participants = [];
  const registrations = [];
  for (const [bib, firstName, lastName, gender, birthYear, club] of SWIMMERS) {
    const participant = {
      id: newId(),
      firstName,
      lastName,
      gender,
      birthYear,
      ...(club ? { club } : {}),
    };
    participants.push(participant);
    const category = categoryFor(categories, { gender, age: ageInYear(birthYear, year) });
    registrations.push({
      id: newId(),
      eventId: event.id,
      raceId: race.id,
      participantId: participant.id,
      categoryId: category?.id,
      bib: String(bib),
      status: 'registered',
    });
  }
  const staff = [{ id: newId(), eventId: event.id, userId, role: 'head_judge' }];
  return { event, races: [race], categories, participants, registrations, staff };
}

/**
 * El evento de prueba en filas de Supabase, listo para `create_event_bundle`.
 * @param {ReturnType<typeof buildTestEvent>} bundle
 */
export function toBundleRows(bundle) {
  const rows = (list) => list.map(toRow);
  return {
    event: toRow(bundle.event),
    races: rows(bundle.races),
    categories: rows(bundle.categories),
    participants: rows(bundle.participants),
    registrations: rows(bundle.registrations),
    staff: rows(bundle.staff),
  };
}
