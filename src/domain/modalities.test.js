import { describe, expect, it } from 'vitest';
import { applyModality, defaultDistances, getModality, MODALITIES } from './modalities.js';

describe('MODALITIES', () => {
  it('tiene las 7 modalidades más Personalizada', () => {
    expect(MODALITIES.map((m) => m.id)).toEqual([
      'super_sprint',
      'sprint',
      'paratriathlon',
      'olympic',
      'half_ironman',
      'ironman',
      'ultraman',
      'custom',
    ]);
  });

  it.each([
    ['super_sprint', 350, 10_000, 2_500],
    ['sprint', 750, 20_000, 5_000],
    ['paratriathlon', 750, 20_000, 5_000],
    ['olympic', 1_500, 40_000, 10_000],
    ['half_ironman', 1_900, 90_000, 21_100],
    ['ironman', 3_800, 180_000, 42_200],
    ['ultraman', 10_000, 415_000, 85_000],
  ])('%s: %i m / %i m / %i m', (id, swim, bike, run) => {
    expect(defaultDistances(id)).toEqual({
      swimDistance: swim,
      bikeDistance: bike,
      runDistance: run,
    });
  });

  it('Personalizada no trae distancias', () => {
    expect(defaultDistances('custom')).toEqual({
      swimDistance: null,
      bikeDistance: null,
      runDistance: null,
    });
    expect(getModality('custom').label).toBe('Personalizada');
  });
});

describe('applyModality', () => {
  it('elegir una modalidad rellena las distancias', () => {
    const form = { swimDistance: 400, bikeDistance: 12_000, runDistance: 3_000 };
    expect(applyModality(form, 'olympic')).toEqual({
      swimDistance: 1_500,
      bikeDistance: 40_000,
      runDistance: 10_000,
    });
  });

  it('pasar a Personalizada conserva lo que ya estaba escrito', () => {
    const form = { swimDistance: 400, bikeDistance: 12_000, runDistance: 3_000 };
    expect(applyModality(form, 'custom')).toEqual(form);
  });

  it('una modalidad desconocida se trata como Personalizada', () => {
    expect(defaultDistances('aquatlon')).toEqual(defaultDistances('custom'));
  });
});
