import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

/**
 * Un evento. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} eventId
 */
export function useEvent(eventId) {
  return useLiveQuery(
    async () => (eventId ? ((await db.events.get(eventId)) ?? null) : null),
    [eventId],
  );
}

/**
 * Eventos en los que el usuario es juez o juez principal, ordenados por fecha.
 * @param {string} userId
 * @returns {Promise<{ event: import('../db.js').TriEvent, role: 'judge' | 'head_judge' }[]>}
 */
export async function listEventsForUser(userId) {
  if (!userId) return [];
  const staff = await db.eventStaff.where('userId').equals(userId).toArray();
  const events = await db.events.bulkGet(staff.map((s) => s.eventId));
  return staff
    .map((s, i) => ({ event: events[i], role: s.role }))
    .filter((x) => x.event)
    .sort((a, b) => a.event.date.localeCompare(b.event.date));
}

/**
 * Hook de `listEventsForUser`. `undefined` mientras carga.
 * @param {string | null | undefined} userId
 */
export function useEventsForUser(userId) {
  return useLiveQuery(() => listEventsForUser(userId), [userId]);
}

/**
 * Jueces de un evento con su rol.
 * @param {string} eventId
 * @returns {Promise<import('../db.js').EventStaff[]>}
 */
export function listEventStaff(eventId) {
  return db.eventStaff.where('eventId').equals(eventId).toArray();
}

/**
 * Hook de `listEventStaff`. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useEventStaff(eventId) {
  return useLiveQuery(async () => (eventId ? listEventStaff(eventId) : []), [eventId]);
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
 * Eventos de la pantalla "Tus eventos". El admin ve todos (para administrarlos); un juez, solo
 * aquellos en los que está asignado. Cada uno con la primera hora de largada programada, los
 * nombres de sus distancias y la cantidad de inscritos.
 *
 * @param {string | null | undefined} userId
 * @returns {Promise<HomeEvent[]>}
 */
export async function listHomeEvents(userId) {
  if (!userId) return [];
  const user = await db.users.get(userId);
  if (!user) return [];
  const isAdmin = user.globalRole === 'admin';
  const staff = await db.eventStaff.where('userId').equals(userId).toArray();
  const roleByEvent = new Map(staff.map((s) => [s.eventId, s.role]));
  const events = isAdmin
    ? await db.events.toArray()
    : (await db.events.bulkGet(staff.map((s) => s.eventId))).filter(Boolean);

  const rows = await Promise.all(
    events.map(async (event) => {
      const [races, waves, registrationCount] = await Promise.all([
        db.races.where('eventId').equals(event.id).sortBy('name'),
        db.waves.where('eventId').equals(event.id).toArray(),
        db.registrations.where('eventId').equals(event.id).count(),
      ]);
      const starts = waves.map((w) => w.scheduledStartAt).filter((t) => t != null);
      return {
        event,
        role: roleByEvent.get(event.id) ?? null,
        canAdmin: isAdmin,
        firstStartAt: starts.length ? Math.min(...starts) : null,
        raceNames: races.map((r) => r.name),
        registrationCount,
      };
    }),
  );
  return rows.sort(
    (a, b) =>
      a.event.date.localeCompare(b.event.date) ||
      (a.firstStartAt ?? Infinity) - (b.firstStartAt ?? Infinity),
  );
}

/**
 * Hook de `listHomeEvents`. `undefined` mientras carga.
 * @param {string | null | undefined} userId
 */
export function useHomeEvents(userId) {
  return useLiveQuery(() => listHomeEvents(userId), [userId]);
}

/**
 * Rol del usuario como juez en un evento. `undefined` mientras carga, `null` si no está asignado.
 * @param {string | null | undefined} eventId
 * @param {string | null | undefined} userId
 * @returns {'judge' | 'head_judge' | null | undefined}
 */
export function useMyRole(eventId, userId) {
  return useLiveQuery(async () => {
    if (!eventId || !userId) return null;
    const staff = await db.eventStaff.where({ eventId, userId }).first();
    return staff?.role ?? null;
  }, [eventId, userId]);
}
