import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { motion } from 'motion/react';
import { useEvent } from '../../data/repo/events.js';
import { useEventRole } from '../../app/useEventRole.js';
import { useRaceOverview } from '../../data/repo/races.js';
import { getModality } from '../../domain/modalities.js';
import { usePhase } from '../../app/usePhase.js';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Pill from '../../components/ui/Pill.jsx';
import Screen from '../../components/ui/Screen.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from './NotFound.jsx';
import { racePath } from './racePaths.js';

/** @type {Record<import('../../data/repo/races.js').StartDisplayStatus, [string, 'idle' | 'acc' | 'live' | 'ok']>} */
const STATUS = {
  idle: ['Sin largar', 'idle'],
  countdown: ['Cuenta regresiva', 'acc'],
  running: ['En curso', 'acc'],
  stopped: ['Detenida', 'live'],
  finished: ['Terminada', 'ok'],
};

/**
 * J3 · ¿Qué distancia vas a controlar? Solo aparece si el evento tiene dos o más distancias;
 * con una, la etapa lleva directo a las pestañas.
 */
export default function RacePickerPage() {
  usePhase('swim');
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const event = useEvent(eventId);
  const role = useEventRole(eventId, user);
  const races = useRaceOverview(eventId);

  if (event === undefined || role === undefined || races === undefined) return null;
  if (!event || !role) {
    return (
      <NotFound
        message={
          event ? 'No estás asignado como juez en este evento.' : 'Este evento ya no existe.'
        }
      />
    );
  }
  if (races.length === 1) return <Navigate to={racePath(races[0].race.id)} replace />;

  return (
    <Screen>
      <TopBar
        back={{ label: 'Etapa', onClick: () => navigate(`/eventos/${event.id}`) }}
        eyebrow={`Natación · ${event.name}`}
        title="¿Qué distancia vas a controlar?"
        subtitle="Cada distancia larga por separado."
      />
      {races.length === 0 && <EmptyState>Este evento todavía no tiene distancias.</EmptyState>}
      <div className="flex flex-col gap-2.5">
        {races.map(({ race, lengths, swimmers, status }) => {
          const [statusLabel, tone] = STATUS[status];
          const modality = getModality(race.modality)?.label;
          return (
            <motion.button
              key={race.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate(racePath(race.id))}
              className="flex w-full flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-4 text-left text-ink"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-display text-xl leading-[1.2] font-semibold">
                    {race.name}
                  </span>
                  {modality && modality !== race.name && (
                    <span className="text-[13px] text-mut">{modality}</span>
                  )}
                </span>
                <Pill tone={tone} strong={status !== 'idle'}>
                  {statusLabel}
                </Pill>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-mut">
                <span className="tnum">{race.swimDistance} m</span>
                {lengths && <span className="tnum">{lengths} largos</span>}
                <span>
                  {swimmers} {swimmers === 1 ? 'nadador' : 'nadadores'}
                </span>
                <span aria-hidden="true" className="ml-auto font-semibold text-ink">
                  ›
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </Screen>
  );
}
