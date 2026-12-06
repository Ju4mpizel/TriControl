/**
 * Categorías = grupos de competidores dentro de una distancia (SPEC §2 y §4).
 *
 * @typedef {Pick<import('../data/db.js').Category, 'id' | 'gender' | 'ageMin' | 'ageMax'>} CategoryRule
 */

/**
 * Edad deportiva: la que se cumple en el año del evento.
 * @param {number} birthYear
 * @param {number} eventYear
 */
export const ageInYear = (birthYear, eventYear) => eventYear - birthYear;

/**
 * Primera categoría que acepta ese género y esa edad. Un campo vacío en la categoría no
 * restringe (sin género = mixta; sin `ageMax` = "40 y más").
 *
 * @template {CategoryRule} C
 * @param {C[]} categories Categorías de una distancia.
 * @param {{ gender?: 'F' | 'M', age?: number }} person
 * @returns {C | null}
 */
export function categoryFor(categories, { gender, age }) {
  return (
    categories.find(
      (c) =>
        (!c.gender || c.gender === gender) &&
        (c.ageMin == null || (age != null && age >= c.ageMin)) &&
        (c.ageMax == null || (age != null && age <= c.ageMax)),
    ) ?? null
  );
}
