import { describe, it, expect } from 'vitest';
import { upgrade, validStructure, SchemaVersionError, SCHEMA_VERSION, MIGRATIONS } from '../src/data/schema.js';
import { createSeed } from '../src/data/seed.js';
import { REF } from './helpers.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

describe('upgrade', () => {
  it('la versión actual es 1, con un paso por versión', () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(MIGRATIONS).toHaveLength(SCHEMA_VERSION);
  });

  it('datos sin versión pasan a la versión 1 sin perder campos', () => {
    const v0 = clone(createSeed(REF));
    const r = upgrade(clone(v0));
    expect(r.schemaVersion).toBe(1);
    const { schemaVersion, ...resto } = r;
    expect(resto).toEqual(v0);
  });

  it('completa colecciones y ajustes que falten, conservando los existentes', () => {
    const r = upgrade({ accounts: [], transactions: [], settings: { moneda: 'USD' }, extra: 'x' });
    expect(r.goals).toEqual([]);
    expect(r.scheduled).toEqual([]);
    expect(r.categories.length).toBeGreaterThan(0);
    expect(r.notified).toEqual({});
    expect(r.settings).toEqual({ moneda: 'USD', tema: 'sistema', notificaciones: false });
    expect(r.extra).toBe('x');
  });

  it('datos ya en la versión actual quedan igual', () => {
    const v1 = upgrade(clone(createSeed(REF)));
    expect(upgrade(clone(v1))).toEqual(v1);
  });

  it('una versión mayor que la actual lanza SchemaVersionError', () => {
    expect(() => upgrade({ accounts: [], transactions: [], schemaVersion: SCHEMA_VERSION + 1 }))
      .toThrow(SchemaVersionError);
  });

  it('con migraciones inyectadas, aplica en orden los pasos desde la versión guardada', () => {
    const orden = [];
    const paso = (n) => (s) => { orden.push(n); return { ...s, log: [...(s.log || []), n] }; };
    const migs = [paso(0), paso(1), paso(2)];

    const r = upgrade({ accounts: [], transactions: [], schemaVersion: 1 }, migs);
    expect(orden).toEqual([1, 2]);
    expect(r.log).toEqual([1, 2]);
    expect(r.schemaVersion).toBe(3);

    orden.length = 0;
    expect(upgrade({ accounts: [], transactions: [] }, migs).schemaVersion).toBe(3);
    expect(orden).toEqual([0, 1, 2]);
  });

  it('propaga el error de un paso que falla', () => {
    const migs = [(s) => s, () => { throw new Error('falla'); }];
    expect(() => upgrade({ accounts: [], transactions: [] }, migs)).toThrow('falla');
  });
});

describe('validStructure', () => {
  it('acepta la estructura mínima y rechaza tipos incorrectos', () => {
    expect(validStructure({ accounts: [], transactions: [] })).toBe(true);
    expect(validStructure({ accounts: [], transactions: [], schemaVersion: 1 })).toBe(true);
    expect(validStructure({ accounts: [], transactions: [], schemaVersion: '1' })).toBe(false);
    expect(validStructure({ accounts: [], transactions: [], schemaVersion: -1 })).toBe(false);
    expect(validStructure({ accounts: {}, transactions: [] })).toBe(false);
    expect(validStructure({ accounts: [], transactions: [], settings: [] })).toBe(false);
    expect(validStructure(null)).toBe(false);
    expect(validStructure([])).toBe(false);
  });
});
