/** Estado de la app: carga, guardado y CRUD genérico de colecciones. */
import { readState, writeState, readSnapshot, writeSnapshot, clearSnapshot } from './storage.js';
import { CATEGORIAS } from './constants.js';
import { createSeed } from './seed.js';
import { uid } from '../utils/dom.js';

export const store = { state: null };

export function migrate(s) {
  s.accounts ||= [];
  s.categories ||= CATEGORIAS.map((c) => ({ ...c }));
  s.transactions ||= [];
  s.scheduled ||= [];
  s.goals ||= [];
  s.settings = { moneda: 'COP', tema: 'sistema', notificaciones: false, ...s.settings };
  s.notified ||= {};
  return s;
}

export function load() {
  const saved = readState();
  store.state = migrate(saved || createSeed());
  if (!saved) save();
}

export const save = () => writeState(store.state);

/**
 * Reemplaza todos los datos por los de un respaldo, guardando antes una copia para deshacer.
 * Devuelve { ok: true } o { ok: false, error: 'copia' | 'guardar' }; si falla, los datos no cambian.
 */
export function restoreFrom(datos) {
  if (!writeSnapshot(store.state)) return { ok: false, error: 'copia' };
  const prev = store.state;
  store.state = migrate(structuredClone(datos));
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

export function reset() {
  store.state = migrate(createSeed());
  save();
}

export function clearAll() {
  const { categories, settings } = store.state;
  store.state = migrate({
    accounts: [{ id: uid(), nombre: 'Efectivo', tipo: 'efectivo', saldoInicial: 0, color: '#d97706' }],
    categories,
    settings,
  });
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
