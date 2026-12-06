/**
 * Puestos (SPEC §5). Se ordena siempre dentro de una distancia, nunca entre distancias
 * distintas. Con filtro de género o de categoría, el puesto se recalcula dentro del grupo.
 *
 * @typedef {{
 *   registrationId: string,
 *   raceId: string,
 *   categoryId: string,
 *   gender?: 'F' | 'M',
 *   swimMs: number | null,
 *   status: import('../data/db.js').RegistrationStatus,
 * }} RankInput
 * @typedef {RankInput & { place: number | null, gapMs: number | null }} RankRow
 * @typedef {{ kind: 'all' } | { kind: 'gender', gender: 'F' | 'M' } | { kind: 'category', categoryId: string }} PodiumFilter
 */

const OUT_OF_RANKING = new Set(['dns', 'dnf', 'dsq']);

/** Los empates se deciden a la décima, la misma precisión que se muestra. */
const tenths = (ms) => Math.floor(ms / 100);

/** Sin filtro: todos los de la distancia. */
export const ALL = /** @type {const} */ ({ kind: 'all' });

/**
 * Ordena un grupo. Mismo tiempo a la décima = mismo puesto, y el siguiente salta
 * (1, 1, 3). Sin tiempo o con DNS/DNF/DSQ: al final, sin puesto ni diferencia.
 *
 * @param {RankInput[]} rows
 * @returns {RankRow[]}
 */
export function rankRows(rows) {
  const ranked = rows
    .filter((r) => r.swimMs != null && !OUT_OF_RANKING.has(r.status))
    .sort((a, b) => tenths(a.swimMs) - tenths(b.swimMs));
  const rest = rows.filter((r) => !ranked.includes(r));

  const best = ranked[0]?.swimMs;
  const placed = ranked.map((r, i) => {
    const tie = i > 0 && tenths(r.swimMs) === tenths(ranked[i - 1].swimMs);
    return { ...r, place: tie ? null : i + 1, gapMs: r.swimMs - best };
  });
  for (let i = 1; i < placed.length; i += 1) {
    if (placed[i].place == null) placed[i].place = placed[i - 1].place;
  }
  return [...placed, ...rest.map((r) => ({ ...r, place: null, gapMs: null }))];
}

/**
 * ¿La fila entra en el filtro?
 * @param {RankInput} row
 * @param {PodiumFilter} filter
 */
export function matchesFilter(row, filter) {
  if (filter.kind === 'gender') return row.gender === filter.gender;
  if (filter.kind === 'category') return row.categoryId === filter.categoryId;
  return true;
}

/**
 * Podio de una distancia, opcionalmente filtrado por género o categoría.
 *
 * @param {RankInput[]} rows Inscritos del evento (pueden ser de varias distancias).
 * @param {string} raceId Distancia a mostrar.
 * @param {PodiumFilter} [filter]
 * @returns {RankRow[]}
 */
export function rankRace(rows, raceId, filter = ALL) {
  return rankRows(rows.filter((r) => r.raceId === raceId && matchesFilter(r, filter)));
}
