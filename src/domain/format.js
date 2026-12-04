/**
 * Formatea una duración en milisegundos. Trunca, nunca redondea.
 * Los minutos no se cortan en 60: 61 minutos se muestran "61:00".
 *
 * @param {number} ms Duración en milisegundos (los negativos cuentan como 0).
 * @param {{ tenths?: boolean }} [options] `tenths: true` agrega la décima (`mm:ss.d`).
 * @returns {string} `mm:ss` o `mm:ss.d`.
 */
export function formatDuration(ms, { tenths = false } = {}) {
  const safe = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  const base = `${minutes}:${seconds}`;
  return tenths ? `${base}.${Math.floor((safe % 1000) / 100)}` : base;
}

/**
 * Parcial o ritmo corto, sin cero a la izquierda en los minutos: 41,29 s → `0:41.2`.
 * Trunca, nunca redondea.
 *
 * @param {number} ms
 * @returns {string} `m:ss.d`
 */
export function formatSplit(ms) {
  return formatDuration(ms, { tenths: true }).replace(/^0(?=\d:)/, '');
}

/**
 * Ritmo por 100 m: `1:52.3 /100 m`.
 * @param {number | null} msPer100
 * @returns {string} Vacío si no hay ritmo.
 */
export function formatPace(msPer100) {
  return msPer100 == null ? '' : `${formatSplit(msPer100)} /100 m`;
}

/**
 * Diferencia con el primero: `+0:12`. Trunca al segundo.
 * @param {number | null} gapMs
 * @returns {string} Vacío para el primero o sin tiempo.
 */
export function formatGap(gapMs) {
  if (!gapMs || gapMs < 0) return '';
  return `+${formatDuration(gapMs).replace(/^0(?=\d:)/, '')}`;
}
