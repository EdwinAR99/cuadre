import { describe, it, expect, beforeEach } from 'vitest';
import { store, find } from '../src/data/store.js';
import { advance, pay, occurrences, monthly, dueAlerts, processAutoPay, pendingUntil } from '../src/data/scheduled.js';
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

  it('pagar desde otra cuenta no cambia la cuenta del programado', () => {
    const t = pay('s1', '2026-11-15', { cuentaId: 'a2' });
    expect(t.cuentaId).toBe('a2');
    expect(find('scheduled', 's1').cuentaId).toBe('a1');
  });

  it('otro monto sin actualizar deja el monto guardado igual', () => {
    const t = pay('s1', '2026-11-15', { monto: 45 });
    expect(t.monto).toBe(45);
    expect(find('scheduled', 's1').monto).toBe(30);
  });

  it('con actualizarMonto el programado guarda el monto nuevo', () => {
    const t = pay('s1', '2026-11-15', { monto: 35, actualizarMonto: true });
    expect(t.monto).toBe(35);
    expect(find('scheduled', 's1').monto).toBe(35);
  });

  it('un monto menor cuenta como pagado y avanza la fecha', () => {
    pay('s1', '2026-11-15', { monto: 10 });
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

  it('pendientes hasta el fin del periodo: incluye vencidos, excluye futuros y pausados', () => {
    // s3 vence el 1 nov (vencido), s1 el 16 nov, s2 está pausado
    expect(pendingUntil('2026-11-30').map((s) => s.id)).toEqual(['s3', 's1']);
    expect(pendingUntil('2026-11-10').map((s) => s.id)).toEqual(['s3']);
  });

  it('un pago saca el programado de los pendientes del periodo y aparece en el siguiente', () => {
    pay('s1', '2026-11-15');
    expect(pendingUntil('2026-11-30').map((s) => s.id)).toEqual(['s3']);
    expect(pendingUntil('2026-12-31').map((s) => s.id)).toEqual(['s3', 's1']);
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

  it('auto-registro usa el monto y la cuenta guardados', () => {
    processAutoPay('2026-11-15');
    expect(store.state.transactions[0]).toMatchObject({ monto: 5000, cuentaId: 'a1' });
    expect(find('scheduled', 's3').monto).toBe(5000);
  });
});
