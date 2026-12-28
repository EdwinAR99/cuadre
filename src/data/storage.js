/**
 * Adaptador de persistencia. Hoy usa localStorage (el WebView de Capacitor lo conserva);
 * si en el futuro se cambia a @capacitor/preferences o SQLite, solo cambia este archivo.
 *
 * IMPORTANTE: no cambiar KEY. Es donde viven los datos ya guardados en los teléfonos.
 * LEGACY_KEY es la clave anterior al renombrado a Cuadre: solo se lee, nunca se escribe ni se borra.
 */
const KEY = 'cuadre-datos';
const LEGACY_KEY = 'gestor-gastos-demo-v1';
const SNAPSHOT_KEY = `${KEY}:antes-de-restaurar`;
const PRE_MIGRATION_KEY = `${KEY}:antes-de-migrar`;
const UNREADABLE_KEY = `${KEY}:ilegible`;

/**
 * Lee el texto sin parsear de una clave. Distingue:
 * { estado: 'ausente' } | { estado: 'ok', raw } | { estado: 'error' } (sin localStorage o lanzó error).
 */
function readText(key) {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return { estado: 'error' };
    const raw = ls.getItem(key);
    return raw === null ? { estado: 'ausente' } : { estado: 'ok', raw };
  } catch {
    return { estado: 'error' };
  }
}

/** Escribe texto tal cual. Devuelve true si se escribió. */
function writeText(key, text) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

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

/**
 * Texto guardado de los datos, sin parsear; ver readText. Si la clave actual no existe, lee la
 * anterior y lo indica con `origen: 'anterior'`.
 */
export function readRaw() {
  const actual = readText(KEY);
  if (actual.estado !== 'ausente') return actual;
  const anterior = readText(LEGACY_KEY);
  return anterior.estado === 'ok' ? { ...anterior, origen: 'anterior' } : anterior;
}
export const writeState = (state) => write(KEY, state);

/** Texto guardado justo antes de la última migración de esquema. */
export const readPreMigration = () => readText(PRE_MIGRATION_KEY);
export const writePreMigration = (raw) => writeText(PRE_MIGRATION_KEY, raw);

/** Texto ilegible que se reemplazó desde la pantalla de recuperación. */
export const readUnreadable = () => readText(UNREADABLE_KEY);
export const writeUnreadable = (raw) => writeText(UNREADABLE_KEY, raw);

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

/**
 * Preferencias de actualización: { auto, ultimaBusqueda?: 'AAAA-MM-DD', pospuesta?: 'X.Y.Z' }.
 * Van aparte de los datos: no viajan en los respaldos y existen también en modo recuperación.
 */
const UPDATE_PREFS_KEY = 'cuadre-actualizaciones';

export function readUpdatePrefs() {
  const p = read(UPDATE_PREFS_KEY);
  return p && typeof p === 'object' && !Array.isArray(p) ? { ...p, auto: p.auto !== false } : { auto: true };
}
export const writeUpdatePrefs = (cambios) => write(UPDATE_PREFS_KEY, { ...readUpdatePrefs(), ...cambios });
