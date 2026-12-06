/**
 * Primera pantalla de una oleada: Carril (J5) para todos. El llamado de lista (J4) se suma al
 * flujo del juez principal cuando se construya (paso 10).
 * @param {string} waveId
 */
export function waveHomePath(waveId) {
  return `/oleada/${waveId}/carril`;
}
