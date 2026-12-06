import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { clearAllData, loadSeed } from './devData.js';
import { listHomeEvents } from './events.js';
import { assignToLane } from './lanes.js';
import { listTestAccounts } from './users.js';
import { listRaceOverview, newRaceStart } from './waves.js';
import { timeline } from '../../domain/testing/fixtures.js';

let byEmail;
let byEventName;

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
  byEmail = Object.fromEntries((await db.users.toArray()).map((u) => [u.email, u]));
  byEventName = Object.fromEntries((await db.events.toArray()).map((e) => [e.name, e]));
});

describe('listTestAccounts', () => {
  it('trae a cada usuario con su rol, empezando por administración', async () => {
    const accounts = await listTestAccounts();
    expect(accounts).toHaveLength(6);
    expect(accounts.map((a) => [a.user.name, a.role])).toEqual([
      ['Vania Soria', 'admin'],
      ['Ana Mendoza', 'head_judge'],
      ['Carla Ríos', 'judge'],
      ['Luis Choque', 'judge'],
      ['Marco Torrez', 'judge'],
      ['Paola Rivas', 'judge'],
    ]);
  });

  it('devuelve una lista vacía sin datos', async () => {
    await clearAllData();
    expect(await listTestAccounts()).toEqual([]);
  });
});

describe('listHomeEvents', () => {
  it('el admin ve todos los eventos aunque no sea juez', async () => {
    const rows = await listHomeEvents(byEmail['admin@tricontrol.test'].id);
    expect(rows.map((r) => r.event.name)).toEqual(['Triatlón Departamental', 'Copa Valle']);
    expect(rows.every((r) => r.canAdmin && r.role === null)).toBe(true);
  });

  it('un juez ve sus eventos con rol, primera largada, distancias e inscritos', async () => {
    const rows = await listHomeEvents(byEmail['ana@tricontrol.test'].id);
    expect(rows).toHaveLength(2);
    const [departamental, valle] = rows;
    expect(departamental).toMatchObject({
      role: 'head_judge',
      canAdmin: false,
      raceNames: ['Sprint'],
      registrationCount: 25,
    });
    expect(new Date(departamental.firstStartAt).getHours()).toBe(7);
    expect(new Date(departamental.firstStartAt).getMinutes()).toBe(0);
    expect(valle).toMatchObject({ raceNames: ['Olímpico', 'Súper Sprint'], registrationCount: 12 });
    expect(new Date(valle.firstStartAt).getHours()).toBe(8);
  });

  it('un juez sin eventos asignados no ve nada', async () => {
    await db.eventStaff.where('userId').equals(byEmail['carla@tricontrol.test'].id).delete();
    expect(await listHomeEvents(byEmail['carla@tricontrol.test'].id)).toEqual([]);
  });

  it('un usuario que no existe no ve nada', async () => {
    expect(await listHomeEvents('no-existe')).toEqual([]);
    expect(await listHomeEvents(null)).toEqual([]);
  });
});

describe('listRaceOverview', () => {
  it('evento de una distancia: Sprint de 15 largos con sus 25 nadadores sin largar', async () => {
    const races = await listRaceOverview(byEventName['Triatlón Departamental'].id);
    expect(races).toHaveLength(1);
    expect(races[0]).toMatchObject({ lengths: 15, swimmers: 25, status: 'idle' });
    expect(races[0].race.name).toBe('Sprint');
    expect(races[0].start).toMatchObject({ raceId: races[0].race.id });
  });

  it('evento de dos distancias: cada una con su largada, sus largos y sus nadadores', async () => {
    const races = await listRaceOverview(byEventName['Copa Valle'].id);
    expect(
      races.map((r) => [r.race.name, r.race.swimDistance, r.lengths, r.swimmers, r.status]),
    ).toEqual([
      ['Olímpico', 1500, 30, 6, 'idle'],
      ['Súper Sprint', 350, 14, 6, 'idle'],
    ]);
    expect(races[0].start.id).not.toBe(races[1].start.id);
  });

  it('muestra el estado del reloj y "terminada" cuando todos salieron del agua', async () => {
    const event = byEventName['Copa Valle'];
    const [, superSprint] = await listRaceOverview(event.id);
    const start = superSprint.start;
    const [reg] = await db.registrations.where('waveId').equals(start.id).toArray();
    await assignToLane({ waveId: start.id, lane: 1, registrationId: reg.id, judgeId: 'j1' });

    const t = timeline();
    const base = { eventId: event.id, waveId: start.id };
    const started = { ...t.start(0), ...base };
    await db.timingEvents.add(started);
    let overview = await listRaceOverview(event.id, started.capturedAt + 1000);
    expect(overview[1].status).toBe('running');
    expect(overview[0].status).toBe('idle');

    const laps = Array.from({ length: 14 }, (_, i) => ({
      ...t.lap(reg.id, 20 * (i + 1)),
      ...base,
    }));
    await db.timingEvents.bulkAdd([...laps, { ...t.exit(reg.id, 281), ...base }]);
    overview = await listRaceOverview(event.id, started.capturedAt + 300_000);
    expect(overview[1].status).toBe('finished');
  });
});

describe('newRaceStart', () => {
  it('crea la única largada de una distancia con su nombre y sin gorro por defecto', () => {
    const race = { id: 'r1', eventId: 'e1', name: 'Sprint' };
    const start = newRaceStart(race, { order: 1, scheduledStartAt: 123 }, 1000);
    expect(start).toMatchObject({
      eventId: 'e1',
      raceId: 'r1',
      name: 'Sprint',
      order: 1,
      scheduledStartAt: 123,
      countdownSeconds: 5,
      status: 'idle',
      attempt: 1,
      createdAt: 1000,
    });
    expect(start).not.toHaveProperty('defaultCapColor');
  });
});
