import { describe, expect, it } from 'vitest';
import { checkBibAvailable, checkLaneAssignment, laneLimitsFor } from './constraints.js';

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
  const limits = { lanes: 6, maxPerLane: 2 };
  const assigned = [
    { registrationId: 'a', lane: 1 },
    { registrationId: 'b', lane: 1 },
    { registrationId: 'c', lane: 2 },
  ];

  it('acepta un carril con lugar', () => {
    expect(checkLaneAssignment(assigned, { registrationId: 'd', lane: 2 }, limits).ok).toBe(true);
  });

  it('rechaza a un nadador que ya tiene carril en la oleada', () => {
    const res = checkLaneAssignment(assigned, { registrationId: 'c', lane: 3 }, limits);
    expect(res).toMatchObject({ ok: false, code: 'ALREADY_ASSIGNED' });
  });

  it('rechaza un carril lleno', () => {
    const res = checkLaneAssignment(assigned, { registrationId: 'd', lane: 1 }, limits);
    expect(res).toMatchObject({ ok: false, code: 'LANE_FULL' });
  });

  it('rechaza un carril fuera de rango', () => {
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 7 }, limits).code).toBe(
      'LANE_INVALID',
    );
    expect(checkLaneAssignment([], { registrationId: 'd', lane: 0 }, limits).code).toBe(
      'LANE_INVALID',
    );
  });
});

describe('laneLimitsFor', () => {
  it('toma el límite más estricto de las categorías', () => {
    const cats = [
      { lanes: 6, maxPerLane: 5 },
      { lanes: 8, maxPerLane: 4 },
    ];
    expect(laneLimitsFor(cats)).toEqual({ lanes: 6, maxPerLane: 4 });
  });

  it('sin categorías no hay carriles', () => {
    expect(laneLimitsFor([])).toEqual({ lanes: 0, maxPerLane: 0 });
  });
});
