/**
 * Registros de tiempo (SPEC §4 y §5). Son la fuente de verdad: los tiempos se calculan a
 * partir de ellos y nunca se guardan.
 *
 * @typedef {import('../data/db.js').TimingEvent} TimingEvent
 * @typedef {TimingEvent & { originalCapturedAt: number }} ActiveEvent
 */

export const TIMING = Object.freeze({
  COUNTDOWN_STARTED: 'WAVE_COUNTDOWN_STARTED',
  COUNTDOWN_CANCELLED: 'WAVE_COUNTDOWN_CANCELLED',
  STARTED: 'WAVE_STARTED',
  STOPPED: 'WAVE_STOPPED',
  RESUMED: 'WAVE_RESUMED',
  RESTARTED: 'WAVE_RESTARTED',
  LAP: 'LAP',
  SWIM_EXIT: 'SWIM_EXIT',
  STATUS_CHANGED: 'STATUS_CHANGED',
  CORRECTION: 'CORRECTION',
});

const byCapturedAt = (a, b) => a.capturedAt - b.capturedAt;

/**
 * Intento actual de la largada: 1 si nunca se reinició; si no, el último reiniciado + 1.
 * `WAVE_RESTARTED` lleva en `meta.attempt` el intento que se reinicia.
 *
 * @param {TimingEvent[]} events Registros de la largada.
 * @returns {number}
 */
export function currentAttempt(events) {
  let attempt = 1;
  for (const e of events) {
    if (e.type === TIMING.RESTARTED && !e.voided) {
      attempt = Math.max(attempt, (e.meta?.attempt ?? 0) + 1);
    }
  }
  return attempt;
}

/**
 * Hora vigente de cada registro corregido: la de la última corrección válida.
 * Si se anula esa corrección, vale la anterior válida o, si no queda ninguna, la original.
 *
 * @param {TimingEvent[]} events
 * @returns {Map<string, number>} id del registro → hora corregida.
 */
export function correctedTimes(events) {
  const corrections = events
    .filter((e) => e.type === TIMING.CORRECTION && !e.voided && e.meta?.targetId)
    .sort(byCapturedAt);
  const result = new Map();
  for (const c of corrections) result.set(c.meta.targetId, c.meta.newCapturedAt);
  return result;
}

/**
 * Registros que cuentan: sin anular, del intento indicado, con las correcciones aplicadas
 * y ordenados por hora. Las correcciones mismas no se devuelven.
 *
 * @param {TimingEvent[]} events Registros de la largada.
 * @param {number} [attempt] Por defecto, el intento actual.
 * @returns {ActiveEvent[]}
 */
export function activeEvents(events, attempt = currentAttempt(events)) {
  const fixes = correctedTimes(events);
  return events
    .filter((e) => !e.voided && e.attempt === attempt && e.type !== TIMING.CORRECTION)
    .map((e) => ({
      ...e,
      originalCapturedAt: e.capturedAt,
      capturedAt: fixes.has(e.id) ? fixes.get(e.id) : e.capturedAt,
    }))
    .sort(byCapturedAt);
}
