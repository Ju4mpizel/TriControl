/**
 * Reglas de integridad de inscripciones y carriles (SPEC §4, "Restricciones").
 * Funciones puras: reciben lo que ya está guardado y dicen si el cambio se puede hacer.
 *
 * @typedef {{ ok: true } | { ok: false, code: string, message: string }} Check
 */

const OK = /** @type {const} */ ({ ok: true });

/**
 * Normaliza un dorsal para comparar: sin espacios. "015" y "15" son distintos a propósito,
 * porque el dorsal es lo que lleva impreso el nadador.
 * @param {string} bib
 * @returns {string}
 */
export const normalizeBib = (bib) => String(bib ?? '').trim();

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

const laneInvalid = (lanes) => ({
  ok: false,
  code: 'LANE_INVALID',
  message: `El carril debe estar entre 1 y ${lanes}.`,
});

const laneTaken = (lane) => ({
  ok: false,
  code: 'LANE_TAKEN',
  message: `El carril ${lane} lo tiene otro juez.`,
});

/** ¿Hay en ese carril nadadores de otro juez? */
const takenByOther = (waveAssignments, lane, judgeId) =>
  waveAssignments.some((a) => a.lane === lane && a.judgeId !== judgeId);

/**
 * Asignar un nadador a un carril: carril válido, del mismo juez (un carril es de un solo juez),
 * nadador sin otro carril en la largada y carril con lugar.
 *
 * @param {{ registrationId: string, lane: number, judgeId?: string }[]} waveAssignments Asignaciones de la largada.
 * @param {{ registrationId: string, lane: number, judgeId?: string }} candidate
 * @param {{ lanes: number, maxPerLane: number }} limits
 * @returns {Check}
 */
export function checkLaneAssignment(waveAssignments, candidate, { lanes, maxPerLane }) {
  const { registrationId, lane, judgeId } = candidate;
  if (!Number.isInteger(lane) || lane < 1 || lane > lanes) return laneInvalid(lanes);
  if (takenByOther(waveAssignments, lane, judgeId)) return laneTaken(lane);
  const current = waveAssignments.find((a) => a.registrationId === registrationId);
  if (current) {
    return {
      ok: false,
      code: 'ALREADY_ASSIGNED',
      message: `Este nadador ya está en el carril ${current.lane}.`,
    };
  }
  const inLane = waveAssignments.filter((a) => a.lane === lane).length;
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
 * Cambiarse de carril con todos sus nadadores: el carril de destino debe existir y no tener
 * nadadores de otro juez.
 *
 * @param {{ lane: number, judgeId: string }[]} waveAssignments Asignaciones de la largada.
 * @param {string} judgeId
 * @param {number} toLane
 * @param {{ lanes: number }} limits
 * @returns {Check}
 */
export function checkLaneMove(waveAssignments, judgeId, toLane, { lanes }) {
  if (!Number.isInteger(toLane) || toLane < 1 || toLane > lanes) return laneInvalid(lanes);
  if (takenByOther(waveAssignments, toLane, judgeId)) return laneTaken(toLane);
  return OK;
}

/**
 * La largada y la categoría de una inscripción deben ser de su misma distancia.
 *
 * @param {string} raceId Distancia de la inscripción.
 * @param {{ raceId: string } | null | undefined} wave
 * @param {{ raceId: string } | null | undefined} category
 * @returns {Check}
 */
export function checkSameRace(raceId, wave, category) {
  if (!wave) return { ok: false, code: 'WAVE_NOT_FOUND', message: 'La largada no existe.' };
  if (!category) {
    return { ok: false, code: 'CATEGORY_NOT_FOUND', message: 'La categoría no existe.' };
  }
  if (wave.raceId !== raceId) {
    return { ok: false, code: 'WAVE_OTHER_RACE', message: 'La largada es de otra distancia.' };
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
