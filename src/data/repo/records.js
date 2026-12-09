import { now } from '../../lib/clock.js';
import { newId } from '../../lib/ids.js';

/** Error de una regla de datos, con un código estable para la interfaz. */
export class RepoError extends Error {
  /**
   * @param {string} code
   * @param {string} message Texto listo para mostrar al juez.
   */
  constructor(code, message) {
    super(message);
    this.name = 'RepoError';
    this.code = code;
  }
}

/**
 * Completa un registro nuevo con `id`, `createdAt` y `updatedAt`.
 * @template T
 * @param {T} fields
 * @param {number} [at]
 * @returns {T & { id: string, createdAt: number, updatedAt: number }}
 */
export function newRecord(fields, at = now()) {
  return { id: newId(), ...fields, createdAt: at, updatedAt: at };
}

export const OFFLINE_MESSAGE = 'Sin conexión. Revisa tu internet e intenta de nuevo.';

/**
 * Traduce un error de Supabase a un `RepoError` con texto para el juez.
 * Los triggers de la base mandan el código en `hint` (ver supabase/migrations).
 *
 * @param {{ message?: string, code?: string, hint?: string | null, details?: string } | Error} error
 * @param {Record<string, string>} [duplicates] Mensaje para una clave repetida (código 23505).
 * @returns {RepoError}
 */
export function toRepoError(error, duplicates = {}) {
  if (error instanceof RepoError) return error;
  const { message = '', code, hint } = /** @type {any} */ (error ?? {});
  if (hint && /^[A-Z_]+$/.test(hint)) return new RepoError(hint, message);
  if (code === '23505') {
    return new RepoError('DUPLICATE', duplicates.message ?? 'Ese dato ya está guardado.');
  }
  if (code === '42501' || code === 'PGRST301') {
    return new RepoError('FORBIDDEN', 'No tienes permiso para hacer esto.');
  }
  if (/fetch|network|Load failed/i.test(message)) return new RepoError('OFFLINE', OFFLINE_MESSAGE);
  return new RepoError('UNKNOWN', message || 'Algo salió mal. Intenta de nuevo.');
}

/**
 * Devuelve `data` de una respuesta de Supabase o lanza el error traducido.
 * @template T
 * @param {{ data: T, error: any }} response
 * @param {Record<string, string>} [duplicates]
 * @returns {T}
 */
export function unwrap({ data, error }, duplicates) {
  if (error) throw toRepoError(error, duplicates);
  return data;
}
