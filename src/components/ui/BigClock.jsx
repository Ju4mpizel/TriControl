import { formatDuration } from '../../domain/format.js';

/**
 * Reloj grande `mm:ss.d`. La décima va más chica y en gris.
 *
 * @param {object} props
 * @param {number} props.ms Tiempo a mostrar.
 */
export default function BigClock({ ms, className = '' }) {
  const [main, tenth] = formatDuration(ms, { tenths: true }).split('.');
  return (
    <div
      role="timer"
      aria-label={`${main} y ${tenth} décimas`}
      className={`font-display text-[clamp(54px,16vw,62px)] leading-[1.05] font-semibold tracking-[-0.03em] tabular-nums ${className}`}
    >
      {main}
      <small className="text-[0.45em] tracking-normal text-mut">.{tenth}</small>
    </div>
  );
}
