import { describe, expect, it } from 'vitest';
import { ageInYear, categoryFor } from './categories.js';

const CATS = [
  { id: 'f18', gender: 'F', ageMin: 18, ageMax: 29 },
  { id: 'f30', gender: 'F', ageMin: 30, ageMax: 39 },
  { id: 'f40', gender: 'F', ageMin: 40 },
  { id: 'm18', gender: 'M', ageMin: 18, ageMax: 29 },
  { id: 'm30', gender: 'M', ageMin: 30, ageMax: 39 },
  { id: 'm40', gender: 'M', ageMin: 40 },
];

describe('ageInYear', () => {
  it('usa la edad que se cumple en el año del evento', () => {
    expect(ageInYear(1996, 2026)).toBe(30);
  });
});

describe('categoryFor', () => {
  it('elige por género y rango de edad, con los bordes incluidos', () => {
    expect(categoryFor(CATS, { gender: 'F', age: 29 }).id).toBe('f18');
    expect(categoryFor(CATS, { gender: 'F', age: 30 }).id).toBe('f30');
    expect(categoryFor(CATS, { gender: 'M', age: 39 }).id).toBe('m30');
  });

  it('sin edad máxima acepta a todos los mayores', () => {
    expect(categoryFor(CATS, { gender: 'M', age: 62 }).id).toBe('m40');
  });

  it('una categoría sin género ni edad acepta a cualquiera', () => {
    expect(categoryFor([{ id: 'open' }], { gender: 'F' }).id).toBe('open');
  });

  it('devuelve null si ninguna encaja', () => {
    expect(categoryFor(CATS, { gender: 'F', age: 15 })).toBeNull();
    expect(categoryFor(CATS, { gender: 'M' })).toBeNull();
  });
});
