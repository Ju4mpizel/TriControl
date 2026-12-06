/**
 * Validaciones de las acciones del juez y de la configuración (SPEC §4 y §7).
 *
 * @typedef {import('./constraints.js').Check} Check
 */

const OK = /** @type {const} */ ({ ok: true });
const fail = (code, message) => ({ ok: false, code, message });

/**
 * Valida la distancia de natación en piscina y calcula los largos:
 * `swimDistance / poolLength`, que debe ser entero (350 m en piscina de 50 m = 7 largos).
 *
 * @param {number} swimDistance Metros.
 * @param {number} poolLength Metros.
 * @returns {{ ok: true, lengths: number } | { ok: false, code: string, message: string }}
 */
export function checkDistance(swimDistance, poolLength) {
  if (!(swimDistance > 0) || !(poolLength > 0)) {
    return fail('DISTANCE_INVALID', 'La distancia y el largo de piscina deben ser mayores que 0.');
  }
  const lengths = swimDistance / poolLength;
  if (!Number.isInteger(lengths)) {
    return fail(
      'DISTANCE_NOT_MULTIPLE',
      `${swimDistance} m no es múltiplo de una piscina de ${poolLength} m.`,
    );
  }
  return { ok: true, lengths };
}

const notRunning = (status) =>
  status === 'stopped'
    ? fail('WAVE_STOPPED', 'La natación está detenida. Espera al juez principal.')
    : fail('WAVE_NOT_STARTED', 'Todavía no se dio la largada.');

/**
 * ¿Se puede sumar un largo?
 * @param {import('./waveClock.js').ClockStatus} status
 * @param {Pick<import('./swimmer.js').SwimmerResult, 'lapsDone' | 'lengthsRequired' | 'exited'>} swimmer
 * @returns {Check}
 */
export function canAddLap(status, swimmer) {
  if (status !== 'running') return notRunning(status);
  if (swimmer.exited) return fail('ALREADY_OUT', 'Este nadador ya salió del agua.');
  if (swimmer.lapsDone >= swimmer.lengthsRequired) {
    return fail('ALL_LAPS_DONE', 'Ya completó todos los largos. Marca la salida.');
  }
  return OK;
}

/**
 * ¿Se puede marcar la salida del agua?
 * @param {import('./waveClock.js').ClockStatus} status
 * @param {Pick<import('./swimmer.js').SwimmerResult, 'lapsDone' | 'lengthsRequired' | 'exited'>} swimmer
 * @returns {Check}
 */
export function canExit(status, swimmer) {
  if (status !== 'running') return notRunning(status);
  if (swimmer.exited) return fail('ALREADY_OUT', 'Este nadador ya salió del agua.');
  if (swimmer.lapsDone < swimmer.lengthsRequired) {
    const left = swimmer.lengthsRequired - swimmer.lapsDone;
    return fail('LAPS_MISSING', `Le ${left === 1 ? 'falta 1 largo' : `faltan ${left} largos`}.`);
  }
  return OK;
}

/**
 * ¿Se puede largar? Bloquea sin nadadores asignados; avisa (sin bloquear) si hay
 * presentes sin carril.
 *
 * @param {{ status: import('./waveClock.js').ClockStatus, assignedCount: number, presentUnassignedCount: number }} input
 * @returns {Check & { warnings: string[] }}
 */
export function canStartWave({ status, assignedCount, presentUnassignedCount }) {
  if (status !== 'idle') return { ...fail('WAVE_NOT_IDLE', 'La largada ya se dio.'), warnings: [] };
  if (assignedCount < 1) {
    return {
      ...fail('NO_SWIMMERS', 'No hay nadadores asignados a ningún carril.'),
      warnings: [],
    };
  }
  const warnings =
    presentUnassignedCount > 0
      ? [
          presentUnassignedCount === 1
            ? 'Hay 1 nadador presente sin carril.'
            : `Hay ${presentUnassignedCount} nadadores presentes sin carril.`,
        ]
      : [];
  return { ok: true, warnings };
}

const CLOSED = new Set(['dns', 'dnf', 'dsq']);

/**
 * La largada terminó cuando todos sus nadadores asignados salieron del agua o tienen
 * DNS, DNF o DSQ.
 *
 * @param {{ exited: boolean, status: import('../data/db.js').RegistrationStatus }[]} swimmers
 * @returns {boolean}
 */
export function isWaveFinished(swimmers) {
  return swimmers.length > 0 && swimmers.every((s) => s.exited || CLOSED.has(s.status));
}
