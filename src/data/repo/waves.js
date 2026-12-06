import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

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
