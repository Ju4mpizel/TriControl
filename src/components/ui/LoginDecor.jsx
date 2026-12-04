import { motion } from 'motion/react';
import triUrl from '../../assets/tri.png';

const breathe = (delay = 0) => ({
  animate: { scale: [1, 1.04] },
  transition: { duration: 6, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse', delay },
});

/**
 * Decoración del login: ícono de triatlón arriba a la derecha y círculos que respiran abajo.
 * Va dentro de un contenedor `relative overflow-hidden`; el contenido debe ir con `relative`.
 */
export default function LoginDecor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
      <motion.img
        src={triUrl}
        alt=""
        className="absolute top-7 right-[22px] size-28 opacity-90"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 0.9, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[260px] overflow-hidden">
        <motion.i
          {...breathe()}
          className="absolute bottom-[-200px] left-[-150px] size-[340px] rounded-full border border-white/10"
        />
        <motion.i
          {...breathe(0.4)}
          className="absolute bottom-[-140px] left-[-90px] size-[220px] rounded-full border border-[#4F8CFF]/45"
        />
        <i className="absolute right-[-70px] bottom-[-110px] size-[180px] rounded-full border border-white/[0.08]" />
        <i className="absolute bottom-16 left-[150px] size-2.5 rounded-full bg-[#4F8CFF]" />
        <i className="absolute bottom-10 left-[178px] size-[7px] rounded-full bg-[#FACC15]" />
        <i className="absolute bottom-[22px] left-[198px] size-[5px] rounded-full bg-[#4ADE80]" />
      </div>
    </div>
  );
}
