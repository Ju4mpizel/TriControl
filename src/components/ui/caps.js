/**
 * Colores de gorro de la paleta, en el orden en que se muestran.
 * @type {{ name: string, hex: string }[]}
 */
export const CAP_COLORS = [
  { name: 'Blanco', hex: '#F4F4F5' },
  { name: 'Amarillo', hex: '#FACC15' },
  { name: 'Naranja', hex: '#FB923C' },
  { name: 'Rojo', hex: '#EF4444' },
  { name: 'Rosa', hex: '#F472B6' },
  { name: 'Verde', hex: '#22C55E' },
  { name: 'Celeste', hex: '#38BDF8' },
  { name: 'Azul', hex: '#2563EB' },
  { name: 'Morado', hex: '#8B5CF6' },
  { name: 'Negro', hex: '#18181B' },
  { name: 'Plata', hex: '#A1A1AA' },
];

/**
 * Un gorro se guarda por nombre ("Amarillo") o, si es libre, como hex ("#12AB34").
 * Sin valor, el nadador todavía no tiene gorro asignado.
 * @param {string | null | undefined} value
 * @returns {boolean}
 */
export const isNamedCap = (value) => CAP_COLORS.some((c) => c.name === value);

/** @param {string | null | undefined} value @returns {boolean} ¿Ya tiene gorro? */
export const hasCap = (value) => Boolean(value);

/** @param {string | null | undefined} value @returns {string | null} Color para pintar. */
export const capHex = (value) =>
  hasCap(value) ? (CAP_COLORS.find((c) => c.name === value)?.hex ?? value) : null;

/** @param {string | null | undefined} value @returns {string} Nombre para leer en pantalla. */
export const capLabel = (value) => {
  if (!hasCap(value)) return 'Sin gorro';
  return isNamedCap(value) ? value : 'personalizado';
};
