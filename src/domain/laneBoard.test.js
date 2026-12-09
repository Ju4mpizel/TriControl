import { describe, expect, it } from 'vitest';
import { laneBoard, matchesSwimmer } from './laneBoard.js';

const a = (registrationId, lane, judgeId) => ({ registrationId, lane, judgeId });
const SIX = [1, 2, 3, 4, 5, 6];

describe('laneBoard', () => {
  it('sin nadadores: el carril elegido si está libre, si no el primero libre', () => {
    const assignments = [a('x', 1, 'j2')];
    expect(laneBoard({ assignments, judgeId: 'j1', laneNumbers: SIX, chosenLane: 4 }).myLane).toBe(
      4,
    );
    expect(laneBoard({ assignments, judgeId: 'j1', laneNumbers: SIX, chosenLane: 1 }).myLane).toBe(
      2,
    );
    expect(laneBoard({ assignments, judgeId: 'j1', laneNumbers: SIX }).myLane).toBe(2);
  });

  it('con nadadores, manda el carril donde están', () => {
    const board = laneBoard({
      assignments: [a('r1', 3, 'j1'), a('r2', 3, 'j1'), a('x', 1, 'j2')],
      judgeId: 'j1',
      laneNumbers: SIX,
      chosenLane: 5,
    });
    expect(board.myLane).toBe(3);
    expect([...board.mine]).toEqual(['r1', 'r2']);
  });

  it('separa los carriles y nadadores de otros jueces', () => {
    const board = laneBoard({
      assignments: [a('r1', 3, 'j1'), a('x', 1, 'j2'), a('y', 2, 'j3')],
      judgeId: 'j1',
      laneNumbers: SIX,
    });
    expect([...board.owners]).toEqual([
      [1, 'j2'],
      [2, 'j3'],
    ]);
    expect(board.takenBy.get('y')).toEqual({ lane: 2, judgeId: 'j3' });
    expect(board.takenBy.has('r1')).toBe(false);
  });

  it('null si todos los carriles son de otros', () => {
    const board = laneBoard({
      assignments: [a('x', 1, 'j2'), a('y', 2, 'j3')],
      judgeId: 'j1',
      laneNumbers: [1, 2],
    });
    expect(board.myLane).toBeNull();
  });

  it('usa solo los carriles habilitados, en su orden', () => {
    const board = laneBoard({
      assignments: [a('x', 2, 'j2')],
      judgeId: 'j1',
      laneNumbers: [2, 3, 4],
    });
    expect(board.myLane).toBe(3);
    expect(
      laneBoard({ assignments: [], judgeId: 'j1', laneNumbers: [2, 3, 4], chosenLane: 1 }).myLane,
    ).toBe(2);
  });

  it('ignora un carril elegido que la piscina no tiene', () => {
    expect(
      laneBoard({ assignments: [], judgeId: 'j1', laneNumbers: [1, 2, 3, 4], chosenLane: 6 })
        .myLane,
    ).toBe(1);
  });
});

describe('matchesSwimmer', () => {
  const reg = { bib: '015', participant: { firstName: 'Lucía', lastName: 'Pérez' } };

  it('busca por dorsal o por nombre, sin tildes ni mayúsculas', () => {
    expect(matchesSwimmer(reg, '')).toBe(true);
    expect(matchesSwimmer(reg, '01')).toBe(true);
    expect(matchesSwimmer(reg, 'lucia')).toBe(true);
    expect(matchesSwimmer(reg, 'PEREZ')).toBe(true);
    expect(matchesSwimmer(reg, 'lucía pé')).toBe(true);
    expect(matchesSwimmer(reg, 'carlos')).toBe(false);
  });
});
