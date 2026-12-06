import { describe, expect, it } from 'vitest';
import { getWaveClock, pausedBetween } from './waveClock.js';
import { at, timeline, voided } from './testing/fixtures.js';

describe('natación sin largar', () => {
  it('está en idle con el reloj en 0', () => {
    const clock = getWaveClock([], at(30));
    expect(clock).toMatchObject({
      status: 'idle',
      elapsedMs: 0,
      countdownSeconds: null,
      attempt: 1,
    });
  });
});

describe('cuenta regresiva', () => {
  it('cuenta los segundos que faltan, redondeando hacia arriba', () => {
    const t = timeline();
    const events = [t.countdown(0, 5)];
    expect(getWaveClock(events, at(0)).countdownSeconds).toBe(5);
    expect(getWaveClock(events, at(0.2)).countdownSeconds).toBe(5);
    expect(getWaveClock(events, at(1)).countdownSeconds).toBe(4);
    expect(getWaveClock(events, at(4.9)).countdownSeconds).toBe(1);
  });

  it('nunca muestra negativos si el WAVE_STARTED tarda', () => {
    const t = timeline();
    const clock = getWaveClock([t.countdown(0, 5)], at(7));
    expect(clock).toMatchObject({ status: 'countdown', countdownSeconds: 0, elapsedMs: 0 });
  });

  it('al cancelarla vuelve a idle', () => {
    const t = timeline();
    const clock = getWaveClock([t.countdown(0, 5), t.cancelCountdown(2)], at(3));
    expect(clock).toMatchObject({ status: 'idle', countdownSeconds: null });
  });
});

describe('largada en curso', () => {
  it('cuenta desde WAVE_STARTED', () => {
    const t = timeline();
    const clock = getWaveClock([t.countdown(-5, 5), t.start(0)], at(83.47));
    expect(clock).toMatchObject({ status: 'running', elapsedMs: 83_470 });
  });
});

describe('pausas', () => {
  it('detenida: el reloj queda congelado en la hora de la detención', () => {
    const t = timeline();
    const events = [t.start(0), t.stop(60)];
    expect(getWaveClock(events, at(90))).toMatchObject({ status: 'stopped', elapsedMs: 60_000 });
    expect(getWaveClock(events, at(500)).elapsedMs).toBe(60_000);
  });

  it('al reanudar, el tiempo detenido no cuenta', () => {
    const t = timeline();
    const events = [t.start(0), t.stop(60), t.resume(90)];
    expect(getWaveClock(events, at(100))).toMatchObject({ status: 'running', elapsedMs: 70_000 });
  });

  it('varias pausas se descuentan todas', () => {
    const t = timeline();
    const events = [t.start(0), t.stop(10), t.resume(20), t.stop(50), t.resume(55)];
    expect(getWaveClock(events, at(100)).elapsedMs).toBe(85_000);
  });

  it('pausedBetween solo suma la parte de la pausa dentro del tramo', () => {
    const pauses = [
      { from: at(10), to: at(30) },
      { from: at(50), to: null },
    ];
    expect(pausedBetween(pauses, at(20), at(40))).toBe(10_000);
    expect(pausedBetween(pauses, at(0), at(60))).toBe(30_000);
  });
});

describe('reinicio', () => {
  it('vuelve a idle en el intento 2 con el reloj en 0', () => {
    const t = timeline();
    const events = [t.start(0), t.lap('r1', 40), t.stop(45), t.restart(50, 1)];
    expect(getWaveClock(events, at(60))).toMatchObject({
      attempt: 2,
      status: 'idle',
      elapsedMs: 0,
      active: [],
    });
  });

  it('la nueva largada cuenta desde su propio WAVE_STARTED', () => {
    const t = timeline();
    const t2 = timeline({ attempt: 2 });
    const events = [t.start(0), t.stop(5), t.restart(10, 1), t2.countdown(20, 5), t2.start(25)];
    expect(getWaveClock(events, at(35))).toMatchObject({
      attempt: 2,
      status: 'running',
      elapsedMs: 10_000,
    });
  });

  it('las pausas del intento anterior no afectan al nuevo', () => {
    const t = timeline();
    const t2 = timeline({ attempt: 2 });
    const events = [t.start(0), t.stop(5), t.restart(10, 1), t2.start(20)];
    expect(getWaveClock(events, at(30)).elapsedMs).toBe(10_000);
  });
});

describe('correcciones en el reloj', () => {
  it('corregir la hora de largada mueve el reloj', () => {
    const t = timeline();
    const start = t.start(0);
    const events = [start, t.correction(start, -2, 30)];
    expect(getWaveClock(events, at(10)).elapsedMs).toBe(12_000);
  });

  it('un WAVE_STARTED anulado deja la natación sin largar', () => {
    const t = timeline();
    expect(getWaveClock([voided(t.start(0))], at(10)).status).toBe('idle');
  });
});
