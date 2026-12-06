import { describe, expect, it } from 'vitest';
import { dayGroup, formatClockTime, formatDayLabel, groupByDay, localDate } from './dates.js';

describe('localDate', () => {
  it('usa la fecha local, no la UTC', () => {
    expect(localDate(new Date(2026, 11, 5, 23, 30).getTime())).toBe('2026-12-05');
    expect(localDate(new Date(2026, 0, 3, 0, 5).getTime())).toBe('2026-01-03');
  });
});

describe('dayGroup', () => {
  it('separa hoy, próximos y anteriores', () => {
    expect(dayGroup('2026-12-05', '2026-12-05')).toBe('today');
    expect(dayGroup('2026-12-19', '2026-12-05')).toBe('upcoming');
    expect(dayGroup('2026-11-30', '2026-12-05')).toBe('past');
  });
});

describe('groupByDay', () => {
  const items = [
    { name: 'pasado lejano', date: '2026-10-01' },
    { name: 'futuro lejano', date: '2027-02-01' },
    { name: 'hoy', date: '2026-12-05' },
    { name: 'pasado cercano', date: '2026-12-01' },
    { name: 'futuro cercano', date: '2026-12-19' },
  ];

  it('ordena próximos del más cercano y anteriores del más reciente', () => {
    const groups = groupByDay(items, (x) => x.date, '2026-12-05');
    expect(groups.map((g) => g.label)).toEqual(['Hoy', 'Próximos', 'Anteriores']);
    expect(groups[1].items.map((x) => x.name)).toEqual(['futuro cercano', 'futuro lejano']);
    expect(groups[2].items.map((x) => x.name)).toEqual(['pasado cercano', 'pasado lejano']);
  });

  it('omite los grupos vacíos', () => {
    const groups = groupByDay([items[2]], (x) => x.date, '2026-12-05');
    expect(groups.map((g) => g.key)).toEqual(['today']);
    expect(groupByDay([], (x) => x.date, '2026-12-05')).toEqual([]);
  });
});

describe('formatDayLabel', () => {
  it('dice Hoy y Mañana', () => {
    expect(formatDayLabel('2026-12-05', '2026-12-05')).toBe('Hoy');
    expect(formatDayLabel('2026-12-06', '2026-12-05')).toBe('Mañana');
    expect(formatDayLabel('2027-01-01', '2026-12-31')).toBe('Mañana');
  });

  it('muestra día corto, número y mes; el año solo si es otro', () => {
    expect(formatDayLabel('2026-12-19', '2026-12-05')).toBe('Sáb 19 dic');
    expect(formatDayLabel('2026-11-30', '2026-12-05')).toBe('Lun 30 nov');
    expect(formatDayLabel('2025-12-20', '2026-12-05')).toBe('Sáb 20 dic 2025');
  });
});

describe('formatClockTime', () => {
  it('da la hora local en 24 h con ceros', () => {
    expect(formatClockTime(new Date(2026, 11, 5, 7, 0).getTime())).toBe('07:00');
    expect(formatClockTime(new Date(2026, 11, 5, 19, 5).getTime())).toBe('19:05');
  });
});
