import { CAP_COLORS, capLabel, hasCap, isNamedCap } from './caps.js';

/**
 * Paleta de 11 gorros más "+" para un color libre.
 *
 * @param {object} props
 * @param {string | null} [props.value] Color actual (nombre o hex); sin valor, todavía no tiene.
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.label] Nombre accesible del grupo.
 */
export default function CapPalette({ value, onChange, label = 'Color de gorro' }) {
  const custom = hasCap(value) && !isNamedCap(value);
  const ring = 'outline-2 outline-offset-2 outline-ink';

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label={label} className="grid grid-cols-6 gap-2">
        {CAP_COLORS.map(({ name, hex }) => {
          const on = value === name;
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={name}
              onClick={() => onChange(name)}
              className={`h-11 rounded-[14px] border border-white/20 ${on ? `outline ${ring}` : ''}`}
              style={{ background: hex }}
            />
          );
        })}
        <label
          aria-label="Otro color"
          className={`relative flex h-11 cursor-pointer items-center justify-center rounded-[14px] border border-white/20 text-xl font-medium text-black ${custom ? `outline ${ring}` : ''}`}
          style={{
            background: custom
              ? value
              : 'conic-gradient(#EF4444,#FACC15,#22C55E,#38BDF8,#8B5CF6,#EF4444)',
          }}
        >
          <input
            type="color"
            value={custom ? value : '#FACC15'}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          {!custom && '+'}
        </label>
      </div>
      <div className="px-0.5 text-xs text-mut">
        Gorro: <strong className="text-ink">{capLabel(value)}</strong> · toca un color
      </div>
    </div>
  );
}
