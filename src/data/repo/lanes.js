import { fromRow } from './rows.js';
import { notifyTables, sb, useLive } from './live.js';
import { RepoError, unwrap } from './records.js';
import { listLocalTimingEvents } from './races.js';
import { now } from '../../lib/clock.js';
import { checkLaneAssignment, checkLaneMove } from '../../domain/constraints.js';
import { getWaveClock } from '../../domain/waveClock.js';

/*
 * Carriles (SPEC J5). Las reglas se revisan dos veces: aquí con el dominio, para dar el
 * mensaje claro al instante, y en la base (trigger `check_lane_assignment`), que es la que
 * decide cuando dos jueces tocan a la vez.
 */

const ALREADY = { message: 'Este nadador ya tiene carril.' };

/**
 * Antes de la largada los carriles se pueden cambiar; después quedan fijos (SPEC J5).
 * @param {string} raceId
 */
async function assertNotStarted(raceId) {
  const events = await listLocalTimingEvents(raceId);
  if (getWaveClock(events, now()).status !== 'idle') {
    throw new RepoError('WAVE_STARTED', 'La natación ya largó: el carril quedó fijo.');
  }
}

/**
 * La distancia y sus asignaciones actuales.
 * @param {string} raceId
 */
async function loadLanes(raceId) {
  const [race, rows] = await Promise.all([
    sb().from('races').select('lane_numbers, max_per_lane').eq('id', raceId).maybeSingle(),
    sb().from('lane_assignments').select('*').eq('race_id', raceId),
  ]).then(([r, a]) => [unwrap(r), unwrap(a)]);
  if (!race) throw new RepoError('RACE_NOT_FOUND', 'La distancia no existe.');
  return {
    limits: { laneNumbers: race.lane_numbers ?? [], maxPerLane: race.max_per_lane },
    assignments: rows.map(fromRow),
  };
}

/**
 * Pone a un nadador en un carril de la distancia. Falla con `ALREADY_ASSIGNED`,
 * `LANE_FULL`, `LANE_INVALID`, `LANE_TAKEN`, `WAVE_STARTED` o `RACE_NOT_FOUND`.
 *
 * @param {{ raceId: string, lane: number, registrationId: string, judgeId: string }} input
 */
export async function assignToLane(input) {
  await assertNotStarted(input.raceId);
  const { limits, assignments } = await loadLanes(input.raceId);
  const check = checkLaneAssignment(assignments, input, limits);
  if (!check.ok) throw new RepoError(check.code, check.message);
  try {
    unwrap(
      await sb().from('lane_assignments').insert({
        race_id: input.raceId,
        lane: input.lane,
        registration_id: input.registrationId,
        judge_id: input.judgeId,
      }),
      ALREADY,
    );
  } catch (err) {
    if (err.code === 'DUPLICATE') throw new RepoError('ALREADY_ASSIGNED', ALREADY.message);
    throw err;
  } finally {
    notifyTables(['lane_assignments']);
  }
}

/**
 * Saca a un nadador del carril del juez, antes de la largada. Una asignación de carril no es
 * un registro de tiempo, así que se borra. Falla con `NOT_ASSIGNED`, `NOT_YOURS` o
 * `WAVE_STARTED`.
 *
 * @param {{ raceId: string, registrationId: string, judgeId: string }} input
 */
export async function unassignFromLane({ raceId, registrationId, judgeId }) {
  await assertNotStarted(raceId);
  const current = unwrap(
    await sb()
      .from('lane_assignments')
      .select('id, lane, judge_id')
      .eq('race_id', raceId)
      .eq('registration_id', registrationId)
      .maybeSingle(),
  );
  if (!current) throw new RepoError('NOT_ASSIGNED', 'Este nadador no tiene carril.');
  if (current.judge_id !== judgeId) {
    throw new RepoError(
      'NOT_YOURS',
      `Este nadador está en el carril ${current.lane} de otro juez.`,
    );
  }
  unwrap(await sb().from('lane_assignments').delete().eq('id', current.id));
  notifyTables(['lane_assignments']);
}

/**
 * Cambia al juez de carril con todos sus nadadores, antes de la largada. Falla con
 * `LANE_TAKEN`, `LANE_INVALID` o `WAVE_STARTED`.
 *
 * @param {{ raceId: string, judgeId: string, lane: number }} input
 * @returns {Promise<number>} Cuántos nadadores se movieron.
 */
export async function moveToLane({ raceId, judgeId, lane }) {
  await assertNotStarted(raceId);
  const { limits, assignments } = await loadLanes(raceId);
  const check = checkLaneMove(assignments, judgeId, lane, limits);
  if (!check.ok) throw new RepoError(check.code, check.message);
  const mine = assignments.filter((a) => a.judgeId === judgeId && a.lane !== lane);
  if (mine.length === 0) return 0;
  try {
    unwrap(
      await sb()
        .from('lane_assignments')
        .update({ lane })
        .in(
          'id',
          mine.map((a) => a.id),
        ),
    );
  } finally {
    notifyTables(['lane_assignments']);
  }
  return mine.length;
}

/**
 * Asignaciones de carril de una distancia. `undefined` mientras carga.
 * @param {string | null | undefined} raceId
 * @returns {import('../db.js').LaneAssignment[] | undefined}
 */
export function useLaneAssignments(raceId) {
  return useLive(
    async () => {
      if (!raceId) return [];
      const rows = unwrap(await sb().from('lane_assignments').select('*').eq('race_id', raceId));
      return rows.map(fromRow);
    },
    [raceId],
    ['lane_assignments'],
  );
}
