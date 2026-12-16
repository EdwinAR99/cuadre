/** Metas de ahorro: aportes, retiros y progreso. */
import { store, find, save } from './store.js';
import { uid } from '../utils/dom.js';

/** Aporta (o retira) dinero de una meta. Si hay cuenta, el dinero sale de (o vuelve a) ella. */
export function contribute(goalId, monto, cuentaId, retiro, fecha) {
  const g = find('goals', goalId);
  if (!g) return;
  const signed = retiro ? -monto : monto;
  g.ahorrado = Math.max(0, (g.ahorrado || 0) + signed);
  g.aportes ||= [];
  g.aportes.push({ id: uid(), fecha, monto: signed, cuentaId: cuentaId || null });
  if (cuentaId) {
    store.state.transactions.push({
      id: uid(), tipo: 'meta', monto: signed, cuentaId, categoriaId: null, fecha,
      nota: `${retiro ? 'Retiro de' : 'Aporte a'} ${g.nombre}`, metaId: g.id,
    });
  }
  save();
}

export function goalProgress(g) {
  const pct = g.objetivo > 0 ? Math.min(100, (g.ahorrado / g.objetivo) * 100) : 0;
  return { pct, falta: Math.max(0, g.objetivo - g.ahorrado) };
}
