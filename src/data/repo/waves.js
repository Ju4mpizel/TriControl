import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

/**
 * Categorías de un evento. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useCategories(eventId) {
  return useLiveQuery(
    async () => (eventId ? db.categories.where('eventId').equals(eventId).sortBy('name') : []),
    [eventId],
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
