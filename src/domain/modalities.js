/**
 * Modalidades de distancia y sus valores por defecto, en metros (SPEC §4).
 * Elegir una modalidad rellena las distancias; el admin puede editarlas después.
 *
 * @typedef {import('../data/db.js').Modality} Modality
 * @typedef {{ swimDistance: number | null, bikeDistance: number | null, runDistance: number | null }} Distances
 * @typedef {{ id: Modality, label: string } & Distances} ModalityInfo
 */

/** @type {readonly ModalityInfo[]} */
export const MODALITIES = Object.freeze([
  {
    id: 'super_sprint',
    label: 'Súper Sprint',
    swimDistance: 350,
    bikeDistance: 10_000,
    runDistance: 2_500,
  },
  { id: 'sprint', label: 'Sprint', swimDistance: 750, bikeDistance: 20_000, runDistance: 5_000 },
  {
    id: 'paratriathlon',
    label: 'Paratriatlón',
    swimDistance: 750,
    bikeDistance: 20_000,
    runDistance: 5_000,
  },
  {
    id: 'olympic',
    label: 'Olímpico',
    swimDistance: 1_500,
    bikeDistance: 40_000,
    runDistance: 10_000,
  },
  {
    id: 'half_ironman',
    label: 'Half Ironman',
    swimDistance: 1_900,
    bikeDistance: 90_000,
    runDistance: 21_100,
  },
  {
    id: 'ironman',
    label: 'Ironman',
    swimDistance: 3_800,
    bikeDistance: 180_000,
    runDistance: 42_200,
  },
  {
    id: 'ultraman',
    label: 'Ultraman',
    swimDistance: 10_000,
    bikeDistance: 415_000,
    runDistance: 85_000,
  },
  {
    id: 'custom',
    label: 'Personalizada',
    swimDistance: null,
    bikeDistance: null,
    runDistance: null,
  },
]);

/**
 * Datos de una modalidad. `undefined` si no existe.
 * @param {string} id
 * @returns {ModalityInfo | undefined}
 */
export const getModality = (id) => MODALITIES.find((m) => m.id === id);

/**
 * Distancias por defecto de una modalidad. "Personalizada" (o una desconocida) las deja vacías.
 * @param {string} id
 * @returns {Distances}
 */
export function defaultDistances(id) {
  const m = getModality(id) ?? getModality('custom');
  return { swimDistance: m.swimDistance, bikeDistance: m.bikeDistance, runDistance: m.runDistance };
}

/**
 * Al cambiar de modalidad en el formulario: rellena las tres distancias con los valores por
 * defecto. Con "Personalizada" conserva lo que el admin ya había escrito.
 *
 * @param {Partial<Distances>} current Lo que tiene el formulario.
 * @param {string} modality La modalidad elegida.
 * @returns {Distances}
 */
export function applyModality(current, modality) {
  if (modality === 'custom') {
    return {
      swimDistance: current.swimDistance ?? null,
      bikeDistance: current.bikeDistance ?? null,
      runDistance: current.runDistance ?? null,
    };
  }
  return defaultDistances(modality);
}
