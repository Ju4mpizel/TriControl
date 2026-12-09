/**
 * Administración mínima (paso 7, solo developer): configuración del evento, participantes a
 * mano, jueces y eventos de prueba. Los permisos los garantiza RLS en Supabase.
 */

import { db } from '../db.js';
import { fromRow, toRow } from './rows.js';
import { notifyTables, sb, useLive } from './live.js';
import { RepoError, unwrap } from './records.js';
import { now } from '../../lib/clock.js';
import { newId } from '../../lib/ids.js';
import { defaultCategories } from '../../domain/categories.js';
import { toEventConfig } from '../../domain/eventForm.js';
import { toRegistration } from '../../domain/participantForm.js';

export const NO_ACCOUNT_MESSAGE = 'Esa persona todavía no creó su cuenta en TriControl.';
export const RESET_REASON = 'Reinicio del evento de prueba';

/**
 * @typedef {{
 *   event: import('../db.js').TriEvent,
 *   race: import('../db.js').Race | null,
 *   checkpoints: { id: string, raceId: string, position: number, name: string, distanceFromStart: number, isExit?: boolean }[],
 * }} EventConfig
 */

/**
 * Configuración de un evento para el formulario A2: el evento, su (primera) distancia y sus
 * puntos de control. `undefined` mientras carga, `null` si no existe.
 * @param {string | null | undefined} eventId
 * @returns {EventConfig | null | undefined}
 */
export function useEventConfig(eventId) {
  return useLive(
    async () => {
      if (!eventId) return null;
      const row = unwrap(
        await sb()
          .from('events')
          .select('*, races(*, swim_checkpoints(*))')
          .eq('id', eventId)
          .maybeSingle(),
      );
      if (!row) return null;
      const { races = [], ...event } = fromRow(row);
      const sorted = [...races].sort((a, b) => a.createdAt - b.createdAt);
      const { swimCheckpoints = [], ...race } = sorted[0] ?? {};
      return { event, race: sorted[0] ? race : null, checkpoints: swimCheckpoints };
    },
    [eventId],
    ['events', 'races', 'swim_checkpoints'],
  );
}

/**
 * Crea o edita un evento con el formulario A2, en una sola transacción. Al crearlo, su
 * distancia recibe las categorías por defecto (Damas y Varones en 18–29, 30–39 y 40+).
 *
 * @param {import('../../domain/eventForm.js').EventForm} form Ya validado.
 * @param {{ eventId?: string, raceId?: string }} [existing] Ids si se está editando.
 * @returns {Promise<string>} id del evento.
 */
export async function saveEvent(form, existing = {}) {
  const creating = !existing.eventId;
  const eventId = existing.eventId ?? newId();
  const raceId = existing.raceId ?? newId();
  const { event, race, checkpoints } = toEventConfig(form, { eventId, raceId, newId });
  const categories = creating
    ? defaultCategories().map((c) => ({ id: newId(), raceId, ...c }))
    : [];
  const config = {
    event: toRow(event),
    race: toRow(race),
    checkpoints: checkpoints.map(toRow),
    categories: categories.map(toRow),
  };
  const id = unwrap(await sb().rpc('save_event_config', { config }));
  notifyTables(['events', 'races', 'swim_checkpoints', 'categories']);
  return id;
}

/**
 * Borra un evento con todo lo suyo. La base no lo permite si es un evento real con tiempos.
 * @param {string} eventId
 */
export async function deleteEvent(eventId) {
  const rows = unwrap(await sb().from('events').delete().eq('id', eventId).select('id'));
  if (rows.length === 0) throw new RepoError('NOT_FOUND', 'Este evento ya no existe.');
  await db.timingEvents.where('eventId').equals(eventId).delete();
  notifyTables(['events', 'races', 'registrations', 'event_staff']);
}

/**
 * "Reiniciar tiempos" de un evento de prueba: anula (no borra) todos sus registros de tiempo,
 * en Supabase y en este dispositivo, con motivo, quién y cuándo. La natación vuelve a
 * "sin largar".
 * @param {string} eventId
 * @param {string} userId Quién reinicia.
 * @returns {Promise<number>} Registros anulados.
 */
export async function resetEventTimes(eventId, userId) {
  const remote = unwrap(await sb().rpc('reset_event_times', { p_event: eventId }));
  const at = now();
  const local = await db.timingEvents
    .where('eventId')
    .equals(eventId)
    .filter((e) => !e.voided)
    .modify({ voided: true, voidedBy: userId, voidedAt: at, voidReason: RESET_REASON });
  notifyTables(['timing_events', 'registrations']);
  return Math.max(remote ?? 0, local);
}

/**
 * Alta manual de un participante con su inscripción.
 * @param {import('../../domain/participantForm.js').ParticipantForm} form Ya validado.
 * @param {{ eventId: string, raceId: string }} where
 */
export async function addParticipant(form, { eventId, raceId }) {
  const { participant, registration } = toRegistration(form, {
    eventId,
    raceId,
    participantId: newId(),
    registrationId: newId(),
  });
  const payload = { participant: toRow(participant), registration: toRow(registration) };
  const id = unwrap(await sb().rpc('add_registration', { payload }), {
    message: `El dorsal ${registration.bib} ya está en uso en este evento.`,
  });
  notifyTables(['registrations', 'participants']);
  return id;
}

/**
 * Quita a un participante del evento (borra su inscripción). La base no lo permite si ya tiene
 * tiempos en un evento real.
 * @param {string} registrationId
 */
export async function removeRegistration(registrationId) {
  unwrap(await sb().from('registrations').delete().eq('id', registrationId));
  notifyTables(['registrations']);
}

/**
 * @typedef {{ id: string, eventId: string, userId: string, role: 'judge' | 'head_judge', profile?: { name?: string, email?: string } }} StaffMember
 */

/**
 * Jueces de un evento con su nombre y correo. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 * @returns {StaffMember[] | undefined}
 */
export function useEventStaff(eventId) {
  return useLive(
    async () => {
      if (!eventId) return [];
      const rows = unwrap(
        await sb()
          .from('event_staff')
          .select('*, profile:profiles(full_name, email)')
          .eq('event_id', eventId),
      );
      return rows
        .map(fromRow)
        .sort(
          (a, b) =>
            (a.role === 'head_judge' ? 0 : 1) - (b.role === 'head_judge' ? 0 : 1) ||
            (a.profile?.name ?? '').localeCompare(b.profile?.name ?? '', 'es'),
        );
    },
    [eventId],
    ['event_staff', 'profiles'],
  );
}

/**
 * Asigna una cuenta al evento como juez o juez principal, por su correo. Si ya estaba
 * asignada, cambia su rol. Si el correo no tiene cuenta, lo dice claro.
 * @param {string} eventId
 * @param {string} email
 * @param {'judge' | 'head_judge'} role
 * @returns {Promise<string>} Nombre de la persona.
 */
export async function addStaffByEmail(eventId, email, role) {
  const found = unwrap(await sb().rpc('profile_by_email', { p_email: email.trim() }));
  const profile = found?.[0];
  if (!profile) throw new RepoError('NO_ACCOUNT', NO_ACCOUNT_MESSAGE);
  unwrap(
    await sb()
      .from('event_staff')
      .upsert({ event_id: eventId, user_id: profile.id, role }, { onConflict: 'event_id,user_id' }),
  );
  notifyTables(['event_staff']);
  return profile.full_name || profile.email;
}

/**
 * Quita a un juez del evento.
 * @param {string} staffId
 */
export async function removeStaff(staffId) {
  unwrap(await sb().from('event_staff').delete().eq('id', staffId));
  notifyTables(['event_staff']);
}
