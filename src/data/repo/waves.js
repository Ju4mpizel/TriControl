import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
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
 * Oleadas de un evento en su orden. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useWaves(eventId) {
  return useLiveQuery(
    async () => (eventId ? db.waves.where('eventId').equals(eventId).sortBy('order') : []),
    [eventId],
  );
}

/**
 * Una oleada. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} waveId
 */
export function useWave(waveId) {
  return useLiveQuery(
    async () => (waveId ? ((await db.waves.get(waveId)) ?? null) : null),
    [waveId],
  );
}

/**
 * Estado de una oleada para mostrar en listas: el del reloj, o `finished` cuando ya largó y
 * todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.
 * @typedef {'idle' | 'countdown' | 'running' | 'stopped' | 'finished'} WaveDisplayStatus
 */

/**
 * @param {import('../db.js').Wave} wave
 * @param {import('../db.js').Race} race
 * @param {number} lengths
 * @param {number} at
 * @returns {Promise<{ wave: import('../db.js').Wave, swimmers: number, status: WaveDisplayStatus }>}
 */
async function waveSummary(wave, race, lengths, at) {
  const [regs, events, assignments] = await Promise.all([
    db.registrations.where('waveId').equals(wave.id).toArray(),
    db.timingEvents.where('waveId').equals(wave.id).toArray(),
    db.laneAssignments.where('waveId').equals(wave.id).toArray(),
  ]);
  const clock = getWaveClock(events, at);
  let status = clock.status;
  if (status !== 'idle' && status !== 'countdown') {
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
    if (isWaveFinished(swimmers)) status = 'finished';
  }
  return { wave, swimmers: regs.length, status };
}

/**
 * Oleadas de un evento agrupadas por distancia, para elegir cuál controlar. Cada distancia trae
 * sus largos (distancia de natación / largo de piscina) y cada oleada su cantidad de nadadores
 * y su estado.
 *
 * @param {string} eventId
 * @param {number} [at] Hora actual (de `lib/clock.js`).
 */
export async function listWaveOverview(eventId, at = now()) {
  const [races, waves] = await Promise.all([
    db.races.where('eventId').equals(eventId).sortBy('name'),
    db.waves.where('eventId').equals(eventId).sortBy('order'),
  ]);
  return Promise.all(
    races.map(async (race) => {
      const check = checkDistance(race.swimDistance, race.poolLength);
      const lengths = check.ok ? check.lengths : null;
      const mine = waves.filter((w) => w.raceId === race.id);
      return {
        race,
        lengths,
        waves: await Promise.all(mine.map((w) => waveSummary(w, race, lengths ?? 0, at))),
      };
    }),
  );
}

/**
 * Hook de `listWaveOverview`. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useWaveOverview(eventId) {
  return useLiveQuery(async () => (eventId ? listWaveOverview(eventId) : []), [eventId]);
}
