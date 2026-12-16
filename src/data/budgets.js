/**
 * Presupuestos: rango de fechas único con un monto. Los gastos se asignan con `presupuestoId`
 * y pueden salir de cualquier cuenta. Invariante: un gasto asignado tiene su fecha dentro del
 * rango de su presupuesto (lo mantienen el formulario de gasto, la edición y el borrado).
 * Las funciones de cálculo reciben `hoy` (AAAA-MM-DD) para poder probarlas.
 */
import { store, save } from './store.js';
import { parse, iso, addDays, diffDays, MESES_C } from '../utils/date.js';
import { uid } from '../utils/dom.js';

/** A partir de cuántos días el gráfico de ritmo agrupa por semana. */
export const PACE_WEEKLY_FROM = 62;

/** 'proximo' | 'activo' | 'finalizado' (inicio y fin incluidos en activo). */
export function budgetStatus(b, hoy) {
  if (hoy < b.inicio) return 'proximo';
  if (hoy > b.fin) return 'finalizado';
  return 'activo';
}

/** Días del rango, contando inicio y fin. */
export const budgetDays = (b) => diffDays(b.fin, b.inicio) + 1;

/** Gastos asignados al presupuesto, del más reciente al más antiguo. */
export function budgetTx(b) {
  return store.state.transactions
    .map((t, i) => [t, i])
    .filter(([t]) => t.tipo === 'gasto' && t.presupuestoId === b.id)
    .sort(([a, ia], [c, ic]) => (a.fecha === c.fecha ? ic - ia : a.fecha < c.fecha ? 1 : -1))
    .map(([t]) => t);
}

export const budgetSpent = (b) => budgetTx(b).reduce((s, t) => s + t.monto, 0);

/**
 * Resumen: gastado, queda (negativo si se excedió), excedido, porcentaje usado (sin tope),
 * estado, días restantes contando hoy y disponible por día (solo si está activo y queda dinero),
 * o días para empezar si es próximo.
 */
export function budgetSummary(b, hoy) {
  const gastado = budgetSpent(b);
  const queda = b.monto - gastado;
  const estado = budgetStatus(b, hoy);
  const out = {
    estado, gastado, queda,
    excedido: Math.max(0, -queda),
    pct: b.monto > 0 ? (gastado / b.monto) * 100 : 0,
    diasRestantes: null, porDia: null, diasParaEmpezar: null,
  };
  if (estado === 'activo') {
    out.diasRestantes = diffDays(b.fin, hoy) + 1;
    if (queda > 0) out.porDia = queda / out.diasRestantes;
  } else if (estado === 'proximo') {
    out.diasParaEmpezar = diffDays(b.inicio, hoy);
  }
  return out;
}

/** Presupuestos cuyo rango incluye `fecha`. */
export const activeOn = (fecha) => store.state.budgets.filter((b) => fecha >= b.inicio && fecha <= b.fin);

/** Borrador para Duplicar: mismos datos, empieza el día siguiente al fin y dura lo mismo. Sin id. */
export function duplicateDraft(b) {
  const inicio = addDays(parse(b.fin), 1);
  return {
    nombre: b.nombre, icono: b.icono, color: b.color, monto: b.monto,
    inicio: iso(inicio), fin: iso(addDays(inicio, budgetDays(b) - 1)),
  };
}

const dayLabel = (d, first) => (first ? `${d.getDate()} ${MESES_C[d.getMonth()]}` : String(d.getDate()));

/**
 * Serie del gráfico de ritmo: gastado acumulado (`real`, null después de hoy) frente a una línea
 * ideal que llega al monto el último día. Por día, o por semana si el rango supera
 * PACE_WEEKLY_FROM días (`semanal` lo fuerza). Cada punto corresponde al último día de su tramo.
 */
export function paceSeries(b, hoy, { semanal = budgetDays(b) > PACE_WEEKLY_FROM } = {}) {
  const dias = budgetDays(b);
  const start = parse(b.inicio);
  const porDia = new Map();
  for (const t of budgetTx(b)) porDia.set(t.fecha, (porDia.get(t.fecha) || 0) + t.monto);

  const paso = semanal ? 7 : 1;
  const labels = [], real = [], ideal = [];
  let acumulado = 0;
  for (let i = 0; i < dias; i += paso) {
    const ultimo = Math.min(i + paso, dias) - 1;
    const tramoInicio = addDays(start, i);
    if (iso(tramoInicio) > hoy) {
      real.push(null);
    } else {
      for (let j = i; j <= ultimo; j++) {
        const k = iso(addDays(start, j));
        if (k > hoy) break;
        acumulado += porDia.get(k) || 0;
      }
      real.push(acumulado);
    }
    labels.push(dayLabel(tramoInicio, i === 0 || tramoInicio.getDate() === 1));
    ideal.push((b.monto * (ultimo + 1)) / dias);
  }
  return { labels, real, ideal, semanal };
}

/** Gastos asignados a `b` que quedarían fuera del rango [inicio, fin]. */
export const txOutsideRange = (b, inicio, fin) => budgetTx(b).filter((t) => t.fecha < inicio || t.fecha > fin);

/** Quita el presupuesto de los movimientos indicados. No guarda. */
function unlink(ids) {
  const set = new Set(ids);
  for (const t of store.state.transactions) if (set.has(t.id)) delete t.presupuestoId;
}

/** Quita el presupuesto de los movimientos indicados y guarda. */
export function unlinkTx(ids) {
  unlink(ids);
  save();
}

/** Guarda un presupuesto (nuevo o editado) y desvincula en el mismo guardado los gastos indicados. */
export function saveBudget(obj, desvincular = []) {
  const list = store.state.budgets;
  const i = obj.id ? list.findIndex((x) => x.id === obj.id) : -1;
  if (i >= 0) list[i] = { ...list[i], ...obj };
  else list.push({ ...obj, id: obj.id || uid() });
  unlink(desvincular);
  save();
  return i >= 0 ? list[i] : list.at(-1);
}

/** Elimina un presupuesto; sus gastos se conservan sin presupuesto. Un solo guardado. */
export function removeBudget(id) {
  const s = store.state;
  for (const t of s.transactions) if (t.presupuestoId === id) delete t.presupuestoId;
  s.budgets = s.budgets.filter((b) => b.id !== id);
  save();
}
