import Tag from '../../components/ui/Tag.jsx';

const COLORS = {
  swim: { border: 'border-[#4F8CFF]/45', text: 'text-[#4F8CFF]' },
  bike: { border: 'border-[#FACC15]/40', text: 'text-[#FACC15]' },
  run: { border: 'border-[#4ADE80]/40', text: 'text-[#4ADE80]' },
};

/**
 * Cuadro de una etapa en la configuración del evento, con el color de esa etapa
 * (azul natación, amarillo ciclismo, verde running).
 *
 * @param {object} props
 * @param {'swim' | 'bike' | 'run'} props.stage
 * @param {string} props.title
 * @param {boolean} [props.soon] Etapa que todavía no se cronometra.
 * @param {React.ReactNode} props.children
 */
export default function StageBox({ stage, title, soon = false, children }) {
  const c = COLORS[stage];
  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-3.5 rounded-[20px] border bg-surface p-4 ${c.border}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className={`font-display text-lg font-semibold ${c.text}`}>{title}</h2>
        {soon && <Tag variant="outline">Próximamente</Tag>}
      </div>
      {children}
    </section>
  );
}
