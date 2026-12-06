/**
 * Fechas y horas para mostrar en la interfaz (hora local del celular).
 */

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * Fecha local `YYYY-MM-DD` (no UTC: a las 21:00 en Bolivia sigue siendo "hoy").
 * @param {number} ms
 */
export function localDate(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** @param {string} dateStr `YYYY-MM-DD` */
function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * ¿El evento es hoy, más adelante o ya pasó?
 * @param {string} dateStr `YYYY-MM-DD`
 * @param {string} todayStr `YYYY-MM-DD`
 * @returns {'today' | 'upcoming' | 'past'}
 */
export function dayGroup(dateStr, todayStr) {
  if (dateStr === todayStr) return 'today';
  return dateStr > todayStr ? 'upcoming' : 'past';
}

const GROUP_LABELS = { today: 'Hoy', upcoming: 'Próximos', past: 'Anteriores' };

/**
 * Agrupa en Hoy, Próximos (el más cercano primero) y Anteriores (el más reciente primero).
 * Solo devuelve los grupos que tienen algo.
 *
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string} getDate Fecha `YYYY-MM-DD` de cada elemento.
 * @param {string} todayStr
 * @returns {{ key: 'today' | 'upcoming' | 'past', label: string, items: T[] }[]}
 */
export function groupByDay(items, getDate, todayStr) {
  const groups = { today: [], upcoming: [], past: [] };
  for (const item of items) groups[dayGroup(getDate(item), todayStr)].push(item);
  groups.upcoming.sort((a, b) => getDate(a).localeCompare(getDate(b)));
  groups.past.sort((a, b) => getDate(b).localeCompare(getDate(a)));
  return /** @type {const} */ (['today', 'upcoming', 'past'])
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, label: GROUP_LABELS[key], items: groups[key] }));
}

/**
 * Etiqueta corta del día: "Hoy", "Mañana", "Sáb 19 dic" o "Sáb 19 dic 2025" si es de otro año.
 * @param {string} dateStr `YYYY-MM-DD`
 * @param {string} todayStr `YYYY-MM-DD`
 */
export function formatDayLabel(dateStr, todayStr) {
  if (dateStr === todayStr) return 'Hoy';
  const d = parseDate(dateStr);
  const today = parseDate(todayStr);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (d.getTime() === tomorrow.getTime()) return 'Mañana';
  const base = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === today.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/**
 * Hora local `HH:MM` (24 h).
 * @param {number} ms
 */
export function formatClockTime(ms) {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
