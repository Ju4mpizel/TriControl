import { describe, expect, it } from 'vitest';
import {
  checkBibAvailable,
  checkLaneAssignment,
  checkLaneMove,
  checkSameRace,
} from './constraints.js';

describe('checkBibAvailable', () => {
  const regs = [
    { id: 'r1', eventId: 'e1', bib: '015' },
    { id: 'r2', eventId: 'e2', bib: '020' },
  ];

  it('rechaza un dorsal repetido en el mismo evento', () => {
    const res = checkBibAvailable(regs, { eventId: 'e1', bib: '015' });
    expect(res).toMatchObject({ ok: false, code: 'BIB_TAKEN' });
  });

  it('ignora espacios al comparar', () => {
    expect(checkBibAvailable(regs, { eventId: 'e1', bib: ' 015 ' }).ok).toBe(false);
  });

  it('el dorsal es un número: 015 y 15 son el mismo', () => {
    expect(checkBibAvailable(regs, { eventId: 'e1', bib: '15' })).toMatchObject({
      code: 'BIB_TAKEN',
      message: 'El dorsal 15 ya está en uso en este evento.',
    });
    expect(checkBibAvailable(regs, { eventId: 'e1', bib: 15 }).ok).toBe(false);
    expect(checkBibAvailable(regs, { eventId: 'e1', bib: '0' }).code).toBe('BIB_EMPTY');
  });

  it('permite el mismo dorsal en otro evento', () => {
    expect(checkBibAvailable(regs, { eventId: 'e2', bib: '015' }).ok).toBe(true);
  });

  it('permite volver a guardar la misma inscripción', () => {
    expect(checkBibAvailable(regs, { id: 'r1', eventId: 'e1', bib: '015' }).ok).toBe(true);
  });

  it('rechaza el dorsal vacío', () => {
    expect(checkBibAvailable(regs, { eventId: 'e1', bib: '  ' })).toMatchObject({
      code: 'BIB_EMPTY',
    });
  });
});

describe('checkLaneAssignment', () => {
  const limits = { laneNumbers: [1, 2, 3, 4, 5, 6], maxPerLane: 2 };
  const assigned = [
    { registrationId: 'a', lane: 1 },
    { registrationId: 'b', lane: 1 },
    { registrationId: 'c', lane: 2 },
  ];

  it('acepta un carril con lugar', () => {
    expect(checkLaneAssignment(assigned, { registrationId: 'd', lane: 2 }, limits).ok).toBe(true);
  });

  it('rechaza a un nadador que ya tiene carril en la largada', () => {
    const res = checkLaneAssignment(assigned, { registrationId: 'c', lane: 3 }, limits);
    expect(res).toMatchObject({ ok: false, code: 'ALREADY_ASSIGNED' });
  });

  it('rechaza un carril lleno', () => {
    const res = checkLaneAssignment(assigned, { registrationId: 'd', lane: 1 }, limits);
    expect(res).toMatchObject({ ok: false, code: 'LANE_FULL' });
  });

  it('rechaza un carril que no está habilitado', () => {
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 7 }, limits)).toMatchObject({
      code: 'LANE_INVALID',
      message: 'El carril 7 no está habilitado.',
    });
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 0 }, limits).code).toBe(
      'LANE_INVALID',
    );
  });
  it('solo acepta los carriles habilitados, aunque no empiecen en 1', () => {
    const pool = { laneNumbers: [2, 3, 4, 5, 6, 7], maxPerLane: 5 };
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 7 }, pool).ok).toBe(true);
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 1 }, pool).code).toBe(
      'LANE_INVALID',
    );
  });

  it('un carril es de un solo juez', () => {
    const mine = [{ registrationId: 'a', lane: 3, judgeId: 'j1' }];
    expect(
      checkLaneAssignment(mine, { registrationId: 'b', lane: 3, judgeId: 'j1' }, limits).ok,
    ).toBe(true);
    expect(
      checkLaneAssignment(mine, { registrationId: 'b', lane: 3, judgeId: 'j2' }, limits),
    ).toMatchObject({
      ok: false,
      code: 'LANE_TAKEN',
      message: 'El carril 3 lo tiene otro juez.',
    });
  });
});

describe('checkLaneMove', () => {
  const limits = { laneNumbers: [1, 2, 3, 4, 5, 6] };
  const assigned = [
    { lane: 1, judgeId: 'j1' },
    { lane: 2, judgeId: 'j2' },
  ];

  it('deja moverse a un carril vacío o al propio', () => {
    expect(checkLaneMove(assigned, 'j1', 4, limits).ok).toBe(true);
    expect(checkLaneMove(assigned, 'j1', 1, limits).ok).toBe(true);
  });

  it('no deja moverse al carril de otro juez ni fuera de la piscina', () => {
    expect(checkLaneMove(assigned, 'j1', 2, limits).code).toBe('LANE_TAKEN');
    expect(checkLaneMove(assigned, 'j1', 7, limits).code).toBe('LANE_INVALID');
  });
});

describe('checkSameRace', () => {
  const cat = { raceId: 'sprint' };

  it('acepta una categoría de la misma distancia', () => {
    expect(checkSameRace('sprint', cat).ok).toBe(true);
  });

  it('rechaza una categoría de otra distancia', () => {
    expect(checkSameRace('sprint', { raceId: 'olympic' }).code).toBe('CATEGORY_OTHER_RACE');
  });

  it('rechaza una categoría inexistente', () => {
    expect(checkSameRace('sprint', undefined).code).toBe('CATEGORY_NOT_FOUND');
  });
});
