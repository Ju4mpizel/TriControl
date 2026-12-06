import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Flag, Square, Trophy, Waves as LaneIcon } from 'lucide-react';
import { useUiStore } from '../../app/useUiStore.js';
import { now } from '../../lib/clock.js';
import BigClock from '../../components/ui/BigClock.jsx';
import Button from '../../components/ui/Button.jsx';
import CapIcon from '../../components/ui/CapIcon.jsx';
import CapPalette from '../../components/ui/CapPalette.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import LoginDecor from '../../components/ui/LoginDecor.jsx';
import Pill from '../../components/ui/Pill.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import TabBar from '../../components/ui/TabBar.jsx';
import Tag from '../../components/ui/Tag.jsx';
import Toast from '../../components/ui/Toast.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import Waves from '../../components/ui/Waves.jsx';
import { CAP_COLORS } from '../../components/ui/caps.js';
import DevDataPanel from './DevDataPanel.jsx';

const PHASES = [
  { id: null, label: 'Sin etapa' },
  { id: 'swim', label: 'Natación' },
  { id: 'bike', label: 'Ciclismo' },
  { id: 'run', label: 'Running' },
];

const TABS = [
  { key: 'lane', label: 'Carril', icon: LaneIcon },
  { key: 'start', label: 'Largada', icon: Flag },
  { key: 'clock', label: 'Cronómetro', icon: Clock },
  { key: 'podium', label: 'Podio', icon: Trophy, badge: 3 },
];

function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold text-mut">{title}</h2>
      {children}
    </section>
  );
}

function useStopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const base = useRef({ startedAt: 0, carried: 0 });

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const { startedAt, carried } = base.current;
      setElapsed(carried + now() - startedAt);
    }, 50);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    if (running) {
      base.current.carried = elapsed;
      setRunning(false);
    } else {
      base.current.startedAt = now();
      setRunning(true);
    }
  };
  const reset = () => {
    base.current = { startedAt: now(), carried: 0 };
    setElapsed(0);
  };
  return { elapsed, running, toggle, reset };
}

