import { describe, it, expect, beforeEach } from 'vitest';
import { store, find } from '../src/data/store.js';
import { advance, pay, occurrences, monthly, dueAlerts, processAutoPay } from '../src/data/scheduled.js';
import { loadEmpty } from './helpers.js';

const base = { cuentaId: 'a1', categoriaId: 'c-subs', tipo: 'gasto', activo: true, autoRegistrar: false, diasAviso: 2 };

describe('advance', () => {
  it('avanza según la frecuencia', () => {
    expect(advance('2026-11-15', 'semanal')).toBe('2026-11-22');
    expect(advance('2026-11-15', 'quincenal')).toBe('2026-11-29');
    expect(advance('2026-11-15', 'mensual')).toBe('2026-12-15');
    expect(advance('2026-11-15', 'trimestral')).toBe('2027-02-15');
    expect(advance('2026-11-15', 'anual')).toBe('2027-11-15');
  });
});

describe('programados', () => {
  beforeEach(() => loadEmpty({
    scheduled: [
      { ...base, id: 's1', nombre: 'Streaming', monto: 30, frecuencia: 'mensual', proximaFecha: '2026-11-16' },
      { ...base, id: 's2', nombre: 'Gym', monto: 100, frecuencia: 'semanal', proximaFecha: '2026-11-30', activo: false },
      { ...base, id: 's3', nombre: 'Salario', monto: 5000, tipo: 'ingreso', frecuencia: 'mensual', proximaFecha: '2026-11-01', autoRegistrar: true },
    ],
  }));

  it('pagar crea el movimiento y adelanta la fecha', () => {
    const t = pay('s1', '2026-11-15');
    expect(t).toMatchObject({ tipo: 'gasto', monto: 30, fecha: '2026-11-15', programadoId: 's1' });
    expect(find('scheduled', 's1').proximaFecha).toBe('2026-12-16');
  });

  it('un pago vencido usa la fecha de vencimiento', () => {
    const t = pay('s3', '2026-11-15');
    expect(t.fecha).toBe('2026-11-01');
  });

  it('ocurrencias proyectadas ignoran los pausados', () => {
    const occ = occurrences('2026-11-01', '2027-01-31');
    expect(occ.filter((o) => o.s.id === 's1').map((o) => o.fecha)).toEqual(['2026-11-16', '2026-12-16', '2027-01-16']);
    expect(occ.some((o) => o.s.id === 's2')).toBe(false);
  });

  it('equivalente mensual', () => {
    expect(monthly({ monto: 120, frecuencia: 'anual' })).toBe(10);
    expect(monthly({ monto: 12, frecuencia: 'semanal' })).toBeCloseTo(52);
  });

  it('alertas dentro de la ventana de aviso, vencidos primero', () => {
    const alerts = dueAlerts('2026-11-15');
    expect(alerts.map((a) => [a.s.id, a.dias])).toEqual([['s3', -14], ['s1', 1]]);
  });

  it('auto-registro procesa todos los vencidos', () => {
    const n = processAutoPay('2026-11-15');
    expect(n).toBe(1);
    expect(find('scheduled', 's3').proximaFecha).toBe('2026-12-01');
    expect(store.state.transactions).toHaveLength(1);
  });
});
