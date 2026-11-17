/** Estado de la app: carga, guardado y CRUD genérico de colecciones. */
import { readState, writeState } from './storage.js';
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
