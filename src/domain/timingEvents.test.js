import { describe, expect, it } from 'vitest';
import { activeEvents, correctedTimes, currentAttempt } from './timingEvents.js';
import { at, timeline, voided } from './testing/fixtures.js';

describe('currentAttempt', () => {
  it('es 1 si la largada nunca se reinició', () => {
    const t = timeline();
    expect(currentAttempt([t.start(0), t.lap('r1', 40)])).toBe(1);
  });

  it('reinicio: sube al intento siguiente al reiniciado', () => {
    const t = timeline();
    expect(currentAttempt([t.start(0), t.stop(5), t.restart(10, 1)])).toBe(2);
  });

  it('reinicio dos veces: llega al intento 3', () => {
    const t = timeline();
    expect(currentAttempt([t.restart(10, 1), t.restart(100, 2, { attempt: 2 })])).toBe(3);
  });
});

describe('activeEvents', () => {
  it('descarta los anulados y los de otros intentos', () => {
    const t = timeline();
    const t2 = timeline({ attempt: 2 });
    const old = t.lap('r1', 40);
    const undone = t2.lap('r1', 42);
    const ok = t2.lap('r1', 43);
    const events = [t.start(0), old, t.restart(50, 1), t2.start(60), voided(undone), ok];
    const ids = activeEvents(events).map((e) => e.id);
    expect(ids).toContain(ok.id);
    expect(ids).not.toContain(old.id);
    expect(ids).not.toContain(undone.id);
  });

  it('ordena por hora y no devuelve las correcciones', () => {
    const t = timeline();
    const late = t.lap('r1', 90);
    const early = t.lap('r1', 45);
    const fix = t.correction(late, 91, 200);
    const types = activeEvents([t.start(0), late, early, fix]);
    expect(types.map((e) => e.capturedAt)).toEqual([at(0), at(45), at(91)]);
    expect(types.some((e) => e.type === 'CORRECTION')).toBe(false);
  });
});

describe('correcciones', () => {
  it('corrección: reemplaza la hora y guarda la original', () => {
    const t = timeline();
    const lap = t.lap('r1', 40);
    const [, fixed] = activeEvents([t.start(0), lap, t.correction(lap, 41.5, 300)]);
    expect(fixed.capturedAt).toBe(at(41.5));
    expect(fixed.originalCapturedAt).toBe(at(40));
  });

  it('con dos correcciones vale la última', () => {
    const t = timeline();
    const lap = t.lap('r1', 40);
    const events = [lap, t.correction(lap, 41, 300), t.correction(lap, 42, 400)];
    expect(correctedTimes(events).get(lap.id)).toBe(at(42));
  });

  it('anular corrección: si era la única, vuelve la hora original', () => {
    const t = timeline();
    const lap = t.lap('r1', 40);
    const fix = t.correction(lap, 41, 300);
    const [, back] = activeEvents([t.start(0), lap, voided(fix)]);
    expect(back.capturedAt).toBe(at(40));
  });

  it('anular corrección: si había otra antes, vuelve a la anterior válida', () => {
    const t = timeline();
    const lap = t.lap('r1', 40);
    const first = t.correction(lap, 41, 300);
    const second = t.correction(lap, 42, 400);
    expect(correctedTimes([lap, first, voided(second)]).get(lap.id)).toBe(at(41));
  });
});
