import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { store } from '../src/data/store.js';
import {
  budgetStatus, budgetDays, budgetTx, budgetSpent, budgetSummary, activeOn, duplicateDraft,
  paceSeries, txOutsideRange, unlinkTx, saveBudget, removeBudget,
} from '../src/data/budgets.js';
import { balance } from '../src/data/finance.js';
import { loadEmpty } from './helpers.js';

const VIAJE = { id: 'b-viaje', nombre: 'Viaje Cartagena', icono: '🏖️', color: '#0ea5e9', monto: 2000000, inicio: '2027-01-10', fin: '2027-01-20' };
const MERCADO = { id: 'b-mercado', nombre: 'Mercado', icono: '🛒', color: '#22c55e', monto: 1200000, inicio: '2027-01-01', fin: '2027-01-31' };
const gasto = (id, fecha, monto, extra = {}) => ({ id, tipo: 'gasto', monto, cuentaId: 'a1', categoriaId: 'c-comida', fecha, nota: '', ...extra });

beforeEach(() => {
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  loadEmpty({
    budgets: [{ ...VIAJE }, { ...MERCADO }],
    transactions: [
      gasto('t1', '2027-01-12', 500000, { presupuestoId: 'b-viaje', cuentaId: 'a1' }),
      gasto('t2', '2027-01-15', 740000, { presupuestoId: 'b-viaje', cuentaId: 'a2' }),
      gasto('t3', '2027-01-15', 30000), // sin presupuesto
      gasto('t4', '2027-01-16', 100000, { presupuestoId: 'b-mercado' }),
      { id: 't5', tipo: 'ingreso', monto: 999, cuentaId: 'a1', categoriaId: 'c-salario', fecha: '2027-01-15', presupuestoId: 'b-viaje' },
    ],
  });
});

afterEach(() => { delete globalThis.localStorage; });

describe('budgetStatus', () => {
  it('próximo, activo (bordes incluidos) y finalizado', () => {
    expect(budgetStatus(VIAJE, '2027-01-09')).toBe('proximo');
    expect(budgetStatus(VIAJE, '2027-01-10')).toBe('activo');
    expect(budgetStatus(VIAJE, '2027-01-20')).toBe('activo');
    expect(budgetStatus(VIAJE, '2027-01-21')).toBe('finalizado');
  });

  it('budgetDays cuenta inicio y fin', () => {
    expect(budgetDays(VIAJE)).toBe(11);
    expect(budgetDays({ inicio: '2027-01-10', fin: '2027-01-10' })).toBe(1);
  });
});

describe('gastado', () => {
  it('suma solo los gastos asignados, del más reciente al más antiguo', () => {
    expect(budgetTx(VIAJE).map((t) => t.id)).toEqual(['t2', 't1']);
    expect(budgetSpent(VIAJE)).toBe(1240000);
    expect(budgetSpent(MERCADO)).toBe(100000);
  });

  it('asignar a un presupuesto no cambia el saldo de la cuenta', () => {
    const conPresupuesto = balance('a2');
    store.state.transactions.find((t) => t.id === 't2').presupuestoId = undefined;
    expect(balance('a2')).toBe(conPresupuesto);
  });
});

describe('budgetSummary', () => {
  it('activo: queda, días restantes contando hoy y disponible por día', () => {
    const r = budgetSummary(VIAJE, '2027-01-17');
    expect(r).toMatchObject({ estado: 'activo', gastado: 1240000, queda: 760000, excedido: 0, diasRestantes: 4, porDia: 190000 });
    expect(r.pct).toBeCloseTo(62);
  });

  it('excedido: queda negativo, sin disponible por día', () => {
    store.state.transactions.push(gasto('t6', '2027-01-18', 800000, { presupuestoId: 'b-viaje' }));
    const r = budgetSummary(VIAJE, '2027-01-18');
    expect(r).toMatchObject({ queda: -40000, excedido: 40000, porDia: null, diasRestantes: 3 });
    expect(r.pct).toBeCloseTo(102);
  });

  it('próximo: días para empezar, sin días restantes ni disponible por día', () => {
    expect(budgetSummary(VIAJE, '2027-01-07')).toMatchObject({ estado: 'proximo', diasParaEmpezar: 3, diasRestantes: null, porDia: null });
  });

  it('finalizado: sin días restantes', () => {
    expect(budgetSummary(VIAJE, '2027-02-01')).toMatchObject({ estado: 'finalizado', diasRestantes: null, porDia: null });
  });
});

describe('activeOn', () => {
  it('devuelve los presupuestos cuyo rango incluye la fecha (solapados incluidos)', () => {
    expect(activeOn('2027-01-15').map((b) => b.id).sort()).toEqual(['b-mercado', 'b-viaje']);
    expect(activeOn('2027-01-05').map((b) => b.id)).toEqual(['b-mercado']);
    expect(activeOn('2027-02-01')).toEqual([]);
  });
});

