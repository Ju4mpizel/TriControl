import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { capLabel } from '../../components/ui/caps.js';
import CapIcon from '../../components/ui/CapIcon.jsx';
import CapPalette from '../../components/ui/CapPalette.jsx';

const fullName = (reg) =>
  [reg.participant?.firstName, reg.participant?.lastName].filter(Boolean).join(' ');

/**
 * Fila de un nadador en Mi carril.
 * - Libre: se toca para elegirlo (o para soltarlo si ya es tuyo).
 * - Tuyo: al lado, el botón de gorro; con la paleta abierta debajo.
 * - De otro juez: punteada y apagada con "Carril X · Juez".
 *
 * @param {object} props
 * @param {import('../../data/db.js').Registration & { participant: import('../../data/db.js').Participant | null }} props.reg
 * @param {boolean} props.selected
 * @param {{ lane: number, judgeName: string } | null} props.taken
 * @param {boolean} props.disabled
 * @param {boolean} props.locked Ya largó: nada se puede cambiar.
 * @param {boolean} props.paletteOpen
 * @param {() => void} props.onToggle
 * @param {() => void} props.onTogglePalette
 * @param {(color: string) => void} props.onPickCap
 */
export default function SwimmerRow({
  reg,
  selected,
  taken,
  disabled,
  locked,
  paletteOpen,
  onToggle,
  onTogglePalette,
  onPickCap,
}) {
  const name = fullName(reg);

  if (taken) {
    return (
      <motion.div
        layout
        className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-dashed border-line-2 px-3.5 text-sm text-faint"
      >
        <b className="w-11 font-display text-lg font-semibold">{reg.bib}</b>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <small className="text-xs whitespace-nowrap">
          Carril {taken.lane} · {taken.judgeName}
        </small>
      </motion.div>
    );
  }

  const person = (
    <motion.button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={onToggle}
      className="flex min-h-[52px] w-full min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 text-left text-sm text-ink disabled:opacity-40"
    >
      <b className="w-11 font-display text-lg font-bold">{reg.bib}</b>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span
        aria-hidden="true"
        className={`flex size-[26px] flex-none items-center justify-center rounded-full border-[1.5px] ${selected ? 'border-acc bg-acc text-black' : 'border-[#4A4A50]'}`}
      >
        {selected && <Check size={14} strokeWidth={3} />}
      </span>
    </motion.button>
  );

  if (!selected) {
    return <motion.div layout>{person}</motion.div>;
  }

  return (
    <motion.div
      layout
      className={`flex flex-col gap-2.5 ${paletteOpen ? '-mx-2 rounded-[20px] bg-surface-2 p-2' : ''}`}
    >
      <div className="flex gap-1.5">
        {person}
        <motion.button
          type="button"
          aria-expanded={paletteOpen}
          aria-label={`Color de gorro de ${name}: ${capLabel(reg.capColor)}`}
          disabled={locked}
          whileTap={locked ? undefined : { scale: 0.97 }}
          onClick={onTogglePalette}
          className={`flex size-[52px] flex-none items-center justify-center rounded-2xl border bg-surface disabled:opacity-40 ${paletteOpen ? 'border-ink' : 'border-line'}`}
        >
          <CapIcon color={reg.capColor} size={26} />
        </motion.button>
      </div>
      {paletteOpen && (
        <CapPalette
          value={reg.capColor ?? null}
          onChange={onPickCap}
          label={`Color de gorro del dorsal ${reg.bib}`}
        />
      )}
    </motion.div>
  );
}
