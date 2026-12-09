import { fromRow } from './rows.js';
import { notifyTables, sb, useLive } from './live.js';
import { RepoError, unwrap } from './records.js';

/**
 * Cambia el gorro de un nadador. `null` lo deja sin gorro. Falla con `NOT_FOUND` si la
 * inscripción no existe o la cuenta no puede cambiarla.
 * @param {string} registrationId
 * @param {string | null} capColor Nombre de la paleta ("Amarillo") o hex.
 */
export async function setCapColor(registrationId, capColor) {
  const rows = unwrap(
    await sb()
      .from('registrations')
      .update({ cap_color: capColor || null })
      .eq('id', registrationId)
      .select('id'),
  );
  if (rows.length === 0) throw new RepoError('NOT_FOUND', 'Esta inscripción ya no existe.');
  notifyTables(['registrations']);
}

/**
 * Ordena por dorsal (numérico).
 * @param {{ bib: string }[]} regs
 */
export const byBib = (regs) => [...regs].sort((a, b) => Number(a.bib) - Number(b.bib));

/**
 * Inscripciones de una distancia con los datos del participante. `undefined` mientras carga.
 * @param {string | null | undefined} raceId
 * @returns {(import('../db.js').Registration & { participant: import('../db.js').Participant | null })[] | undefined}
 */
export function useRaceRegistrations(raceId) {
  return useLive(
    async () => {
      if (!raceId) return [];
      const rows = unwrap(
        await sb()
          .from('registrations')
          .select('*, participant:participants(*)')
          .eq('race_id', raceId),
      );
      return byBib(rows.map((r) => ({ participant: null, ...fromRow(r) })));
    },
    [raceId],
    ['registrations', 'participants'],
  );
}
