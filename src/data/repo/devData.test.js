import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { localDate } from '../seed.js';
import { clearAllData, loadSeed } from './devData.js';
import { listEventsForUser } from './events.js';
import { findUserByEmail } from './users.js';

beforeEach(() => clearAllData());

describe('loadSeed', () => {
  it('crea 1 evento, 2 categorías, 2 oleadas, 25 participantes y 6 usuarios', async () => {
    await loadSeed();
    expect(await db.events.count()).toBe(1);
    expect(await db.categories.count()).toBe(2);
    expect(await db.waves.count()).toBe(2);
    expect(await db.participants.count()).toBe(25);
    expect(await db.registrations.count()).toBe(25);
    expect(await db.users.count()).toBe(6);
  });

  it('asigna al juez principal y a los 4 jueces al evento', async () => {
    await loadSeed();
    const [event] = await db.events.toArray();
    const staff = await db.eventStaff.where('eventId').equals(event.id).toArray();
    const roles = staff.map((s) => s.role).sort();
    expect(roles).toEqual(['head_judge', 'judge', 'judge', 'judge', 'judge']);

    const ana = await findUserByEmail('ana@tricontrol.test');
    expect(await listEventsForUser(ana.id)).toEqual([
      expect.objectContaining({ role: 'head_judge', event: expect.objectContaining(event) }),
    ]);
  });

  it('el admin no queda como juez del evento', async () => {
    await loadSeed();
    const admin = await findUserByEmail('ADMIN@tricontrol.test');
    expect(admin.globalRole).toBe('admin');
    expect(await listEventsForUser(admin.id)).toEqual([]);
  });

  it('configura las categorías y oleadas del SPEC', async () => {
    await loadSeed();
    const cats = await db.categories.toArray();
    const byName = Object.fromEntries(cats.map((c) => [c.name, c]));
    expect(byName['Súper Sprint'].swimDistance / byName['Súper Sprint'].poolLength).toBe(6);
    expect(byName.Sprint.swimDistance / byName.Sprint.poolLength).toBe(15);
    for (const c of cats) expect(c).toMatchObject({ lanes: 6, maxPerLane: 5, swimType: 'pool' });

    const waves = await db.waves.orderBy('[eventId+order]').toArray();
    expect(waves.map((w) => w.defaultCapColor)).toEqual(['Amarillo', 'Naranja']);
    for (const w of waves) expect(w).toMatchObject({ countdownSeconds: 5, attempt: 1 });

    const hhmm = (ms) => {
      const d = new Date(ms);
      return [d.getHours(), d.getMinutes()];
    };
    expect(waves.map((w) => hhmm(w.scheduledStartAt))).toEqual([
      [7, 0],
      [7, 20],
    ]);
    const [event] = await db.events.toArray();
    for (const w of waves) expect(localDate(w.scheduledStartAt)).toBe(event.date);
  });

  it('cargar dos veces no duplica nada', async () => {
    await loadSeed();
    await loadSeed();
    expect(await db.participants.count()).toBe(25);
    expect(await db.eventStaff.count()).toBe(5);
  });
});

describe('clearAllData', () => {
  it('deja la base vacía', async () => {
    await loadSeed();
    await clearAllData();
    expect(await db.users.count()).toBe(0);
    expect(await db.registrations.count()).toBe(0);
    expect(await db.meta.count()).toBe(0);
  });
});
