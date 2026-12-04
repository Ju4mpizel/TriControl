import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { clearAllData, loadSeed } from './devData.js';
import { assignToLane } from './lanes.js';

let wave;
let regs;
let judgeId;

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
  wave = (await db.waves.toArray()).find((w) => w.order === 1);
  regs = await db.registrations.where('waveId').equals(wave.id).toArray();
  judgeId = (await db.eventStaff.toArray()).find((s) => s.role === 'judge').userId;
});

const assign = (reg, lane) =>
  assignToLane({ waveId: wave.id, lane, registrationId: reg.id, judgeId });

describe('assignToLane', () => {
  it('pone a un nadador en un carril', async () => {
    const a = await assign(regs[0], 3);
    expect(a).toMatchObject({ lane: 3, registrationId: regs[0].id, judgeId });
  });

  it('no deja a un nadador en dos carriles de la misma oleada', async () => {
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

  it('rechaza una oleada que no existe', async () => {
    await expect(
      assignToLane({ waveId: 'nope', lane: 1, registrationId: regs[0].id, judgeId }),
    ).rejects.toMatchObject({ code: 'WAVE_NOT_FOUND' });
  });
});
