import { describe, it, expect } from 'vitest';
import { buildBackup, parseBackup, backupFileName, BACKUP_FORMAT, BACKUP_VERSION } from '../src/data/backup.js';
import { createSeed } from './fixtures/seed.js';
import { SCHEMA_VERSION } from '../src/data/schema.js';
import { loadSeed, REF } from './helpers.js';

const NOW = new Date(2026, 10, 17, 10, 30);

describe('buildBackup / parseBackup', () => {
  it('un respaldo construido se lee de vuelta con los mismos datos y metadatos', () => {
    const state = loadSeed();
    const text = JSON.stringify(buildBackup(state, NOW));
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    expect(r.datos).toEqual(JSON.parse(JSON.stringify(state)));
    expect(r.creado).toBe(NOW.toISOString());
    expect(r.resumen).toEqual({
      cuentas: state.accounts.length,
      movimientos: state.transactions.length,
      programados: state.scheduled.length,
      metas: state.goals.length,
      presupuestos: 0,
    });
  });

  it('incluye identificador de formato, versión y fecha de creación', () => {
    const b = buildBackup({ accounts: [], transactions: [] }, NOW);
    expect(b.formato).toBe(BACKUP_FORMAT);
    expect(b.version).toBe(BACKUP_VERSION);
    expect(b.creado).toBe(NOW.toISOString());
  });
});

describe('backupFileName', () => {
  it('sigue el formato cuadre-AAAA-MM-DD.json', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('cuadre-2026-01-05.json');
    expect(backupFileName()).toMatch(/^cuadre-\d{4}-\d{2}-\d{2}\.json$/);
  });
});

describe('parseBackup: rechazos', () => {
  const valid = () => buildBackup({ accounts: [], transactions: [] }, NOW);

  it('texto que no es JSON', () => {
    expect(parseBackup('hola, no soy JSON')).toEqual({ ok: false, error: 'json' });
    expect(parseBackup('')).toEqual({ ok: false, error: 'json' });
  });

  it('JSON sin identificador ni estructura de la app', () => {
    expect(parseBackup('{"nombre":"otra app"}')).toEqual({ ok: false, error: 'formato' });
    expect(parseBackup('[1,2,3]')).toEqual({ ok: false, error: 'formato' });
    expect(parseBackup('null')).toEqual({ ok: false, error: 'formato' });
    expect(parseBackup(JSON.stringify({ ...valid(), formato: 'otro-formato' }))).toEqual({ ok: false, error: 'formato' });
  });

  it('versión de formato más nueva que la conocida', () => {
    const b = { ...valid(), version: BACKUP_VERSION + 1 };
    expect(parseBackup(JSON.stringify(b))).toEqual({ ok: false, error: 'version' });
  });

  it('datos con una versión de esquema más nueva que la de la app', () => {
    const conVersion = (v) => JSON.stringify({ ...valid(), datos: { accounts: [], transactions: [], schemaVersion: v } });
    expect(parseBackup(conVersion(SCHEMA_VERSION + 1))).toEqual({ ok: false, error: 'version' });
    expect(parseBackup(conVersion(SCHEMA_VERSION)).ok).toBe(true);
    expect(parseBackup(conVersion(0)).ok).toBe(true);
    expect(parseBackup(conVersion('1'))).toEqual({ ok: false, error: 'estructura' });
  });

  it('colecciones que no son arreglos', () => {
    const conDatos = (datos) => JSON.stringify({ ...valid(), datos });
    expect(parseBackup(conDatos({ accounts: {}, transactions: [] }))).toEqual({ ok: false, error: 'estructura' });
    expect(parseBackup(conDatos({ accounts: [], transactions: [], goals: 'x' }))).toEqual({ ok: false, error: 'estructura' });
    expect(parseBackup(conDatos({ accounts: [], transactions: [], settings: [] }))).toEqual({ ok: false, error: 'estructura' });
    expect(parseBackup(conDatos(null))).toEqual({ ok: false, error: 'estructura' });
    expect(parseBackup(JSON.stringify({ accounts: [], transactions: 5 }))).toEqual({ ok: false, error: 'estructura' });
  });
});

describe('parseBackup: exportaciones antiguas', () => {
  it('acepta un estado sin metadatos, con creado null y conteos correctos', () => {
    const seed = createSeed(REF);
    const r = parseBackup(JSON.stringify(seed, null, 2));
    expect(r.ok).toBe(true);
    expect(r.creado).toBeNull();
    expect(r.resumen).toEqual({
      cuentas: seed.accounts.length,
      movimientos: seed.transactions.length,
      programados: seed.scheduled.length,
      metas: seed.goals.length,
      presupuestos: 0, // respaldo de una versión sin presupuestos
    });
  });
});

describe('resumen con presupuestos', () => {
  it('cuenta los presupuestos del respaldo', () => {
    const datos = { accounts: [], transactions: [], budgets: [{ id: 'b1' }, { id: 'b2' }] };
    expect(parseBackup(JSON.stringify(buildBackup(datos, NOW))).resumen.presupuestos).toBe(2);
  });
});
