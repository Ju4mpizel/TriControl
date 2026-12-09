import { motion } from 'motion/react';

/**
 * Grupo de botones donde se elige una opción (Piscina / Aguas abiertas, 3 / 5 / 10 s…).
 *
 * @template {string | number} V
 * @param {object} props
 * @param {string} props.label Nombre accesible del grupo.
 * @param {{ value: V, label: string }[]} props.options
 * @param {V} props.value
 * @param {(value: V) => void} props.onChange
 */
export default function Segmented({ label, options, value, onChange, className = '' }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <motion.button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            whileTap={on ? undefined : { scale: 0.97 }}
            onClick={() => onChange(o.value)}
            className={`min-h-11 rounded-[14px] border px-2 text-[14px] font-semibold transition-colors duration-200 ${on ? 'border-ink bg-ink text-black' : 'border-line bg-surface text-ink'}`}
          >
            {o.label}
          </motion.button>
        );
      })}
    </div>
  );
}
