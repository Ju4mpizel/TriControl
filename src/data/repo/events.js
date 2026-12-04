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
