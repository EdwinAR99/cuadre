import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { store, load, replaceUnreadable, createEmpty, clearAll, upsert } from '../src/data/store.js';
import { createSeed } from './fixtures/seed.js';
import { MIGRATIONS, SCHEMA_VERSION } from '../src/data/schema.js';
import { REF } from './helpers.js';

const KEY = 'cuadre-datos';
const PRE_KEY = `${KEY}:antes-de-migrar`;
const BAD_KEY = `${KEY}:ilegible`;

/**
 * localStorage en memoria que registra cada escritura.
 * `failOn`: clave cuyo setItem lanza error de cuota; `failRead`: getItem lanza error.
 */
function mockStorage(inicial = {}) {
  const data = new Map(Object.entries(inicial));
  return {
    data,
    writes: [],
    failOn: null,
    failRead: false,
    getItem(k) {
      if (this.failRead) throw new Error('SecurityError');
      return data.has(k) ? data.get(k) : null;
    },
    setItem(k, v) {
      if (this.failOn === k) throw new Error('QuotaExceededError');
      this.writes.push(k);
      data.set(k, String(v));
    },
    removeItem(k) { data.delete(k); },
  };
}

let ls;
const usar = (inicial) => { ls = mockStorage(inicial); globalThis.localStorage = ls; return ls; };
const v0Text = () => JSON.stringify(createSeed(REF));

afterEach(() => {
  delete globalThis.localStorage;
  store.state = null;
});

