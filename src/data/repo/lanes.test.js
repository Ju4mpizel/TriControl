import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { clearAllData, loadSeed } from './devData.js';
import { assignToLane, moveToLane, unassignFromLane } from './lanes.js';
import { setCapColor } from './registrations.js';
import { timeline } from '../../domain/testing/fixtures.js';
import { now } from '../../lib/clock.js';

let wave;
let regs;
let judgeId;
let otherJudgeId;

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
  const event = await db.events.filter((e) => e.name === 'Triatlón Departamental').first();
  wave = await db.waves
    .where('eventId')
    .equals(event.id)
    .filter((w) => w.order === 1)
    .first();
  regs = await db.registrations.where('waveId').equals(wave.id).toArray();
  const judges = (await db.eventStaff.toArray()).filter((s) => s.role === 'judge');
  judgeId = judges[0].userId;
  otherJudgeId = judges.find((s) => s.userId !== judgeId).userId;
});

const assign = (reg, lane) =>
  assignToLane({ waveId: wave.id, lane, registrationId: reg.id, judgeId });

describe('assignToLane', () => {
  it('pone a un nadador en un carril', async () => {
    const a = await assign(regs[0], 3);
    expect(a).toMatchObject({ lane: 3, registrationId: regs[0].id, judgeId });
  });

  it('no deja a un nadador en dos carriles de la misma largada', async () => {
    await assign(regs[0], 3);
    await expect(assign(regs[0], 4)).rejects.toMatchObject({ code: 'ALREADY_ASSIGNED' });
    await expect(assign(regs[0], 3)).rejects.toMatchObject({ code: 'ALREADY_ASSIGNED' });
    expect(await db.laneAssignments.count()).toBe(1);
  });

  it('no pasa del máximo por carril', async () => {
    for (const reg of regs.slice(0, 5)) await assign(reg, 2);
    await expect(assign(regs[5], 2)).rejects.toMatchObject({ code: 'LANE_FULL' });
    expect(await db.laneAssignments.where('[waveId+lane]').equals([wave.id, 2]).count()).toBe(5);
  });

  it('rechaza un carril que la piscina no tiene', async () => {
    await expect(assign(regs[0], 7)).rejects.toMatchObject({ code: 'LANE_INVALID' });
  });

  it('usa los límites de la distancia de la largada', async () => {
    await db.races.update(wave.raceId, { maxPerLane: 2, lanes: 4 });
    await assign(regs[0], 1);
    await assign(regs[1], 1);
    await expect(assign(regs[2], 1)).rejects.toMatchObject({ code: 'LANE_FULL' });
    await expect(assign(regs[2], 5)).rejects.toMatchObject({ code: 'LANE_INVALID' });
  });

  it('rechaza una largada que no existe', async () => {
    await expect(
      assignToLane({ waveId: 'nope', lane: 1, registrationId: regs[0].id, judgeId }),
    ).rejects.toMatchObject({ code: 'WAVE_NOT_FOUND' });
  });
});

/** Registra la largada de la natación ahora mismo. */
async function startSwim() {
  const start = timeline().start(0);
  await db.timingEvents.add({
    ...start,
    eventId: wave.eventId,
    waveId: wave.id,
    capturedAt: now() - 1000,
  });
}

describe('un carril es de un solo juez', () => {
  it('otro juez no puede poner nadadores en un carril tomado', async () => {
    await assign(regs[0], 3);
    await expect(
      assignToLane({ waveId: wave.id, lane: 3, registrationId: regs[1].id, judgeId: otherJudgeId }),
    ).rejects.toMatchObject({ code: 'LANE_TAKEN', message: 'El carril 3 lo tiene otro juez.' });
  });

  it('otro juez tampoco puede tomar a un nadador ya asignado', async () => {
    await assign(regs[0], 3);
    await expect(
      assignToLane({ waveId: wave.id, lane: 4, registrationId: regs[0].id, judgeId: otherJudgeId }),
    ).rejects.toMatchObject({ code: 'ALREADY_ASSIGNED' });
  });
});

describe('unassignFromLane', () => {
  it('saca a un nadador propio del carril', async () => {
    await assign(regs[0], 3);
    await unassignFromLane({ waveId: wave.id, registrationId: regs[0].id, judgeId });
    expect(await db.laneAssignments.count()).toBe(0);
  });

  it('no deja sacar a un nadador de otro juez', async () => {
    await assign(regs[0], 3);
    await expect(
      unassignFromLane({ waveId: wave.id, registrationId: regs[0].id, judgeId: otherJudgeId }),
    ).rejects.toMatchObject({ code: 'NOT_YOURS' });
    expect(await db.laneAssignments.count()).toBe(1);
  });
});

describe('moveToLane', () => {
  it('mueve a todos los nadadores del juez al carril nuevo', async () => {
    await assign(regs[0], 3);
    await assign(regs[1], 3);
    expect(await moveToLane({ waveId: wave.id, judgeId, lane: 5 })).toBe(2);
    const lanes = (await db.laneAssignments.toArray()).map((a) => a.lane);
    expect(lanes).toEqual([5, 5]);
  });

  it('no deja moverse al carril de otro juez', async () => {
    await assign(regs[0], 3);
    await assignToLane({
      waveId: wave.id,
      lane: 4,
      registrationId: regs[1].id,
      judgeId: otherJudgeId,
    });
    await expect(moveToLane({ waveId: wave.id, judgeId, lane: 4 })).rejects.toMatchObject({
      code: 'LANE_TAKEN',
    });
  });
});

describe('después de la largada el carril queda fijo', () => {
  it('no se puede asignar, sacar ni mover', async () => {
    await assign(regs[0], 3);
    await startSwim();
    const locked = { code: 'WAVE_STARTED' };
    await expect(assign(regs[1], 3)).rejects.toMatchObject(locked);
    await expect(
      unassignFromLane({ waveId: wave.id, registrationId: regs[0].id, judgeId }),
    ).rejects.toMatchObject(locked);
    await expect(moveToLane({ waveId: wave.id, judgeId, lane: 5 })).rejects.toMatchObject(locked);
  });
});

describe('setCapColor', () => {
  it('pone, cambia y quita el gorro', async () => {
    const id = regs[0].id;
    expect((await db.registrations.get(id)).capColor).toBeUndefined();
    await setCapColor(id, 'Verde');
    expect((await db.registrations.get(id)).capColor).toBe('Verde');
    await setCapColor(id, '#12AB34');
    expect((await db.registrations.get(id)).capColor).toBe('#12AB34');
    await setCapColor(id, null);
    expect((await db.registrations.get(id)).capColor).toBeUndefined();
  });

  it('avisa si la inscripción no existe', async () => {
    await expect(setCapColor('no-existe', 'Verde')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
