import { capHex } from './caps.js';

/**
 * Gorro de natación pintado del color indicado.
 *
 * @param {object} props
 * @param {string} props.color Nombre de la paleta ("Amarillo") o hex.
 * @param {number} [props.size]
 */
export default function CapIcon({ color, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 16.5a9 9 0 0 1 18 0v1a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
        fill={capHex(color)}
        stroke="rgba(255,255,255,.4)"
        strokeWidth="1"
      />
      <path
        d="M7.5 11c1.3-1.4 2.8-2.1 4.5-2.2"
        fill="none"
        stroke="rgba(255,255,255,.55)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
