/**
 * Adaptador de persistencia. Hoy usa localStorage (el WebView de Capacitor lo conserva);
 * si en el futuro se cambia a @capacitor/preferences o SQLite, solo cambia este archivo.
 */
const KEY = 'gestor-gastos-demo-v1';

export function readState() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeState(state) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible (modo privado, cuota llena) */
  }
}
