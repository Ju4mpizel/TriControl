import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { newRecord } from './records.js';
import { now } from '../../lib/clock.js';
import { getWaveClock } from '../../domain/waveClock.js';
import { swimmerResult } from '../../domain/swimmer.js';
import { checkDistance, isWaveFinished } from '../../domain/validation.js';

/**
 * Distancias de un evento, por nombre. `undefined` mientras carga.
 * Si devuelve una sola, la interfaz no muestra el nivel de distancia.
 * @param {string | null | undefined} eventId
 */
export function useRaces(eventId) {
  return useLiveQuery(
    async () => (eventId ? db.races.where('eventId').equals(eventId).sortBy('name') : []),
    [eventId],
  );
}

/**
 * Una distancia. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} raceId
 */
export function useRace(raceId) {
  return useLiveQuery(
    async () => (raceId ? ((await db.races.get(raceId)) ?? null) : null),
    [raceId],
  );
}

/**
 * Categorías (grupos de competidores) de una distancia. `undefined` mientras carga.
 * @param {string | null | undefined} raceId
 */
export function useCategories(raceId) {
  return useLiveQuery(
    async () => (raceId ? db.categories.where('raceId').equals(raceId).sortBy('name') : []),
    [raceId],
  );
}

/**
 * Una largada. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} waveId
 */
export function useWave(waveId) {
  return useLiveQuery(
    async () => (waveId ? ((await db.waves.get(waveId)) ?? null) : null),
    [waveId],
  );
}

/**
 * Estado del reloj de una largada (`idle`, `countdown`, `running`, `stopped`).
 * `undefined` mientras carga. Sirve, por ejemplo, para bloquear el carril cuando ya largó.
 * @param {string | null | undefined} waveId
 */
export function useWaveStatus(waveId) {
  return useLiveQuery(async () => {
    if (!waveId) return 'idle';
    const events = await db.timingEvents.where('waveId').equals(waveId).toArray();
    return getWaveClock(events, now()).status;
  }, [waveId]);
}

/**
 * La única largada de una distancia (SPEC §4), lista para guardar junto con la distancia.
 * Por dentro es una `wave`; la interfaz nunca la muestra como algo aparte.
 *
 * @param {import('../db.js').Race} race
 * @param {{ order: number, scheduledStartAt?: number, countdownSeconds?: 3 | 5 | 10 }} options
 * @param {number} [at] Hora de creación (de `lib/clock.js`).
 * @returns {import('../db.js').Wave}
 */
export function newRaceStart(race, { order, scheduledStartAt, countdownSeconds = 5 }, at = now()) {
  return newRecord(
    {
      eventId: race.eventId,
      raceId: race.id,
      name: race.name,
      order,
      countdownSeconds,
      ...(scheduledStartAt != null ? { scheduledStartAt } : {}),
      status: 'idle',
      attempt: 1,
    },
    at,
  );
}

/**
 * La largada de una distancia. `null` si la distancia no tiene.
 * @param {string} raceId
 * @returns {Promise<import('../db.js').Wave | null>}
 */
export async function getRaceStart(raceId) {
  const starts = await db.waves.where('raceId').equals(raceId).sortBy('order');
  return starts[0] ?? null;
}

/**
 * Hook de `getRaceStart`. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} raceId
 */
export function useRaceStart(raceId) {
  return useLiveQuery(async () => (raceId ? getRaceStart(raceId) : null), [raceId]);
}

/**
 * Estado de una largada para mostrar en listas: el del reloj, o `finished` cuando ya largó y
 * todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.
 * @typedef {'idle' | 'countdown' | 'running' | 'stopped' | 'finished'} StartDisplayStatus
 */

/**
 * @param {import('../db.js').Wave} start
 * @param {import('../db.js').Race} race
 * @param {number} lengths
 * @param {number} at
 * @returns {Promise<StartDisplayStatus>}
 */
async function startStatus(start, race, lengths, at) {
  const [regs, events, assignments] = await Promise.all([
    db.registrations.where('waveId').equals(start.id).toArray(),
    db.timingEvents.where('waveId').equals(start.id).toArray(),
    db.laneAssignments.where('waveId').equals(start.id).toArray(),
  ]);
  const clock = getWaveClock(events, at);
  if (clock.status === 'idle' || clock.status === 'countdown') return clock.status;
  const assigned = new Set(assignments.map((a) => a.registrationId));
  const swimmers = regs
    .filter((r) => assigned.has(r.id))
    .map((r) => ({
      status: r.status,
      exited: swimmerResult(clock.active, r.id, {
        timeline: clock.timeline,
        lengthsRequired: lengths,
        swimDistance: race.swimDistance,
        minLengthSeconds: race.minLengthSeconds,
      }).exited,
    }));
  return isWaveFinished(swimmers) ? 'finished' : clock.status;
}

/**
 * @typedef {{
 *   race: import('../db.js').Race,
 *   lengths: number | null,
 *   start: import('../db.js').Wave | null,
 *   swimmers: number,
 *   status: StartDisplayStatus,
 * }} RaceOverview
 */

/**
 * Distancias de un evento para elegir cuál controlar: largos (distancia / largo de piscina),
 * su largada, cuántos nadadores tiene y el estado de la natación.
 *
 * @param {string} eventId
 * @param {number} [at] Hora actual (de `lib/clock.js`).
 * @returns {Promise<RaceOverview[]>}
 */
export async function listRaceOverview(eventId, at = now()) {
  const races = await db.races.where('eventId').equals(eventId).sortBy('name');
  return Promise.all(
    races.map(async (race) => {
      const check = checkDistance(race.swimDistance, race.poolLength);
      const lengths = check.ok ? check.lengths : null;
      const [start, swimmers] = await Promise.all([
        getRaceStart(race.id),
        db.registrations.where('raceId').equals(race.id).count(),
      ]);
      const status = start ? await startStatus(start, race, lengths ?? 0, at) : 'idle';
      return { race, lengths, start, swimmers, status };
    }),
  );
}

/**
 * Hook de `listRaceOverview`. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useRaceOverview(eventId) {
  return useLiveQuery(async () => (eventId ? listRaceOverview(eventId) : []), [eventId]);
}
