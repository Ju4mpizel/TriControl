import { describe, expect, it } from 'vitest';
import { OFFLINE_MESSAGE, RepoError, toRepoError, unwrap } from './records.js';

describe('toRepoError', () => {
  it('usa el código que manda el trigger en hint', () => {
    const err = toRepoError({ message: 'El carril 3 lo tiene otro juez.', hint: 'LANE_TAKEN' });
    expect(err).toBeInstanceOf(RepoError);
    expect(err).toMatchObject({ code: 'LANE_TAKEN', message: 'El carril 3 lo tiene otro juez.' });
  });

  it('clave repetida, con mensaje propio si se da', () => {
    expect(toRepoError({ code: '23505', message: 'duplicate key' })).toMatchObject({
      code: 'DUPLICATE',
    });
    expect(
      toRepoError({ code: '23505' }, { message: 'Este nadador ya tiene carril.' }).message,
    ).toBe('Este nadador ya tiene carril.');
  });

  it('sin permiso (RLS)', () => {
    expect(toRepoError({ code: '42501', message: 'new row violates row-level security' })).toEqual(
      expect.objectContaining({ code: 'FORBIDDEN', message: 'No tienes permiso para hacer esto.' }),
    );
  });

  it('sin conexión', () => {
    expect(toRepoError(new TypeError('Failed to fetch'))).toMatchObject({
      code: 'OFFLINE',
      message: OFFLINE_MESSAGE,
    });
  });

  it('deja pasar un RepoError tal cual', () => {
    const err = new RepoError('X', 'y');
    expect(toRepoError(err)).toBe(err);
  });
});

describe('unwrap', () => {
  it('devuelve data o lanza el error traducido', () => {
    expect(unwrap({ data: [1], error: null })).toEqual([1]);
    expect(() => unwrap({ data: null, error: { hint: 'LANE_FULL', message: 'Lleno' } })).toThrow(
      'Lleno',
    );
  });
});
