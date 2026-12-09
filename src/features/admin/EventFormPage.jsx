import { useState } from 'react';
import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { saveEvent, useEventConfig } from '../../data/repo/admin.js';
import { toRepoError } from '../../data/repo/records.js';
import { usePhase } from '../../app/usePhase.js';
import { useToastStore } from '../../app/useToastStore.js';
import { localDate } from '../../domain/dates.js';
import {
  COUNTDOWNS,
  emptyEventForm,
  formFromConfig,
  moveItem,
  poolSummary,
  validateEventForm,
} from '../../domain/eventForm.js';
import { MODALITIES, applyModality } from '../../domain/modalities.js';
import { newId } from '../../lib/ids.js';
import { now } from '../../lib/clock.js';
import Button from '../../components/ui/Button.jsx';
import Screen from '../../components/ui/Screen.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import Switch from '../../components/ui/Switch.jsx';
import TextField from '../../components/ui/TextField.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';
import StageBox from './StageBox.jsx';

const num = (n) => (n == null ? '' : String(n));
const toNum = (s) => (/^\d+$/.test(s) ? Number(s) : null);
const FADE = { duration: 0.2, ease: 'easeOut' };
const numeric = { inputMode: 'numeric', autoComplete: 'off' };

/**
 * A2 · Configuración del evento: crear (`/admin/nuevo`) o editar
 * (`/admin/:eventId/configuracion`). Solo developer.
 */
export default function EventFormPage() {
  usePhase(null);
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const config = useEventConfig(eventId);

  if (user.globalRole !== 'developer') return <Navigate to="/eventos" replace />;
  if (!eventId) return <EventForm initial={emptyEventForm(localDate(now()))} />;
  if (config === undefined) return null;
  if (!config) return <NotFound message="Este evento ya no existe." />;
  return (
    <EventForm
      initial={formFromConfig(config)}
      existing={{ eventId: config.event.id, raceId: config.race?.id }}
    />
  );
}

/**
 * @param {object} props
 * @param {import('../../domain/eventForm.js').EventForm} props.initial
 * @param {{ eventId: string, raceId?: string }} [props.existing]
 */
