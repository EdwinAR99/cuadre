/** Vista Inicio: saldo, cuentas, gráfico del periodo, cobros por pagar del periodo, metas y últimos movimientos. */
import { store } from '../../data/store.js';
import { TIPOS_CUENTA } from '../../data/constants.js';
import { balance, totalBalance, totalsIn, allTx, bucketTotals } from '../../data/finance.js';
import { goalProgress } from '../../data/goals.js';
import { activeOn, budgetSummary } from '../../data/budgets.js';
import { todayISO } from '../../utils/date.js';
import { pendingUntil } from '../../data/scheduled.js';
import { money, esc } from '../../utils/format.js';
import { periodBarHTML, bindPeriodBar, currentRange } from '../../ui/period-bar.js';
import { txRow, bindTxRows, schedRow } from '../../ui/rows.js';
import { createChart, barConfig } from '../../ui/charts.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días 👋';
  if (h < 19) return 'Buenas tardes 👋';
  return 'Buenas noches 👋';
}

const accountCard = (a) => {
  const t = TIPOS_CUENTA[a.tipo] || TIPOS_CUENTA.banco;
  const b = balance(a.id);
  return `<button class="acc-card" style="--c:${a.color}" data-action="acc-movs" data-id="${a.id}">
    <span class="acc-ico">${t.icono}</span><small>${esc(a.nombre)}</small>
    <b class="${b < 0 ? 'exp' : ''}">${money(b)}</b></button>`;
};

const goalMini = (g) => {
  const p = goalProgress(g);
  return `<div class="goal-mini" data-action="aporte" data-id="${g.id}" style="cursor:pointer">
    <span class="ico" style="--c:${g.color}">${g.icono}</span>
    <div class="row-main"><b>${esc(g.nombre)}</b><small>${money(g.ahorrado)} de ${money(g.objetivo)} · ${Math.round(p.pct)}%</small>
    <div class="progress" style="--c:${g.color}"><i style="width:${p.pct}%"></i></div></div></div>`;
};

const budgetMini = (b, hoy) => {
  const s = budgetSummary(b, hoy);
  const estado = s.excedido > 0 ? `<span class="exp">excedido por ${money(s.excedido)}</span>` : `quedan ${money(s.queda)}`;
  return `<a class="goal-mini budget-mini" href="#/presupuesto?id=${encodeURIComponent(b.id)}">
    <span class="ico" style="--c:${b.color}">${b.icono}</span>
    <div class="row-main"><b>${esc(b.nombre)}</b><small>${money(s.gastado)} de ${money(b.monto)} · ${estado}</small>
    <div class="progress" style="--c:${s.excedido > 0 ? 'var(--exp)' : b.color}"><i style="width:${Math.min(100, s.pct)}%"></i></div></div></a>`;
};

export default {
  title: 'Mis finanzas',
  nav: 'inicio',
  sub: greeting,
  render(el) {
    const { accounts, scheduled, goals } = store.state;
    const r = currentRange();
    const tot = totalsIn(r.start, r.end);
    const pending = pendingUntil(r.end);
    const recent = allTx().slice(0, 5);
    const n = accounts.length;
    const hoy = todayISO();
    const presupuestos = activeOn(hoy);

    el.innerHTML = `
      ${periodBarHTML()}
      <section class="hero">
        <span class="hero-lbl">Saldo total en ${n} cuenta${n === 1 ? '' : 's'}</span>
        <strong class="hero-amt">${money(totalBalance())}</strong>
        <div class="hero-row">
          <div><span>↑ Ingresos del periodo</span><b>${money(tot.ingresos)}</b></div>
          <div><span>↓ Gastos del periodo</span><b>${money(tot.gastos)}</b></div>
        </div>
      </section>

      <div class="section-head"><h2>Cuentas</h2><a href="#/cuentas">Gestionar</a></div>
      <div class="carousel">${accounts.map(accountCard).join('')}<button class="acc-card add" data-action="new-acc">+ Nueva cuenta</button></div>

      <div class="section-head"><h2>Ingresos vs gastos</h2><a href="#/reportes">Ver reportes</a></div>
      <div class="card"><div class="chart-box" style="height:150px"><canvas id="mini-chart"></canvas></div></div>

      <div class="section-head"><h2>Por pagar · ${esc(r.label)}</h2><a href="#/programados">Ver todos</a></div>
      <div class="card list">${pending.length ? pending.map((s) => schedRow(s)).join('')
        : `<div class="empty">${scheduled.length ? 'Nada pendiente en este periodo.' : 'Sin cobros programados. <a href="#/programados">Programar uno</a>'}</div>`}</div>

      ${presupuestos.length ? `<div class="section-head"><h2>Presupuestos activos</h2><a href="#/presupuestos">Ver todos</a></div>
      <div class="card" id="home-budgets">${presupuestos.map((b) => budgetMini(b, hoy)).join('')}</div>` : ''}

      <div class="section-head"><h2>Metas de ahorro</h2><a href="#/metas">Ver metas</a></div>
      <div class="card">${goals.length ? goals.slice(0, 3).map(goalMini).join('')
        : '<div class="empty">Aún no tienes metas. <a href="#/metas">Crear una</a></div>'}</div>

      <div class="section-head"><h2>Últimos movimientos</h2><a href="#/movimientos">Ver todos</a></div>
      <div class="card list" id="recent">${recent.length ? recent.map((t) => txRow(t, { showDate: true })).join('')
        : '<div class="empty"><span class="big">🧾</span>Aún no hay movimientos. Toca + para agregar uno.</div>'}</div>`;

    bindPeriodBar(el);
    bindTxRows(el.querySelector('#recent'));
    createChart(el.querySelector('#mini-chart'), barConfig(bucketTotals(r), { legend: false }));
  },
};
