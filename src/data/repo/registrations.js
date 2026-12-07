import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { checkBibAvailable, checkSameRace, normalizeBib } from '../../domain/constraints.js';
import { now } from '../../lib/clock.js';
import { newRecord, RepoError } from './records.js';

/**
 * Inscribe a un participante en una distancia del evento.
 * Falla con `BIB_TAKEN` si el dorsal ya existe, o si la largada o la categoría son de otra
 * distancia (`WAVE_OTHER_RACE`, `CATEGORY_OTHER_RACE`).
 *
 * @param {{ eventId: string, raceId: string, participantId: string, categoryId: string, waveId: string, bib: string, capColor?: string }} input
 * @returns {Promise<import('../db.js').Registration>}
 */
export function createRegistration(input) {
  return db.transaction('rw', db.registrations, db.waves, db.categories, async () => {
    const [wave, category] = await Promise.all([
      db.waves.get(input.waveId),
      db.categories.get(input.categoryId),
    ]);
    const sameRace = checkSameRace(input.raceId, wave, category);
    if (!sameRace.ok) throw new RepoError(sameRace.code, sameRace.message);
    const existing = await db.registrations.where('eventId').equals(input.eventId).toArray();
    const check = checkBibAvailable(existing, input);
    if (!check.ok) throw new RepoError(check.code, check.message);
    const record = newRecord({ ...input, bib: normalizeBib(input.bib), status: 'registered' });
    await db.registrations.add(record);
    return record;
  });
}

/**
 * Cambia el gorro de un nadador. `null` lo deja sin gorro. Falla con `NOT_FOUND`.
 * @param {string} registrationId
 * @param {string | null} capColor Nombre de la paleta ("Amarillo") o hex.
 */
export async function setCapColor(registrationId, capColor) {
  const changed = await db.registrations.update(registrationId, {
    capColor: capColor || undefined,
    updatedAt: now(),
  });
  if (!changed) throw new RepoError('NOT_FOUND', 'Esta inscripción ya no existe.');
}

/**
 * Inscripciones de una largada con los datos del participante. `undefined` mientras carga.
 * @param {string | null | undefined} waveId
 */
export function useWaveRegistrations(waveId) {
  return useLiveQuery(async () => {
    if (!waveId) return [];
    const regs = await db.registrations.where('waveId').equals(waveId).toArray();
    return withParticipants(regs);
  }, [waveId]);
}

/**
 * Inscripciones de un evento con los datos del participante. `undefined` mientras carga.
 * @param {string | null | undefined} eventId
 */
export function useEventRegistrations(eventId) {
  return useLiveQuery(async () => {
    if (!eventId) return [];
    const regs = await db.registrations.where('eventId').equals(eventId).toArray();
    return withParticipants(regs);
  }, [eventId]);
}

async function withParticipants(regs) {
  const people = await db.participants.bulkGet(regs.map((r) => r.participantId));
  return regs
    .map((r, i) => ({ ...r, participant: people[i] ?? null }))
    .sort((a, b) => a.bib.localeCompare(b.bib, 'es', { numeric: true }));
}
