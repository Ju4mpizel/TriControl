import Dexie from 'dexie';

/**
 * Esquema local (SPEC §4). Solo se declaran las claves y los índices; el resto de
 * los campos se guarda igual. Todas las tablas usan `id` string (UUID) y
 * `createdAt` / `updatedAt` en ms.
 *
 * @typedef {{ id: string, name: string, email: string, globalRole: 'admin' | 'user', createdAt: number, updatedAt: number }} User
 * @typedef {{ id: string, name: string, date: string, location: string, status: 'draft' | 'scheduled' | 'live' | 'finished', createdAt: number, updatedAt: number }} TriEvent
 * @typedef {{ id: string, eventId: string, userId: string, role: 'judge' | 'head_judge', createdAt: number, updatedAt: number }} EventStaff
 * @typedef {'super_sprint' | 'sprint' | 'paratriathlon' | 'olympic' | 'half_ironman' | 'ironman' | 'ultraman' | 'custom'} Modality
 * @typedef {{ id: string, eventId: string, name: string, modality: Modality, swimDistance: number, bikeDistance: number, runDistance: number, swimType: 'pool' | 'open_water', poolLength: number, lanes: number, maxPerLane: number, minLengthSeconds: number, createdAt: number, updatedAt: number }} Race Una "Distancia" en la interfaz.
 * @typedef {{ id: string, raceId: string, name: string, gender?: 'F' | 'M', ageMin?: number, ageMax?: number, createdAt: number, updatedAt: number }} Category Grupo de competidores dentro de una distancia.
 * @typedef {{ id: string, eventId: string, raceId: string, name: string, order: number, countdownSeconds: 3 | 5 | 10, scheduledStartAt?: number, status: 'idle' | 'countdown' | 'running' | 'stopped' | 'finished', attempt: number, createdAt: number, updatedAt: number }} Wave
 * @typedef {{ id: string, firstName: string, lastName: string, gender?: string, birthYear?: number, club?: string, createdAt: number, updatedAt: number }} Participant
 * @typedef {'registered' | 'present' | 'absent' | 'swimming' | 'out' | 'dns' | 'dnf' | 'dsq'} RegistrationStatus
 * @typedef {{ id: string, eventId: string, raceId: string, participantId: string, categoryId: string, waveId: string, bib: string, capColor?: string, status: RegistrationStatus, statusReason?: string, createdAt: number, updatedAt: number }} Registration
 * @typedef {{ id: string, waveId: string, lane: number, registrationId: string, judgeId: string, createdAt: number, updatedAt: number }} LaneAssignment
 * @typedef {{ id: string, eventId: string, waveId: string, attempt: number, registrationId?: string, type: string, lapNumber?: number, capturedAt: number, judgeId: string, deviceId: string, voided: boolean, voidedBy?: string, voidedAt?: number, voidReason?: string, meta?: object, createdAt: number, updatedAt: number }} TimingEvent
 * @typedef {{ key: string, value: unknown }} MetaEntry
 *
 * `Wave` es la **largada** de una distancia. En la V1 cada distancia tiene exactamente una,
 * creada junto con la distancia, y la interfaz nunca la muestra como algo aparte: se elige la
 * distancia. La tabla se mantiene para que el dominio no cambie y se puedan agregar series
 * más adelante (ver IDEAS.md).
 *
 * `Wave.scheduledStartAt` (ms) es la hora programada de largada. La hora real sale del
 * `WAVE_STARTED` del intento actual y nunca se guarda en la largada.
 *
 * `Registration.capColor` es opcional: sin valor, el nadador todavía no tiene gorro. No hay
 * color por defecto; el juez lo elige en Mi carril.
 */

export const db = new Dexie('tricontrol');

// Versión 1 (paso 2): las categorías tenían la piscina y las largadas `categoryIds`.
db.version(1).stores({
  users: 'id, &email',
  events: 'id, date, status',
  eventStaff: 'id, eventId, userId, &[eventId+userId]',
  categories: 'id, eventId',
  waves: 'id, eventId, [eventId+order]',
  participants: 'id, lastName',
  // El índice único [eventId+bib] es la última barrera contra dorsales repetidos.
  registrations: 'id, eventId, waveId, participantId, categoryId, &[eventId+bib]',
  // Un nadador solo puede estar en un carril por largada.
  laneAssignments: 'id, waveId, judgeId, [waveId+lane], &[waveId+registrationId]',
  timingEvents: 'id, eventId, waveId, [waveId+attempt], registrationId, capturedAt',
  // Marcas internas de la app, por ejemplo si están cargados los datos de prueba.
  meta: 'key',
});

// Versión 2: jerarquía Evento → Distancia (`races`) → Categoría. No hay migración de datos:
// en la versión 1 solo había datos de prueba, que se reemplazan con "Recargar".
db.version(2).stores({
  races: 'id, eventId',
  categories: 'id, raceId',
  waves: 'id, eventId, raceId, [eventId+order]',
  registrations: 'id, eventId, raceId, waveId, participantId, categoryId, &[eventId+bib]',
});

/** Tablas con datos del dominio (todas menos `meta`). */
export const DATA_TABLES = [
  'users',
  'events',
  'eventStaff',
  'races',
  'categories',
  'waves',
  'participants',
  'registrations',
  'laneAssignments',
  'timingEvents',
];
