import { ChevronLeft } from 'lucide-react';

/**
 * Encabezado de pantalla: volver, antetítulo en color de acento, título y subtítulo.
 *
 * @param {object} props
 * @param {{ label: string, onClick: () => void }} [props.back]
 * @param {string} [props.eyebrow]
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {React.ReactNode} [props.right] Contenido a la derecha (pill, botón).
 * @param {'lg' | 'md'} [props.size] `lg` 28 px para pantallas de flujo, `md` 20 px para pestañas.
 */
export default function TopBar({ back, eyebrow, title, subtitle, right, size = 'lg' }) {
  return (
    <header className="flex flex-col gap-1">
      {back && (
        <button
          type="button"
          onClick={back.onClick}
          className="-mt-2 -mb-1.5 -ml-1.5 inline-flex min-h-11 items-center gap-1 self-start rounded-xl pr-3 pl-1.5 text-[13px] text-mut"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          {back.label}
        </button>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <div className="text-xs font-semibold text-acc">{eyebrow}</div>}
          <h1
            className={`font-display font-semibold ${size === 'lg' ? 'my-0.5 text-[28px] leading-[1.1]' : 'text-xl leading-[1.2]'}`}
          >
            {title}
          </h1>
          {subtitle && <div className="text-[13px] text-mut">{subtitle}</div>}
        </div>
        {right}
      </div>
    </header>
  );
}
