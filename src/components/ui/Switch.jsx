import { motion } from 'motion/react';

/**
 * Interruptor de sí o no, con su texto a la izquierda. Toda la fila es tocable (52 px).
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.hint] Texto secundario debajo.
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onChange
 */
export default function Switch({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-2 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[15px] text-ink">{label}</span>
        {hint && <span className="block text-xs text-mut">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-12 flex-none items-center rounded-full p-0.5 transition-colors duration-200 ${checked ? 'justify-end bg-ink' : 'justify-start bg-line-2'}`}
      >
        <motion.span layout transition={{ duration: 0.2 }} className="size-6 rounded-full bg-bg" />
      </span>
    </button>
  );
}
