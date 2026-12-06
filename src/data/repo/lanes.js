import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { checkLaneAssignment } from '../../domain/constraints.js';
import { newRecord, RepoError } from './records.js';

/**
 * Pone a un nadador en un carril de la largada.
 * Los límites (carriles y máximo por carril) salen de la distancia de la largada.
 * Falla con `ALREADY_ASSIGNED`, `LANE_FULL`, `LANE_INVALID`, `WAVE_NOT_FOUND` o `RACE_NOT_FOUND`.
 *
 * @param {{ waveId: string, lane: number, registrationId: string, judgeId: string }} input
 * @returns {Promise<import('../db.js').LaneAssignment>}
 */
export function assignToLane(input) {
  return db.transaction('rw', db.laneAssignments, db.waves, db.races, async () => {
    const wave = await db.waves.get(input.waveId);
    if (!wave) throw new RepoError('WAVE_NOT_FOUND', 'La largada no existe.');
    const race = await db.races.get(wave.raceId);
    if (!race) throw new RepoError('RACE_NOT_FOUND', 'La distancia de la largada no existe.');
    const existing = await db.laneAssignments.where('waveId').equals(input.waveId).toArray();
    const check = checkLaneAssignment(existing, input, race);
    if (!check.ok) throw new RepoError(check.code, check.message);
    const record = newRecord(input);
    await db.laneAssignments.add(record);
    return record;
  });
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
