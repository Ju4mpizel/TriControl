import { fromRow } from './rows.js';
import { sb, useLive } from './live.js';
import { unwrap } from './records.js';

/**
 * @typedef {{ id: string, name: string, email: string, globalRole: 'developer' | 'user' }} Profile
 */

/**
 * Perfil de una cuenta. `undefined` mientras carga, `null` si no existe (o no se puede ver).
 * @param {string | null | undefined} userId
 * @returns {Profile | null | undefined}
 */
export function useProfile(userId) {
  return useLive(
    async () => {
      if (!userId) return null;
      const row = unwrap(await sb().from('profiles').select('*').eq('id', userId).maybeSingle());
      return row ? fromRow(row) : null;
    },
    [userId],
    ['profiles'],
  );
}

/**
 * Nombres de varias cuentas (por ejemplo, los jueces de los carriles). Solo devuelve las que
 * la cuenta actual puede ver: las que comparten evento con ella. `undefined` mientras carga.
 * @param {string[]} ids
 * @returns {Map<string, string> | undefined}
 */
export function useProfileNames(ids) {
  const unique = [...new Set(ids)].sort();
  return useLive(
    async () => {
      if (unique.length === 0) return new Map();
      const rows = unwrap(await sb().from('profiles').select('id, full_name').in('id', unique));
      return new Map(rows.map((r) => [r.id, r.full_name]));
    },
    [unique],
    ['profiles'],
    // Cuando otro juez toma un carril aparece un id nuevo: no se vuelve a "cargando".
    { keepPrevious: true },
  );
}
