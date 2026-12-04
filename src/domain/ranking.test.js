import { describe, expect, it } from 'vitest';
import { rankByCategory, rankCategory } from './ranking.js';

const row = (registrationId, swimMs, status = 'out', categoryId = 'ss') => ({
  registrationId,
  categoryId,
  swimMs,
  status,
});
const places = (rows) => rows.map((r) => [r.registrationId, r.place]);

describe('rankCategory', () => {
  it('ordena por tiempo y calcula la diferencia con el primero', () => {
    const res = rankCategory([row('b', 260_000), row('a', 250_000), row('c', 275_500)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);
    expect(res.map((r) => r.gapMs)).toEqual([0, 10_000, 25_500]);
  });

  it('empate a la décima: mismo puesto y el siguiente salta (1, 1, 3)', () => {
    const res = rankCategory([row('a', 252_310), row('b', 252_380), row('c', 260_000)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 3],
    ]);
  });

  it('una décima de diferencia ya no es empate', () => {
    const res = rankCategory([row('a', 252_310), row('b', 252_410)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('empate en el medio de la tabla', () => {
    const res = rankCategory([
      row('a', 240_000),
      row('b', 250_050),
      row('c', 250_090),
      row('d', 255_000),
    ]);
    expect(res.map((r) => r.place)).toEqual([1, 2, 2, 4]);
  });

  it('DNS, DNF, DSQ y sin tiempo van al final sin puesto', () => {
    const res = rankCategory([
      row('dnf', 200_000, 'dnf'),
      row('nada', null, 'swimming'),
      row('ok', 250_000),
      row('dsq', 240_000, 'dsq'),
      row('dns', null, 'dns'),
    ]);
    expect(res[0]).toMatchObject({ registrationId: 'ok', place: 1, gapMs: 0 });
    expect(res.slice(1).every((r) => r.place === null && r.gapMs === null)).toBe(true);
    expect(res).toHaveLength(5);
  });

  it('oleada sin largar: nadie tiene puesto', () => {
    const res = rankCategory([row('a', null, 'registered'), row('b', null, 'registered')]);
    expect(res.map((r) => r.place)).toEqual([null, null]);
  });
});

describe('rankByCategory', () => {
  it('cada categoría tiene su propio podio', () => {
    const res = rankByCategory([
      row('s1', 250_000, 'out', 'ss'),
      row('p1', 600_000, 'out', 'sprint'),
      row('s2', 240_000, 'out', 'ss'),
    ]);
    expect(places(res.get('ss'))).toEqual([
      ['s2', 1],
      ['s1', 2],
    ]);
    expect(places(res.get('sprint'))).toEqual([['p1', 1]]);
  });
});
