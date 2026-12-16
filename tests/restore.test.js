import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { store, save, restoreFrom, undoRestore, hasRestoreSnapshot, upsert } from '../src/data/store.js';
import { loadEmpty, loadSeed } from './helpers.js';
import { SCHEMA_VERSION } from '../src/data/schema.js';
import { CATEGORIAS_V2 } from '../src/data/constants.js';

const KEY = 'cuadre-datos';
const SNAPSHOT_KEY = `${KEY}:antes-de-restaurar`;

/** localStorage en memoria; `failOn` hace que setItem lance error de cuota para esa clave. */
function mockStorage() {
  const data = new Map();
  return {
    data,
    failOn: null,
    getItem(k) { return data.has(k) ? data.get(k) : null; },
    setItem(k, v) {
      if (this.failOn === k) throw new Error('QuotaExceededError');
      data.set(k, String(v));
    },
    removeItem(k) { data.delete(k); },
  };
}

const clone = (o) => JSON.parse(JSON.stringify(o));
let ls;

/** Datos de ejemplo como respaldo, sin alterar el estado actual (loadSeed reemplaza store.state). */
function seedBackup() {
  const actual = store.state;
  const respaldo = clone(loadSeed());
  store.state = actual;
  return respaldo;
}

beforeEach(() => {
  ls = mockStorage();
  globalThis.localStorage = ls;
  loadEmpty();
  upsert('transactions', { tipo: 'gasto', monto: 1234, cuentaId: 'a1', fecha: '2026-11-01', nota: 'actual' });
  save();
});

afterEach(() => {
  delete globalThis.localStorage;
});

describe('restoreFrom', () => {
  it('reemplaza el estado, lo guarda y crea la copia previa', () => {
    const antes = clone(store.state);
    const respaldo = seedBackup();

    expect(hasRestoreSnapshot()).toBe(false);
    expect(restoreFrom(respaldo)).toEqual({ ok: true });

    expect(store.state.transactions).toHaveLength(respaldo.transactions.length);
    expect(JSON.parse(ls.getItem(KEY)).transactions).toHaveLength(respaldo.transactions.length);
    expect(JSON.parse(ls.getItem(SNAPSHOT_KEY))).toEqual(antes);
    expect(hasRestoreSnapshot()).toBe(true);
  });

  it('no mezcla: los datos que no están en el respaldo desaparecen', () => {
    restoreFrom({ accounts: [], transactions: [] });
    expect(store.state.transactions).toEqual([]);
    expect(store.state.goals).toEqual([]); // completado por migrate
  });

  it('un respaldo sin versión de esquema se restaura y guarda con la versión actual', () => {
    const respaldo = seedBackup();
    delete respaldo.schemaVersion;
    expect(restoreFrom(respaldo)).toEqual({ ok: true });
    expect(store.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(JSON.parse(ls.getItem(KEY)).schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('un respaldo v1 recibe las categorías por defecto nuevas sin perder las suyas', () => {
    const respaldo = seedBackup();
    respaldo.schemaVersion = 1;
    respaldo.categories = respaldo.categories.filter((c) => !CATEGORIAS_V2.includes(c.id));
    respaldo.categories.push({ id: 'u1', nombre: 'Viajes', icono: '✈️', color: '#000', tipo: 'gasto' });
    expect(restoreFrom(respaldo)).toEqual({ ok: true });
    const cats = store.state.categories.map((c) => c.id);
    expect(CATEGORIAS_V2.every((id) => cats.includes(id))).toBe(true);
    expect(cats).toContain('u1');
    expect(store.state.transactions).toHaveLength(respaldo.transactions.length);
  });

  it('restaura presupuestos y gastos asignados sin cambios', () => {
    const respaldo = seedBackup();
    const b = { id: 'b1', nombre: 'Viaje', icono: '🏖️', color: '#0ea5e9', monto: 500000, inicio: '2026-11-01', fin: '2026-11-30' };
    respaldo.budgets = [b];
    const t = respaldo.transactions.find((x) => x.tipo === 'gasto');
    t.presupuestoId = 'b1';
    expect(restoreFrom(respaldo)).toEqual({ ok: true });
    expect(store.state.budgets).toEqual([b]);
    expect(store.state.transactions.find((x) => x.id === t.id).presupuestoId).toBe('b1');
    expect(JSON.parse(ls.getItem(KEY)).budgets).toEqual([b]);
  });

  it('si la migración falla, informa el error y no toca nada', () => {
    const antes = clone(store.state);
    const guardado = ls.getItem(KEY);

    expect(restoreFrom({ accounts: [], transactions: [], schemaVersion: 99 })).toEqual({ ok: false, error: 'migracion' });
    expect(store.state).toEqual(antes);
    expect(ls.getItem(KEY)).toBe(guardado);
    expect(hasRestoreSnapshot()).toBe(false);
  });

  it('si la copia no se puede escribir, informa el error y no toca nada', () => {
    const antes = clone(store.state);
    const guardado = ls.getItem(KEY);
    ls.failOn = SNAPSHOT_KEY;

    expect(restoreFrom({ accounts: [], transactions: [] })).toEqual({ ok: false, error: 'copia' });
    expect(store.state).toEqual(antes);
    expect(ls.getItem(KEY)).toBe(guardado);
    expect(hasRestoreSnapshot()).toBe(false);
  });

  it('si el guardado principal falla, vuelve al estado anterior y no deja copia', () => {
    const antes = clone(store.state);
    const guardado = ls.getItem(KEY);
    ls.failOn = KEY;

    expect(restoreFrom({ accounts: [], transactions: [] })).toEqual({ ok: false, error: 'guardar' });
    expect(store.state).toEqual(antes);
    expect(ls.getItem(KEY)).toBe(guardado);
    expect(hasRestoreSnapshot()).toBe(false);
  });
});

describe('undoRestore', () => {
  it('devuelve el estado exacto anterior y borra la copia', () => {
    const antes = clone(store.state);
    restoreFrom(seedBackup());

    expect(undoRestore()).toBe(true);
    expect(store.state).toEqual(antes);
    expect(JSON.parse(ls.getItem(KEY))).toEqual(antes);
    expect(hasRestoreSnapshot()).toBe(false);
  });

  it('sin copia no hace nada', () => {
    const antes = clone(store.state);
    expect(undoRestore()).toBe(false);
    expect(store.state).toEqual(antes);
  });
});
