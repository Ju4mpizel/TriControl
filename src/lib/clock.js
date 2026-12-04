/**
 * Única fuente de la hora en la app. Más adelante aquí se corrige el desfase
 * con el reloj de los demás dispositivos.
 *
 * @returns {number} Hora actual en milisegundos.
 */
export function now() {
  return Date.now();
}