export default function UiKitPage() {
  const phase = useUiStore((s) => s.phase);
  const setPhase = useUiStore((s) => s.setPhase);
  const [cap, setCap] = useState(null);
  const [tab, setTab] = useState('clock');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const clock = useStopwatch();

  const showToast = (text) => setToast({ id: now(), text });
  const hideToast = useCallback(() => setToast(null), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <>
      <main className="flex flex-1 flex-col gap-7 px-4 pt-[22px] pb-6">
        <TopBar
          eyebrow="TriControl"
          title="Piezas de interfaz"
          subtitle="Referencia de cada componente. Cambia la etapa para ver el acento."
        />

        <DevDataPanel onMessage={showToast} />

        <div
          role="group"
          aria-label="Etapa"
          className="sticky top-2 z-20 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface/90 p-1 backdrop-blur"
        >
          {PHASES.map(({ id, label }) => {
            const on = phase === id;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setPhase(id)}
                className={`min-h-11 rounded-xl text-[13px] font-semibold transition-colors ${on ? 'bg-acc text-black' : 'text-mut'}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <Section title="Botones">
          <Button block>Confirmar carril 3 · 3/5</Button>
          <Button variant="white" block>
            Ingresar
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost">Cancelar</Button>
            <Button variant="danger">
              <Square size={18} aria-hidden="true" />
              Detener
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="md">Primario 44</Button>
            <Button size="md" variant="ghost">
              Fantasma 44
            </Button>
            <Button size="md" disabled>
              Deshabilitado
            </Button>
          </div>
        </Section>

        <Section title="Encabezado">
          <Card className="p-4">
            <TopBar
              back={{ label: 'Etapa', onClick: () => showToast('Volver') }}
              eyebrow="Natación · Sprint"
              title="Mi carril"
              subtitle="Elige a quién vas a cronometrar. Máximo 5."
            />
          </Card>
          <Card className="p-4">
            <TopBar
              size="md"
              title="Natación · Carril 3"
              subtitle="Súper Sprint · 300 m · Piscina 50 m"
              right={<Pill>En línea</Pill>}
            />
          </Card>
        </Section>

        <Section title="Tarjeta, etiquetas y estados">
          <Card className="flex flex-col gap-2.5 p-4 text-sm">
            <div className="flex items-center justify-between">
              <Tag>Hoy · 07:00</Tag>
              <Tag variant="outline">Juez principal</Tag>
            </div>
            <div>
              <div className="font-display text-xl font-semibold">Triatlón Departamental</div>
              <div className="text-[13px] text-mut">
                Cochabamba · Súper Sprint, Sprint, Infantil B
              </div>
            </div>
          </Card>
          <div className="flex flex-wrap gap-2">
            <Pill>En línea</Pill>
            <Pill tone="live" strong>
              En vivo
            </Pill>
            <Pill tone="acc">En curso</Pill>
            <Pill tone="idle">Sin largar</Pill>
          </div>
        </Section>

        <Section title="Gorros">
          <div className="flex flex-wrap gap-3">
            <CapIcon color={null} size={28} />
            {CAP_COLORS.map(({ name }) => (
              <CapIcon key={name} color={name} size={28} />
            ))}
          </div>
          <Card className="flex flex-col gap-3 bg-surface-2 p-3">
            <div className="flex items-center gap-3">
              <span className="flex size-[52px] flex-none items-center justify-center rounded-2xl border border-ink bg-surface">
                <CapIcon color={cap} size={26} />
              </span>
              <div className="text-sm">
                <span className="font-display mr-2 text-lg font-bold">015</span>
                Lucía Pérez
              </div>
            </div>
            <CapPalette value={cap} onChange={setCap} label="Color de gorro del dorsal 015" />
          </Card>
        </Section>

        <Section title="Reloj grande y olas">
          <Card className="relative flex flex-col gap-0.5 overflow-hidden px-[18px] pt-3.5 pb-6">
            <Waves active={clock.running} />
            <div className="relative flex items-center gap-2 text-xs font-semibold text-acc">
              <span aria-hidden="true" className="size-2 rounded-full bg-acc" />
              {clock.running ? 'Natación · en curso' : 'Esperando la largada'}
            </div>
            <BigClock ms={clock.elapsed} className="relative" />
            <div className="relative mt-2 flex gap-2">
              <Button
                size="md"
                variant={clock.running ? 'ghost' : 'primary'}
                onClick={clock.toggle}
              >
                {clock.running ? 'Pausar' : 'Correr'}
              </Button>
              <Button size="md" variant="ghost" onClick={clock.reset}>
                Reiniciar
              </Button>
            </div>
          </Card>
          <Card className="relative h-40 overflow-hidden">
            <Waves size="lg" />
            <div className="relative p-4 text-[13px] text-mut">Olas grandes de fondo</div>
          </Card>
        </Section>

        <Section title="Panel y aviso">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setSheetOpen(true)}>
              Abrir panel
            </Button>
            <Button
              variant="ghost"
              onClick={() => showToast('Salida registrada · 042 · 04:12.3 · 2.º')}
            >
              Mostrar aviso
            </Button>
          </div>
        </Section>

        <Section title="Decoración del login">
          <Card className="relative h-[300px] overflow-hidden">
            <LoginDecor />
            <div className="relative flex h-full flex-col justify-center gap-1 p-5">
              <div className="font-display text-[40px] leading-none font-semibold">TriControl</div>
              <div className="text-mut">Ingresa con tu cuenta de juez.</div>
            </div>
          </Card>
        </Section>

        <Section title="Vacío">
          <EmptyState
            action={
              <Button size="md" variant="ghost">
                Elegir carril
              </Button>
            }
          >
            Aún no tienes nadadores.
          </EmptyState>
        </Section>
      </main>

      <TabBar
        items={TABS}
        value={tab}
        onChange={setTab}
        className="sticky bottom-0 z-20 bg-bg/90 backdrop-blur"
      />

      <Sheet
        open={sheetOpen}
        onClose={closeSheet}
        title="Detener la natación"
        description="El reloj se congela para todos los jueces y se bloquean los registros. Podrás reanudar o reiniciar la largada."
      >
        <Button variant="ghost" onClick={closeSheet}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            closeSheet();
            showToast('Natación detenida · reloj congelado para todos');
          }}
        >
          Detener ahora
        </Button>
      </Sheet>

      <Toast toast={toast} onDone={hideToast} />
    </>
  );
}
