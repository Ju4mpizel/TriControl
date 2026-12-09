import { useNavigate, useOutletContext } from 'react-router';
import { LogOut } from 'lucide-react';
import { useHomeEvents } from '../../data/repo/events.js';
import { groupByDay, localDate } from '../../domain/dates.js';
import { now } from '../../lib/clock.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { usePhase } from '../../app/usePhase.js';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import EventCard from './EventCard.jsx';
import DeveloperPanel from './DeveloperPanel.jsx';
import { useViewAsRole } from '../../app/useEventRole.js';

/** J2 · Tus eventos, agrupados en Hoy, Próximos y Anteriores. */
export default function MyEventsPage() {
  usePhase(null);
  const { user } = useOutletContext();
  const logout = useSessionStore((s) => s.logout);
  const selectEvent = useSessionStore((s) => s.selectEvent);
  const navigate = useNavigate();
  const viewAsRole = useViewAsRole(user);
  const items = useHomeEvents(user, viewAsRole);
  const today = localDate(now());
  const isDeveloper = user.globalRole === 'developer';
  const groups = items ? groupByDay(items, (x) => x.event.date, today) : [];

  return (
    <Screen>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] text-mut">Hola,</div>
          <h1 className="my-0.5 truncate font-display text-[28px] leading-[1.1] font-semibold">
            {user.name.split(' ')[0]}
          </h1>
        </div>
        <Button
          variant="ghost"
          size="md"
          aria-label="Salir"
          className="size-11 !rounded-full !px-0"
          onClick={async () => {
            await logout();
            navigate('/', { replace: true });
          }}
        >
          <LogOut size={18} aria-hidden="true" />
        </Button>
      </div>
      <p className="-mt-1.5 text-[13px] text-mut">Tus eventos</p>

      {isDeveloper && <DeveloperPanel userId={user.id} />}

      {items && items.length === 0 && (
        <EmptyState className="mt-2">
          {isDeveloper
            ? 'Todavía no hay eventos. Crea uno de prueba para empezar.'
            : 'No tienes eventos asignados como juez. Pídele al organizador que te agregue.'}
        </EmptyState>
      )}

      {groups.map((group) => (
        <section key={group.key} className="flex flex-col gap-2.5">
          <h2 className="mt-1.5 text-[13px] font-semibold text-mut">{group.label}</h2>
          {group.items.map((item) => (
            <EventCard
              key={item.event.id}
              item={item}
              today={today}
              onEnter={() => {
                selectEvent(item.event.id);
                navigate(`/eventos/${item.event.id}`);
              }}
              onAdmin={() => navigate(`/admin/${item.event.id}`)}
            />
          ))}
        </section>
      ))}
    </Screen>
  );
}
