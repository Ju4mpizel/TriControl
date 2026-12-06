/**
 * Textos cortos sobre la natación de una distancia, para tarjetas y títulos.
 */

const WATER = { pool: 'Piscina', open_water: 'Aguas abiertas' };

/**
 * "Olímpico · 1500 m · 30 largos" (o sin largos en aguas abiertas).
 * @param {import('../../data/db.js').Race} race
 * @param {number | null} lengths
 */
export function raceHeading(race, lengths) {
  return [race.name, `${race.swimDistance} m`, lengths ? `${lengths} largos` : null]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Detalle de la tarjeta Natación: "Piscina 50 m · 750 m · 15 largos" con una distancia, o los
 * nombres de las distancias si hay varias.
 * @param {{ race: import('../../data/db.js').Race, lengths: number | null }[]} races
 */
export function swimDetail(races) {
  if (races.length === 0) return 'Sin distancias configuradas';
  if (races.length > 1) return races.map((r) => r.race.name).join(' · ');
  const [{ race, lengths }] = races;
  const water = race.swimType === 'pool' ? `${WATER.pool} ${race.poolLength} m` : WATER.open_water;
  return [water, `${race.swimDistance} m`, lengths ? `${lengths} largos` : null]
    .filter(Boolean)
    .join(' · ');
}

/** Todas las oleadas de todas las distancias, en orden. */
export function allWaves(races) {
  return races.flatMap((r) => r.waves).sort((a, b) => a.wave.order - b.wave.order);
}
