import { describe, expect, it } from 'vitest';
import { rankRace, rankRows } from './ranking.js';

const row = (registrationId, swimMs, extra = {}) => ({
  registrationId,
  raceId: 'sprint',
  categoryId: 'f18',
  gender: 'F',
  swimMs,
  status: 'out',
  ...extra,
});
const places = (rows) => rows.map((r) => [r.registrationId, r.place]);

describe('rankRows', () => {
  it('ordena por tiempo y calcula la diferencia con el primero', () => {
    const res = rankRows([row('b', 260_000), row('a', 250_000), row('c', 275_500)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);
    expect(res.map((r) => r.gapMs)).toEqual([0, 10_000, 25_500]);
  });

  it('empate a la décima: mismo puesto y el siguiente salta (1, 1, 3)', () => {
    const res = rankRows([row('a', 252_310), row('b', 252_380), row('c', 260_000)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 3],
    ]);
  });

  it('una décima de diferencia ya no es empate', () => {
    const res = rankRows([row('a', 252_310), row('b', 252_410)]);
    expect(places(res)).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('empate en el medio de la tabla', () => {
    const res = rankRows([
      row('a', 240_000),
      row('b', 250_050),
      row('c', 250_090),
      row('d', 255_000),
    ]);
    expect(res.map((r) => r.place)).toEqual([1, 2, 2, 4]);
  });

  it('DNS, DNF, DSQ y sin tiempo van al final sin puesto', () => {
    const res = rankRows([
      row('dnf', 200_000, { status: 'dnf' }),
      row('nada', null, { status: 'swimming' }),
      row('ok', 250_000),
      row('dsq', 240_000, { status: 'dsq' }),
      row('dns', null, { status: 'dns' }),
    ]);
    expect(res[0]).toMatchObject({ registrationId: 'ok', place: 1, gapMs: 0 });
    expect(res.slice(1).every((r) => r.place === null && r.gapMs === null)).toBe(true);
    expect(res).toHaveLength(5);
  });

  it('natación sin largar: nadie tiene puesto', () => {
    const res = rankRows([row('a', null, { status: 'registered' }), row('b', null)]);
    expect(res.map((r) => r.place)).toEqual([null, null]);
  });
});

describe('rankRace', () => {
  const rows = [
    row('dama-joven', 250_000, { gender: 'F', categoryId: 'f18' }),
    row('varon-joven', 240_000, { gender: 'M', categoryId: 'm18' }),
    row('dama-30', 245_000, { gender: 'F', categoryId: 'f30' }),
    row('varon-30', 255_000, { gender: 'M', categoryId: 'm30' }),
    row('olimpico', 200_000, { raceId: 'olympic', gender: 'M', categoryId: 'om' }),
  ];

  it('nunca mezcla distancias', () => {
    const res = rankRace(rows, 'sprint');
    expect(res.map((r) => r.registrationId)).not.toContain('olimpico');
    expect(places(res)[0]).toEqual(['varon-joven', 1]);
    expect(places(rankRace(rows, 'olympic'))).toEqual([['olimpico', 1]]);
  });

  it('filtro por género: el puesto se recalcula dentro del grupo', () => {
    const res = rankRace(rows, 'sprint', { kind: 'gender', gender: 'F' });
    expect(places(res)).toEqual([
      ['dama-30', 1],
      ['dama-joven', 2],
    ]);
    expect(res[1].gapMs).toBe(5_000);
  });

  it('filtro por categoría (grupo de edad)', () => {
    const res = rankRace(rows, 'sprint', { kind: 'category', categoryId: 'm30' });
    expect(places(res)).toEqual([['varon-30', 1]]);
  });

  it('una distancia sin inscritos da una lista vacía', () => {
    expect(rankRace(rows, 'ironman')).toEqual([]);
  });
});
