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

/**
 * Asignar un nadador a un carril: carril válido, nadador sin otro carril en la largada
 * y carril con lugar.
 *
 * @param {{ registrationId: string, lane: number }[]} waveAssignments Asignaciones de la largada.
 * @param {{ registrationId: string, lane: number }} candidate
 * @param {{ lanes: number, maxPerLane: number }} limits
 * @returns {Check}
 */
export function checkLaneAssignment(waveAssignments, candidate, { lanes, maxPerLane }) {
  const { registrationId, lane } = candidate;
  if (!Number.isInteger(lane) || lane < 1 || lane > lanes) {
    return { ok: false, code: 'LANE_INVALID', message: `El carril debe estar entre 1 y ${lanes}.` };
  }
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
