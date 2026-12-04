import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

/**
 * Aviso breve que baja desde arriba y se va solo.
 *
 * @param {object} props
 * @param {{ id: string | number, text: string } | null} props.toast Lo que se muestra; `null` lo oculta.
 * @param {() => void} props.onDone Se llama cuando termina el tiempo.
 * @param {number} [props.duration] Milisegundos en pantalla.
 */
export default function Toast({ toast, onDone, duration = 2600 }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [toast, onDone, duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto max-w-[480px] px-3"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: '-140%' }}
            animate={{ y: 0 }}
            exit={{ y: '-140%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex items-center gap-2.5 rounded-2xl bg-ink px-3.5 py-3 text-[13px] font-medium text-black shadow-[0_12px_30px_rgba(0,0,0,.5)]"
          >
            <span aria-hidden="true" className="size-2 flex-none rounded-full bg-black" />
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
