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
