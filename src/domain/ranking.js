/**
 * Puestos por categoría (SPEC §5). No hay ranking entre categorías con distancias distintas.
 *
 * @typedef {{ registrationId: string, categoryId: string, swimMs: number | null, status: import('../data/db.js').RegistrationStatus }} RankInput
 * @typedef {RankInput & { place: number | null, gapMs: number | null }} RankRow
 */

const OUT_OF_RANKING = new Set(['dns', 'dnf', 'dsq']);

/** Los empates se deciden a la décima, la misma precisión que se muestra. */
const tenths = (ms) => Math.floor(ms / 100);

/**
 * Ordena una categoría. Mismo tiempo a la décima = mismo puesto, y el siguiente salta
 * (1, 1, 3). Sin tiempo o con DNS/DNF/DSQ: al final, sin puesto ni diferencia.
 *
 * @param {RankInput[]} rows Nadadores de una sola categoría.
 * @returns {RankRow[]}
 */
export function rankCategory(rows) {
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
 * Agrupa por categoría y ordena cada una.
 * @param {RankInput[]} rows
 * @returns {Map<string, RankRow[]>} categoryId → filas ordenadas.
 */
export function rankByCategory(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!groups.has(r.categoryId)) groups.set(r.categoryId, []);
    groups.get(r.categoryId).push(r);
  }
  return new Map([...groups].map(([id, list]) => [id, rankCategory(list)]));
}
