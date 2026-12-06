import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { Flag, Timer, Trophy, Users, Waves } from 'lucide-react';
import { useEvent, useMyRole } from '../../data/repo/events.js';
import { useRace, useRaces, useWave, useWaves } from '../../data/repo/waves.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { usePhase } from '../../app/usePhase.js';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import TabBar from '../../components/ui/TabBar.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';

/** Pantallas de una oleada y el paso de PLAN.md en que llega cada una. */
const SCREENS = {
  carril: { title: 'Mi carril', step: 5, text: 'Aquí eliges tu carril y a quién cronometras.' },
  largada: { title: 'Largada', step: 6, text: 'Aquí das la largada y la detienes si hace falta.' },
  cronometro: { title: 'Cronómetro', step: 7, text: 'Aquí cuentas los largos de tu carril.' },
  podio: { title: 'Podio', step: 8, text: 'Aquí ves los puestos por categoría.' },
  participantes: { title: 'Participantes', step: 9, text: 'Aquí buscas a cualquier nadador.' },
};

const TABS = [
  { key: 'carril', label: 'Carril', icon: Waves },
  { key: 'largada', label: 'Largada', icon: Flag, headOnly: true },
  { key: 'cronometro', label: 'Cronómetro', icon: Timer },
  { key: 'podio', label: 'Podio', icon: Trophy },
  { key: 'participantes', label: 'Participantes', icon: Users },
];

/**
 * Oleada elegida, provisional: la pestaña activa dice qué pantalla llega y en qué paso.
 * Todos entran por Carril; el llamado de lista se suma al flujo del juez principal en el paso 10.
 */
export default function WaveShellPage() {
  usePhase('swim');
  const { waveId, tab } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const wave = useWave(waveId);
  const event = useEvent(wave?.eventId);
  const race = useRace(wave?.raceId);
  const races = useRaces(wave?.eventId);
  const waves = useWaves(wave?.eventId);
  const role = useMyRole(wave?.eventId, user.id);
  const selectEvent = useSessionStore((s) => s.selectEvent);

  if (wave === null) return <NotFound message="Esta oleada ya no existe." />;
  if ([wave, event, race, races, waves, role].includes(undefined)) return null;
  if (!role) return <NotFound message="No estás asignado como juez en este evento." />;

  const isHead = role === 'head_judge';
  const screen = SCREENS[tab];
  if (!screen || (tab === 'largada' && !isHead)) {
    return <Navigate to={`/oleada/${wave.id}/carril`} replace />;
  }

  const tabs = TABS.filter((t) => !t.headOnly || isHead);
  const eyebrow = ['Natación', wave.name, races.length > 1 ? race?.name : null]
    .filter(Boolean)
    .join(' · ');
  const changeWave = () => {
    selectEvent(event.id);
    navigate(waves.length > 1 ? `/eventos/${event.id}/natacion` : `/eventos/${event.id}`);
  };

  return (
    <div className="flex flex-1 flex-col">
      <Screen>
        <TopBar
          back={{ label: waves.length > 1 ? 'Oleadas' : 'Etapa', onClick: changeWave }}
          eyebrow={eyebrow}
          title={screen.title}
          subtitle={event.name}
        />
        <EmptyState className="mt-2">
          {screen.text}
          <br />
          Llega en el paso {screen.step}.
        </EmptyState>
      </Screen>
      <TabBar
        className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur"
        items={tabs}
        value={tab}
        onChange={(key) => navigate(`/oleada/${wave.id}/${key}`, { replace: true })}
      />
    </div>
  );
}
