import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { checkBibAvailable, normalizeBib } from '../../domain/constraints.js';
import { newRecord, RepoError } from './records.js';

/**
 * Inscribe a un participante en un evento. Falla con `BIB_TAKEN` si el dorsal ya existe.
 *
 * @param {{ eventId: string, participantId: string, categoryId: string, waveId: string, bib: string, capColor?: string }} input
 * @returns {Promise<import('../db.js').Registration>}
 */
export function createRegistration(input) {
  return db.transaction('rw', db.registrations, async () => {
    const existing = await db.registrations.where('eventId').equals(input.eventId).toArray();
    const check = checkBibAvailable(existing, input);
    if (!check.ok) throw new RepoError(check.code, check.message);
    const record = newRecord({ ...input, bib: normalizeBib(input.bib), status: 'registered' });
    await db.registrations.add(record);
    return record;
  });
}

/**
 * Inscripciones de una oleada con los datos del participante. `undefined` mientras carga.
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