function EventForm({ initial, existing }) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const errors = tried ? validateEventForm(form) : {};
  const pool = poolSummary(form);
  const isPool = form.swimType === 'pool';
  const back = existing ? () => navigate(`/admin/${existing.eventId}`) : () => navigate('/admin');

  /** @param {Partial<typeof form>} patch */
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const field = (key) => ({
    value: form[key],
    onChange: (e) => set({ [key]: e.target.value }),
    error: errors[key],
  });

  const pickModality = (modality) => {
    const d = applyModality(
      {
        swimDistance: toNum(form.swimDistance),
        bikeDistance: toNum(form.bikeDistance),
        runDistance: toNum(form.runDistance),
      },
      modality,
    );
    set({
      modality,
      swimDistance: num(d.swimDistance),
      bikeDistance: num(d.bikeDistance),
      runDistance: num(d.runDistance),
    });
  };

  const setCheckpoint = (i, patch) =>
    set({ checkpoints: form.checkpoints.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    const found = validateEventForm(form);
    const first = Object.values(found)[0];
    if (first) {
      showToast(first);
      return;
    }
    setBusy(true);
    try {
      const id = await saveEvent(form, existing);
      showToast(existing ? 'Cambios guardados.' : 'Evento creado.');
      navigate(`/admin/${id}`, { replace: true });
    } catch (err) {
      showToast(toRepoError(err).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Screen>
        <TopBar
          back={{ label: existing ? 'Evento' : 'Administración', onClick: back }}
          eyebrow="Administrar"
          title={existing ? 'Configuración' : 'Nuevo evento'}
          subtitle="Evento, natación y las etapas que vienen."
        />

        <section aria-label="Evento" className="flex flex-col gap-3.5">
          <TextField label="Nombre" placeholder="Triatlón Departamental" {...field('name')} />
          <div className="grid grid-cols-2 gap-2.5">
            <TextField
              label="Fecha"
              type="date"
              className="[color-scheme:dark]"
              {...field('date')}
            />
            <TextField
              label="Cupo máximo"
              placeholder="Sin límite"
              {...numeric}
              {...field('maxParticipants')}
            />
          </div>
          <TextField label="Lugar" placeholder="Cochabamba" {...field('location')} />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] text-mut">Modalidad</span>
            <div role="group" aria-label="Modalidad" className="flex flex-wrap gap-1.5">
              {MODALITIES.map((m) => {
                const on = form.modality === m.id;
                return (
                  <motion.button
                    key={m.id}
                    type="button"
                    aria-pressed={on}
                    whileTap={on ? undefined : { scale: 0.97 }}
                    onClick={() => pickModality(m.id)}
                    className={`min-h-11 rounded-[14px] border px-3 text-[14px] font-semibold transition-colors duration-200 ${on ? 'border-ink bg-ink text-black' : 'border-line bg-surface text-ink'}`}
                  >
                    {m.label}
                  </motion.button>
                );
              })}
            </div>
          </div>
          <Switch
            label="Evento de prueba"
            hint="Lleva la etiqueta PRUEBA y se pueden reiniciar sus tiempos."
            checked={form.isTest}
            onChange={(isTest) => set({ isTest })}
          />
        </section>

        <StageBox stage="swim" title="Natación">
          <TextField label="Distancia (m)" {...numeric} {...field('swimDistance')} />
          <Segmented
            label="Tipo de natación"
            options={[
              { value: 'pool', label: 'Piscina' },
              { value: 'open_water', label: 'Aguas abiertas' },
            ]}
            value={form.swimType}
            onChange={(swimType) => set({ swimType })}
          />

          <AnimatePresence mode="wait" initial={false}>
            {isPool ? (
              <motion.div
                key="pool"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
                className="flex flex-col gap-3.5"
              >
                <div className="flex flex-col gap-1.5">
                  <TextField label="Largo de piscina (m)" {...numeric} {...field('poolLength')} />
                  {!errors.poolLength && pool.text && (
                    <p className={`text-[13px] ${pool.ok ? 'text-[#4F8CFF]' : 'text-danger'}`}>
                      {pool.text}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] text-mut">Carriles habilitados</span>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <input
                      aria-label="Desde el carril"
                      {...numeric}
                      value={form.laneFrom}
                      onChange={(e) => set({ laneFrom: e.target.value })}
                      className={`h-[52px] min-w-0 rounded-[14px] border bg-surface-2 px-3.5 text-center text-base text-ink outline-none focus:border-ink ${errors.lanes ? 'border-danger' : 'border-line'}`}
                    />
                    <span className="text-[13px] text-mut">al</span>
                    <input
                      aria-label="Hasta el carril"
                      {...numeric}
                      value={form.laneTo}
                      onChange={(e) => set({ laneTo: e.target.value })}
                      className={`h-[52px] min-w-0 rounded-[14px] border bg-surface-2 px-3.5 text-center text-base text-ink outline-none focus:border-ink ${errors.lanes ? 'border-danger' : 'border-line'}`}
                    />
                  </div>
                  {errors.lanes && <p className="text-[13px] text-danger">{errors.lanes}</p>}
                </div>
                <TextField label="Máximo por carril" {...numeric} {...field('maxPerLane')} />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
                className="flex flex-col gap-3.5"
              >
                <TextField label="Vueltas al circuito" {...numeric} {...field('openWaterLaps')} />
                <div className="flex flex-col gap-2">
                  <span className="text-[13px] text-mut">Puntos de control (por vuelta)</span>
                  <AnimatePresence initial={false}>
                    {form.checkpoints.map((c, i) => {
                      const last = i === form.checkpoints.length - 1;
                      return (
                        <motion.div
                          key={c.key}
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={FADE}
                          className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-2 p-2.5"
                        >
                          <div className="flex items-center justify-between text-xs text-mut">
                            <span>
                              Punto {i + 1}
                              {last && ' · salida del agua'}
                            </span>
                            <span className="flex gap-1">
                              <IconButton
                                label={`Subir ${c.name || `punto ${i + 1}`}`}
                                disabled={i === 0}
                                onClick={() =>
                                  set({ checkpoints: moveItem(form.checkpoints, i, -1) })
                                }
                              >
                                <ArrowUp size={16} />
                              </IconButton>
                              <IconButton
                                label={`Bajar ${c.name || `punto ${i + 1}`}`}
                                disabled={last}
                                onClick={() =>
                                  set({ checkpoints: moveItem(form.checkpoints, i, 1) })
                                }
                              >
                                <ArrowDown size={16} />
                              </IconButton>
                              <IconButton
                                label={`Borrar ${c.name || `punto ${i + 1}`}`}
                                onClick={() =>
                                  set({ checkpoints: form.checkpoints.filter((_, j) => j !== i) })
                                }
                              >
                                <Trash2 size={16} />
                              </IconButton>
                            </span>
                          </div>
                          <div className="grid grid-cols-[1fr_96px] gap-2">
                            <input
                              aria-label={`Nombre del punto ${i + 1}`}
                              placeholder={last ? 'Salida' : 'Boya roja'}
                              value={c.name}
                              onChange={(e) => setCheckpoint(i, { name: e.target.value })}
                              className="h-11 min-w-0 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink outline-none placeholder:text-faint focus:border-ink"
                            />
                            <input
                              aria-label={`Metros desde la largada del punto ${i + 1}`}
                              placeholder="m"
                              {...numeric}
                              value={c.distance}
                              onChange={(e) => setCheckpoint(i, { distance: e.target.value })}
                              className="h-11 min-w-0 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink outline-none placeholder:text-faint focus:border-ink"
                            />
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {errors.checkpoints && (
                    <p className="text-[13px] text-danger">{errors.checkpoints}</p>
                  )}
                  <Button
                    variant="ghost"
                    size="md"
                    block
                    onClick={() =>
                      set({
                        checkpoints: [
                          ...form.checkpoints,
                          { key: newId(), name: '', distance: '' },
                        ],
                      })
                    }
                  >
                    <Plus size={16} aria-hidden="true" />
                    Agregar punto de control
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <TextField
            label="Hora de largada (opcional)"
            type="time"
            className="[color-scheme:dark]"
            {...field('startTime')}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] text-mut">Cuenta regresiva</span>
            <Segmented
              label="Cuenta regresiva"
              options={COUNTDOWNS.map((s) => ({ value: s, label: `${s} s` }))}
              value={form.countdownSeconds}
              onChange={(countdownSeconds) => set({ countdownSeconds })}
            />
          </div>
          <TextField
            label={
              isPool
                ? 'Aviso de doble toque: segundos mínimos por largo'
                : 'Aviso de doble toque: segundos mínimos por tramo'
            }
            {...numeric}
            {...field('minSplitSeconds')}
          />
        </StageBox>

        <StageBox stage="bike" title="Ciclismo" soon>
          <TextField label="Distancia (m)" {...numeric} {...field('bikeDistance')} />
        </StageBox>
        <StageBox stage="run" title="Running" soon>
          <TextField label="Distancia (m)" {...numeric} {...field('runDistance')} />
        </StageBox>
      </Screen>

      <div className="sticky bottom-0 z-20 bg-bg/95 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur">
        <Button type="submit" variant="white" block disabled={busy}>
          {busy ? 'Guardando…' : existing ? 'Guardar cambios' : 'Crear evento'}
        </Button>
      </div>
    </form>
  );
}

/**
 * @param {{ label: string, disabled?: boolean, onClick: () => void, children: React.ReactNode }} props
 */
function IconButton({ label, disabled, onClick, children }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-ink disabled:opacity-30"
    >
      {children}
    </motion.button>
  );
}
