import { TIMING } from '../timingEvents.js';

/**
 * Ayudantes para los tests de `domain/`. Todo usa una hora fija: la largada programada
 * del 5 de diciembre de 2026 a las 07:00 en Bolivia (UTC−4).
 */
export const T0 = Date.UTC(2026, 11, 5, 11, 0, 0);

/** Hora `sec` segundos después de T0 (acepta décimas y centésimas). */
export const at = (sec) => T0 + Math.round(sec * 1000);

/**
 * Crea un armador de registros con IDs predecibles (e1, e2…).
 * @param {{ attempt?: number }} [defaults]
 */
export function timeline(defaults = {}) {
  let seq = 0;
  const make = (type, sec, extra = {}) => {
    seq += 1;
    const capturedAt = at(sec);
    return {
      id: `e${seq}`,
      eventId: 'ev1',
      raceId: 'r1',
      attempt: defaults.attempt ?? 1,
      type,
      capturedAt,
      judgeId: 'j1',
      deviceId: 'd1',
      voided: false,
      createdAt: capturedAt,
      updatedAt: capturedAt,
      ...extra,
    };
  };
  return {
    countdown: (sec, seconds = 5, x) =>
      make(TIMING.COUNTDOWN_STARTED, sec, { meta: { seconds }, ...x }),
    cancelCountdown: (sec, x) => make(TIMING.COUNTDOWN_CANCELLED, sec, x),
    start: (sec = 0, x) => make(TIMING.STARTED, sec, x),
    stop: (sec, x) => make(TIMING.STOPPED, sec, x),
    resume: (sec, x) => make(TIMING.RESUMED, sec, x),
    restart: (sec, attempt, x) => make(TIMING.RESTARTED, sec, { meta: { attempt }, ...x }),
    lap: (registrationId, sec, x) => make(TIMING.LAP, sec, { registrationId, ...x }),
    exit: (registrationId, sec, x) => make(TIMING.SWIM_EXIT, sec, { registrationId, ...x }),
    correction: (target, newSec, sec, x) =>
      make(TIMING.CORRECTION, sec, {
        meta: {
          targetId: target.id,
          previousCapturedAt: target.capturedAt,
          newCapturedAt: at(newSec),
        },
        ...x,
      }),
  };
}

/** Copia anulada de un registro (como lo dejaría "Deshacer"). */
export const voided = (e, sec = 999) => ({
  ...e,
  voided: true,
  voidedBy: 'j1',
  voidedAt: at(sec),
  voidReason: 'Deshacer',
});
