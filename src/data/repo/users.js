import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

/**
 * Busca un usuario por correo (sin distinguir mayúsculas).
 * @param {string} email
 * @returns {Promise<import('../db.js').User | null>}
 */
export async function findUserByEmail(email) {
  const clean = String(email ?? '')
    .trim()
    .toLowerCase();
  if (!clean) return null;
  return (await db.users.where('email').equals(clean).first()) ?? null;
}

/**
 * Un usuario. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} userId
 */
export function useUser(userId) {
  return useLiveQuery(
    async () => (userId ? ((await db.users.get(userId)) ?? null) : null),
    [userId],
  );
}

/** Todos los usuarios, por nombre. `undefined` mientras carga. */
export function useUsers() {
  return useLiveQuery(
    async () => (await db.users.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [],
  );
}
