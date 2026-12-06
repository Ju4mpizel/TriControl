import { useEffect } from 'react';
import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { Flag, Timer, Trophy, Users, Waves } from 'lucide-react';
import { useEvent, useMyRole } from '../../data/repo/events.js';
import { useRace, useRaces } from '../../data/repo/waves.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { usePhase } from '../../app/usePhase.js';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import TabBar from '../../components/ui/TabBar.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';
import { racePath } from '../events/racePaths.js';

/** Pestañas de natación y el paso de PLAN.md en que llega cada una. */
const SCREENS = {
  carril: {
    title: 'Mi carril',
    step: 5,
    text: 'Aquí eliges tu carril, a quién cronometras y su gorro.',
  },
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
 * Natación de una distancia, provisional: la pestaña activa dice qué pantalla llega y en qué
 * paso. Todos entran por Carril; el llamado de lista se suma al flujo del juez principal en el
 * paso 10.
 */
export default function SwimShellPage() {
  usePhase('swim');
  const { raceId, tab } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const race = useRace(raceId);
  const event = useEvent(race?.eventId);
  const races = useRaces(race?.eventId);
  const role = useMyRole(race?.eventId, user.id);
  const selectRace = useSessionStore((s) => s.selectRace);

  useEffect(() => {
    if (race) selectRace(race.eventId, race.id);
  }, [race, selectRace]);

  if (race === null) return <NotFound message="Esta distancia ya no existe." />;
  if ([race, event, races, role].includes(undefined)) return null;
  if (!event) return <NotFound message="Este evento ya no existe." />;
  if (!role) return <NotFound message="No estás asignado como juez en este evento." />;

  const isHead = role === 'head_judge';
  const screen = SCREENS[tab];
  if (!screen || (tab === 'largada' && !isHead)) {
    return <Navigate to={racePath(race.id)} replace />;
  }

  const several = races.length > 1;
  const tabs = TABS.filter((t) => !t.headOnly || isHead);

  return (
    <div className="flex flex-1 flex-col">
      <Screen>
        <TopBar
          back={{
            label: several ? 'Distancias' : 'Etapa',
            onClick: () =>
              navigate(several ? `/eventos/${event.id}/natacion` : `/eventos/${event.id}`),
          }}
          eyebrow={several ? `Natación · ${race.name}` : 'Natación'}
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
        onChange={(key) => navigate(racePath(race.id, key), { replace: true })}
      />
    </div>
  );
}
