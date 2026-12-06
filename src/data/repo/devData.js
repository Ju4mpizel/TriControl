import { useLiveQuery } from 'dexie-react-hooks';
import { db, DATA_TABLES } from '../db.js';
import { buildSeed } from '../seed.js';
import { now } from '../../lib/clock.js';

const SEED_KEY = 'seed';

/**
 * Reemplaza todo lo guardado en el dispositivo por los datos de prueba.
 * @returns {Promise<void>}
 */
export function loadSeed() {
  const at = now();
  const data = buildSeed(at);
  return db.transaction('rw', [...DATA_TABLES, 'meta'], async () => {
    await Promise.all([...DATA_TABLES, 'meta'].map((t) => db.table(t).clear()));
    await Promise.all(DATA_TABLES.map((t) => db.table(t).bulkAdd(data[t])));
    await db.meta.put({ key: SEED_KEY, value: { loadedAt: at } });
  });
}

/**
 * Borra todos los datos del dispositivo, incluidos los tiempos. Solo para datos de prueba:
 * en una carrera real los registros de tiempo nunca se borran.
 * @returns {Promise<void>}
 */
export function clearAllData() {
  return db.transaction('rw', [...DATA_TABLES, 'meta'], () =>
    Promise.all([...DATA_TABLES, 'meta'].map((t) => db.table(t).clear())),
  );
}

/**
 * Cuántos registros hay y si son datos de prueba. `undefined` mientras carga.
 * @returns {{ seeded: boolean, events: number, races: number, categories: number, waves: number, participants: number, users: number } | undefined}
 */
export function useDataSummary() {
  return useLiveQuery(async () => {
    const [seed, events, races, categories, waves, participants, users] = await Promise.all([
      db.meta.get(SEED_KEY),
      db.events.count(),
      db.races.count(),
      db.categories.count(),
      db.waves.count(),
      db.participants.count(),
      db.users.count(),
    ]);
    return { seeded: Boolean(seed), events, races, categories, waves, participants, users };
  }, []);
}
