import { describe, it, expect } from 'vitest';
import { upgrade, validStructure, SchemaVersionError, SCHEMA_VERSION, MIGRATIONS } from '../src/data/schema.js';
import { createSeed } from './fixtures/seed.js';
import { REF } from './helpers.js';
import { CATEGORIAS, CATEGORIAS_V2 } from '../src/data/constants.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

describe('upgrade', () => {
  it('la versión actual es 3, con un paso por versión', () => {
    expect(SCHEMA_VERSION).toBe(3);
    expect(MIGRATIONS).toHaveLength(SCHEMA_VERSION);
  });

  it('datos sin versión pasan a la versión actual sin perder campos', () => {
    const v0 = clone(createSeed(REF));
    const r = upgrade(clone(v0));
    expect(r.schemaVersion).toBe(SCHEMA_VERSION);
    const { schemaVersion, ...resto } = r;
    expect(resto).toEqual({ ...v0, budgets: [] });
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

describe('migración 1 → 2: categorías por defecto nuevas', () => {
  const ORIGINALES = CATEGORIAS.filter((c) => !CATEGORIAS_V2.includes(c.id));
  const v1 = (categories = clone(ORIGINALES)) => ({ accounts: [], transactions: [], categories, schemaVersion: 1 });
  const ids = (s, tipo) => s.categories.filter((c) => c.tipo === tipo).map((c) => c.id);

  it('agrega las 12 nuevas antes de "Otros", en el orden del catálogo', () => {
    expect(ORIGINALES).toHaveLength(16);
    const r = upgrade(v1());
    expect(r.schemaVersion).toBe(SCHEMA_VERSION);
    expect(r.categories).toHaveLength(28);
    expect(ids(r, 'gasto')).toEqual(CATEGORIAS.filter((c) => c.tipo === 'gasto').map((c) => c.id));
    expect(ids(r, 'ingreso')).toEqual(CATEGORIAS.filter((c) => c.tipo === 'ingreso').map((c) => c.id));
    expect(ids(r, 'gasto').at(-1)).toBe('c-otros-g');
    expect(ids(r, 'ingreso').at(-1)).toBe('c-otros-i');
  });

  it('las categorías insertadas son copias, no la constante', () => {
    const r = upgrade(v1());
    r.categories.find((c) => c.id === 'c-ropa').nombre = 'cambiado';
    expect(CATEGORIAS.find((c) => c.id === 'c-ropa').nombre).toBe('Ropa');
  });

  it('no duplica una categoría del usuario con el mismo nombre (mayúsculas y tildes aparte)', () => {
    const propias = [
      { id: 'u1', nombre: 'mascotas', icono: '🐱', color: '#000', tipo: 'gasto' },
      { id: 'u2', nombre: 'CESANTIAS', icono: '🏦', color: '#000', tipo: 'ingreso' },
    ];
    const r = upgrade(v1([...clone(ORIGINALES), ...propias]));
    expect(r.categories.filter((c) => normalizar(c.nombre) === 'mascotas')).toEqual([propias[0]]);
    expect(r.categories.filter((c) => normalizar(c.nombre) === 'cesantias')).toEqual([propias[1]]);
    expect(r.categories).toHaveLength(16 + 2 + 10);
  });

  it('un nombre igual de otro tipo no impide agregarla', () => {
    // "Regalos" ya existe como ingreso (c-regalo); la de gasto (c-regalo-g) se agrega igual.
    const r = upgrade(v1());
    expect(r.categories.filter((c) => c.nombre === 'Regalos').map((c) => c.id).sort()).toEqual(['c-regalo', 'c-regalo-g']);
  });

  it('no restaura una categoría original borrada ni toca las existentes', () => {
    const sinEducacion = clone(ORIGINALES).filter((c) => c.id !== 'c-educacion');
    sinEducacion.find((c) => c.id === 'c-comida').nombre = 'Comidas';
    const r = upgrade(v1(sinEducacion));
    expect(r.categories.some((c) => c.id === 'c-educacion')).toBe(false);
    expect(r.categories.find((c) => c.id === 'c-comida').nombre).toBe('Comidas');
    expect(r.categories).toHaveLength(15 + 12);
  });

  it('sin la categoría "Otros" de su tipo, las nuevas quedan al final', () => {
    const sinOtrosGasto = clone(ORIGINALES).filter((c) => c.id !== 'c-otros-g');
    const r = upgrade(v1(sinOtrosGasto));
    const nuevasGasto = CATEGORIAS_V2.filter((id) => CATEGORIAS.find((c) => c.id === id).tipo === 'gasto');
    expect(r.categories.slice(-nuevasGasto.length).map((c) => c.id)).toEqual(nuevasGasto);
    expect(ids(r, 'ingreso').at(-1)).toBe('c-otros-i');
  });

  it('una categoría nueva borrada después no vuelve al cargar datos v2', () => {
    const r = upgrade(v1());
    r.categories = r.categories.filter((c) => c.id !== 'c-seguros');
    const otra = upgrade(clone(r));
    expect(otra.categories.some((c) => c.id === 'c-seguros')).toBe(false);
    expect(otra).toEqual(r);
  });
});

describe('migración 2 → 3: presupuestos', () => {
  it('datos v2 pasan a v3 con budgets vacío, sin perder campos', () => {
    const v2 = { ...upgrade(clone(createSeed(REF))), schemaVersion: 2 };
    delete v2.budgets;
    const r = upgrade(clone(v2));
    expect(r.schemaVersion).toBe(3);
    expect(r.budgets).toEqual([]);
    const { schemaVersion, budgets, ...resto } = r;
    const { schemaVersion: _v, ...restoV2 } = v2;
    expect(resto).toEqual(restoV2);
  });

  it('conserva los presupuestos que ya existan', () => {
    const b = { id: 'b1', nombre: 'Viaje', icono: '🏖️', color: '#000', monto: 100, inicio: '2027-01-10', fin: '2027-01-20' };
    const r = upgrade({ accounts: [], transactions: [], budgets: [b], schemaVersion: 2 });
    expect(r.budgets).toEqual([b]);
  });

  it('validStructure rechaza budgets que no sea un arreglo', () => {
    expect(validStructure({ accounts: [], transactions: [], budgets: {} })).toBe(false);
    expect(validStructure({ accounts: [], transactions: [], budgets: [] })).toBe(true);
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
