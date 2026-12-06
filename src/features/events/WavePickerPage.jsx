import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { motion } from 'motion/react';
import { useEvent, useMyRole } from '../../data/repo/events.js';
import { useWaveOverview } from '../../data/repo/waves.js';
import { formatClockTime } from '../../domain/dates.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { usePhase } from '../../app/usePhase.js';
import { capLabel } from '../../components/ui/caps.js';
import CapIcon from '../../components/ui/CapIcon.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Pill from '../../components/ui/Pill.jsx';
import Screen from '../../components/ui/Screen.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from './NotFound.jsx';
import { allWaves, raceHeading } from './swimSummary.js';
import { waveHomePath } from './wavePaths.js';

/** @type {Record<import('../../data/repo/waves.js').WaveDisplayStatus, [string, 'idle' | 'acc' | 'live' | 'ok']>} */
const STATUS = {
  idle: ['Sin largar', 'idle'],
  countdown: ['Cuenta regresiva', 'acc'],
  running: ['En curso', 'acc'],
  stopped: ['Detenida', 'live'],
  finished: ['Terminada', 'ok'],
};

/** J3 · ¿Qué oleada vas a controlar? Con varias distancias, agrupadas bajo su título. */
export default function WavePickerPage() {
  usePhase('swim');
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const event = useEvent(eventId);
  const role = useMyRole(eventId, user.id);
  const races = useWaveOverview(eventId);
  const selectWave = useSessionStore((s) => s.selectWave);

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

  const waves = allWaves(races);
  if (waves.length === 1) {
    return <Navigate to={waveHomePath(waves[0].wave.id)} replace />;
  }

  const choose = (wave) => {
    selectWave(event.id, wave.id);
    navigate(waveHomePath(wave.id));
  };
  const grouped = races.length > 1;

  return (
    <Screen>
      <TopBar
        back={{ label: 'Etapa', onClick: () => navigate(`/eventos/${event.id}`) }}
        eyebrow={`Natación · ${event.name}`}
        title="¿Qué oleada vas a controlar?"
        subtitle="Puedes cambiarla después."
      />
      {waves.length === 0 && (
        <EmptyState>Este evento todavía no tiene oleadas de natación.</EmptyState>
      )}
      {races
        .filter((r) => r.waves.length > 0)
        .map(({ race, lengths, waves: raceWaves }) => (
          <section key={race.id} className="flex flex-col gap-2.5">
            {grouped && (
              <h2 className="mt-1.5 font-display text-[15px] font-semibold text-mut">
                {raceHeading(race, lengths)}
              </h2>
            )}
            {raceWaves.map(({ wave, swimmers, status }) => {
              const [statusLabel, tone] = STATUS[status];
              return (
                <motion.button
                  key={wave.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => choose(wave)}
                  className="flex w-full flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-4 text-left text-ink"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-xl leading-[1.2] font-semibold">
                      {wave.name}
                    </span>
                    <Pill tone={tone} strong={status !== 'idle'}>
                      {statusLabel}
                    </Pill>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-mut">
                    <span className="inline-flex items-center gap-1.5">
                      <CapIcon color={wave.defaultCapColor} size={18} />
                      Gorro {capLabel(wave.defaultCapColor).toLowerCase()}
                    </span>
                    <span>
                      {swimmers} {swimmers === 1 ? 'nadador' : 'nadadores'}
                    </span>
                    {wave.scheduledStartAt != null && (
                      <span className="tnum">{formatClockTime(wave.scheduledStartAt)}</span>
                    )}
                    <span className="ml-auto font-semibold text-ink">›</span>
                  </div>
                </motion.button>
              );
            })}
          </section>
        ))}
    </Screen>
  );
}
