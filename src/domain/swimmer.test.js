import { describe, expect, it } from 'vitest';
import { swimmerResult } from './swimmer.js';
import { rankCategory } from './ranking.js';
import { getWaveClock } from './waveClock.js';
import { at, timeline, voided } from './testing/fixtures.js';

const SUPER_SPRINT = { lengthsRequired: 6, swimDistance: 300, minLengthSeconds: 20 };

/** Resultado de r1 con los registros dados, mirados a la hora `nowSec`. */
function r1(events, opts = SUPER_SPRINT, nowSec = 1000) {
  const clock = getWaveClock(events, at(nowSec));
  return swimmerResult(clock.active, 'r1', { ...opts, timeline: clock.timeline });
}

const splits = (res) => res.laps.map((l) => l.splitMs);

describe('parciales', () => {
  it('cada largo se mide desde el anterior (o desde la largada)', () => {
    const t = timeline();
    const res = r1([t.start(0), t.lap('r1', 41.29), t.lap('r1', 85), t.lap('r1', 130.5)]);
    expect(splits(res)).toEqual([41_290, 43_710, 45_500]);
    expect(res.laps.map((l) => l.number)).toEqual([1, 2, 3]);
    expect(res.laps[2].cumulativeMs).toBe(130_500);
  });

  it('solo cuenta los toques de este nadador', () => {
    const t = timeline();
    const res = r1([t.start(0), t.lap('r2', 30), t.lap('r1', 40)]);
    expect(splits(res)).toEqual([40_000]);
  });

  it('oleada sin largar: sin largos ni tiempo', () => {
    const t = timeline();
    const res = r1([t.lap('r1', 40)]);
    expect(res).toMatchObject({ lapsDone: 0, laps: [], swimMs: null, exited: false });
  });
});

describe('pausas en los parciales', () => {
  it('pausa dentro de un largo: no cuenta en ese parcial ni en el total', () => {
    const t = timeline();
    // Largo 2 empieza en 40 s; detenida de 60 a 90 s; toca a los 110 s → 40 s netos.
    const events = [
      t.start(0),
      t.lap('r1', 40),
      t.stop(60),
      t.resume(90),
      t.lap('r1', 110),
      t.exit('r1', 115),
    ];
    const res = r1(events, { ...SUPER_SPRINT, lengthsRequired: 2 });
    expect(splits(res)).toEqual([40_000, 40_000]);
    expect(res.laps[1].cumulativeMs).toBe(80_000);
    expect(res.swimMs).toBe(85_000);
  });

  it('pausa entre largos solo afecta al largo que la contiene', () => {
    const t = timeline();
    const events = [
      t.start(0),
      t.lap('r1', 40),
      t.lap('r1', 80),
      t.stop(90),
      t.resume(100),
      t.lap('r1', 130),
    ];
    expect(splits(r1(events))).toEqual([40_000, 40_000, 40_000]);
  });
});

describe('deshacer', () => {
  it('si se deshace el largo 3, el siguiente toque es el 3', () => {
    const t = timeline();
    const l3 = t.lap('r1', 120);
    const events = [t.start(0), t.lap('r1', 40), t.lap('r1', 80), voided(l3), t.lap('r1', 121)];
    const res = r1(events);
    expect(res.lapsDone).toBe(3);
    expect(res.laps[2]).toMatchObject({ number: 3, splitMs: 41_000 });
  });

  it('deshacer la salida devuelve al nadador al agua', () => {
    const t = timeline();
    const exit = t.exit('r1', 300);
    const res = r1([t.start(0), voided(exit)]);
    expect(res).toMatchObject({ exited: false, swimMs: null });
  });
});

