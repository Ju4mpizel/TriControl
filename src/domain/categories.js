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

/**
 * Categorías que se crean con cada distancia nueva: Damas y Varones en 18–29, 30–39 y 40+.
 * Así la categoría sugerida funciona sin pantalla de categorías (editarlas llega en el
 * paso 14).
 *
 * @returns {{ name: string, gender: 'F' | 'M', ageMin: number, ageMax: number | null }[]}
 */
export function defaultCategories() {
  const groups = [
    ['Damas', 'F'],
    ['Varones', 'M'],
  ];
  const ranges = [
    [18, 29],
    [30, 39],
    [40, null],
  ];
  return groups.flatMap(([label, gender]) =>
    ranges.map(([ageMin, ageMax]) => ({
      name: `${label} ${ageMax == null ? `${ageMin}+` : `${ageMin}–${ageMax}`}`,
      gender,
      ageMin,
      ageMax,
    })),
  );
}
