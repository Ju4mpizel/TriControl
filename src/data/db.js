import Dexie from 'dexie';

/**
 * Tipos de la app (camelCase, horas en ms). La base vive en Supabase (`docs/DATABASE.md`) y
 * `src/data/repo/rows.js` traduce las filas a estos objetos.
 *
 * @typedef {{ id: string, name: string, date: string, location: string, status: 'draft' | 'scheduled' | 'live' | 'finished', isTest: boolean, maxParticipants?: number }} TriEvent
 * @typedef {{ id: string, eventId: string, userId: string, role: 'judge' | 'head_judge' }} EventStaff
 * @typedef {'super_sprint' | 'sprint' | 'paratriathlon' | 'olympic' | 'half_ironman' | 'ironman' | 'ultraman' | 'custom'} Modality
 * @typedef {{ id: string, eventId: string, name: string, modality: Modality, swimDistance?: number, bikeDistance?: number, runDistance?: number, swimType: 'pool' | 'open_water', poolLength?: number, laneNumbers: number[], maxPerLane: number, openWaterLaps?: number, minSplitSeconds: number, scheduledStartAt?: number, countdownSeconds: 3 | 5 | 10 }} Race Una "Distancia" en la interfaz, con toda la configuración de natación y su única largada.
 * @typedef {{ id: string, raceId: string, name: string, gender?: 'F' | 'M', ageMin?: number, ageMax?: number }} Category Grupo de competidores dentro de una distancia.
 * @typedef {{ id: string, userId?: string, firstName: string, lastName: string, gender?: 'F' | 'M', birthYear?: number, club?: string, email?: string }} Participant
 * @typedef {'registered' | 'present' | 'absent' | 'swimming' | 'out' | 'dns' | 'dnf' | 'dsq'} RegistrationStatus
 * @typedef {{ id: string, eventId: string, raceId: string, participantId: string, categoryId?: string, bib: string, capColor?: string, status: RegistrationStatus, statusReason?: string }} Registration
 * @typedef {{ id: string, raceId: string, lane: number, registrationId: string, judgeId: string }} LaneAssignment
 * @typedef {{ id: string, eventId: string, raceId: string, attempt: number, registrationId?: string, checkpointId?: string, type: string, lapNumber?: number, capturedAt: number, judgeId: string, deviceId: string, voided: boolean, voidedBy?: string, voidedAt?: number, voidReason?: string, meta?: object }} TimingEvent
 *
 * `Registration.capColor` es opcional: sin valor, el nadador todavía no tiene gorro. No hay
 * color por defecto; el juez lo elige en Mi carril.
 *
 * `Race.scheduledStartAt` (ms) es la hora programada de largada. La hora real sale del
 * `WAVE_STARTED` del intento actual y nunca se guarda.
 */

/**
 * Base local del dispositivo. Desde el paso 6 solo guarda los registros de tiempo: es la
 * bandeja de salida que en el paso 8 se sube a Supabase.
 */
export const db = new Dexie('tricontrol');

// Versiones 1 y 2 (pasos 2 a 5): todo vivía en el dispositivo.
db.version(1).stores({
  users: 'id, &email',
  events: 'id, date, status',
  eventStaff: 'id, eventId, userId, &[eventId+userId]',
  categories: 'id, eventId',
  waves: 'id, eventId, [eventId+order]',
  participants: 'id, lastName',
  registrations: 'id, eventId, waveId, participantId, categoryId, &[eventId+bib]',
  laneAssignments: 'id, waveId, judgeId, [waveId+lane], &[waveId+registrationId]',
  timingEvents: 'id, eventId, waveId, [waveId+attempt], registrationId, capturedAt',
  meta: 'key',
});
db.version(2).stores({
  races: 'id, eventId',
  categories: 'id, raceId',
  waves: 'id, eventId, raceId, [eventId+order]',
  registrations: 'id, eventId, raceId, waveId, participantId, categoryId, &[eventId+bib]',
});

// Versión 3 (paso 6): los datos pasan a Supabase. Solo quedan los tiempos, colgados de la
// distancia (sin largadas aparte). Los datos de prueba locales se descartan.
db.version(3)
  .stores({
    users: null,
    events: null,
    eventStaff: null,
    races: null,
    categories: null,
    waves: null,
    participants: null,
    registrations: null,
    laneAssignments: null,
    timingEvents: 'id, eventId, raceId, [raceId+attempt], registrationId, capturedAt',
    meta: 'key',
  })
  .upgrade((tx) => tx.table('timingEvents').clear());
