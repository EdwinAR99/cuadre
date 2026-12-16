/** Cobros e ingresos programados: avanzar fechas, registrar pagos, proyectar ocurrencias y alertas. */
import { store, find, save } from './store.js';
import { FRECUENCIAS } from './constants.js';
import { parse, iso, addDays, addMonths, todayISO, diffDays } from '../utils/date.js';
import { uid } from '../utils/dom.js';

/** Desplaza una fecha `n` periodos (negativo hacia atrás) según la frecuencia. */
function shift(fecha, freq, n) {
  const d = parse(fecha);
  switch (freq) {
    case 'semanal': return iso(addDays(d, 7 * n));
    case 'quincenal': return iso(addDays(d, 14 * n));
    case 'trimestral': return iso(addMonths(d, 3 * n));
    case 'anual': return iso(addMonths(d, 12 * n));
    default: return iso(addMonths(d, n));
  }
}

export const advance = (fecha, freq) => shift(fecha, freq, 1);

/** Inversa de `advance`: retrocede un periodo. Solo para pagos que no guardan `cubre`. */
export const retreat = (fecha, freq) => shift(fecha, freq, -1);

/**
 * Registra el movimiento del programado y adelanta su próxima fecha.
 * `monto` y `cuentaId` reemplazan a los guardados solo en el movimiento;
 * con `actualizarMonto` el programado guarda el monto para los próximos pagos.
 */
export function pay(id, hoy = todayISO(), { monto, cuentaId, actualizarMonto = false } = {}) {
  const s = find('scheduled', id);
  if (!s) return null;
  const tx = {
    id: uid(), tipo: s.tipo, monto: monto ?? s.monto, cuentaId: cuentaId ?? s.cuentaId, categoriaId: s.categoriaId,
    fecha: s.proximaFecha <= hoy ? s.proximaFecha : hoy, nota: s.nombre, programadoId: s.id,
    cubre: s.proximaFecha,
  };
  store.state.transactions.push(tx);
  if (actualizarMonto && monto != null) s.monto = monto;
  s.proximaFecha = advance(s.proximaFecha, s.frecuencia);
  save();
  return tx;
}

/**
 * Borra un movimiento. Si es el último pago de su programado, devuelve la próxima fecha
 * al vencimiento que cubrió para que el cobro vuelva a quedar pendiente.
 * Devuelve `{ deshecho, motivo, programado }`: `deshecho` es el programado si la fecha volvió atrás,
 * `motivo` es `'auto'` si no se movió por tener registro automático, y `programado` el del pago, si existe.
 */
export function removeTransaction(id) {
  const txs = store.state.transactions;
  const tx = txs.find((t) => t.id === id);
  if (!tx) return { deshecho: null, motivo: null, programado: null };
  const s = tx.programadoId ? find('scheduled', tx.programadoId) : null;
  let deshecho = null, motivo = null;

  if (s?.autoRegistrar) {
    motivo = 'auto';
  } else if (s && tx.cubre) {
    // Si nada movió la fecha después de este pago, avanzar lo cubierto da la próxima fecha actual.
    if (advance(tx.cubre, s.frecuencia) === s.proximaFecha) { s.proximaFecha = tx.cubre; deshecho = s; }
  } else if (s) {
    // Pago anterior a guardar `cubre`: solo se deshace si es el más reciente del programado.
    const pagos = txs.filter((t) => t.programadoId === s.id);
    const ultimo = pagos.reduce((a, b) => (b.fecha >= a.fecha ? b : a));
    if (ultimo === tx) { s.proximaFecha = retreat(s.proximaFecha, s.frecuencia); deshecho = s; }
  }

  store.state.transactions = txs.filter((t) => t.id !== id);
  save();
  return { deshecho, motivo, programado: s };
}

/** Ocurrencias proyectadas de los programados activos entre dos fechas. */
export function occurrences(start, end) {
  const out = [];
  for (const s of store.state.scheduled) {
    if (!s.activo) continue;
    let d = s.proximaFecha, guard = 0;
    while (d <= end && guard++ < 500) {
      if (d >= start) out.push({ s, fecha: d, next: d === s.proximaFecha });
      d = advance(d, s.frecuencia);
    }
  }
  return out.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}

/**
 * Programados activos pendientes hasta `end`: los que vencen antes o en esa fecha,
 * incluidos los vencidos sin pagar. Un pago adelanta `proximaFecha` y lo saca de la lista.
 */
export function pendingUntil(end) {
  return store.state.scheduled
    .filter((s) => s.activo && s.proximaFecha <= end)
    .sort((a, b) => (a.proximaFecha < b.proximaFecha ? -1 : 1));
}

/** Equivalente mensual de un programado. */
export const monthly = (s) => s.monto * (FRECUENCIAS[s.frecuencia]?.perMonth ?? 1);

/** Programados activos dentro de su ventana de aviso (o vencidos). */
export function dueAlerts(hoy = todayISO()) {
  return store.state.scheduled
    .filter((s) => s.activo)
    .map((s) => ({ s, dias: diffDays(s.proximaFecha, hoy) }))
    .filter((a) => a.dias <= (a.s.diasAviso ?? 2))
    .sort((a, b) => a.dias - b.dias);
}

/** Registra los programados vencidos con auto-registro. Devuelve cuántos movimientos creó. */
export function processAutoPay(hoy = todayISO()) {
  let n = 0;
  for (const s of store.state.scheduled) {
    if (!s.activo || !s.autoRegistrar) continue;
    let guard = 0;
    while (s.proximaFecha <= hoy && guard++ < 60) { pay(s.id, hoy); n++; }
  }
  return n;
}
