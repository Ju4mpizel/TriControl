import { activeEvents, currentAttempt, TIMING } from './timingEvents.js';

/**
 * Reloj de la largada (SPEC §5). Los tramos entre `WAVE_STOPPED` y `WAVE_RESUMED` no cuentan.
 *
 * @typedef {'idle' | 'countdown' | 'running' | 'stopped'} ClockStatus
 * @typedef {{ from: number, to: number | null }} Pause `to: null` si sigue detenida.
 * @typedef {{
 *   status: ClockStatus,
 *   countdown: { startedAt: number, seconds: number } | null,
 *   startedAt: number | null,
 *   pauses: Pause[],
 * }} WaveTimeline
 */

/**
 * Recorre los registros válidos del intento y arma la línea de tiempo de la largada.
 * Ignora transiciones imposibles (por ejemplo, reanudar sin haber detenido).
 *
 * @param {import('./timingEvents.js').ActiveEvent[]} active Salida de `activeEvents`.
 * @returns {WaveTimeline}
 */
export function buildTimeline(active) {
  /** @type {WaveTimeline} */
  const tl = { status: 'idle', countdown: null, startedAt: null, pauses: [] };
  for (const e of active) {
    switch (e.type) {
      case TIMING.COUNTDOWN_STARTED:
        if (tl.status === 'idle') {
          tl.status = 'countdown';
          tl.countdown = { startedAt: e.capturedAt, seconds: e.meta?.seconds ?? 0 };
        }
        break;
      case TIMING.COUNTDOWN_CANCELLED:
        if (tl.status === 'countdown') {
          tl.status = 'idle';
          tl.countdown = null;
        }
        break;
      case TIMING.STARTED:
        if (tl.status === 'idle' || tl.status === 'countdown') {
          tl.status = 'running';
          tl.startedAt = e.capturedAt;
          tl.countdown = null;
        }
        break;
      case TIMING.STOPPED:
        if (tl.status === 'running') {
          tl.status = 'stopped';
          tl.pauses.push({ from: e.capturedAt, to: null });
        }
        break;
      case TIMING.RESUMED:
        if (tl.status === 'stopped') {
          tl.status = 'running';
          tl.pauses[tl.pauses.length - 1].to = e.capturedAt;
        }
        break;
      default:
        break;
    }
  }
  return tl;
}

/**
 * Milisegundos detenidos dentro de [from, to].
 * @param {Pause[]} pauses
 * @param {number} from
 * @param {number} to
 */
export function pausedBetween(pauses, from, to) {
  let total = 0;
  for (const p of pauses) {
    const start = Math.max(p.from, from);
    const end = Math.min(p.to ?? Infinity, to);
    if (end > start) total += end - start;
  }
  return total;
}

/**
 * Tiempo neto entre dos horas, sin contar las pausas. Nunca negativo.
 * @param {WaveTimeline} tl
 * @param {number} from
 * @param {number} to
 */
export function netElapsed(tl, from, to) {
  return Math.max(0, to - from - pausedBetween(tl.pauses, from, to));
}

/**
 * Tiempo de la largada a la hora `at`. 0 si no largó; congelado si está detenida.
 * @param {WaveTimeline} tl
 * @param {number} at
 */
export function waveElapsed(tl, at) {
  return tl.startedAt == null ? 0 : netElapsed(tl, tl.startedAt, at);
}

/**
 * Segundos que faltan de la cuenta regresiva (redondeo hacia arriba, mínimo 0).
 * `null` si no hay cuenta regresiva en curso.
 * @param {WaveTimeline} tl
 * @param {number} at
 */
export function countdownRemaining(tl, at) {
  if (tl.status !== 'countdown' || !tl.countdown) return null;
  const left = tl.countdown.startedAt + tl.countdown.seconds * 1000 - at;
  return Math.max(0, Math.ceil(left / 1000));
}

/**
 * Todo lo que la pantalla necesita del reloj, a partir de los registros crudos de la largada.
 *
 * @param {import('./timingEvents.js').TimingEvent[]} events Registros de la largada.
 * @param {number} at Hora actual (de `lib/clock.js`).
 */
export function getWaveClock(events, at) {
  const attempt = currentAttempt(events);
  const active = activeEvents(events, attempt);
  const timeline = buildTimeline(active);
  return {
    attempt,
    active,
    timeline,
    status: timeline.status,
    elapsedMs: waveElapsed(timeline, at),
    countdownSeconds: countdownRemaining(timeline, at),
  };
}
