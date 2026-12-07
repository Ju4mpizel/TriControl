import { Search } from 'lucide-react';

/**
 * Buscador con lupa, como el de la demo.
 *
 * @param {object} props
 * @param {string} props.label Nombre accesible ("Buscar participante").
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.placeholder]
 */
export default function SearchField({ label, value, onChange, placeholder, className = '' }) {
  return (
    <label
      className={`flex h-12 items-center gap-2.5 rounded-[14px] border border-line bg-surface px-3.5 text-mut focus-within:border-ink ${className}`}
    >
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
      />
    </label>
  );
}
