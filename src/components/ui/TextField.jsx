import { useId } from 'react';

/**
 * Campo de texto con su etiqueta encima y un mensaje de error opcional debajo.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.error]
 */
export default function TextField({ label, error, className = '', ...input }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13px] text-mut">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-[52px] rounded-[14px] border bg-surface px-3.5 text-base text-ink outline-none placeholder:text-faint focus:border-ink ${error ? 'border-danger' : 'border-line'}`}
        {...input}
      />
      {error && (
        <p id={errorId} className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
