import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { localDate } from '../../domain/dates.js';
import { checkDistance } from '../../domain/validation.js';
import { ageInYear } from '../../domain/categories.js';
import { clearAllData, loadSeed } from './devData.js';
import { listEventsForUser } from './events.js';
import { findUserByEmail } from './users.js';

beforeEach(() => clearAllData());

const eventByName = async (name) => db.events.filter((e) => e.name === name).first();
const racesOf = (eventId) => db.races.where('eventId').equals(eventId).toArray();

describe('loadSeed', () => {
  it('crea 2 eventos, 3 distancias, 10 categorías, una largada por distancia, 37 participantes y 6 usuarios', async () => {
    await loadSeed();
    expect(await db.events.count()).toBe(2);
    expect(await db.races.count()).toBe(3);
    expect(await db.categories.count()).toBe(10);
    expect(await db.waves.count()).toBe(3);
    for (const race of await db.races.toArray()) {
      expect(await db.waves.where('raceId').equals(race.id).count()).toBe(1);
    }
    expect(await db.participants.count()).toBe(37);
    expect(await db.registrations.count()).toBe(37);
    expect(await db.users.count()).toBe(6);
  });

  it('asigna al juez principal y a los 4 jueces a cada evento', async () => {
    await loadSeed();
    for (const event of await db.events.toArray()) {
      const staff = await db.eventStaff.where('eventId').equals(event.id).toArray();
      expect(staff.map((s) => s.role).sort()).toEqual([
        'head_judge',
        'judge',
        'judge',
        'judge',
        'judge',
      ]);
    }
    const ana = await findUserByEmail('ana@tricontrol.test');
    const mine = await listEventsForUser(ana.id);
    expect(mine).toHaveLength(2);
    expect(mine.every((x) => x.role === 'head_judge')).toBe(true);
  });

  it('el admin no queda como juez de ningún evento', async () => {
    await loadSeed();
    const admin = await findUserByEmail('ADMIN@tricontrol.test');
    expect(admin.globalRole).toBe('admin');
    expect(await listEventsForUser(admin.id)).toEqual([]);
  });

  it('evento 1: una sola distancia Sprint de 15 largos con todos los nadadores en una sola largada a las 07:00', async () => {
    await loadSeed();
    const event = await eventByName('Triatlón Departamental');
    const races = await racesOf(event.id);
    expect(races).toHaveLength(1);
    const [sprint] = races;
    expect(sprint).toMatchObject({
      modality: 'sprint',
      swimDistance: 750,
      bikeDistance: 20_000,
      runDistance: 5_000,
      poolLength: 50,
      lanes: 6,
      maxPerLane: 5,
    });
    expect(checkDistance(sprint.swimDistance, sprint.poolLength)).toEqual({
      ok: true,
      lengths: 15,
    });

    const waves = await db.waves.where('eventId').equals(event.id).toArray();
    expect(waves).toHaveLength(1);
    const [start] = waves;
    expect(start).toMatchObject({ raceId: sprint.id, countdownSeconds: 5, attempt: 1 });
    expect(start).not.toHaveProperty('defaultCapColor');
    expect([
      new Date(start.scheduledStartAt).getHours(),
      new Date(start.scheduledStartAt).getMinutes(),
    ]).toEqual([7, 0]);
    expect(localDate(start.scheduledStartAt)).toBe(event.date);
    expect(await db.registrations.where('waveId').equals(start.id).count()).toBe(25);
  });

  it('evento 1: cada nadador queda en la categoría de su género y edad', async () => {
    await loadSeed();
    const event = await eventByName('Triatlón Departamental');
    const year = Number(event.date.slice(0, 4));
    const regs = await db.registrations.where('eventId').equals(event.id).toArray();
    expect(regs).toHaveLength(25);
    for (const r of regs) {
      const [p, c] = await Promise.all([
        db.participants.get(r.participantId),
        db.categories.get(r.categoryId),
      ]);
      const age = ageInYear(p.birthYear, year);
      expect(c.raceId).toBe(r.raceId);
      expect(c.gender).toBe(p.gender);
      expect(age).toBeGreaterThanOrEqual(c.ageMin);
      if (c.ageMax != null) expect(age).toBeLessThanOrEqual(c.ageMax);
    }
  });

  it('evento 2: Olímpico (30 largos en 50 m) y Súper Sprint (14 largos en 25 m)', async () => {
    await loadSeed();
    const event = await eventByName('Copa Valle');
    const races = await racesOf(event.id);
    const byModality = Object.fromEntries(races.map((r) => [r.modality, r]));
    expect(Object.keys(byModality).sort()).toEqual(['olympic', 'super_sprint']);
    expect(checkDistance(byModality.olympic.swimDistance, byModality.olympic.poolLength)).toEqual({
      ok: true,
      lengths: 30,
    });
    const ss = byModality.super_sprint;
    expect(ss).toMatchObject({ swimDistance: 350, poolLength: 25 });
    expect(checkDistance(ss.swimDistance, ss.poolLength)).toEqual({ ok: true, lengths: 14 });
  });

  it('largada, categoría e inscripción siempre son de la misma distancia', async () => {
    await loadSeed();
    for (const r of await db.registrations.toArray()) {
      const [w, c] = await Promise.all([db.waves.get(r.waveId), db.categories.get(r.categoryId)]);
      expect(w.raceId).toBe(r.raceId);
      expect(c.raceId).toBe(r.raceId);
    }
  });

  it('nadie tiene gorro todavía: lo elige el juez en Mi carril', async () => {
    await loadSeed();
    const regs = await db.registrations.toArray();
    expect(regs.every((r) => r.capColor === undefined)).toBe(true);
  });

  it('cargar dos veces no duplica nada', async () => {
    await loadSeed();
    await loadSeed();
    expect(await db.participants.count()).toBe(37);
    expect(await db.eventStaff.count()).toBe(10);
  });
});

describe('clearAllData', () => {
  it('deja la base vacía', async () => {
    await loadSeed();
    await clearAllData();
    expect(await db.users.count()).toBe(0);
    expect(await db.races.count()).toBe(0);
    expect(await db.registrations.count()).toBe(0);
    expect(await db.meta.count()).toBe(0);
  });
});
