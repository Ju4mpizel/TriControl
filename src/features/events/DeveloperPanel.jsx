import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { Settings2 } from 'lucide-react';
import { useSessionStore } from '../../app/useSessionStore.js';
import Button from '../../components/ui/Button.jsx';

const VIEW_AS = [
  { id: 'head_judge', label: 'Juez principal' },
  { id: 'judge', label: 'Juez' },
  { id: 'participant', label: 'Participante', soon: true },
];

/**
 * Herramientas del developer en "Tus eventos": "Ver como" (usar la app exactamente como cada
 * rol) y el acceso a la administración (eventos, participantes, jueces y eventos de prueba).
 */
export default function DeveloperPanel() {
  const viewAs = useSessionStore((s) => s.viewAs);
  const setViewAs = useSessionStore((s) => s.setViewAs);
  const navigate = useNavigate();

  return (
    <section
      aria-label="Developer"
      className="flex flex-col gap-3 rounded-[20px] border border-dashed border-line p-3.5"
    >
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-mut">Ver como</span>
        <div role="group" aria-label="Ver como" className="grid grid-cols-3 gap-1">
          {VIEW_AS.map(({ id, label, soon }) => {
            const on = viewAs === id;
            return (
              <motion.button
                key={id}
                type="button"
                aria-pressed={on}
                disabled={soon}
                whileTap={soon || on ? undefined : { scale: 0.97 }}
                onClick={() => setViewAs(id)}
                className={`flex min-h-11 flex-col items-center justify-center rounded-[14px] border px-1 text-[13px] font-semibold leading-tight disabled:opacity-45 ${on ? 'border-ink bg-ink text-black' : 'border-line bg-surface text-ink'}`}
              >
                {label}
                {soon && <span className="text-[11px] font-normal text-mut">Próximamente</span>}
              </motion.button>
            );
          })}
        </div>
      </div>
      <Button variant="ghost" size="md" block onClick={() => navigate('/admin')}>
        <Settings2 size={16} aria-hidden="true" />
        Administración
      </Button>
    </section>
  );
}
