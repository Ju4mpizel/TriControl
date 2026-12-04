import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db.js';
import { clearAllData, loadSeed } from './devData.js';
import { createRegistration } from './registrations.js';

let base;

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
  const [event] = await db.events.toArray();
  const [wave] = await db.waves.toArray();
  const [participant] = await db.participants.toArray();
  base = {
    eventId: event.id,
    waveId: wave.id,
    categoryId: wave.categoryIds[0],
    participantId: participant.id,
  };
});

describe('createRegistration', () => {
  it('rechaza un dorsal que ya existe en el evento', async () => {
    await expect(createRegistration({ ...base, bib: '015' })).rejects.toMatchObject({
      code: 'BIB_TAKEN',
    });
    expect(await db.registrations.count()).toBe(25);
  });

  it('guarda un dorsal libre', async () => {
    const reg = await createRegistration({ ...base, bib: ' 099 ' });
    expect(reg).toMatchObject({ bib: '099', status: 'registered' });
    expect(await db.registrations.count()).toBe(26);
  });

  it('la base también bloquea el dorsal repetido aunque se salte el repo', async () => {
    const dup = { ...base, id: 'x', bib: '015', status: 'registered' };
    await expect(db.registrations.add(dup)).rejects.toThrow();
  });
});
