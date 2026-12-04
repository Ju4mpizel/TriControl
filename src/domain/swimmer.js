import { netElapsed } from './waveClock.js';
import { TIMING } from './timingEvents.js';

/**
 * Parciales y tiempo de un nadador (SPEC §5).
 *
 * @typedef {{
 *   number: number,
 *   eventId: string,
 *   capturedAt: number,
 *   splitMs: number,
 *   cumulativeMs: number,
 *   fastest: boolean,
 *   doubleTouch: boolean,
 * }} Lap
 *
 * @typedef {{
 *   laps: Lap[],
 *   lapsDone: number,
 *   lengthsRequired: number,
 *   isLastLength: boolean,
 *   readyToExit: boolean,
 *   exited: boolean,
 *   exitEventId: string | null,
 *   swimMs: number | null,
 *   pacePer100Ms: number | null,
 * }} SwimmerResult
 */

/**
 * Calcula largos, parciales, tiempo de natación y ritmo de un nadador.
 *
 * - Los largos se numeran por orden de toque válido: si se deshace el 3, el siguiente es el 3.
 * - Los toques después de la salida no cuentan, y tampoco los que pasan del total.
 * - Las pausas que caen dentro de un largo se descuentan de su parcial.
 *
 * @param {import('./timingEvents.js').ActiveEvent[]} active Salida de `activeEvents`.
 * @param {string} registrationId
 * @param {{
 *   timeline: import('./waveClock.js').WaveTimeline,
 *   lengthsRequired: number,
 *   swimDistance: number,
 *   minLengthSeconds: number,
 * }} options
 * @returns {SwimmerResult}
 */
export function swimmerResult(active, registrationId, options) {
  const { timeline, lengthsRequired, swimDistance, minLengthSeconds } = options;
  const start = timeline.startedAt;
  const mine = active.filter((e) => e.registrationId === registrationId);
  const exit = start == null ? undefined : mine.find((e) => e.type === TIMING.SWIM_EXIT);

  const touches =
    start == null
      ? []
      : mine
          .filter((e) => e.type === TIMING.LAP && e.capturedAt >= start)
          .filter((e) => !exit || e.capturedAt <= exit.capturedAt)
          .slice(0, lengthsRequired);

  let prev = start;
  const laps = touches.map((e, i) => {
    const splitMs = netElapsed(timeline, prev, e.capturedAt);
    prev = e.capturedAt;
    return {
      number: i + 1,
      eventId: e.id,
      capturedAt: e.capturedAt,
      splitMs,
      cumulativeMs: netElapsed(timeline, start, e.capturedAt),
      fastest: false,
      doubleTouch: splitMs < minLengthSeconds * 1000,
    };
  });

  if (laps.length) {
    const best = laps.reduce((a, b) => (b.splitMs < a.splitMs ? b : a));
    best.fastest = true;
  }

  const swimMs = exit ? netElapsed(timeline, start, exit.capturedAt) : null;
  const lapsDone = laps.length;
  return {
    laps,
    lapsDone,
    lengthsRequired,
    isLastLength: !exit && lengthsRequired > 0 && lapsDone === lengthsRequired - 1,
    readyToExit: !exit && lapsDone >= lengthsRequired,
    exited: Boolean(exit),
    exitEventId: exit?.id ?? null,
    swimMs,
    pacePer100Ms: swimMs != null && swimDistance > 0 ? (swimMs * 100) / swimDistance : null,
  };
}
