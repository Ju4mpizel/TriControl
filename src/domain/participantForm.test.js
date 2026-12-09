import { describe, expect, it } from 'vitest';
import {
  emptyParticipantForm,
  suggestedCategory,
  toRegistration,
  validateParticipantForm,
} from './participantForm.js';
import { defaultCategories } from './categories.js';

const CATS = defaultCategories().map((c, i) => ({ ...c, id: `c${i}` }));
const ctx = {
  eventId: 'e1',
  eventYear: 2026,
  registrations: [{ id: 'r1', eventId: 'e1', bib: '15' }],
};
const form = (over = {}) => ({ ...emptyParticipantForm(), firstName: 'Ana', bib: '20', ...over });

describe('defaultCategories', () => {
  it('Damas y Varones en 18–29, 30–39 y 40+', () => {
    expect(defaultCategories().map((c) => c.name)).toEqual([
      'Damas 18–29',
      'Damas 30–39',
      'Damas 40+',
      'Varones 18–29',
      'Varones 30–39',
      'Varones 40+',
    ]);
  });
});

describe('suggestedCategory', () => {
  it('sugiere por género y edad en el año del evento', () => {
    expect(suggestedCategory(CATS, { gender: 'F', birthYear: '1990' }, 2026)?.name).toBe(
      'Damas 30–39',
    );
    expect(suggestedCategory(CATS, { gender: 'M', birthYear: '1970' }, 2026)?.name).toBe(
      'Varones 40+',
    );
  });
  it('sin género, sin año o menor de 18: sin sugerencia', () => {
    expect(suggestedCategory(CATS, { gender: '', birthYear: '1990' }, 2026)).toBeNull();
    expect(suggestedCategory(CATS, { gender: 'F', birthYear: '' }, 2026)).toBeNull();
    expect(suggestedCategory(CATS, { gender: 'F', birthYear: '2012' }, 2026)).toBeNull();
  });
});

describe('validateParticipantForm', () => {
  it('nombre y dorsal bastan', () => {
    expect(validateParticipantForm(form(), ctx)).toEqual({});
  });
  it('el dorsal es un número libre en el evento ("015" es el 15)', () => {
    expect(validateParticipantForm(form({ bib: 'A1' }), ctx).bib).toMatch(/número/);
    expect(validateParticipantForm(form({ bib: '0' }), ctx).bib).toMatch(/número/);
    expect(validateParticipantForm(form({ bib: '015' }), ctx).bib).toMatch(/ya está en uso/);
  });
  it('revisa año y correo si se escriben', () => {
    const e = validateParticipantForm(form({ birthYear: '2030', email: 'ana@' }), ctx);
    expect(e.birthYear).toMatch(/1900 y 2026/);
    expect(e.email).toBeDefined();
  });
});

describe('toRegistration', () => {
  it('limpia los textos y deja el correo en minúsculas', () => {
    const { participant, registration } = toRegistration(
      form({
        lastName: ' Pérez ',
        bib: '007',
        gender: 'F',
        birthYear: '1990',
        email: ' Ana@Mail.com ',
        categoryId: 'c1',
      }),
      { eventId: 'e1', raceId: 'r1', participantId: 'p1', registrationId: 'g1' },
    );
    expect(participant).toEqual({
      id: 'p1',
      firstName: 'Ana',
      lastName: 'Pérez',
      gender: 'F',
      birthYear: 1990,
      club: null,
      email: 'ana@mail.com',
    });
    expect(registration).toEqual({
      id: 'g1',
      eventId: 'e1',
      raceId: 'r1',
      participantId: 'p1',
      categoryId: 'c1',
      bib: '7',
      status: 'registered',
    });
  });
});
