import { useState } from 'react';
import { Navigate, useNavigate, useOutletContext, useParams } from 'react-router';
import { motion } from 'motion/react';
import { addParticipant, useEventConfig } from '../../data/repo/admin.js';
import { useCategories } from '../../data/repo/races.js';
import { useRaceRegistrations } from '../../data/repo/registrations.js';
import { toRepoError } from '../../data/repo/records.js';
import { usePhase } from '../../app/usePhase.js';
import { useToastStore } from '../../app/useToastStore.js';
import {
  emptyParticipantForm,
  suggestedCategory,
  validateParticipantForm,
} from '../../domain/participantForm.js';
import Button from '../../components/ui/Button.jsx';
import Screen from '../../components/ui/Screen.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import TextField from '../../components/ui/TextField.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import NotFound from '../events/NotFound.jsx';

const numeric = { inputMode: 'numeric', autoComplete: 'off' };

/**
 * A4 mínimo · Alta manual de un participante. Después de agregar, el formulario queda limpio
 * para el siguiente. Solo developer.
 */
export default function ParticipantFormPage() {
  usePhase(null);
  const { eventId } = useParams();
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const config = useEventConfig(eventId);
  const raceId = config?.race?.id;
  const categories = useCategories(raceId);
  const regs = useRaceRegistrations(raceId);
  const [form, setForm] = useState(emptyParticipantForm);
  const [picked, setPicked] = useState(/** @type {string | null} */ (null));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user.globalRole !== 'developer') return <Navigate to="/eventos" replace />;
  if (config === undefined || categories === undefined || regs === undefined) return null;
  if (!config || !config.race)
    return <NotFound message="Este evento no tiene distancia configurada." />;

  const { event, race } = config;
  const eventYear = Number(event.date.slice(0, 4));
  const suggested = suggestedCategory(categories, form, eventYear);
  const categoryId = picked ?? suggested?.id ?? '';
  const ctx = { eventId: event.id, eventYear, registrations: regs };
  const errors = tried ? validateParticipantForm(form, ctx) : {};
  const back = () => navigate(`/admin/${event.id}`);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const field = (key) => ({
    value: form[key],
    onChange: (e) => set({ [key]: e.target.value }),
    error: errors[key],
  });

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    const first = Object.values(validateParticipantForm(form, ctx))[0];
    if (first) {
      showToast(first);
      return;
    }
    setBusy(true);
    try {
      await addParticipant({ ...form, categoryId }, { eventId: event.id, raceId: race.id });
      showToast(`Dorsal ${Number(form.bib)} agregado.`);
      setForm(emptyParticipantForm());
      setPicked(null);
      setTried(false);
    } catch (err) {
      showToast(toRepoError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Screen>
        <TopBar
          back={{ label: event.name, onClick: back }}
          eyebrow="Administrar"
          title="Agregar participante"
          subtitle={`${regs.length} ${regs.length === 1 ? 'inscrito' : 'inscritos'} en ${race.name}.`}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <TextField label="Nombre" autoComplete="off" {...field('firstName')} />
          <TextField label="Apellido" autoComplete="off" {...field('lastName')} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <TextField label="Dorsal" {...numeric} {...field('bib')} />
          <TextField
            label="Año de nacimiento"
            placeholder="1990"
            {...numeric}
            {...field('birthYear')}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-mut">Género</span>
          <Segmented
            label="Género"
            options={[
              { value: 'F', label: 'Mujer' },
              { value: 'M', label: 'Varón' },
            ]}
            value={form.gender}
            onChange={(gender) => set({ gender })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-mut">
            Categoría
            {suggested && picked == null && ' · sugerida por edad y género'}
          </span>
          <div role="group" aria-label="Categoría" className="flex flex-wrap gap-1.5">
            {[...categories, { id: '', name: 'Sin categoría' }].map((c) => {
              const on = c.id === categoryId;
              return (
                <motion.button
                  key={c.id || 'none'}
                  type="button"
                  aria-pressed={on}
                  whileTap={on ? undefined : { scale: 0.97 }}
                  onClick={() => setPicked(c.id)}
                  className={`min-h-11 rounded-[14px] border px-3 text-[14px] font-semibold transition-colors duration-200 ${on ? 'border-ink bg-ink text-black' : 'border-line bg-surface text-ink'}`}
                >
                  {c.name}
                </motion.button>
              );
            })}
          </div>
        </div>

        <TextField label="Club (opcional)" autoComplete="off" {...field('club')} />
        <div className="flex flex-col gap-1.5">
          <TextField
            label="Correo de su cuenta (opcional)"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="nadador@correo.com"
            {...field('email')}
          />
          {!errors.email && (
            <p className="text-xs text-mut">
              Vincula su cuenta para que vea sus tiempos. Si todavía no la tiene, se vincula sola
              cuando la cree con este correo.
            </p>
          )}
        </div>
      </Screen>

      <div className="sticky bottom-0 z-20 flex flex-col gap-2 bg-bg/95 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur">
        <Button type="submit" variant="white" block disabled={busy}>
          {busy ? 'Agregando…' : 'Agregar participante'}
        </Button>
      </div>
    </form>
  );
}
