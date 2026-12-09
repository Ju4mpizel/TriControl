import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { fromRow } from './rows.js';
import { sb, useLive } from './live.js';
import { unwrap } from './records.js';
import { now } from '../../lib/clock.js';
import { getWaveClock } from '../../domain/waveClock.js';
import { swimmerResult } from '../../domain/swimmer.js';
import { checkDistance, isWaveFinished } from '../../domain/validation.js';

/** @param {import('../db.js').Race} race */
export function lengthsOf(race) {
  const check = checkDistance(race.swimDistance, race.poolLength);
  return check.ok ? check.lengths : null;
}

/**
 * Distancias de un evento, por nombre. `undefined` mientras carga.
 * Si devuelve una sola, la interfaz no muestra el nivel de distancia.
 * @param {string | null | undefined} eventId
 * @returns {import('../db.js').Race[] | undefined}
 */
export function useRaces(eventId) {
  return useLive(
    async () => {
      if (!eventId) return [];
      const rows = unwrap(await sb().from('races').select('*').eq('event_id', eventId));
      return rows.map(fromRow).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    },
    [eventId],
    ['races'],
  );
}

/**
 * Una distancia. `undefined` mientras carga, `null` si no existe o no se puede ver.
 * @param {string | null | undefined} raceId
 * @returns {import('../db.js').Race | null | undefined}
 */
export function useRace(raceId) {
  return useLive(
    async () => {
      if (!raceId) return null;
      const row = unwrap(await sb().from('races').select('*').eq('id', raceId).maybeSingle());
      return row ? fromRow(row) : null;
    },
    [raceId],
    ['races'],
  );
}

/**
 * Categorías (grupos de competidores) de una distancia. `undefined` mientras carga.
 * @param {string | null | undefined} raceId
 */
export function useCategories(raceId) {
  return useLive(
    async () => {
      if (!raceId) return [];
      const rows = unwrap(await sb().from('categories').select('*').eq('race_id', raceId));
      return rows.map(fromRow).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    },
    [raceId],
    ['categories'],
  );
}

/**
 * Registros de tiempo de una distancia guardados en este dispositivo. Hasta el paso 8 los
 * tiempos viven solo aquí.
 * @param {string} raceId
 * @returns {Promise<import('../db.js').TimingEvent[]>}
 */
export function listLocalTimingEvents(raceId) {
  return db.timingEvents.where('raceId').equals(raceId).toArray();
}

/**
 * Estado del reloj de una distancia (`idle`, `countdown`, `running`, `stopped`).
 * `undefined` mientras carga. Sirve, por ejemplo, para bloquear el carril cuando ya largó.
 * @param {string | null | undefined} raceId
 */
export function useRaceStatus(raceId) {
  return useLiveQuery(async () => {
    if (!raceId) return 'idle';
    return getWaveClock(await listLocalTimingEvents(raceId), now()).status;
  }, [raceId]);
}

/**
 * Estado de la natación de una distancia para mostrar en listas: el del reloj, o `finished`
 * cuando ya largó y todos sus nadadores asignados salieron del agua o tienen DNS, DNF o DSQ.
 * @typedef {'idle' | 'countdown' | 'running' | 'stopped' | 'finished'} StartDisplayStatus
 */

/**
 * @param {import('../db.js').Race} race
 * @param {number | null} lengths
 * @param {{ id: string, status: string }[]} regs Inscripciones de la distancia.
 * @param {Set<string>} assigned Inscripciones con carril.
 * @param {import('../db.js').TimingEvent[]} events
 * @param {number} at
 * @returns {StartDisplayStatus}
 */
export function raceStatus(race, lengths, regs, assigned, events, at) {
  const clock = getWaveClock(events, at);
  if (clock.status === 'idle' || clock.status === 'countdown') return clock.status;
  const swimmers = regs
    .filter((r) => assigned.has(r.id))
    .map((r) => ({
      status: r.status,
      exited: swimmerResult(clock.active, r.id, {
        timeline: clock.timeline,
        lengthsRequired: lengths ?? 0,
        swimDistance: race.swimDistance,
        minSplitSeconds: race.minSplitSeconds,
      }).exited,
    }));
  return isWaveFinished(swimmers) ? 'finished' : clock.status;
}

/**
 * @typedef {{
 *   race: import('../db.js').Race,
 *   lengths: number | null,
 *   swimmers: number,
 *   status: StartDisplayStatus,
 * }} RaceOverview
 */

/**
 * Distancias de un evento para elegir cuál controlar: largos (distancia / largo de piscina),
 * cuántos nadadores tiene y el estado de la natación.
 *
 * @param {string} eventId
 * @param {number} [at] Hora actual (de `lib/clock.js`).
 * @returns {Promise<RaceOverview[]>}
 */
export async function listRaceOverview(eventId, at = now()) {
  const [raceRows, regRows] = await Promise.all([
    sb().from('races').select('*').eq('event_id', eventId).then(unwrap),
    sb().from('registrations').select('id, race_id, status').eq('event_id', eventId).then(unwrap),
  ]);
  const races = raceRows.map(fromRow).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const regs = regRows.map(fromRow);
  const assignRows = races.length
    ? unwrap(
        await sb()
          .from('lane_assignments')
          .select('registration_id')
          .in(
            'race_id',
            races.map((r) => r.id),
          ),
      )
    : [];
  const assigned = new Set(assignRows.map((a) => a.registration_id));

  return Promise.all(
    races.map(async (race) => {
      const lengths = lengthsOf(race);
      const mine = regs.filter((r) => r.raceId === race.id);
      const events = await listLocalTimingEvents(race.id);
      return {
        race,
        lengths,
        swimmers: mine.length,
        status: raceStatus(race, lengths, mine, assigned, events, at),
      };
    }),
  );
}

/**
 * Hook de `listRaceOverview`. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useRaceOverview(eventId) {
  return useLive(
    async () => (eventId ? listRaceOverview(eventId) : []),
    [eventId],
    ['races', 'registrations', 'lane_assignments'],
  );
}
