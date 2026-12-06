import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { useEvent } from '../../data/repo/events.js';
import { usePhase } from '../../app/usePhase.js';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';

/** Administración de un evento, provisional hasta el paso 11. Solo para el admin. */
export default function AdminPlaceholderPage() {
  usePhase(null);
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const event = useEvent(eventId);

  if (user.globalRole !== 'admin') return <Navigate to="/eventos" replace />;
  if (event === undefined) return null;
  if (!event) return <NotFound message="Este evento ya no existe." />;

  return (
    <Screen>
      <TopBar
        back={{ label: 'Eventos', onClick: () => navigate('/eventos') }}
        eyebrow="Administrar"
        title={event.name}
        subtitle={event.location}
      />
      <EmptyState className="mt-2">
        Aquí vas a configurar distancias, categorías, oleadas, participantes y jueces.
        <br />
        La administración llega en el paso 11.
      </EmptyState>
    </Screen>
  );
}
