/**
 * Alta manual de un participante (SPEC A4, versión mínima del paso 7).
 *
 * @typedef {{
 *   firstName: string, lastName: string, bib: string, gender: '' | 'F' | 'M',
 *   birthYear: string, club: string, email: string, categoryId: string,
 * }} ParticipantForm
 */

import { checkBibAvailable, normalizeBib } from './constraints.js';
import { ageInYear, categoryFor } from './categories.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @returns {ParticipantForm} */
export const emptyParticipantForm = () => ({
  firstName: '',
  lastName: '',
  bib: '',
  gender: '',
  birthYear: '',
  club: '',
  email: '',
  categoryId: '',
});

/**
 * Categoría sugerida con `categoryFor` según género y año de nacimiento. `null` si falta
 * alguno o ninguna categoría acepta a la persona.
 *
 * @template {{ id: string }} C
 * @param {C[]} categories
 * @param {Pick<ParticipantForm, 'gender' | 'birthYear'>} form
 * @param {number} eventYear
 * @returns {C | null}
 */
export function suggestedCategory(categories, { gender, birthYear }, eventYear) {
  const year = Number(birthYear);
  if (!gender || !/^\d{4}$/.test(birthYear)) return null;
  return categoryFor(categories, { gender, age: ageInYear(year, eventYear) });
}

/**
 * Valida el alta. Sin errores devuelve `{}`.
 * @param {ParticipantForm} form
 * @param {{ eventId: string, eventYear: number, registrations: { id: string, eventId: string, bib: string }[] }} ctx
 * @returns {Partial<Record<keyof ParticipantForm, string>>}
 */
export function validateParticipantForm(form, { eventId, eventYear, registrations }) {
  /** @type {Partial<Record<keyof ParticipantForm, string>>} */
  const e = {};
  if (!form.firstName.trim()) e.firstName = 'Falta el nombre.';
  if (!/^\s*\d+\s*$/.test(form.bib) || !normalizeBib(form.bib)) {
    e.bib = 'El dorsal es un número mayor que 0.';
  } else {
    const bib = checkBibAvailable(registrations, { eventId, bib: form.bib });
    if (!bib.ok) e.bib = bib.message;
  }
  if (form.birthYear.trim()) {
    const year = Number(form.birthYear);
    if (!/^\d{4}$/.test(form.birthYear.trim()) || year < 1900 || year > eventYear) {
      e.birthYear = `Escribe un año entre 1900 y ${eventYear}.`;
    }
  }
  if (form.email.trim() && !EMAIL.test(form.email.trim())) e.email = 'Ese correo no es válido.';
  return e;
}

/**
 * El participante y su inscripción, listos para guardar.
 * @param {ParticipantForm} form
 * @param {{ eventId: string, raceId: string, participantId: string, registrationId: string }} ids
 */
export function toRegistration(form, { eventId, raceId, participantId, registrationId }) {
  const participant = {
    id: participantId,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    gender: form.gender || null,
    birthYear: form.birthYear.trim() ? Number(form.birthYear) : null,
    club: form.club.trim() || null,
    email: form.email.trim().toLowerCase() || null,
  };
  const registration = {
    id: registrationId,
    eventId,
    raceId,
    participantId,
    categoryId: form.categoryId || null,
    bib: normalizeBib(form.bib),
    status: 'registered',
  };
  return { participant, registration };
}
