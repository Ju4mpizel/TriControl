const DOTS = {
  ok: 'bg-ok',
  live: 'bg-danger',
  acc: 'bg-acc',
  idle: 'bg-mut',
};

/**
 * Pastilla de estado con un punto de color: "En línea", "En vivo", "6 jueces".
 *
 * @param {object} props
 * @param {'ok' | 'live' | 'acc' | 'idle'} [props.tone]
 * @param {boolean} [props.strong] Texto en blanco y seminegrita.
 */
export default function Pill({ tone = 'ok', strong = false, className = '', children }) {
  return (
    <span
      className={`inline-flex flex-none items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap ${strong ? 'font-semibold text-ink' : 'text-mut'} ${className}`}
    >
      <span aria-hidden="true" className={`size-2 flex-none rounded-full ${DOTS[tone]}`} />
      {children}
    </span>
  );
}
