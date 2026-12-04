/**
 * Pestañas inferiores de una oleada. La activa lleva el ícono en color de acento.
 *
 * @param {object} props
 * @param {{ key: string, label: string, icon: import('lucide-react').LucideIcon, badge?: number }[]} props.items
 * @param {string} props.value Pestaña activa.
 * @param {(key: string) => void} props.onChange
 */
export default function TabBar({ items, value, onChange, className = '' }) {
  return (
    <nav
      aria-label="Secciones"
      className={`grid border-t border-line px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] ${className}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ key, label, icon: Icon, badge }) => {
        const active = key === value;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex h-14 flex-col items-center justify-center gap-1 rounded-[14px] text-[11px] font-medium ${active ? 'text-ink' : 'text-mut'}`}
          >
            <Icon size={22} aria-hidden="true" className={active ? 'text-acc' : undefined} />
            {label}
            {badge > 0 && (
              <span className="tnum absolute top-1.5 left-[calc(50%+6px)] h-[18px] min-w-[18px] rounded-[9px] bg-acc px-[5px] text-[11px] leading-[18px] font-bold text-black">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