describe('load: casos válidos', () => {
  it('sin datos arranca vacía (solo "Efectivo" con saldo 0) y guarda', () => {
    usar();
    expect(load()).toEqual({ ok: true });
    const s = store.state;
    expect(s.accounts).toHaveLength(1);
    expect(s.accounts[0]).toMatchObject({ nombre: 'Efectivo', saldoInicial: 0 });
    expect(s.transactions).toEqual([]);
    expect(s.scheduled).toEqual([]);
    expect(s.goals).toEqual([]);
    expect(s.categories.length).toBeGreaterThan(0);
    expect(s.settings).toMatchObject({ moneda: 'COP', tema: 'sistema' });
    expect(JSON.parse(ls.data.get(KEY))).toEqual(s);
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
    expect(ls.data.has(PRE_KEY)).toBe(false);
  });

  it('datos v0 válidos se migran, se guardan con la versión actual y dejan la copia previa exacta', () => {
    const raw = v0Text();
    usar({ [KEY]: raw });
    expect(load()).toEqual({ ok: true });

    const guardado = JSON.parse(ls.data.get(KEY));
    expect(guardado.schemaVersion).toBe(SCHEMA_VERSION);
    const { schemaVersion, ...resto } = guardado;
    expect(resto).toEqual({ ...JSON.parse(raw), budgets: [] }); // la migración 2 → 3 agrega la colección vacía
    expect(ls.data.get(PRE_KEY)).toBe(raw);
    // La copia se escribe antes que los datos migrados.
    expect(ls.writes).toEqual([PRE_KEY, KEY]);
  });

  it('datos de la versión actual se cargan sin escribir nada ni dejar copia', () => {
    const raw = JSON.stringify({ ...createSeed(REF), schemaVersion: SCHEMA_VERSION });
    usar({ [KEY]: raw });
    expect(load()).toEqual({ ok: true });
    expect(store.state.accounts).toHaveLength(JSON.parse(raw).accounts.length);
    expect(ls.writes).toEqual([]);
    expect(ls.data.get(KEY)).toBe(raw);
  });

  it('si la copia previa a migrar no se puede escribir, carga en memoria sin cambiar la clave principal', () => {
    const raw = v0Text();
    usar({ [KEY]: raw }).failOn = PRE_KEY;
    expect(load()).toEqual({ ok: true });
    expect(store.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(ls.data.get(KEY)).toBe(raw);
    expect(ls.writes).toEqual([]);
  });
});

describe('load: fallos (no se escribe nada)', () => {
  const casos = [
    ['json', '{"accounts": [', {}],
    ['estructura', JSON.stringify({ accounts: {}, transactions: [] }), {}],
    ['estructura', JSON.stringify([1, 2]), {}],
    ['version', JSON.stringify({ accounts: [], transactions: [], schemaVersion: 99 }), {}],
    ['migracion', JSON.stringify({ accounts: [], transactions: [] }), {
      migrations: [() => { throw new Error('paso roto'); }],
    }],
  ];

  for (const [motivo, raw, opts] of casos) {
    it(`${motivo}: devuelve el motivo y el texto, y deja la clave intacta`, () => {
      usar({ [KEY]: raw });
      expect(load(opts)).toEqual({ ok: false, motivo, raw });
      expect(store.state).toBeNull();
      expect(ls.data.get(KEY)).toBe(raw);
      expect(ls.writes).toEqual([]);
    });
  }

  it('migracion con varias versiones: falla en un paso intermedio sin escribir', () => {
    const raw = JSON.stringify({ accounts: [], transactions: [] });
    usar({ [KEY]: raw });
    const migs = [MIGRATIONS[0], () => { throw new Error('v1 → v2 roto'); }];
    expect(load({ migrations: migs })).toEqual({ ok: false, motivo: 'migracion', raw });
    expect(ls.writes).toEqual([]);
  });

  it('acceso: getItem lanza error', () => {
    const raw = v0Text();
    usar({ [KEY]: raw }).failRead = true;
    expect(load()).toEqual({ ok: false, motivo: 'acceso' });
    expect(store.state).toBeNull();
    expect(ls.data.get(KEY)).toBe(raw);
    expect(ls.writes).toEqual([]);
  });

  it('acceso: sin localStorage', () => {
    expect(load()).toEqual({ ok: false, motivo: 'acceso' });
    expect(store.state).toBeNull();
  });
});

describe('load: clave anterior (gestor-gastos-demo-v1)', () => {
  const LEGACY_KEY = 'gestor-gastos-demo-v1';

  it('datos solo en la clave anterior se cargan, se guardan en la nueva y la anterior queda idéntica', () => {
    const raw = v0Text();
    usar({ [LEGACY_KEY]: raw });
    expect(load()).toEqual({ ok: true });
    expect(store.state.transactions).toHaveLength(JSON.parse(raw).transactions.length);
    expect(JSON.parse(ls.data.get(KEY))).toEqual(store.state);
    expect(ls.data.get(PRE_KEY)).toBe(raw);
    expect(ls.data.get(LEGACY_KEY)).toBe(raw);
    expect(ls.writes).not.toContain(LEGACY_KEY);
  });

  it('datos de la versión actual solo en la clave anterior también se copian a la nueva', () => {
    const raw = JSON.stringify({ ...createSeed(REF), schemaVersion: SCHEMA_VERSION });
    usar({ [LEGACY_KEY]: raw });
    expect(load()).toEqual({ ok: true });
    expect(ls.writes).toEqual([KEY]);
    expect(ls.data.get(KEY)).toBe(JSON.stringify(store.state));
    expect(ls.data.get(LEGACY_KEY)).toBe(raw);
  });

  it('con datos en ambas claves se usa la nueva y la anterior se ignora', () => {
    const nueva = JSON.stringify({ accounts: [{ id: 'n', nombre: 'Nueva' }], transactions: [], schemaVersion: SCHEMA_VERSION });
    const vieja = v0Text();
    usar({ [KEY]: nueva, [LEGACY_KEY]: vieja });
    expect(load()).toEqual({ ok: true });
    expect(store.state.accounts.map((a) => a.nombre)).toEqual(['Nueva']);
    expect(ls.writes).toEqual([]);
    expect(ls.data.get(LEGACY_KEY)).toBe(vieja);
  });

  it('datos dañados en la clave anterior llevan a recuperación sin cambiar ninguna clave', () => {
    const raw = '{"accounts": [';
    usar({ [LEGACY_KEY]: raw });
    expect(load()).toEqual({ ok: false, motivo: 'json', raw });
    expect(ls.writes).toEqual([]);
    expect(ls.data.has(KEY)).toBe(false);
    expect(ls.data.get(LEGACY_KEY)).toBe(raw);
  });

  it('desde la recuperación, replaceUnreadable copia el texto anterior y escribe solo claves nuevas', () => {
    const raw = 'roto';
    usar({ [LEGACY_KEY]: raw });
    load();
    expect(replaceUnreadable(createEmpty())).toEqual({ ok: true });
    expect(ls.writes).toEqual([BAD_KEY, KEY]);
    expect(ls.data.get(BAD_KEY)).toBe(raw);
    expect(ls.data.get(LEGACY_KEY)).toBe(raw);
  });
});

describe('replaceUnreadable', () => {
  const RAW = 'esto no es JSON';

  it('guarda el texto original en :ilegible antes de escribir los datos nuevos', () => {
    usar({ [KEY]: RAW });
    expect(load().ok).toBe(false);

    expect(replaceUnreadable(createEmpty())).toEqual({ ok: true });
    expect(ls.data.get(BAD_KEY)).toBe(RAW);
    expect(ls.writes).toEqual([BAD_KEY, KEY]);
    const guardado = JSON.parse(ls.data.get(KEY));
    expect(guardado.schemaVersion).toBe(SCHEMA_VERSION);
    expect(guardado.accounts[0].nombre).toBe('Efectivo');

    // En el siguiente inicio la app arranca normal.
    expect(load()).toEqual({ ok: true });
  });

  it('migra los datos de un respaldo sin versión', () => {
    usar({ [KEY]: RAW });
    load();
    expect(replaceUnreadable(createSeed(REF))).toEqual({ ok: true });
    expect(JSON.parse(ls.data.get(KEY)).schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('si la copia falla, no escribe nada', () => {
    usar({ [KEY]: RAW }).failOn = BAD_KEY;
    load();
    expect(replaceUnreadable(createEmpty())).toEqual({ ok: false, error: 'copia' });
    expect(ls.data.get(KEY)).toBe(RAW);
    expect(ls.writes).toEqual([]);
    expect(store.state).toBeNull();
  });

  it('si no se puede leer el almacenamiento, no escribe nada', () => {
    usar({ [KEY]: RAW }).failRead = true;
    expect(replaceUnreadable(createEmpty())).toEqual({ ok: false, error: 'copia' });
    expect(ls.writes).toEqual([]);
  });

  it('rechaza datos de un esquema más nuevo sin escribir nada', () => {
    usar({ [KEY]: RAW });
    expect(replaceUnreadable({ accounts: [], transactions: [], schemaVersion: 99 }))
      .toEqual({ ok: false, error: 'migracion' });
    expect(ls.writes).toEqual([]);
  });
});

describe('clearAll', () => {
  it('deja solo "Efectivo" y conserva categorías y ajustes del usuario', () => {
    usar({ [KEY]: v0Text() });
    load();
    store.state.settings.moneda = 'USD';
    upsert('categories', { id: 'c-mia', nombre: 'Mía', icono: '🙂', tipo: 'gasto', color: '#000' });
    clearAll();
    const s = store.state;
    expect(s.accounts.map((a) => a.nombre)).toEqual(['Efectivo']);
    expect(s.transactions).toEqual([]);
    expect(s.goals).toEqual([]);
    expect(s.settings.moneda).toBe('USD');
    expect(s.categories.some((c) => c.id === 'c-mia')).toBe(true);
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
  });
});
