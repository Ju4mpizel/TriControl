import { useState } from 'react';
import { Navigate, useNavigate, useOutletContext } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, FlaskConical, Plus } from 'lucide-react';
import { useHomeEvents } from '../../data/repo/events.js';
import { createTestEvent } from '../../data/repo/devTools.js';
import { toRepoError } from '../../data/repo/records.js';
import { usePhase } from '../../app/usePhase.js';
import { useToastStore } from '../../app/useToastStore.js';
import { formatDayLabel, localDate } from '../../domain/dates.js';
import { now } from '../../lib/clock.js';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import Tag from '../../components/ui/Tag.jsx';
import TopBar from '../../components/ui/TopBar.jsx';

const STATUS = {
  draft: 'Borrador',
  scheduled: 'Programado',
  live: 'En curso',
  finished: 'Terminado',
};

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** A1 · Eventos (solo developer): todos los eventos, "Nuevo evento" y "Crear evento de prueba". */
export default function AdminEventsPage() {
  usePhase(null);
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const items = useHomeEvents(user, 'head_judge');
  const [busy, setBusy] = useState(false);
  const today = localDate(now());

  if (user.globalRole !== 'developer') return <Navigate to="/eventos" replace />;

  const createTest = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const id = await createTestEvent(user.id);
      showToast('Evento de prueba creado.');
      navigate(`/admin/${id}`);
    } catch (err) {
      showToast(toRepoError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const sorted = items ? [...items].sort((a, b) => b.event.date.localeCompare(a.event.date)) : [];

  return (
    <Screen>
      <TopBar
        back={{ label: 'Tus eventos', onClick: () => navigate('/eventos') }}
        eyebrow="Developer"
        title="Administración"
        subtitle="Crea y configura eventos, participantes y jueces."
      />
      <div className="flex flex-col gap-2">
        <Button variant="white" size="md" onClick={() => navigate('/admin/nuevo')}>
          <Plus size={16} aria-hidden="true" />
          Nuevo evento
        </Button>
        <Button variant="ghost" size="md" disabled={busy} onClick={createTest}>
          <FlaskConical size={16} aria-hidden="true" />
          {busy ? 'Creando…' : 'Crear evento de prueba'}
        </Button>
      </div>

      {items && items.length === 0 && (
        <EmptyState className="mt-2">Todavía no hay eventos.</EmptyState>
      )}

      <div className="flex flex-col gap-2.5">
        <AnimatePresence initial={false}>
          {sorted.map(({ event, registrationCount }) => (
            <motion.button
              key={event.id}
              layout
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate(`/admin/${event.id}`)}
              className="flex items-center gap-3 rounded-[20px] border border-line bg-surface p-4 text-left"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag variant={event.date === today ? 'solid' : 'outline'}>
                    {formatDayLabel(event.date, today)}
                  </Tag>
                  <Tag variant="outline">{STATUS[event.status] ?? event.status}</Tag>
                  {event.isTest && <Tag variant="outline">PRUEBA</Tag>}
                </div>
                <div className="truncate font-display text-lg leading-[1.2] font-semibold">
                  {event.name}
                </div>
                <div className="truncate text-[13px] text-mut">
                  {[event.location, plural(registrationCount, 'inscrito', 'inscritos')]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <ChevronRight size={18} className="flex-none text-mut" aria-hidden="true" />
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </Screen>
  );
}
