/**
 * Contenedor de una pantalla: columna con aire a los lados y entre bloques.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export default function Screen({ className = '', children }) {
  return (
    <main className={`flex flex-1 flex-col gap-3.5 px-4 pt-[22px] pb-4 ${className}`}>
      {children}
    </main>
  );
}
