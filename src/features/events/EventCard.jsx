import { motion } from 'motion/react';
import { Settings2 } from 'lucide-react';
import { formatClockTime, formatDayLabel } from '../../domain/dates.js';
import Button from '../../components/ui/Button.jsx';
import Tag from '../../components/ui/Tag.jsx';
import { ROLE_LABELS } from './roles.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * Tarjeta de un evento en "Tus eventos".
 * - Como juez (o developer con "Ver como"): se toca para entrar (solo el día del evento o
 *   después).
 * - Como developer: además, botón "Administrar".
 * - Los eventos de prueba llevan la etiqueta "PRUEBA".
 *
 * @param {object} props
 * @param {import('../../data/repo/events.js').HomeEvent} props.item
 * @param {string} props.today `YYYY-MM-DD`
 * @param {() => void} props.onEnter
 * @param {() => void} props.onAdmin
 */
export default function EventCard({ item, today, onEnter, onAdmin }) {
  const { event, role, canAdmin, firstStartAt, raceNames, registrationCount } = item;
  const isToday = event.date === today;
  const isUpcoming = event.date > today;
  const canEnter = Boolean(role) && !isUpcoming;
  const day = formatDayLabel(event.date, today);
  const when = firstStartAt != null ? `${day} · ${formatClockTime(firstStartAt)}` : day;
  const places = [event.location, raceNames.length > 1 ? raceNames.join(', ') : null]
    .filter(Boolean)
    .join(' · ');

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Tag variant={isToday ? 'solid' : 'outline'}>{when}</Tag>
        <span className="flex items-center gap-1.5">
          {event.isTest && <Tag variant="outline">PRUEBA</Tag>}
          <Tag variant="outline">{ROLE_LABELS[role ?? (canAdmin ? 'developer' : 'judge')]}</Tag>
        </span>
      </div>
      <div>
        <div className="font-display text-xl leading-[1.2] font-semibold">{event.name}</div>
        <div className="text-[13px] text-mut">
          {role && isUpcoming ? 'Programado · se abre el día del evento' : places}
        </div>
      </div>
    </>
  );

  if (!role) {
    return (
      <div className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-4 text-sm">
        {body}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] text-mut">
            {plural(registrationCount, 'inscrito', 'inscritos')}
          </span>
          {canAdmin && (
            <Button size="md" variant="white" onClick={onAdmin}>
              <Settings2 size={16} aria-hidden="true" />
              Administrar
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <motion.button
        type="button"
        disabled={!canEnter}
        whileTap={canEnter ? { scale: 0.98 } : undefined}
        onClick={onEnter}
        className="flex w-full flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-4 text-left text-sm text-ink disabled:opacity-50"
      >
        {body}
        {canEnter && (
          <div className="flex items-center justify-between text-[13px] text-mut">
            <span>{plural(registrationCount, 'inscrito', 'inscritos')}</span>
            <span className="font-semibold text-ink">Entrar ›</span>
          </div>
        )}
      </motion.button>
      {canAdmin && (
        <Button size="md" variant="ghost" onClick={onAdmin}>
          <Settings2 size={16} aria-hidden="true" />
          Administrar
        </Button>
      )}
    </div>
  );
}
