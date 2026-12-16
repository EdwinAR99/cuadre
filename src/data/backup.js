/**
 * Formato del archivo de respaldo: armar, validar y resumir.
 * Sin dependencias de plataforma, para poder probarlo en Node.
 */
import { iso } from '../utils/date.js';
import { validStructure, isObject, schemaVersionOf, SCHEMA_VERSION } from './schema.js';

export const BACKUP_FORMAT = 'cuadre-respaldo';
export const BACKUP_VERSION = 1;

export function buildBackup(state, now = new Date()) {
  return { formato: BACKUP_FORMAT, version: BACKUP_VERSION, creado: now.toISOString(), datos: state };
}

export const backupFileName = (date = new Date()) => `cuadre-${iso(date)}.json`;

export function summarize(datos) {
  return {
    cuentas: datos.accounts.length,
    movimientos: datos.transactions.length,
    programados: (datos.scheduled || []).length,
    metas: (datos.goals || []).length,
    presupuestos: (datos.budgets || []).length,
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
  // Datos guardados por una versión de la app con un esquema más nuevo.
  if (schemaVersionOf(datos) > SCHEMA_VERSION) return { ok: false, error: 'version' };
  return { ok: true, datos, creado, resumen: summarize(datos) };
}