describe('corrección en los parciales', () => {
  it('corregir un largo cambia su parcial y el del siguiente', () => {
    const t = timeline();
    const l1 = t.lap('r1', 40);
    const events = [t.start(0), l1, t.lap('r1', 80), t.correction(l1, 42, 200)];
    expect(splits(r1(events))).toEqual([42_000, 38_000]);
  });

  it('anular la corrección vuelve a los parciales originales', () => {
    const t = timeline();
    const l1 = t.lap('r1', 40);
    const fix = t.correction(l1, 42, 200);
    expect(splits(r1([t.start(0), l1, t.lap('r1', 80), voided(fix)]))).toEqual([40_000, 40_000]);
  });
});

describe('progreso', () => {
  it('marca el último largo y luego la salida', () => {
    const t = timeline();
    const five = [1, 2, 3, 4, 5].map((n) => t.lap('r1', n * 40));
    expect(r1([t.start(0), ...five])).toMatchObject({ isLastLength: true, readyToExit: false });
    const six = [...five, t.lap('r1', 240)];
    expect(r1([t.start(0), ...six])).toMatchObject({
      lapsDone: 6,
      isLastLength: false,
      readyToExit: true,
    });
  });

  it('no cuenta largos por encima del total', () => {
    const t = timeline();
    const laps = [1, 2, 3, 4, 5, 6, 7].map((n) => t.lap('r1', n * 40));
    expect(r1([t.start(0), ...laps]).lapsDone).toBe(6);
  });

  it('los toques después de la salida no cuentan', () => {
    const t = timeline();
    const laps = [1, 2, 3, 4, 5, 6].map((n) => t.lap('r1', n * 40));
    const res = r1([t.start(0), ...laps.slice(0, 2), t.exit('r1', 90), ...laps.slice(2)]);
    expect(res).toMatchObject({ lapsDone: 2, exited: true, readyToExit: false });
  });
});

describe('tiempo de natación y ritmo', () => {
  it('tiempo desde la largada hasta la salida y ritmo por 100 m', () => {
    const t = timeline();
    const laps = [1, 2, 3, 4, 5, 6].map((n) => t.lap('r1', n * 41));
    const res = r1([t.start(0), ...laps, t.exit('r1', 252.37)]);
    expect(res.swimMs).toBe(252_370);
    expect(res.pacePer100Ms).toBeCloseTo(84_123.33, 1);
  });
});

describe('doble toque y largo más rápido', () => {
  it('avisa un largo más corto que el umbral', () => {
    const t = timeline();
    const res = r1([t.start(0), t.lap('r1', 40), t.lap('r1', 52)]);
    expect(res.laps.map((l) => l.doubleTouch)).toEqual([false, true]);
  });

  it('marca el largo más rápido sin contar los anulados', () => {
    const t = timeline();
    const fake = t.lap('r1', 50);
    const res = r1([t.start(0), t.lap('r1', 42), voided(fake), t.lap('r1', 81), t.lap('r1', 125)]);
    expect(res.laps.map((l) => l.fastest)).toEqual([false, true, false]);
    expect(res.laps.some((l) => l.doubleTouch)).toBe(false);
  });
});

describe('corrección de la salida', () => {
  it('cambia el tiempo de natación y el puesto en la categoría', () => {
    const t = timeline();
    const exitA = t.exit('a', 250);
    const events = [t.start(0), exitA, t.exit('b', 255)];
    const rankAt = (evs) => {
      const clock = getWaveClock(evs, at(1000));
      const opts = { ...SUPER_SPRINT, lengthsRequired: 0, timeline: clock.timeline };
      return rankCategory(
        ['a', 'b'].map((id) => ({
          registrationId: id,
          categoryId: 'ss',
          status: 'out',
          swimMs: swimmerResult(clock.active, id, opts).swimMs,
        })),
      ).map((r) => [r.registrationId, r.place, r.swimMs]);
    };

    expect(rankAt(events)).toEqual([
      ['a', 1, 250_000],
      ['b', 2, 255_000],
    ]);
    const fixed = [...events, t.correction(exitA, 258, 400)];
    expect(rankAt(fixed)).toEqual([
      ['b', 1, 255_000],
      ['a', 2, 258_000],
    ]);
    expect(rankAt([...events, voided(fixed[3])])).toEqual(rankAt(events));
  });
});
