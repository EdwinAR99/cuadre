/** Estado de la app: carga, guardado y CRUD genérico de colecciones. */
import {
  readRaw, writeState, readSnapshot, writeSnapshot, clearSnapshot, writePreMigration, writeUnreadable,
} from './storage.js';
import {
  upgrade, validStructure, schemaVersionOf, SchemaVersionError, MIGRATIONS,
} from './schema.js';
import { uid } from '../utils/dom.js';

export const store = { state: null };

/** Lleva unos datos a la versión de esquema actual. Lanza SchemaVersionError si son más nuevos. */
export const migrate = (s) => upgrade(s);

/** Datos de una instalación nueva: una cuenta "Efectivo" con saldo 0, categorías y ajustes por defecto. */
export function createEmpty() {
  return migrate({
    accounts: [{ id: uid(), nombre: 'Efectivo', tipo: 'efectivo', saldoInicial: 0, color: '#d97706' }],
    transactions: [],
  });
}

/**
 * Carga los datos guardados. Nunca escribe sobre datos que no pudo leer.
 * Devuelve { ok: true } o { ok: false, motivo, raw? } con
 * motivo: 'acceso' | 'json' | 'estructura' | 'version' | 'migracion'; en ese caso store.state queda en null.
 * `migrations` solo se pasa en pruebas.
 */
export function load({ migrations = MIGRATIONS } = {}) {
  store.state = null;
  const leido = readRaw();
  if (leido.estado === 'error') return { ok: false, motivo: 'acceso' };
  if (leido.estado === 'ausente') {
    store.state = createEmpty();
    save();
    return { ok: true };
  }

  const { raw } = leido;
  let datos;
  try {
    datos = JSON.parse(raw);
  } catch {
    return { ok: false, motivo: 'json', raw };
  }
  if (!validStructure(datos)) return { ok: false, motivo: 'estructura', raw };

  const desde = schemaVersionOf(datos);
  let state;
  try {
    state = upgrade(datos, migrations);
  } catch (e) {
    return { ok: false, motivo: e instanceof SchemaVersionError ? 'version' : 'migracion', raw };
  }
  store.state = state;

  // Si la copia previa a migrar no se puede escribir, se usa en memoria y se reintenta en el próximo inicio.
  const migro = desde < migrations.length;
  if (migro && !writePreMigration(raw)) return { ok: true };
  // Datos leídos de la clave anterior: se guardan en la actual (la anterior no se toca).
  if (migro || leido.origen === 'anterior') save();
  return { ok: true };
}

/**
 * Reemplaza datos ilegibles (modo recuperación) por `nuevoEstado`, guardando antes el texto
 * original en la clave `:ilegible`. Si esa copia no se puede escribir, no escribe nada.
 * Devuelve { ok: true } o { ok: false, error: 'copia' | 'migracion' | 'guardar' }.
 */
export function replaceUnreadable(nuevoEstado) {
  let next;
  try {
    next = migrate(structuredClone(nuevoEstado));
  } catch {
    return { ok: false, error: 'migracion' };
  }
  const leido = readRaw();
  if (leido.estado === 'error') return { ok: false, error: 'copia' };
  if (leido.estado === 'ok' && !writeUnreadable(leido.raw)) return { ok: false, error: 'copia' };
  store.state = next;
  if (!save()) {
    store.state = null;
    return { ok: false, error: 'guardar' };
  }
  return { ok: true };
}

export const save = () => writeState(store.state);

/**
 * Reemplaza todos los datos por los de un respaldo, guardando antes una copia para deshacer.
 * Devuelve { ok: true } o { ok: false, error: 'migracion' | 'copia' | 'guardar' };
 * si falla, los datos no cambian.
 */
export function restoreFrom(datos) {
  let next;
  try {
    next = migrate(structuredClone(datos));
  } catch {
    return { ok: false, error: 'migracion' };
  }
  if (!writeSnapshot(store.state)) return { ok: false, error: 'copia' };
  const prev = store.state;
  store.state = next;
  if (!save()) {
    store.state = prev;
    clearSnapshot();
    return { ok: false, error: 'guardar' };
  }
  return { ok: true };
}

/** Vuelve a los datos que había antes de la última restauración. Devuelve true si lo logró. */
export function undoRestore() {
  const snap = readSnapshot();
  if (!snap) return false;
  const prev = store.state;
  store.state = migrate(snap);
  if (!save()) {
    store.state = prev;
    return false;
  }
  clearSnapshot();
  return true;
}

export const hasRestoreSnapshot = () => readSnapshot() !== null;

export function clearAll() {
  const { categories, settings } = store.state;
  store.state = migrate({ ...createEmpty(), categories, settings });
  save();
}

export const find = (coll, id) => store.state[coll].find((x) => x.id === id) || null;

export function upsert(coll, obj) {
  const list = store.state[coll];
  const i = obj.id ? list.findIndex((x) => x.id === obj.id) : -1;
  if (i >= 0) list[i] = { ...list[i], ...obj };
  else list.push({ ...obj, id: obj.id || uid() });
  save();
}

export function remove(coll, id) {
  store.state[coll] = store.state[coll].filter((x) => x.id !== id);
  save();
}

/** Elimina una cuenta junto con sus movimientos y cobros programados. */
export function removeAccount(id) {
  const s = store.state;
  s.transactions = s.transactions.filter((t) => t.cuentaId !== id && t.cuentaDestinoId !== id);
  s.scheduled = s.scheduled.filter((x) => x.cuentaId !== id);
  remove('accounts', id);
}
