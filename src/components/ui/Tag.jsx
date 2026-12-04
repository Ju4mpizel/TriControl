/**
 * Etiqueta corta: fecha, rol, distancia.
 *
 * @param {object} props
 * @param {'solid' | 'outline'} [props.variant]
 */
export default function Tag({ variant = 'solid', className = '', children }) {
  const look = variant === 'solid' ? 'bg-ink text-black' : 'border border-line text-mut';
  return (
    <span
      className={`inline-flex h-[26px] items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${look} ${className}`}
    >
      {children}
    </span>
  );
}
