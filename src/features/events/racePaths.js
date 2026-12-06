/**
 * Pantalla de natación de una distancia. Se entra por Carril (J5) para todos; el llamado de
 * lista (J4) se suma al flujo del juez principal cuando se construya (paso 10).
 * @param {string} raceId
 * @param {string} [tab]
 */
export function racePath(raceId, tab = 'carril') {
  return `/natacion/${raceId}/${tab}`;
}
