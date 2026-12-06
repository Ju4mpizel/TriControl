import { motion } from 'motion/react';

const PATH_A =
  'M0 30 Q50 10 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30 V60 H0Z';
const PATH_B =
  'M0 38 Q50 22 100 38 T200 38 T300 38 T400 38 T500 38 T600 38 T700 38 T800 38 V60 H0Z';

/**
 * Olas en color de acento al pie de su contenedor (que debe ser `relative overflow-hidden`).
 *
 * @param {object} props
 * @param {'sm' | 'lg'} [props.size] `sm` detrás del reloj, `lg` como fondo de pantalla.
 * @param {boolean} [props.active] En `sm`: quietas si es false, rápidas si la natación corre.
 */
export default function Waves({ size = 'sm', active = false }) {
  const lg = size === 'lg';
  const moving = lg || active;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${lg ? 'h-[120px] opacity-[0.18]' : 'h-[46px] opacity-[0.22]'}`}
    >
      <motion.svg
        viewBox="0 0 800 60"
        preserveAspectRatio="none"
        className="block h-full w-[200%] fill-acc"
        animate={moving ? { x: ['0%', '-50%'] } : { x: '0%' }}
        transition={
          moving ? { duration: active ? 3.5 : 9, ease: 'linear', repeat: Infinity } : undefined
        }
      >
        <path d={PATH_A} />
        <path d={PATH_B} opacity={0.5} />
      </motion.svg>
    </div>
  );
}
