import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { now } from '../../lib/clock.js';
import { checkLaneAssignment, checkLaneMove } from '../../domain/constraints.js';
import { getWaveClock } from '../../domain/waveClock.js';
import { newRecord, RepoError } from './records.js';

/**
 * Antes de la largada los carriles se pueden cambiar; después quedan fijos (SPEC J5).
 * @param {string} waveId
 */
async function assertNotStarted(waveId) {
  const events = await db.timingEvents.where('waveId').equals(waveId).toArray();
  if (getWaveClock(events, now()).status !== 'idle') {
    throw new RepoError('WAVE_STARTED', 'La natación ya largó: el carril quedó fijo.');
  }
}

/** @param {string} waveId */
async function limitsOf(waveId) {
  const wave = await db.waves.get(waveId);
  if (!wave) throw new RepoError('WAVE_NOT_FOUND', 'La largada no existe.');
  const race = await db.races.get(wave.raceId);
  if (!race) throw new RepoError('RACE_NOT_FOUND', 'La distancia de la largada no existe.');
  return race;
}

/**
 * Pone a un nadador en un carril de la largada.
 * Los límites (carriles y máximo por carril) salen de la distancia de la largada; un carril es
 * de un solo juez. Falla con `ALREADY_ASSIGNED`, `LANE_FULL`, `LANE_INVALID`, `LANE_TAKEN`,
 * `WAVE_STARTED`, `WAVE_NOT_FOUND` o `RACE_NOT_FOUND`.
 *
 * @param {{ waveId: string, lane: number, registrationId: string, judgeId: string }} input
 * @returns {Promise<import('../db.js').LaneAssignment>}
 */
export function assignToLane(input) {
  return db.transaction(
    'rw',
    [db.laneAssignments, db.waves, db.races, db.timingEvents],
    async () => {
      const race = await limitsOf(input.waveId);
      await assertNotStarted(input.waveId);
      const existing = await db.laneAssignments.where('waveId').equals(input.waveId).toArray();
      const check = checkLaneAssignment(existing, input, race);
      if (!check.ok) throw new RepoError(check.code, check.message);
      const record = newRecord(input);
      await db.laneAssignments.add(record);
      return record;
    },
  );
}

/**
 * Saca a un nadador del carril del juez, antes de la largada. Una asignación de carril no es
 * un registro de tiempo, así que se borra. Falla con `NOT_ASSIGNED`, `NOT_YOURS` o
 * `WAVE_STARTED`.
 *
 * @param {{ waveId: string, registrationId: string, judgeId: string }} input
 */
export function unassignFromLane({ waveId, registrationId, judgeId }) {
  return db.transaction('rw', [db.laneAssignments, db.timingEvents], async () => {
    await assertNotStarted(waveId);
    const current = await db.laneAssignments
      .where('[waveId+registrationId]')
      .equals([waveId, registrationId])
      .first();
    if (!current) throw new RepoError('NOT_ASSIGNED', 'Este nadador no tiene carril.');
    if (current.judgeId !== judgeId) {
      throw new RepoError(
        'NOT_YOURS',
        `Este nadador está en el carril ${current.lane} de otro juez.`,
      );
    }
    await db.laneAssignments.delete(current.id);
  });
}

/**
 * Cambia al juez de carril con todos sus nadadores, antes de la largada. Falla con
 * `LANE_TAKEN`, `LANE_INVALID` o `WAVE_STARTED`.
 *
 * @param {{ waveId: string, judgeId: string, lane: number }} input
 * @returns {Promise<number>} Cuántos nadadores se movieron.
 */
export function moveToLane({ waveId, judgeId, lane }) {
  return db.transaction(
    'rw',
    [db.laneAssignments, db.waves, db.races, db.timingEvents],
    async () => {
      const race = await limitsOf(waveId);
      await assertNotStarted(waveId);
      const existing = await db.laneAssignments.where('waveId').equals(waveId).toArray();
      const check = checkLaneMove(existing, judgeId, lane, race);
      if (!check.ok) throw new RepoError(check.code, check.message);
      const mine = existing.filter((a) => a.judgeId === judgeId && a.lane !== lane);
      const at = now();
      await Promise.all(mine.map((a) => db.laneAssignments.update(a.id, { lane, updatedAt: at })));
      return mine.length;
    },
  );
}

/**
 * Asignaciones de carril de una largada. `undefined` mientras carga.
 * @param {string | null | undefined} waveId
 */
export function useLaneAssignments(waveId) {
  return useLiveQuery(
    async () => (waveId ? db.laneAssignments.where('waveId').equals(waveId).toArray() : []),
    [waveId],
  );
}
