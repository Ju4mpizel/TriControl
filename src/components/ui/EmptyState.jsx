/**
 * Recuadro punteado para listas vacías, con una acción opcional debajo.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children Mensaje.
 * @param {React.ReactNode} [props.action]
 */
export default function EmptyState({ children, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-2 px-4 py-7 text-center text-sm text-mut ${className}`}
    >
      <div>{children}</div>
      {action}
    </div>
  );
}