describe('duplicateDraft', () => {
  it('del 1 al 31 de enero pasa al 1 de febrero - 3 de marzo, mismos datos y sin id', () => {
    const d = duplicateDraft(MERCADO);
    expect(d).toEqual({ nombre: 'Mercado', icono: '🛒', color: '#22c55e', monto: 1200000, inicio: '2027-02-01', fin: '2027-03-03' });
  });

  it('un rango de un día se duplica al día siguiente', () => {
    expect(duplicateDraft({ ...VIAJE, inicio: '2027-01-10', fin: '2027-01-10' })).toMatchObject({ inicio: '2027-01-11', fin: '2027-01-11' });
  });
});

describe('paceSeries', () => {
  it('diaria: acumulado real hasta hoy (null después) e ideal que llega al monto el último día', () => {
    const s = paceSeries(VIAJE, '2027-01-15');
    expect(s.semanal).toBe(false);
    expect(s.labels).toHaveLength(11);
    expect(s.labels[0]).toBe('10 ene');
    expect(s.labels[1]).toBe('11');
    expect(s.real.slice(0, 6)).toEqual([0, 0, 500000, 500000, 500000, 1240000]);
    expect(s.real.slice(6)).toEqual([null, null, null, null, null]);
    expect(s.ideal.at(-1)).toBe(2000000);
    expect(s.ideal[4]).toBeCloseTo((2000000 * 5) / 11);
  });

  it('ejemplo del spec: 10 días por 1.000.000, ideal 500.000 el día 5', () => {
    const b = { id: 'b-x', monto: 1000000, inicio: '2027-03-01', fin: '2027-03-10' };
    store.state.budgets.push(b);
    store.state.transactions.push(gasto('x1', '2027-03-03', 700000, { presupuestoId: 'b-x' }));
    const s = paceSeries(b, '2027-03-05');
    expect(s.ideal[4]).toBe(500000);
    expect(s.real[4]).toBe(700000);
  });

  it('semanal a partir de 62 días: tramos de 7 días e ideal final igual al monto', () => {
    const b = { id: 'b-largo', monto: 9000000, inicio: '2027-01-01', fin: '2027-04-30' }; // 120 días
    store.state.budgets.push(b);
    store.state.transactions.push(gasto('l1', '2027-01-03', 100, { presupuestoId: 'b-largo' }), gasto('l2', '2027-01-09', 50, { presupuestoId: 'b-largo' }));
    const s = paceSeries(b, '2027-01-10');
    expect(s.semanal).toBe(true);
    expect(s.labels).toHaveLength(Math.ceil(120 / 7));
    expect(s.real[0]).toBe(100); // 1-7 ene
    expect(s.real[1]).toBe(150); // 8-14 ene, hasta hoy (10 ene)
    expect(s.real[2]).toBeNull();
    expect(s.ideal.at(-1)).toBe(9000000);
  });

  it('un rango de 62 días sigue siendo diario', () => {
    expect(paceSeries({ id: 'z', monto: 1, inicio: '2027-01-01', fin: '2027-03-03' }, '2027-01-01').semanal).toBe(false);
  });
});

describe('desvincular, guardar y borrar', () => {
  it('txOutsideRange encuentra los gastos que quedan fuera de un rango nuevo', () => {
    expect(txOutsideRange(VIAJE, '2027-01-10', '2027-01-14').map((t) => t.id)).toEqual(['t2']);
    expect(txOutsideRange(VIAJE, '2027-01-10', '2027-01-20')).toEqual([]);
  });

  it('saveBudget edita y desvincula en el mismo guardado', () => {
    saveBudget({ ...VIAJE, fin: '2027-01-14' }, ['t2']);
    expect(store.state.budgets.find((b) => b.id === 'b-viaje').fin).toBe('2027-01-14');
    expect('presupuestoId' in store.state.transactions.find((t) => t.id === 't2')).toBe(false);
    expect(budgetSpent(VIAJE)).toBe(500000);
  });

  it('saveBudget crea uno nuevo con id', () => {
    const nuevo = saveBudget(duplicateDraft(MERCADO));
    expect(nuevo.id).toBeTruthy();
    expect(store.state.budgets).toHaveLength(3);
  });

  it('unlinkTx quita el presupuesto de los movimientos indicados', () => {
    unlinkTx(['t1']);
    expect('presupuestoId' in store.state.transactions.find((t) => t.id === 't1')).toBe(false);
  });

  it('removeBudget conserva los gastos sin presupuesto y no cambia saldos', () => {
    const saldos = [balance('a1'), balance('a2')];
    const n = store.state.transactions.length;
    removeBudget('b-viaje');
    expect(store.state.budgets.map((b) => b.id)).toEqual(['b-mercado']);
    expect(store.state.transactions).toHaveLength(n);
    expect(store.state.transactions.filter((t) => t.presupuestoId === 'b-viaje')).toEqual([]);
    expect([balance('a1'), balance('a2')]).toEqual(saldos);
  });
});
