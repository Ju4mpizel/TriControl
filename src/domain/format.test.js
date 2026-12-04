import { describe, expect, it } from 'vitest';
import { formatDuration, formatGap, formatPace, formatSplit } from './format.js';

describe('formatDuration', () => {
  it('muestra mm:ss por defecto', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65_000)).toBe('01:05');
  });

  it('agrega la décima con tenths', () => {
    expect(formatDuration(41_290, { tenths: true })).toBe('00:41.2');
  });

  it('trunca en vez de redondear', () => {
    expect(formatDuration(59_999, { tenths: true })).toBe('00:59.9');
    expect(formatDuration(59_999)).toBe('00:59');
  });

  it('no corta los minutos en 60', () => {
    expect(formatDuration(61 * 60_000)).toBe('61:00');
  });

  it('trata negativos y valores inválidos como 0', () => {
    expect(formatDuration(-500, { tenths: true })).toBe('00:00.0');
    expect(formatDuration(Number.NaN)).toBe('00:00');
  });
});

describe('formatSplit', () => {
  it('quita el cero de los minutos y trunca', () => {
    expect(formatSplit(41_290)).toBe('0:41.2');
    expect(formatSplit(112_390)).toBe('1:52.3');
  });

  it('deja los minutos de dos cifras', () => {
    expect(formatSplit(12 * 60_000 + 5_000)).toBe('12:05.0');
  });
});

describe('formatPace', () => {
  it('agrega la unidad', () => {
    expect(formatPace(84_123.33)).toBe('1:24.1 /100 m');
    expect(formatPace(null)).toBe('');
  });
});

describe('formatGap', () => {
  it('muestra la diferencia con el primero, truncada al segundo', () => {
    expect(formatGap(12_900)).toBe('+0:12');
    expect(formatGap(75_000)).toBe('+1:15');
  });

  it('vacío para el primero', () => {
    expect(formatGap(0)).toBe('');
    expect(formatGap(null)).toBe('');
  });
});
