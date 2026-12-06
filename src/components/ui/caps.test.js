import { describe, expect, it } from 'vitest';
import { capHex, capLabel, hasCap } from './caps.js';

describe('caps', () => {
  it('sin color: no hay gorro y se lee "Sin gorro"', () => {
    for (const v of [undefined, null, '']) {
      expect(hasCap(v)).toBe(false);
      expect(capHex(v)).toBeNull();
      expect(capLabel(v)).toBe('Sin gorro');
    }
  });

  it('con color de la paleta o libre', () => {
    expect(capHex('Amarillo')).toBe('#FACC15');
    expect(capLabel('Amarillo')).toBe('Amarillo');
    expect(capHex('#123456')).toBe('#123456');
    expect(capLabel('#123456')).toBe('personalizado');
  });
});
