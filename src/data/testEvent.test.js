import { describe, expect, it } from 'vitest';
import { buildTestEvent, toBundleRows } from './testEvent.js';
import { ageInYear } from '../domain/categories.js';
import { checkDistance } from '../domain/validation.js';
import { localDate } from '../domain/dates.js';

const AT = new Date(2026, 11, 8, 6, 30).getTime();

describe('buildTestEvent', () => {
  const bundle = buildTestEvent({ at: AT, userId: 'dev-1' });

  it('un evento de prueba de hoy con una sola distancia Sprint de 15 largos', () => {
    expect(bundle.event).toMatchObject({
      name: 'Triatlón Departamental',
      date: localDate(AT),
      isTest: true,
    });
    expect(bundle.races).toHaveLength(1);
    const [race] = bundle.races;
    expect(race).toMatchObject({
      eventId: bundle.event.id,
      modality: 'sprint',
      swimDistance: 750,
      swimType: 'pool',
      poolLength: 50,
      laneNumbers: [1, 2, 3, 4, 5, 6],
      maxPerLane: 5,
      countdownSeconds: 5,
    });
    expect(checkDistance(race.swimDistance, race.poolLength)).toEqual({ ok: true, lengths: 15 });
    const start = new Date(race.scheduledStartAt);
    expect([start.getHours(), start.getMinutes()]).toEqual([7, 0]);
  });

  it('25 nadadores con dorsal único, sin gorro y en la categoría de su género y edad', () => {
    const { registrations, participants, categories } = bundle;
    expect(registrations).toHaveLength(25);
    expect(new Set(registrations.map((r) => r.bib)).size).toBe(25);
    expect(registrations.every((r) => r.capColor === undefined)).toBe(true);
    for (const r of registrations) {
      const p = participants.find((x) => x.id === r.participantId);
      const c = categories.find((x) => x.id === r.categoryId);
      const age = ageInYear(p.birthYear, 2026);
      expect(c.gender).toBe(p.gender);
      expect(age).toBeGreaterThanOrEqual(c.ageMin);
      if (c.ageMax != null) expect(age).toBeLessThanOrEqual(c.ageMax);
    }
  });

  it('quien lo crea queda como juez principal', () => {
    expect(bundle.staff).toEqual([
      expect.objectContaining({ eventId: bundle.event.id, userId: 'dev-1', role: 'head_judge' }),
    ]);
  });

  it('cada vez crea ids nuevos', () => {
    const other = buildTestEvent({ at: AT, userId: 'dev-1' });
    expect(other.event.id).not.toBe(bundle.event.id);
  });
});

describe('toBundleRows', () => {
  it('lo pasa a filas de Supabase', () => {
    const rows = toBundleRows(buildTestEvent({ at: AT, userId: 'dev-1' }));
    expect(rows.event).toMatchObject({ is_test: true });
    expect(rows.races[0]).toMatchObject({ lane_numbers: [1, 2, 3, 4, 5, 6], pool_length: 50 });
    expect(typeof rows.races[0].scheduled_start_at).toBe('string');
    expect(typeof rows.registrations[0].bib).toBe('number');
    expect(rows.staff[0]).toMatchObject({ user_id: 'dev-1', role: 'head_judge' });
  });
});
