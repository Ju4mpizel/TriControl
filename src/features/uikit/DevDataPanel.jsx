import { useCallback, useState } from 'react';
import { Database } from 'lucide-react';
import { clearAllData, loadSeed, useDataSummary } from '../../data/repo/devData.js';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Pill from '../../components/ui/Pill.jsx';
import Sheet from '../../components/ui/Sheet.jsx';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function summaryText(s) {
  if (!s.events && !s.users && !s.participants) return 'Sin datos en este dispositivo.';
  return [
    plural(s.events, 'evento', 'eventos'),
    plural(s.races, 'distancia', 'distancias'),
    plural(s.categories, 'categoría', 'categorías'),
    plural(s.waves, 'oleada', 'oleadas'),
    plural(s.participants, 'participante', 'participantes'),
    plural(s.users, 'usuario', 'usuarios'),
  ].join(' · ');
}

/**
 * Cargar o borrar los datos de prueba del dispositivo, con un resumen en vivo.
 * @param {{ onMessage: (text: string) => void }} props
 */
export default function DevDataPanel({ onMessage }) {
  const summary = useDataSummary();
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const closeConfirm = useCallback(() => setConfirmClear(false), []);

  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      onMessage(message);
    } catch (err) {
      onMessage(`No se pudo: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const hasData = Boolean(summary && (summary.events || summary.users || summary.participants));

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-display text-lg font-semibold">
          <Database size={18} aria-hidden="true" className="text-mut" />
          Datos de prueba
        </div>
        {summary?.seeded && <Pill tone="acc">Cargados</Pill>}
      </div>
      <p className="text-[13px] text-mut" aria-live="polite">
        {summary === undefined ? 'Leyendo…' : summaryText(summary)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          size="md"
          variant="white"
          disabled={busy || summary === undefined}
          onClick={() => run(loadSeed, 'Datos de prueba cargados')}
        >
          {summary?.seeded ? 'Recargar' : 'Cargar'}
        </Button>
        <Button
          size="md"
          variant="ghost"
          disabled={busy || !hasData}
          onClick={() => setConfirmClear(true)}
        >
          Borrar
        </Button>
      </div>

      <Sheet
        open={confirmClear}
        onClose={closeConfirm}
        title="Borrar los datos del dispositivo"
        description="Se borran eventos, participantes, usuarios y tiempos guardados en este celular. No se puede deshacer."
      >
        <Button variant="ghost" onClick={closeConfirm}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            closeConfirm();
            run(clearAllData, 'Datos borrados');
          }}
        >
          Borrar todo
        </Button>
      </Sheet>
    </Card>
  );
}
