/**
 * Formato del archivo de respaldo: armar, validar y resumir.
 * Sin dependencias de plataforma, para poder probarlo en Node.
 */
import { iso } from '../utils/date.js';

export const BACKUP_FORMAT = 'cuadre-respaldo';
export const BACKUP_VERSION = 1;

const ARRAYS = ['accounts', 'categories', 'transactions', 'scheduled', 'goals'];
const OBJECTS = ['settings', 'notified'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function buildBackup(state, now = new Date()) {
  return { formato: BACKUP_FORMAT, version: BACKUP_VERSION, creado: now.toISOString(), datos: state };
}

export const backupFileName = (date = new Date()) => `cuadre-${iso(date)}.json`;

/** Estructura mínima: cuentas y movimientos como arreglos; el resto, si viene, con su tipo correcto. */
function validStructure(d) {
  if (!isObject(d) || !Array.isArray(d.accounts) || !Array.isArray(d.transactions)) return false;
  if (ARRAYS.some((k) => k in d && !Array.isArray(d[k]))) return false;
  if (OBJECTS.some((k) => k in d && !isObject(d[k]))) return false;
  return true;
}

export function summarize(datos) {
  return {
    cuentas: datos.accounts.length,
    movimientos: datos.transactions.length,
    programados: (datos.scheduled || []).length,
    metas: (datos.goals || []).length,
  };
}

/**
 * Lee el texto de un archivo de respaldo.
 * Devuelve { ok: true, datos, creado, resumen } o { ok: false, error }
 * con error: 'json' | 'formato' | 'version' | 'estructura'.
 */
export function parseBackup(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObject(obj)) return { ok: false, error: 'formato' };

  let datos;
  let creado = null;
  if ('formato' in obj) {
    if (obj.formato !== BACKUP_FORMAT || !Number.isInteger(obj.version) || obj.version < 1) {
      return { ok: false, error: 'formato' };
    }
    if (obj.version > BACKUP_VERSION) return { ok: false, error: 'version' };
    datos = obj.datos;
    creado = typeof obj.creado === 'string' ? obj.creado : null;
  } else {
    // Exportación anterior a este formato: el estado va directo en la raíz.
    if (!('accounts' in obj) || !('transactions' in obj)) return { ok: false, error: 'formato' };
    datos = obj;
  }

  if (!validStructure(datos)) return { ok: false, error: 'estructura' };
  return { ok: true, datos, creado, resumen: summarize(datos) };
}
