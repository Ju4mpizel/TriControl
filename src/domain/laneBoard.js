/**
 * Vista de los carriles de una largada desde el punto de vista de un juez (SPEC J5).
 *
 * @typedef {{ registrationId: string, lane: number, judgeId: string }} Assignment
 * @typedef {{
 *   myLane: number | null,
 *   mine: Set<string>,
 *   owners: Map<number, string>,
 *   takenBy: Map<string, { lane: number, judgeId: string }>,
 * }} LaneBoard
 */

/**
 * Calcula el carril del juez, a quién tiene y qué carriles y nadadores son de otros.
 *
 * El carril del juez es, en orden: el de sus nadadores ya asignados; el que eligió antes de
 * tener nadadores (si sigue libre); o el primer carril libre. `null` si todos están tomados.
 *
 * @param {{ assignments: Assignment[], judgeId: string, lanes: number, chosenLane?: number | null }} input
 * @returns {LaneBoard}
 */
export function laneBoard({ assignments, judgeId, lanes, chosenLane = null }) {
  const owners = new Map();
  const takenBy = new Map();
  const mine = new Set();
  let assignedLane = null;
  for (const a of assignments) {
    if (a.judgeId === judgeId) {
      mine.add(a.registrationId);
      assignedLane ??= a.lane;
    } else {
      owners.set(a.lane, a.judgeId);
      takenBy.set(a.registrationId, { lane: a.lane, judgeId: a.judgeId });
    }
  }
  const free = (lane) => Number.isInteger(lane) && lane >= 1 && lane <= lanes && !owners.has(lane);
  let myLane = assignedLane;
  if (myLane == null && free(chosenLane)) myLane = chosenLane;
  if (myLane == null) {
    for (let lane = 1; lane <= lanes; lane += 1) {
      if (free(lane)) {
        myLane = lane;
        break;
      }
    }
  }
  return { myLane, mine, owners, takenBy };
}

/**
 * ¿El nadador coincide con la búsqueda? Por dorsal o por nombre y apellido, sin importar
 * mayúsculas ni tildes.
 *
 * @param {{ bib: string, participant?: { firstName?: string, lastName?: string } | null }} reg
 * @param {string} query
 */
export function matchesSwimmer(reg, query) {
  const clean = (s) =>
    String(s ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  const q = clean(query);
  if (!q) return true;
  const name = clean(`${reg.participant?.firstName ?? ''} ${reg.participant?.lastName ?? ''}`);
  return clean(reg.bib).includes(q) || name.includes(q);
}
