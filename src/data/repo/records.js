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
