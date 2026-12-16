/** Detalle de un presupuesto (#/presupuesto?id=…): resumen, ritmo de gasto, reparto y gastos. */
import { find } from '../../data/store.js';
import { budgetSummary, budgetTx, paceSeries, duplicateDraft, removeBudget } from '../../data/budgets.js';
import { expensesByCategory, expensesByAccount } from '../../data/finance.js';
import { todayISO } from '../../utils/date.js';
import { money, esc } from '../../utils/format.js';
import { navigate, render } from '../../core/router.js';
import { confirmSheet, toast } from '../../ui/sheet.js';
import { txRow, bindTxRows } from '../../ui/rows.js';
import { createChart, doughnutConfig, paceLineConfig } from '../../ui/charts.js';
import { openTransactionForm } from '../transactions/form.js';
import { openBudgetForm } from './form.js';
import { rangeText, budgetBar, budgetStateText } from './view.js';

const ESTADO = { activo: ['Activo', 'ok'], proximo: ['Próximo', 'warn'], finalizado: ['Finalizado', ''] };

const currentId = () => new URLSearchParams(location.hash.split('?')[1] || '').get('id');
const current = () => find('budgets', currentId());

function statsHTML(b, s) {
  const cells = [
    ['Monto', money(b.monto)],
    ['Gastado', money(s.gastado)],
    s.excedido > 0 ? ['Excedido', money(s.excedido), 'exp'] : ['Queda', money(s.queda)],
    ['Usado', `${Math.round(s.pct)}%`, s.excedido > 0 ? 'exp' : ''],
  ];
  if (s.estado === 'activo') {
    cells.push(['Días restantes', `${s.diasRestantes} (con hoy)`]);
    cells.push(['Disponible por día', s.porDia != null ? money(s.porDia) : '—']);
  } else if (s.estado === 'proximo') {
    cells.push(['Empieza', s.diasParaEmpezar === 1 ? 'mañana' : `en ${s.diasParaEmpezar} días`]);
  }
  return `<div class="budget-stats">${cells.map(([l, v, cls]) => `<div><span>${l}</span><b class="${cls || ''}">${v}</b></div>`).join('')}</div>`;
}

export default {
  title: () => current()?.nombre || 'Presupuesto',
  nav: 'presupuestos',
  back: '#/presupuestos',
  fab: () => {
    const b = current();
    const activo = b && budgetSummary(b, todayISO()).estado === 'activo';
    openTransactionForm(null, activo ? { presupuestoId: b.id } : {});
  },
  render(el) {
    const b = current();
    if (!b) { el.innerHTML = ''; navigate('presupuestos'); return; }
    const hoy = todayISO();
    const s = budgetSummary(b, hoy);
    const txs = budgetTx(b);
    const cats = expensesByCategory(txs);
    const byAcc = expensesByAccount(txs);
    const maxAcc = Math.max(1, ...byAcc.map((x) => x.v));
    const [estadoTxt, estadoCls] = ESTADO[s.estado];

    const legend = cats.map(({ c, v }) => `<div class="legend-row"><span class="sw" style="background:${c.color}"></span>
      <span class="nm">${c.icono} ${esc(c.nombre)}</span><span class="pc">${Math.round((v / s.gastado) * 100)}%</span><span class="vl">${money(v)}</span></div>`).join('');
    const accBars = byAcc.map(({ a, v }) => `<div class="hbar"><div class="hbar-top"><span>${esc(a.nombre)}</span><b>${money(v)}</b></div>
      <div class="progress" style="--c:${a.color}"><i style="width:${(v / maxAcc) * 100}%"></i></div></div>`).join('');
    const vacio = '<div class="empty">Aún no hay gastos en este presupuesto.</div>';

    el.innerHTML = `
      <div class="card goal-card">
        <div class="goal-top">
          <span class="ico" style="--c:${b.color}">${b.icono}</span>
          <div class="row-main"><b>${esc(b.nombre)}</b><small>${rangeText(b)}</small></div>
          <span class="tag ${estadoCls}">${estadoTxt}</span>
        </div>
        <div class="goal-amts"><b>${money(s.gastado)}</b><span class="muted">de ${money(b.monto)} · ${Math.round(s.pct)}%</span></div>
        ${budgetBar(b, s, 10)}
        <div class="goal-meta">${budgetStateText(s)}</div>
        ${statsHTML(b, s)}
        <div class="goal-actions">
          <button class="btn sm ghost" id="bd-edit">Editar</button>
          <button class="btn sm ghost" id="bd-dup">Duplicar</button>
          <button class="btn sm danger-ghost" id="bd-del">Eliminar</button>
        </div>
      </div>

      <div class="card"><h3>Ritmo de gasto</h3>
        ${s.estado === 'proximo' ? '<div class="empty">El presupuesto aún no empieza.</div>'
    : '<div class="chart-box" style="height:200px"><canvas id="ch-pace"></canvas></div>'}
      </div>
      <div class="card"><h3>Por categoría</h3>
        ${cats.length ? `<div class="chart-box" style="height:200px"><canvas id="ch-donut"></canvas></div><div style="margin-top:10px">${legend}</div>` : vacio}
      </div>
      <div class="card"><h3>Por cuenta</h3>${accBars || vacio}</div>

      <div class="section-head"><h2>Gastos (${txs.length})</h2></div>
      <div class="card list" id="bd-txs">${txs.length ? txs.map((t) => txRow(t, { showDate: true })).join('')
    : `<div class="empty">${s.estado === 'activo' ? 'Toca + para registrar un gasto en este presupuesto.' : 'Sin gastos asignados.'}</div>`}</div>`;

    bindTxRows(el.querySelector('#bd-txs'));
    el.querySelector('#bd-edit').addEventListener('click', () => openBudgetForm(b));
    el.querySelector('#bd-dup').addEventListener('click', () => openBudgetForm(null, duplicateDraft(b)));
    el.querySelector('#bd-del').addEventListener('click', () => {
      const n = txs.length;
      const extra = n ? ` Sus ${n} gasto${n === 1 ? '' : 's'} se conservan en sus cuentas, sin presupuesto.` : '';
      confirmSheet(`¿Eliminar el presupuesto "${esc(b.nombre)}"?${extra}`, () => {
        removeBudget(b.id);
        toast('Presupuesto eliminado');
        if (currentId() === b.id) navigate('presupuestos');
        else render();
      });
    });

    if (s.estado !== 'proximo') {
      const p = paceSeries(b, hoy);
      createChart(el.querySelector('#ch-pace'), paceLineConfig(p.labels, p.real, p.ideal, b.color));
    }
    if (cats.length) {
      createChart(el.querySelector('#ch-donut'), doughnutConfig(cats.map((x) => x.c.nombre), cats.map((x) => x.v), cats.map((x) => x.c.color)));
    }
  },
};
