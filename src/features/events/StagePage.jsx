import { useNavigate, useOutletContext, useParams } from 'react-router';
import { motion } from 'motion/react';
import { Bike, Footprints, Waves } from 'lucide-react';
import { useEvent, useMyRole } from '../../data/repo/events.js';
import { useWaveOverview } from '../../data/repo/waves.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { useUiStore } from '../../app/useUiStore.js';
import { usePhase } from '../../app/usePhase.js';
import Screen from '../../components/ui/Screen.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from './NotFound.jsx';
import { allWaves, swimDetail } from './swimSummary.js';
import { waveHomePath } from './wavePaths.js';

const PHASES = [
  { id: 'swim', name: 'Natación', color: '#4F8CFF', icon: Waves, enabled: true },
  { id: 'bike', name: 'Ciclismo', color: '#FACC15', icon: Bike, enabled: false },
  { id: 'run', name: 'Running', color: '#4ADE80', icon: Footprints, enabled: false },
];

/** J3 · ¿Dónde vas a estar? */
export default function StagePage() {
  usePhase(null);
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const event = useEvent(eventId);
  const role = useMyRole(eventId, user.id);
  const races = useWaveOverview(eventId);
  const setPhase = useUiStore((s) => s.setPhase);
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

  const chooseSwim = () => {
    setPhase('swim');
    const waves = allWaves(races);
    if (waves.length === 1) {
      selectWave(event.id, waves[0].wave.id);
      navigate(waveHomePath(waves[0].wave.id));
    } else {
      navigate(`/eventos/${event.id}/natacion`);
    }
  };

  return (
    <Screen>
      <TopBar
        back={{ label: 'Eventos', onClick: () => navigate('/eventos') }}
        eyebrow={event.name}
        title="¿Dónde vas a estar?"
        subtitle="Elige la etapa que vas a controlar. La app toma su color."
      />
      <div className="flex flex-col gap-2.5">
        {PHASES.map(({ id, name, color, icon: Icon, enabled }) => (
          <motion.button
            key={id}
            type="button"
            disabled={!enabled}
            whileTap={enabled ? { scale: 0.97 } : undefined}
            onClick={enabled ? chooseSwim : undefined}
            className="flex min-h-24 w-full items-center gap-4 rounded-[22px] border border-line bg-surface p-[18px] text-left text-ink disabled:opacity-50"
          >
            <span
              aria-hidden="true"
              className="flex size-14 flex-none items-center justify-center rounded-[18px] text-black"
              style={{ background: color }}
            >
              <Icon size={28} />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-display text-xl font-semibold">{name}</strong>
              <span className="text-[13px] text-mut">
                {enabled ? swimDetail(races) : 'Próximamente'}
              </span>
            </span>
            {enabled && (
              <span aria-hidden="true" className="text-[22px]">
                ›
              </span>
            )}
          </motion.button>
        ))}
      </div>
      <p className="mt-auto text-center text-xs text-faint">
        Las transiciones T1 y T2 se calculan solas con las marcas de salida y llegada.
      </p>
    </Screen>
  );
}
