/**
 * Adaptador de persistencia. Hoy usa localStorage (el WebView de Capacitor lo conserva);
 * si en el futuro se cambia a @capacitor/preferences o SQLite, solo cambia este archivo.
 *
 * IMPORTANTE: no cambiar KEY. Es donde viven los datos ya guardados en los teléfonos.
 */
const KEY = 'gestor-gastos-demo-v1';
const SNAPSHOT_KEY = `${KEY}:antes-de-restaurar`;

function read(key) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Devuelve true si se escribió; false si el almacenamiento no está disponible o está lleno. */
function write(key, value) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const readState = () => read(KEY);
export const writeState = (state) => write(KEY, state);

/** Copia de los datos tomada justo antes de restaurar un respaldo (para deshacer). */
export const readSnapshot = () => read(SNAPSHOT_KEY);
export const writeSnapshot = (state) => write(SNAPSHOT_KEY, state);

export function clearSnapshot() {
  try {
    globalThis.localStorage?.removeItem(SNAPSHOT_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}
