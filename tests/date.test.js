import { describe, it, expect } from 'vitest';
import { periodRange, addMonths, iso, diffDays, weekday, inDays } from '../src/utils/date.js';
import { short } from '../src/utils/format.js';
import { REF } from './helpers.js';

describe('periodRange', () => {
  it('semana empieza en lunes', () => {
    const r = periodRange('semana', 0, REF);
    expect(r).toMatchObject({ start: '2026-11-09', end: '2026-11-15', label: 'Esta semana' });
  });
  it('mes actual y anterior', () => {
    expect(periodRange('mes', 0, REF)).toMatchObject({ start: '2026-11-01', end: '2026-11-30', label: 'Noviembre 2026' });
    expect(periodRange('mes', -1, REF)).toMatchObject({ start: '2026-10-01', end: '2026-10-31' });
  });
  it('cruza de año al desplazar meses', () => {
    expect(periodRange('mes', 2, REF)).toMatchObject({ start: '2027-01-01', end: '2027-01-31' });
  });
  it('año', () => {
    expect(periodRange('año', -1, REF)).toMatchObject({ start: '2025-01-01', end: '2025-12-31', label: '2025' });
  });
});

describe('utilidades de fecha', () => {
  it('addMonths ajusta al último día del mes', () => {
    expect(iso(addMonths(new Date(2026, 0, 31), 1))).toBe('2026-02-28');
  });
  it('diffDays y weekday', () => {
    expect(diffDays('2026-11-20', '2026-11-15')).toBe(5);
    expect(weekday(REF)).toBe(6); // domingo
  });
  it('inDays', () => {
    expect(inDays(0)).toBe('hoy');
    expect(inDays(1)).toBe('mañana');
    expect(inDays(-2)).toBe('vencido hace 2 días');
  });
});

describe('short', () => {
  it('abrevia montos', () => {
    expect(short(45000)).toBe('45k');
    expect(short(1234567)).toBe('1.2M');
    expect(short(15000000)).toBe('15M');
    expect(short(14500000)).toBe('14.5M');
  });
});
