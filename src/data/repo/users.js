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

/**
 * Rol que muestra la app para un usuario: administración, juez principal (si lo es en algún
 * evento) o juez.
 * @typedef {'admin' | 'head_judge' | 'judge' | null} AppRole
 */

const ROLE_ORDER = { admin: 0, head_judge: 1, judge: 2 };

/**
 * Cuentas del dispositivo para entrar con un toque en la pantalla de ingreso: cada usuario con
 * su rol. Primero administración, después juez principal y jueces, por nombre.
 * @returns {Promise<{ user: import('../db.js').User, role: AppRole }[]>}
 */
export async function listTestAccounts() {
  const [users, staff] = await Promise.all([db.users.toArray(), db.eventStaff.toArray()]);
  const roleOf = (user) => {
    if (user.globalRole === 'admin') return 'admin';
    const mine = staff.filter((s) => s.userId === user.id);
    if (mine.some((s) => s.role === 'head_judge')) return 'head_judge';
    return mine.length ? 'judge' : null;
  };
  return users
    .map((user) => ({ user, role: roleOf(user) }))
    .sort(
      (a, b) =>
        (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) ||
        a.user.name.localeCompare(b.user.name, 'es'),
    );
}

/** Hook de `listTestAccounts`. `undefined` mientras carga. */
export function useTestAccounts() {
  return useLiveQuery(listTestAccounts, []);
}
