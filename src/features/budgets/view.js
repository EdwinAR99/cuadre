/** Vista Presupuestos: lista agrupada en activos, próximos y finalizados. */
import { store } from '../../data/store.js';
import { budgetSummary } from '../../data/budgets.js';
import { todayISO, shortDate } from '../../utils/date.js';
import { money, esc } from '../../utils/format.js';
import { openBudgetForm } from './form.js';

const GRUPOS = [['activo', 'Activos'], ['proximo', 'Próximos'], ['finalizado', 'Finalizados']];

/** Texto del rango, p. ej. "10 ene – 20 ene". */
export const rangeText = (b) => `${shortDate(b.inicio)} – ${shortDate(b.fin)}`;

/** Barra de progreso; en color de alerta si se excedió. */
export const budgetBar = (b, s, height) =>
  `<div class="progress" style="--c:${s.excedido > 0 ? 'var(--exp)' : b.color}${height ? `;height:${height}px` : ''}"><i style="width:${Math.min(100, s.pct)}%"></i></div>`;

/** Línea de estado bajo la barra: lo que queda, lo excedido o cuándo empieza. */
export function budgetStateText(s) {
  if (s.excedido > 0) return `<span class="tag danger">Excedido por ${money(s.excedido)}</span>`;
  if (s.estado === 'proximo') return `<span>Empieza ${s.diasParaEmpezar === 1 ? 'mañana' : `en ${s.diasParaEmpezar} días`}</span>`;
  if (s.estado === 'finalizado') return `<span>Sobraron ${money(s.queda)}</span>`;
  return `<span>Quedan <b>${money(s.queda)}</b> · ${s.diasRestantes} día${s.diasRestantes === 1 ? '' : 's'}</span>`;
}

function budgetCard(b, hoy) {
  const s = budgetSummary(b, hoy);
  return `
    <a class="card goal-card budget-card" href="#/presupuesto?id=${encodeURIComponent(b.id)}">
      <div class="goal-top">
        <span class="ico" style="--c:${b.color}">${b.icono}</span>
        <div class="row-main"><b>${esc(b.nombre)}</b><small>${rangeText(b)}</small></div>
        <span class="chev">›</span>
      </div>
      <div class="goal-amts"><b>${money(s.gastado)}</b><span class="muted">de ${money(b.monto)} · ${Math.round(s.pct)}%</span></div>
      ${budgetBar(b, s, 10)}
      <div class="goal-meta">${budgetStateText(s)}</div>
    </a>`;
}

export default {
  title: 'Presupuestos',
  nav: 'mas',
  back: '#/mas',
  fab: () => openBudgetForm(),
  render(el) {
    const hoy = todayISO();
    const { budgets } = store.state;
    if (!budgets.length) {
      el.innerHTML = `
        <div class="card empty"><span class="big">💰</span>Crea tu primer presupuesto con el botón +.<br>
          Define cuánto quieres gastar entre dos fechas y asígnale gastos de cualquier cuenta.</div>`;
      return;
    }
    const porEstado = (estado) => budgets
      .filter((b) => budgetSummary(b, hoy).estado === estado)
      .sort((a, b) => (estado === 'finalizado' ? (a.fin < b.fin ? 1 : -1) : (a.inicio < b.inicio ? -1 : 1)));
    el.innerHTML = GRUPOS.map(([estado, titulo]) => {
      const list = porEstado(estado);
      return list.length ? `<div class="section-head"><h2>${titulo}</h2></div>${list.map((b) => budgetCard(b, hoy)).join('')}` : '';
    }).join('') + '<p class="hint">Al registrar un gasto puedes asignarlo a un presupuesto activo en su fecha, desde cualquier cuenta.</p>';
  },
};
