const DEVICE_KEY = 'tricontrol-device-id';

/** @returns {string} UUID nuevo para cualquier registro. */
export function newId() {
  return crypto.randomUUID();
}

let cachedDeviceId = null;

/**
 * ID estable de este dispositivo. Se crea la primera vez y se guarda en el navegador.
 * Sirve para saber de qué celular salió cada registro cuando haya sincronización.
 * @returns {string}
 */
export function getDeviceId() {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    cachedDeviceId = localStorage.getItem(DEVICE_KEY);
    if (!cachedDeviceId) {
      cachedDeviceId = newId();
      localStorage.setItem(DEVICE_KEY, cachedDeviceId);
    }
  } catch {
    cachedDeviceId = newId();
  }
  return cachedDeviceId;
}
