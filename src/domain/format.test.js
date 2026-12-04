import { describe, expect, it } from 'vitest';
import { formatDuration } from './format.js';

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
