/**
 * Traducción entre las filas de Supabase (snake_case, horas ISO, dorsal numérico) y los
 * objetos de la app (camelCase, horas en ms, dorsal como texto), para que el dominio y las
 * pantallas no cambien.
 */

/** Columnas con hora (`timestamptz`): en la app van en ms. */
const TIME_KEYS = new Set([
  'scheduled_start_at',
  'captured_at',
  'voided_at',
  'received_at',
  'created_at',
  'updated_at',
]);

/** Columnas que en la app tienen otro nombre. */
const ALIASES = { full_name: 'name' };

const camel = (key) => ALIASES[key] ?? key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const snake = (key) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Fila de Supabase → objeto de la app. Los `null` se omiten (en la app, "sin valor" es
 * `undefined`). Las relaciones incluidas (`participant`, `races`…) también se traducen;
 * `meta` queda tal cual.
 * @param {Record<string, any> | null | undefined} row
 * @returns {any}
 */
export function fromRow(row) {
  if (!isPlainObject(row)) return row;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    if (value === null || value === undefined) continue;
    let v = value;
    if (TIME_KEYS.has(key)) v = Date.parse(value);
    else if (key === 'bib') v = String(value);
    else if (key !== 'meta' && isPlainObject(value)) v = fromRow(value);
    else if (Array.isArray(value) && value.some(isPlainObject)) v = value.map(fromRow);
    out[camel(key)] = v;
  }
  return out;
}

/**
 * Objeto de la app → fila de Supabase. Omite `undefined`, pasa las horas a ISO y el dorsal
 * a número. No traduce `name` a `full_name` (los perfiles no se escriben desde aquí).
 * @param {Record<string, any>} obj
 * @returns {Record<string, any>}
 */
export function toRow(obj) {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    const col = snake(key);
    let v = value;
    if (TIME_KEYS.has(col) && typeof value === 'number') v = new Date(value).toISOString();
    else if (col === 'bib' && value !== null) v = Number(value);
    out[col] = v;
  }
  return out;
}
