import { describe, expect, it } from 'vitest';
import { canAddLap, canExit, canStartWave, isWaveFinished, lengthsRequired } from './validation.js';

const swimmer = (lapsDone, exited = false) => ({ lapsDone, lengthsRequired: 6, exited });

describe('lengthsRequired', () => {
  it('300 m en piscina de 50 m son 6 largos', () => {
    expect(lengthsRequired(300, 50)).toEqual({ ok: true, lengths: 6 });
    expect(lengthsRequired(750, 50)).toEqual({ ok: true, lengths: 15 });
  });

  it('rechaza una distancia que no es múltiplo', () => {
    expect(lengthsRequired(310, 50)).toMatchObject({ ok: false, code: 'DISTANCE_NOT_MULTIPLE' });
  });

  it('rechaza valores vacíos o en cero', () => {
    expect(lengthsRequired(300, 0).code).toBe('DISTANCE_INVALID');
    expect(lengthsRequired(undefined, 50).code).toBe('DISTANCE_INVALID');
  });
});

describe('canAddLap', () => {
  it('oleada sin largar: no se puede sumar', () => {
    expect(canAddLap('idle', swimmer(0))).toMatchObject({ ok: false, code: 'WAVE_NOT_STARTED' });
    expect(canAddLap('countdown', swimmer(0)).code).toBe('WAVE_NOT_STARTED');
  });

  it('oleada detenida: bloqueado con mensaje claro', () => {
    expect(canAddLap('stopped', swimmer(2))).toMatchObject({ ok: false, code: 'WAVE_STOPPED' });
  });

  it('no deja pasar del total', () => {
    expect(canAddLap('running', swimmer(5)).ok).toBe(true);
    expect(canAddLap('running', swimmer(6)).code).toBe('ALL_LAPS_DONE');
  });

  it('no suma a quien ya salió', () => {
    expect(canAddLap('running', swimmer(6, true)).code).toBe('ALREADY_OUT');
  });
});

describe('canExit', () => {
  it('pide completar los largos', () => {
    expect(canExit('running', swimmer(5))).toMatchObject({
      ok: false,
      code: 'LAPS_MISSING',
      message: 'Le falta 1 largo.',
    });
    expect(canExit('running', swimmer(2)).message).toBe('Le faltan 4 largos.');
  });

  it('permite la salida con todos los largos y solo una vez', () => {
    expect(canExit('running', swimmer(6)).ok).toBe(true);
    expect(canExit('running', swimmer(6, true)).code).toBe('ALREADY_OUT');
  });

  it('bloqueado si la oleada no corre', () => {
    expect(canExit('stopped', swimmer(6)).code).toBe('WAVE_STOPPED');
    expect(canExit('idle', swimmer(6)).code).toBe('WAVE_NOT_STARTED');
  });
});

describe('canStartWave', () => {
  it('no larga sin nadadores asignados', () => {
    const res = canStartWave({ status: 'idle', assignedCount: 0, presentUnassignedCount: 3 });
    expect(res).toMatchObject({ ok: false, code: 'NO_SWIMMERS' });
  });

  it('avisa, sin bloquear, si hay presentes sin carril', () => {
    const res = canStartWave({ status: 'idle', assignedCount: 10, presentUnassignedCount: 2 });
    expect(res).toEqual({ ok: true, warnings: ['Hay 2 nadadores presentes sin carril.'] });
  });

  it('no larga dos veces', () => {
    expect(
      canStartWave({ status: 'running', assignedCount: 5, presentUnassignedCount: 0 }).code,
    ).toBe('WAVE_NOT_IDLE');
  });
});

describe('isWaveFinished', () => {
  it('termina cuando todos salieron o tienen DNS/DNF/DSQ', () => {
    expect(
      isWaveFinished([
        { exited: true, status: 'out' },
        { exited: false, status: 'dnf' },
        { exited: false, status: 'dns' },
      ]),
    ).toBe(true);
  });

  it('sigue mientras alguien está en el agua', () => {
    expect(
      isWaveFinished([
        { exited: true, status: 'out' },
        { exited: false, status: 'swimming' },
      ]),
    ).toBe(false);
  });

  it('una oleada sin nadadores no está terminada', () => {
    expect(isWaveFinished([])).toBe(false);
  });
});
