/** Cobros e ingresos programados: avanzar fechas, registrar pagos, proyectar ocurrencias y alertas. */
import { store, find, save } from './store.js';
import { FRECUENCIAS } from './constants.js';
import { parse, iso, addDays, addMonths, todayISO, diffDays } from '../utils/date.js';
import { uid } from '../utils/dom.js';

export function advance(fecha, freq) {
  const d = parse(fecha);
  switch (freq) {
    case 'semanal': return iso(addDays(d, 7));
    case 'quincenal': return iso(addDays(d, 14));
    case 'trimestral': return iso(addMonths(d, 3));
    case 'anual': return iso(addMonths(d, 12));
    default: return iso(addMonths(d, 1));
  }
}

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
  };
  store.state.transactions.push(tx);
  if (actualizarMonto && monto != null) s.monto = monto;
  s.proximaFecha = advance(s.proximaFecha, s.frecuencia);
  save();
  return tx;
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
