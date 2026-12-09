/**
 * Reglas de integridad de inscripciones y carriles (SPEC §4, "Restricciones").
 * Funciones puras: reciben lo que ya está guardado y dicen si el cambio se puede hacer.
 *
 * @typedef {{ ok: true } | { ok: false, code: string, message: string }} Check
 */

const OK = /** @type {const} */ ({ ok: true });

/**
 * Normaliza un dorsal para comparar. El dorsal es un número entero (`docs/DATABASE.md`):
 * "015" y "15" son el mismo. Sin número válido devuelve "".
 * @param {string | number} bib
 * @returns {string}
 */
export function normalizeBib(bib) {
  const clean = String(bib ?? '').trim();
  if (!/^\d+$/.test(clean)) return clean;
  const n = Number(clean);
  return n > 0 ? String(n) : '';
}

/**
 * El dorsal debe ser único dentro del evento.
 *
 * @param {{ id: string, eventId: string, bib: string }[]} registrations Inscripciones existentes.
 * @param {{ id?: string, eventId: string, bib: string }} candidate La que se quiere guardar.
 * @returns {Check}
 */
export function checkBibAvailable(registrations, candidate) {
  const bib = normalizeBib(candidate.bib);
  if (!bib) return { ok: false, code: 'BIB_EMPTY', message: 'Falta el dorsal.' };
  const clash = registrations.find(
    (r) => r.eventId === candidate.eventId && normalizeBib(r.bib) === bib && r.id !== candidate.id,
  );
  return clash
    ? { ok: false, code: 'BIB_TAKEN', message: `El dorsal ${bib} ya está en uso en este evento.` }
    : OK;
}

const laneInvalid = (lane) => ({
  ok: false,
  code: 'LANE_INVALID',
  message: `El carril ${lane} no está habilitado.`,
});

/** ¿El carril está entre los habilitados de la distancia? */
const enabled = (laneNumbers, lane) => Number.isInteger(lane) && laneNumbers.includes(lane);

const laneTaken = (lane) => ({
  ok: false,
  code: 'LANE_TAKEN',
  message: `El carril ${lane} lo tiene otro juez.`,
});

/** ¿Hay en ese carril nadadores de otro juez? */
const takenByOther = (assignments, lane, judgeId) =>
  assignments.some((a) => a.lane === lane && a.judgeId !== judgeId);

/**
 * Asignar un nadador a un carril: carril habilitado, del mismo juez (un carril es de un solo
 * juez), nadador sin otro carril en la distancia y carril con lugar.
 *
 * @param {{ registrationId: string, lane: number, judgeId?: string }[]} assignments Asignaciones de la distancia.
 * @param {{ registrationId: string, lane: number, judgeId?: string }} candidate
 * @param {{ laneNumbers: number[], maxPerLane: number }} limits
 * @returns {Check}
 */
export function checkLaneAssignment(assignments, candidate, { laneNumbers, maxPerLane }) {
  const { registrationId, lane, judgeId } = candidate;
  if (!enabled(laneNumbers, lane)) return laneInvalid(lane);
  if (takenByOther(assignments, lane, judgeId)) return laneTaken(lane);
  const current = assignments.find((a) => a.registrationId === registrationId);
  if (current) {
    return {
      ok: false,
      code: 'ALREADY_ASSIGNED',
      message: `Este nadador ya está en el carril ${current.lane}.`,
    };
  }
  const inLane = assignments.filter((a) => a.lane === lane).length;
  if (inLane >= maxPerLane) {
    return {
      ok: false,
      code: 'LANE_FULL',
      message: `El carril ${lane} ya tiene ${maxPerLane} nadadores.`,
    };
  }
  return OK;
}

/**
 * Cambiarse de carril con todos sus nadadores: el carril de destino debe estar habilitado y no
 * tener nadadores de otro juez.
 *
 * @param {{ lane: number, judgeId: string }[]} assignments Asignaciones de la distancia.
 * @param {string} judgeId
 * @param {number} toLane
 * @param {{ laneNumbers: number[] }} limits
 * @returns {Check}
 */
export function checkLaneMove(assignments, judgeId, toLane, { laneNumbers }) {
  if (!enabled(laneNumbers, toLane)) return laneInvalid(toLane);
  if (takenByOther(assignments, toLane, judgeId)) return laneTaken(toLane);
  return OK;
}

/**
 * La categoría de una inscripción debe ser de su misma distancia.
 *
 * @param {string} raceId Distancia de la inscripción.
 * @param {{ raceId: string } | null | undefined} category
 * @returns {Check}
 */
export function checkSameRace(raceId, category) {
  if (!category) {
    return { ok: false, code: 'CATEGORY_NOT_FOUND', message: 'La categoría no existe.' };
  }
  if (category.raceId !== raceId) {
    return {
      ok: false,
      code: 'CATEGORY_OTHER_RACE',
      message: 'La categoría es de otra distancia.',
    };
  }
  return OK;
}
