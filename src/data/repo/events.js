import { fromRow } from './rows.js';
import { sb, useLive } from './live.js';
import { unwrap } from './records.js';

/**
 * Un evento. `undefined` mientras carga, `null` si no existe o no se puede ver.
 * @param {string | null | undefined} eventId
 * @returns {import('../db.js').TriEvent | null | undefined}
 */
export function useEvent(eventId) {
  return useLive(
    async () => {
      if (!eventId) return null;
      const row = unwrap(await sb().from('events').select('*').eq('id', eventId).maybeSingle());
      return row ? fromRow(row) : null;
    },
    [eventId],
    ['events'],
  );
}

/**
 * @typedef {{
 *   event: import('../db.js').TriEvent,
 *   role: 'judge' | 'head_judge' | null,
 *   canAdmin: boolean,
 *   firstStartAt: number | null,
 *   raceNames: string[],
 *   registrationCount: number,
 * }} HomeEvent
 */

/**
 * Eventos de la pantalla "Tus eventos".
 * - Developer: todos, con el rol elegido en "Ver como" (no necesita estar asignado).
 * - Usuario: solo aquellos en los que es juez o juez principal.
 * Cada uno con la primera hora de largada programada, los nombres de sus distancias y la
 * cantidad de inscritos.
 *
 * @param {import('./users.js').Profile | null | undefined} user
 * @param {'judge' | 'head_judge' | null} viewAs Rol del developer en "Ver como".
 * @returns {Promise<HomeEvent[]>}
 */
export async function listHomeEvents(user, viewAs) {
  if (!user) return [];
  const isDeveloper = user.globalRole === 'developer';
  const base = 'id, name, date, location, status, is_test, max_participants';
  const nested = 'races(name, scheduled_start_at), registrations(count)';
  const query = isDeveloper
    ? sb().from('events').select(`${base}, ${nested}`)
    : sb()
        .from('events')
        .select(`${base}, ${nested}, event_staff!inner(role, user_id)`)
        .eq('event_staff.user_id', user.id);
  const rows = unwrap(await query);

  return rows
    .map((row) => {
      const { races = [], registrations = [], eventStaff = [], ...event } = fromRow(row);
      const starts = races.map((r) => r.scheduledStartAt).filter((t) => t != null);
      return {
        event,
        role: isDeveloper ? viewAs : (eventStaff[0]?.role ?? null),
        canAdmin: isDeveloper,
        firstStartAt: starts.length ? Math.min(...starts) : null,
        raceNames: races.map((r) => r.name).sort((a, b) => a.localeCompare(b, 'es')),
        registrationCount: registrations[0]?.count ?? 0,
      };
    })
    .sort(
      (a, b) =>
        a.event.date.localeCompare(b.event.date) ||
        (a.firstStartAt ?? Infinity) - (b.firstStartAt ?? Infinity),
    );
}

/**
 * Hook de `listHomeEvents`. `undefined` mientras carga.
 * @param {import('./users.js').Profile | null | undefined} user
 * @param {'judge' | 'head_judge' | null} viewAs
 */
export function useHomeEvents(user, viewAs) {
  return useLive(
    () => listHomeEvents(user, viewAs),
    [user?.id, user?.globalRole, viewAs],
    ['events', 'races', 'registrations', 'event_staff'],
  );
}

/**
 * Rol de la cuenta como juez en un evento, según `event_staff`. `undefined` mientras carga,
 * `null` si no está asignada. (El rol del developer lo decide "Ver como": ver
 * `app/useEventRole.js`.)
 * @param {string | null | undefined} eventId
 * @param {string | null | undefined} userId
 * @returns {'judge' | 'head_judge' | null | undefined}
 */
export function useStaffRole(eventId, userId) {
  return useLive(
    async () => {
      if (!eventId || !userId) return null;
      const row = unwrap(
        await sb()
          .from('event_staff')
          .select('role')
          .eq('event_id', eventId)
          .eq('user_id', userId)
          .maybeSingle(),
      );
      return row?.role ?? null;
    },
    [eventId, userId],
    ['event_staff'],
  );
}
