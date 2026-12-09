import { useStaffRole } from '../data/repo/events.js';
import { useSessionStore } from './useSessionStore.js';

/**
 * Rol de la cuenta como juez en un evento. El developer no necesita estar asignado: usa el
 * rol de "Ver como" (como Participante todavía no hay vista de juez, así que `null`).
 * `undefined` mientras carga, `null` si no es juez del evento.
 *
 * @param {string | null | undefined} eventId
 * @param {import('../data/repo/users.js').Profile} user
 * @returns {'judge' | 'head_judge' | null | undefined}
 */
export function useEventRole(eventId, user) {
  const viewAs = useSessionStore((s) => s.viewAs);
  const isDeveloper = user.globalRole === 'developer';
  const staffRole = useStaffRole(isDeveloper ? null : eventId, user.id);
  if (isDeveloper) return viewAs === 'participant' ? null : viewAs;
  return staffRole;
}

/**
 * Rol del developer para listas de eventos: el de "Ver como", o `null` para el resto.
 * @param {import('../data/repo/users.js').Profile} user
 * @returns {'judge' | 'head_judge' | null}
 */
export function useViewAsRole(user) {
  const viewAs = useSessionStore((s) => s.viewAs);
  if (user.globalRole !== 'developer' || viewAs === 'participant') return null;
  return viewAs;
}
