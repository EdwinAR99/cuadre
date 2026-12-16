import { describe, it, expect, beforeEach } from 'vitest';
import { store, upsert, removeAccount } from '../src/data/store.js';
import { balance, totalBalance, txIn, totals, buckets, bucketTotals, expensesByCategory, expensesByAccount } from '../src/data/finance.js';
import { contribute, goalProgress } from '../src/data/goals.js';
import { periodRange } from '../src/utils/date.js';
import { loadEmpty, loadSeed, REF } from './helpers.js';

const tx = (o) => upsert('transactions', { nota: '', categoriaId: null, ...o });

describe('balance', () => {
  beforeEach(() => loadEmpty());

  it('suma ingresos, resta gastos y mueve transferencias', () => {
    tx({ tipo: 'ingreso', monto: 500, cuentaId: 'a1', fecha: '2026-11-01' });
    tx({ tipo: 'gasto', monto: 200, cuentaId: 'a1', fecha: '2026-11-02' });
    tx({ tipo: 'transferencia', monto: 300, cuentaId: 'a1', cuentaDestinoId: 'a2', fecha: '2026-11-03' });
    expect(balance('a1')).toBe(1000);
    expect(balance('a2')).toBe(300);
    expect(totalBalance()).toBe(1300);
  });

  it('respeta la fecha límite', () => {
    tx({ tipo: 'gasto', monto: 100, cuentaId: 'a1', fecha: '2026-11-10' });
    expect(balance('a1', '2026-11-09')).toBe(1000);
    expect(balance('a1', '2026-11-10')).toBe(900);
  });

  it('eliminar una cuenta borra sus movimientos', () => {
    tx({ tipo: 'transferencia', monto: 50, cuentaId: 'a1', cuentaDestinoId: 'a2', fecha: '2026-11-03' });
    removeAccount('a2');
    expect(store.state.accounts).toHaveLength(1);
    expect(store.state.transactions).toHaveLength(0);
  });
});

describe('txIn / totals / buckets', () => {
  beforeEach(() => loadEmpty());

  it('filtra por rango y ordena del más reciente al más antiguo', () => {
    tx({ tipo: 'gasto', monto: 1, cuentaId: 'a1', fecha: '2026-10-31' });
    tx({ tipo: 'gasto', monto: 2, cuentaId: 'a1', fecha: '2026-11-05' });
    tx({ tipo: 'ingreso', monto: 9, cuentaId: 'a1', fecha: '2026-11-20' });
    const list = txIn('2026-11-01', '2026-11-30');
    expect(list.map((t) => t.monto)).toEqual([9, 2]);
    expect(totals(list)).toEqual({ ingresos: 9, gastos: 2, neto: 7 });
  });

  it('buckets: semana=7 días, mes=días del mes, año=12 meses', () => {
    expect(buckets(periodRange('semana', 0, REF))).toHaveLength(7);
    expect(buckets(periodRange('mes', 0, REF))).toHaveLength(30);
    expect(buckets(periodRange('año', 0, REF))).toHaveLength(12);
  });

  it('bucketTotals agrupa por mes en vista anual', () => {
    tx({ tipo: 'gasto', monto: 40, cuentaId: 'a1', fecha: '2026-03-10' });
    tx({ tipo: 'ingreso', monto: 70, cuentaId: 'a1', fecha: '2026-03-20' });
    const d = bucketTotals(periodRange('año', 0, REF));
    expect(d.gas[2]).toBe(40);
    expect(d.ing[2]).toBe(70);
  });
});

describe('gastos por categoría y por cuenta', () => {
  beforeEach(() => loadEmpty());
  const list = () => store.state.transactions;

  it('agrupa solo gastos por categoría, de mayor a menor, con "Sin categoría" si no existe', () => {
    tx({ tipo: 'gasto', monto: 100, cuentaId: 'a1', categoriaId: 'c-comida', fecha: '2026-11-01' });
    tx({ tipo: 'gasto', monto: 300, cuentaId: 'a2', categoriaId: 'c-transporte', fecha: '2026-11-02' });
    tx({ tipo: 'gasto', monto: 50, cuentaId: 'a1', categoriaId: 'c-comida', fecha: '2026-11-03' });
    tx({ tipo: 'gasto', monto: 10, cuentaId: 'a1', categoriaId: 'c-borrada', fecha: '2026-11-03' });
    tx({ tipo: 'ingreso', monto: 999, cuentaId: 'a1', categoriaId: 'c-salario', fecha: '2026-11-03' });
    expect(expensesByCategory(list()).map(({ c, v }) => [c.nombre, v])).toEqual([['Transporte', 300], ['Comida', 150], ['Sin categoría', 10]]);
  });

  it('agrupa solo gastos por cuenta, omite cuentas sin gasto', () => {
    tx({ tipo: 'gasto', monto: 100, cuentaId: 'a1', fecha: '2026-11-01' });
    tx({ tipo: 'gasto', monto: 300, cuentaId: 'a1', fecha: '2026-11-02' });
    tx({ tipo: 'ingreso', monto: 999, cuentaId: 'a2', fecha: '2026-11-03' });
    expect(expensesByAccount(list()).map(({ a, v }) => [a.id, v])).toEqual([['a1', 400]]);
  });
});

describe('metas', () => {
  beforeEach(() => loadEmpty({ goals: [{ id: 'g1', nombre: 'Viaje', objetivo: 1000, ahorrado: 100, aportes: [] }] }));

  it('aporte desde una cuenta descuenta su saldo', () => {
    contribute('g1', 300, 'a1', false, '2026-11-15');
    expect(store.state.goals[0].ahorrado).toBe(400);
    expect(balance('a1')).toBe(700);
  });

  it('retiro devuelve el dinero a la cuenta', () => {
    contribute('g1', 50, 'a1', true, '2026-11-15');
    expect(store.state.goals[0].ahorrado).toBe(50);
    expect(balance('a1')).toBe(1050);
  });

  it('aporte sin cuenta no crea movimientos', () => {
    contribute('g1', 900, '', false, '2026-11-15');
    expect(store.state.transactions).toHaveLength(0);
    expect(goalProgress(store.state.goals[0])).toEqual({ pct: 100, falta: 0 });
  });
});

describe('datos de ejemplo', () => {
  it('son consistentes', () => {
    const s = loadSeed();
    expect(s.accounts).toHaveLength(4);
    expect(s.scheduled.length).toBeGreaterThanOrEqual(8);
    expect(s.transactions.length).toBeGreaterThan(40);
    expect(s.transactions.every((t) => t.fecha <= '2026-11-15')).toBe(true);
    expect(balance('acc-efectivo')).toBeGreaterThan(0);
  });
});
