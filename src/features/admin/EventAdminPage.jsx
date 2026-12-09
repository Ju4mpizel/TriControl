import { useState } from 'react';
import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, RotateCcw, Settings2, Trash2, X } from 'lucide-react';
import {
  deleteEvent,
  removeRegistration,
  resetEventTimes,
  useEventConfig,
} from '../../data/repo/admin.js';
import { useCategories } from '../../data/repo/races.js';
import { useRaceRegistrations } from '../../data/repo/registrations.js';
import { toRepoError } from '../../data/repo/records.js';
import { usePhase } from '../../app/usePhase.js';
import { useToastStore } from '../../app/useToastStore.js';
import { formatClockTime, formatDayLabel, localDate } from '../../domain/dates.js';
import { matchesSwimmer } from '../../domain/laneBoard.js';
import { checkDistance } from '../../domain/validation.js';
import { now } from '../../lib/clock.js';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import SearchField from '../../components/ui/SearchField.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import Tag from '../../components/ui/Tag.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';
import StaffSection from './StaffSection.jsx';

const FADE = { duration: 0.2, ease: 'easeOut' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Resumen de la natación en una línea. */
function swimSummary(race) {
  if (!race) return 'Sin configurar.';
  const parts = [race.name];
  if (race.swimType === 'pool') {
    const check = checkDistance(race.swimDistance, race.poolLength);
    parts.push(`Piscina ${race.poolLength} m`);
    parts.push(
      check.ok ? `${race.swimDistance} m = ${check.lengths} largos` : `${race.swimDistance} m`,
    );
    const lanes = race.laneNumbers ?? [];
    if (lanes.length) {
      parts.push(`carriles ${Math.min(...lanes)}–${Math.max(...lanes)} (máx. ${race.maxPerLane})`);
    }
  } else {
    parts.push(`Aguas abiertas · ${race.swimDistance} m`);
    parts.push(plural(race.openWaterLaps ?? 1, 'vuelta', 'vueltas'));
  }
  if (race.scheduledStartAt != null)
    parts.push(`largada ${formatClockTime(race.scheduledStartAt)}`);
  return parts.join(' · ');
}

/**
 * Administrar un evento (solo developer): configuración, jueces, participantes, reinicio de
 * tiempos (eventos de prueba) y borrar.
 */
export default function EventAdminPage() {
  usePhase(null);
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const config = useEventConfig(eventId);
  const raceId = config?.race?.id;
  const regs = useRaceRegistrations(raceId);
  const categories = useCategories(raceId);
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user.globalRole !== 'developer') return <Navigate to="/eventos" replace />;
  if (config === undefined) return null;
  if (!config) return <NotFound message="Este evento ya no existe." />;

  const { event, race } = config;
  const today = localDate(now());
  const catName = new Map((categories ?? []).map((c) => [c.id, c.name]));
  const visible = (regs ?? []).filter((r) => matchesSwimmer(r, query));

  const run = async (action, done) => {
    setBusy(true);
    try {
      const result = await action();
      setConfirm(null);
      done?.(result);
    } catch (err) {
      showToast(toRepoError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const askDelete = () =>
    setConfirm({
      title: `¿Borrar "${event.name}"?`,
      description: event.isTest
        ? 'Se borra el evento con sus participantes, jueces y tiempos de prueba. No se puede deshacer.'
        : 'Se borra el evento con sus participantes y jueces. No se puede deshacer. Si ya tiene tiempos, no se permite.',
      label: 'Borrar evento',
      onConfirm: () =>
        run(
          () => deleteEvent(event.id),
          () => {
            showToast('Evento borrado.');
            navigate('/admin', { replace: true });
          },
        ),
    });

  const askReset = () =>
    setConfirm({
      title: '¿Reiniciar los tiempos?',
      description:
        'Se anulan todos los registros de tiempo del evento (no se borran: quedan en el historial) y la natación vuelve a "sin largar".',
      label: 'Reiniciar tiempos',
      onConfirm: () =>
        run(
          () => resetEventTimes(event.id, user.id),
          (count) =>
            showToast(
              count
                ? `Tiempos reiniciados: ${plural(count, 'registro anulado', 'registros anulados')}.`
                : 'No había tiempos para reiniciar.',
            ),
        ),
    });

  const askRemove = (reg) =>
    setConfirm({
      title: `¿Quitar al dorsal ${reg.bib}?`,
      description: `${[reg.participant?.firstName, reg.participant?.lastName].filter(Boolean).join(' ')} deja de estar inscrito en este evento.`,
      label: 'Quitar',
      onConfirm: () =>
        run(
          () => removeRegistration(reg.id),
          () => showToast('Participante quitado.'),
        ),
    });

  return (
    <Screen>
      <TopBar
        back={{ label: 'Administración', onClick: () => navigate('/admin') }}
        eyebrow="Administrar"
        title={event.name}
        subtitle={[formatDayLabel(event.date, today), event.location].filter(Boolean).join(' · ')}
        right={event.isTest ? <Tag variant="outline">PRUEBA</Tag> : undefined}
      />

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-[#4F8CFF]">Natación</h2>
            <p className="text-[13px] text-mut">{swimSummary(race)}</p>
            {event.maxParticipants && (
              <p className="text-[13px] text-mut">Cupo: {event.maxParticipants}</p>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="md"
          block
          onClick={() => navigate(`/admin/${event.id}/configuracion`)}
        >
          <Settings2 size={16} aria-hidden="true" />
          Editar configuración
        </Button>
      </Card>

      <StaffSection eventId={event.id} />

      <section aria-label="Participantes" className="flex flex-col gap-2.5">
        <div className="mt-1.5 flex items-baseline justify-between">
          <h2 className="text-[13px] font-semibold text-mut">Participantes</h2>
          {regs && <span className="text-[13px] text-mut">{regs.length}</span>}
        </div>
        <Button
          variant="ghost"
          size="md"
          block
          disabled={!race}
          onClick={() => navigate(`/admin/${event.id}/participantes/nuevo`)}
        >
          <Plus size={16} aria-hidden="true" />
          Agregar participante
        </Button>
        {regs && regs.length > 0 && (
          <SearchField
            label="Buscar participante"
            placeholder="Dorsal o nombre"
            value={query}
            onChange={setQuery}
          />
        )}
        <div className="flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {visible.map((reg) => (
              <motion.div
                key={reg.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
                className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-surface py-1.5 pr-1.5 pl-3.5 text-sm"
              >
                <b className="w-11 font-display text-lg font-bold">{reg.bib}</b>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {[reg.participant?.firstName, reg.participant?.lastName]
                      .filter(Boolean)
                      .join(' ')}
                  </span>
                  <span className="block truncate text-xs text-mut">
                    {[
                      catName.get(reg.categoryId) ?? 'Sin categoría',
                      reg.participant?.club,
                      reg.participant?.userId ? 'cuenta vinculada' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <motion.button
                  type="button"
                  aria-label={`Quitar al dorsal ${reg.bib}`}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => askRemove(reg)}
                  className="flex size-11 flex-none items-center justify-center rounded-xl text-mut"
                >
                  <X size={18} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ))}
          </AnimatePresence>
          {regs && regs.length === 0 && (
            <EmptyState>Todavía no hay participantes inscritos.</EmptyState>
          )}
          {regs && regs.length > 0 && visible.length === 0 && (
            <EmptyState>Nadie coincide con “{query.trim()}”.</EmptyState>
          )}
        </div>
      </section>

      <section aria-label="Zona de riesgo" className="mt-3 flex flex-col gap-2">
        {event.isTest && (
          <Button variant="ghost" size="md" block onClick={askReset}>
            <RotateCcw size={16} aria-hidden="true" />
            Reiniciar tiempos
          </Button>
        )}
        <Button variant="ghost" size="md" block className="!text-danger" onClick={askDelete}>
          <Trash2 size={16} aria-hidden="true" />
          Borrar evento
        </Button>
      </section>

      <Sheet
        open={Boolean(confirm)}
        onClose={() => !busy && setConfirm(null)}
        title={confirm?.title ?? ''}
        description={confirm?.description}
      >
        <Button variant="ghost" disabled={busy} onClick={() => setConfirm(null)}>
          Cancelar
        </Button>
        <Button variant="danger" disabled={busy} onClick={() => confirm?.onConfirm()}>
          {confirm?.label}
        </Button>
      </Sheet>
    </Screen>
  );
}
