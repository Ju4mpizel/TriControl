import { buildTestEvent, toBundleRows } from '../testEvent.js';
import { notifyTables, sb } from './live.js';
import { unwrap } from './records.js';
import { now } from '../../lib/clock.js';

/**
 * "Crear evento de prueba" (solo developer): crea en Supabase, en una sola transacción, un
 * evento como el Triatlón Departamental con `isTest`, y deja a quien lo crea como juez
 * principal.
 * @param {string} userId
 * @returns {Promise<string>} id del evento nuevo.
 */
export async function createTestEvent(userId) {
  const bundle = toBundleRows(buildTestEvent({ at: now(), userId }));
  const eventId = unwrap(await sb().rpc('create_event_bundle', { bundle }));
  notifyTables(['events', 'races', 'registrations', 'event_staff']);
  return eventId;
}
