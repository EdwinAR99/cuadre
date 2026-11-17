/** Cálculos financieros: saldos, movimientos por rango, totales y agrupación por periodo. */
import { store, find } from './store.js';
import { parse, iso, addDays, weekday, cap, MESES_C, DIAS_C } from '../utils/date.js';

export function balance(accId, until) {
  const acc = find('accounts', accId);
  let b = acc ? Number(acc.saldoInicial) || 0 : 0;
  for (const t of store.state.transactions) {
    if (until && t.fecha > until) continue;
    switch (t.tipo) {
      case 'ingreso':
        if (t.cuentaId === accId) b += t.monto;
        break;
      case 'gasto':
      case 'meta': // aporte a meta (+) descuenta, retiro (-) suma
        if (t.cuentaId === accId) b -= t.monto;
        break;
      case 'transferencia':
        if (t.cuentaId === accId) b -= t.monto;
        if (t.cuentaDestinoId === accId) b += t.monto;
        break;
    }
  }
  return b;
}

export const totalBalance = (until) => store.state.accounts.reduce((s, a) => s + balance(a.id, until), 0);

/** Movimientos entre dos fechas, del más reciente al más antiguo. */
export function txIn(start, end) {
  return store.state.transactions
    .map((t, i) => [t, i])
    .filter(([t]) => t.fecha >= start && t.fecha <= end)
    .sort(([a, ia], [b, ib]) => {
      if (a.fecha === b.fecha) return ib - ia;
      return a.fecha < b.fecha ? 1 : -1;
    })
    .map(([t]) => t);
}

export const allTx = () => txIn('0000-01-01', '9999-12-31');

export function totals(list) {
  let ingresos = 0, gastos = 0;
  for (const t of list) {
    if (t.tipo === 'ingreso') ingresos += t.monto;
    else if (t.tipo === 'gasto') gastos += t.monto;
  }
  return { ingresos, gastos, neto: ingresos - gastos };
}

export const totalsIn = (start, end) => totals(txIn(start, end));

/** Subdivide un rango: semana/mes → días, año → meses. */
export function buckets(r) {
  const out = [];
  const s = parse(r.start), e = parse(r.end);
  if (r.type === 'año') {
    for (let m = 0; m < 12; m++) {
      out.push({ label: cap(MESES_C[m]), start: iso(new Date(s.getFullYear(), m, 1)), end: iso(new Date(s.getFullYear(), m + 1, 0)) });
    }
  } else {
    for (let d = new Date(s); d <= e; d = addDays(d, 1)) {
      const k = iso(d);
      out.push({ label: r.type === 'semana' ? cap(DIAS_C[weekday(d)]) : String(d.getDate()), start: k, end: k });
    }
  }
  return out;
}

export function bucketTotals(r) {
  const b = buckets(r);
  const ing = b.map(() => 0), gas = b.map(() => 0);
  for (const t of txIn(r.start, r.end)) {
    const i = b.findIndex((x) => t.fecha >= x.start && t.fecha <= x.end);
    if (i < 0) continue;
    if (t.tipo === 'ingreso') ing[i] += t.monto;
    else if (t.tipo === 'gasto') gas[i] += t.monto;
  }
  return { buckets: b, labels: b.map((x) => x.label), ing, gas };
}
