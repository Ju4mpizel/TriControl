import { describe, expect, it } from 'vitest';
import { fromRow, toRow } from './rows.js';

describe('fromRow', () => {
  it('pasa a camelCase, horas a ms, dorsal a texto y omite los null', () => {
    const row = {
      id: 'r1',
      event_id: 'e1',
      bib: 7,
      cap_color: null,
      scheduled_start_at: '2026-12-08T11:00:00+00:00',
      lane_numbers: [2, 3, 4],
    };
    expect(fromRow(row)).toEqual({
      id: 'r1',
      eventId: 'e1',
      bib: '7',
      scheduledStartAt: Date.UTC(2026, 11, 8, 11, 0, 0),
      laneNumbers: [2, 3, 4],
    });
  });

  it('traduce las relaciones incluidas y deja meta tal cual', () => {
    const row = {
      id: 'x',
      participant: { first_name: 'Lucía', birth_year: 1995, user_id: null },
      races: [{ name: 'Sprint', scheduled_start_at: null }],
      registrations: [{ count: 25 }],
      meta: { target_id: 'a', newCapturedAt: 5 },
    };
    expect(fromRow(row)).toEqual({
      id: 'x',
      participant: { firstName: 'Lucía', birthYear: 1995 },
      races: [{ name: 'Sprint' }],
      registrations: [{ count: 25 }],
      meta: { target_id: 'a', newCapturedAt: 5 },
    });
  });

  it('el nombre del perfil llega como name', () => {
    expect(fromRow({ id: 'u', full_name: 'Ana Mendoza', global_role: 'developer' })).toEqual({
      id: 'u',
      name: 'Ana Mendoza',
      globalRole: 'developer',
    });
  });

  it('devuelve null o undefined sin tocarlos', () => {
    expect(fromRow(null)).toBeNull();
    expect(fromRow(undefined)).toBeUndefined();
  });
});

describe('toRow', () => {
  it('pasa a snake_case, ms a ISO, dorsal a número y omite undefined', () => {
    expect(
      toRow({
        raceId: 'r1',
        bib: '015',
        capColor: undefined,
        scheduledStartAt: Date.UTC(2026, 11, 8, 11, 0, 0),
        isTest: true,
        laneNumbers: [1, 2],
      }),
    ).toEqual({
      race_id: 'r1',
      bib: 15,
      scheduled_start_at: '2026-12-08T11:00:00.000Z',
      is_test: true,
      lane_numbers: [1, 2],
    });
  });

  it('ida y vuelta conserva el objeto', () => {
    const obj = { id: 'a', eventId: 'e', bib: '42', capturedAt: 1_765_000_000_000 };
    expect(fromRow(toRow(obj))).toEqual(obj);
  });
});
