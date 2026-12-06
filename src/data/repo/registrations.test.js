import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { clearAllData, loadSeed } from './devData.js';
import { createRegistration } from './registrations.js';

let base;
let otherRace;

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
  const event = await db.events.filter((e) => e.name === 'Copa Valle').first();
  const [olympic, superSprint] = await db.races
    .where('eventId')
    .equals(event.id)
    .sortBy('swimDistance')
    .then((rs) => [
      rs.find((r) => r.modality === 'olympic'),
      rs.find((r) => r.modality !== 'olympic'),
    ]);
  const wave = await db.waves.where('raceId').equals(olympic.id).first();
  const category = await db.categories.where('raceId').equals(olympic.id).first();
  const participant = await db.participants.toCollection().first();
  base = {
    eventId: event.id,
    raceId: olympic.id,
    waveId: wave.id,
    categoryId: category.id,
    participantId: participant.id,
  };
  otherRace = {
    waveId: (await db.waves.where('raceId').equals(superSprint.id).first()).id,
    categoryId: (await db.categories.where('raceId').equals(superSprint.id).first()).id,
  };
});

describe('createRegistration', () => {
  it('rechaza un dorsal que ya existe en el evento', async () => {
    await expect(createRegistration({ ...base, bib: '101' })).rejects.toMatchObject({
      code: 'BIB_TAKEN',
    });
    expect(await db.registrations.count()).toBe(37);
  });

  it('permite un dorsal que existe en otro evento', async () => {
    const reg = await createRegistration({ ...base, bib: '015' });
    expect(reg.bib).toBe('015');
  });

  it('guarda un dorsal libre', async () => {
    const reg = await createRegistration({ ...base, bib: ' 199 ' });
    expect(reg).toMatchObject({ bib: '199', status: 'registered', raceId: base.raceId });
    expect(await db.registrations.count()).toBe(38);
  });

  it('rechaza una largada de otra distancia', async () => {
    await expect(
      createRegistration({ ...base, waveId: otherRace.waveId, bib: '199' }),
    ).rejects.toMatchObject({ code: 'WAVE_OTHER_RACE' });
  });

  it('rechaza una categoría de otra distancia', async () => {
    await expect(
      createRegistration({ ...base, categoryId: otherRace.categoryId, bib: '199' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_OTHER_RACE' });
  });

  it('la base también bloquea el dorsal repetido aunque se salte el repo', async () => {
    const dup = { ...base, id: 'x', bib: '101', status: 'registered' };
    await expect(db.registrations.add(dup)).rejects.toThrow();
  });
});
