import { motion } from 'motion/react';

const VARIANTS = {
  primary: 'bg-acc text-black font-bold',
  white: 'bg-ink text-black font-bold',
  ghost: 'bg-surface border border-line text-ink font-medium text-[15px]',
  danger: 'bg-danger text-black font-bold',
};

const SIZES = {
  md: 'min-h-11 rounded-[14px] px-4 text-[15px]',
  lg: 'min-h-[52px] rounded-2xl px-[18px] text-base',
};

/**
 * Botón de la app. `lg` (52 px) para acciones del juez, `md` (44 px) para el resto.
 *
 * @param {object} props
 * @param {'primary' | 'white' | 'ghost' | 'danger'} [props.variant]
 * @param {'md' | 'lg'} [props.size]
 * @param {boolean} [props.block] Ocupa todo el ancho.
 */
export default function Button({
  variant = 'primary',
  size = 'lg',
  block = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...rest
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`inline-flex items-center justify-center gap-2 select-none disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
