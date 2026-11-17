/** Vista Reportes: indicadores y gráficos del periodo (semana / mes / año). */
import { store, find } from '../../data/store.js';
import { txIn, totals, totalBalance, bucketTotals } from '../../data/finance.js';
import { todayISO, diffDays } from '../../utils/date.js';
import { money, short, esc } from '../../utils/format.js';
import { periodBarHTML, bindPeriodBar, currentRange } from '../../ui/period-bar.js';
import { createChart, barConfig, doughnutConfig, areaLineConfig } from '../../ui/charts.js';

const UNKNOWN_CAT = { nombre: 'Sin categoría', color: '#94a3b8', icono: '❔' };
const EMPTY = '<div class="empty">Sin gastos en este periodo.</div>';

function expensesByCategory(list) {
  const byCat = {};
  for (const t of list) if (t.tipo === 'gasto') byCat[t.categoriaId] = (byCat[t.categoriaId] || 0) + t.monto;
  return Object.entries(byCat)
    .map(([id, v]) => ({ c: find('categories', id) || UNKNOWN_CAT, v }))
    .sort((a, b) => b.v - a.v);
}

function expensesByAccount(list) {
  return store.state.accounts
    .map((a) => ({ a, v: list.filter((t) => t.tipo === 'gasto' && t.cuentaId === a.id).reduce((s, t) => s + t.monto, 0) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v);
}

export default {
  title: 'Reportes',
  nav: 'mas',
  back: '#/mas',
  render(el) {
    const r = currentRange();
    const data = bucketTotals(r);
    const list = txIn(r.start, r.end);
    const tot = totals(list);
    const tasa = tot.ingresos > 0 ? Math.round((tot.neto / tot.ingresos) * 100) : 0;
    const hoy = todayISO();
    const dias = Math.max(1, diffDays(hoy < r.end ? hoy : r.end, r.start) + 1);
    const cats = expensesByCategory(list);
    const byAcc = expensesByAccount(list);
    const maxAcc = Math.max(1, ...byAcc.map((x) => x.v));

    const legend = cats.map(({ c, v }) => `<div class="legend-row"><span class="sw" style="background:${c.color}"></span>
      <span class="nm">${c.icono} ${esc(c.nombre)}</span><span class="pc">${Math.round((v / tot.gastos) * 100)}%</span><span class="vl">${money(v)}</span></div>`).join('');
    const accBars = byAcc.map(({ a, v }) => `<div class="hbar"><div class="hbar-top"><span>${esc(a.nombre)}</span><b>${money(v)}</b></div>
      <div class="progress" style="--c:${a.color}"><i style="width:${(v / maxAcc) * 100}%"></i></div></div>`).join('');

    el.innerHTML = `
      ${periodBarHTML()}
      <div class="stats">
        <div class="stat"><span>Ingresos</span><b class="inc">${money(tot.ingresos)}</b></div>
        <div class="stat"><span>Gastos</span><b class="exp">${money(tot.gastos)}</b></div>
        <div class="stat"><span>Ahorro neto</span><b class="${tot.neto < 0 ? 'exp' : ''}">${money(tot.neto)}</b></div>
        <div class="stat"><span>Tasa de ahorro · gasto/día</span><b>${tasa}% · ${short(tot.gastos / dias)}</b></div>
      </div>
      <div class="card"><h3>Ingresos vs gastos</h3><div class="chart-box" style="height:210px"><canvas id="ch-bar"></canvas></div></div>
      <div class="card"><h3>Gastos por categoría</h3>
        ${cats.length ? `<div class="chart-box" style="height:200px"><canvas id="ch-donut"></canvas></div><div style="margin-top:10px">${legend}</div>` : EMPTY}
      </div>
      <div class="card"><h3>Evolución del saldo total</h3><div class="chart-box" style="height:180px"><canvas id="ch-line"></canvas></div></div>
      <div class="card"><h3>Gastos por cuenta</h3>${accBars || EMPTY}</div>`;

    bindPeriodBar(el);
    createChart(el.querySelector('#ch-bar'), barConfig(data));
    if (cats.length) {
      createChart(el.querySelector('#ch-donut'), doughnutConfig(cats.map((x) => x.c.nombre), cats.map((x) => x.v), cats.map((x) => x.c.color)));
    }
    const saldo = data.buckets.map((b) => (b.start > hoy ? null : totalBalance(b.end)));
    createChart(el.querySelector('#ch-line'), areaLineConfig(data.labels, saldo));
  },
};
