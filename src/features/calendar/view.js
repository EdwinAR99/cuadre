/** Vista Calendario: cuadrícula mensual con filtro de ingresos, gastos y programados. */
import { txIn, totals } from '../../data/finance.js';
import { occurrences } from '../../data/scheduled.js';
import { FRECUENCIAS } from '../../data/constants.js';
import { iso, today, todayISO, weekday, dayLabel, MESES, DIAS_C } from '../../utils/date.js';
import { money, short, esc } from '../../utils/format.js';
import { ui } from '../../core/ui-state.js';
import { render } from '../../core/router.js';
import { txRow, bindTxRows, schedRow } from '../../ui/rows.js';
import { openTransactionForm } from '../transactions/form.js';

const FILTERS = [['todos', 'Todos', ''], ['ingresos', 'Ingresos', 'inc'], ['gastos', 'Gastos', 'exp'], ['programados', 'Programados', 'sched']];

function showTx(tx, filter) {
  if (filter === 'programados') return false;
  if (filter === 'ingresos') return tx.tipo === 'ingreso';
  if (filter === 'gastos') return tx.tipo === 'gasto';
  return true;
}
function showOcc(o, filter) {
  if (filter === 'ingresos') return o.s.tipo === 'ingreso';
  if (filter === 'gastos') return o.s.tipo === 'gasto';
  return true;
}

/** Agrupa movimientos y ocurrencias programadas por día. */
function groupByDay(txs, occs) {
  const byDay = {};
  const slot = (k) => (byDay[k] ||= { inc: 0, exp: 0, sched: 0, tx: [], occ: [] });
  for (const x of txs) {
    const d = slot(x.fecha);
    d.tx.push(x);
    if (x.tipo === 'ingreso') d.inc += x.monto;
    else if (x.tipo === 'gasto') d.exp += x.monto;
  }
  for (const o of occs) {
    const d = slot(o.fecha);
    d.occ.push(o);
    d.sched += o.s.monto;
  }
  return byDay;
}

function tinyAmount(d, filter) {
  if (!d) return '';
  if (filter === 'gastos' && (d.exp || d.sched)) return `<span class="tiny exp">${short(d.exp || d.sched)}</span>`;
  if (filter === 'ingresos' && (d.inc || d.sched)) return `<span class="tiny inc">${short(d.inc || d.sched)}</span>`;
  if (filter === 'programados' && d.sched) return `<span class="tiny" style="color:var(--sched)">${short(d.sched)}</span>`;
  return '';
}

function dayCell(k, n, d, C, hoy) {
  const dots = d ? [d.inc && '<i class="dot inc"></i>', d.exp && '<i class="dot exp"></i>', d.occ.length && '<i class="dot sched"></i>'].filter(Boolean).join('') : '';
  const cls = [k === hoy && 'today', k === C.sel && 'sel', k < hoy && 'past'].filter(Boolean).join(' ');
  return `<button class="cal-day ${cls}" data-day="${k}"><span class="n">${n}</span><span class="dots">${dots}</span>${tinyAmount(d, C.filter)}</button>`;
}

const occurrenceRow = (o) => (o.next ? schedRow(o.s) : `
  <div class="row" data-action="edit-sched" data-id="${o.s.id}"><span class="ico" style="--c:var(--sched)">🔁</span>
    <div class="row-main"><b>${esc(o.s.nombre)}</b><small>Programado · ${FRECUENCIAS[o.s.frecuencia]?.label || ''}</small></div>
    <span class="amt ${o.s.tipo}">${o.s.tipo === 'ingreso' ? '+' : '−'}${money(o.s.monto)}</span></div>`);

export default {
  title: 'Calendario',
  nav: 'calendario',
  fab() { openTransactionForm(null, { fecha: ui.cal.sel || todayISO() }); },
  render(el) {
    const C = ui.cal;
    const t = today();
    const first = new Date(t.getFullYear(), t.getMonth() + C.offset, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const start = iso(first), end = iso(last);
    const hoy = todayISO();
    if (!C.sel || C.sel < start || C.sel > end) C.sel = C.offset === 0 ? hoy : start;

    const txs = txIn(start, end).filter((x) => showTx(x, C.filter));
    const occs = occurrences(start, end).filter((o) => showOcc(o, C.filter));
    const byDay = groupByDay(txs, occs);

    let cells = '<span class="cal-day blank"></span>'.repeat(weekday(first));
    for (let n = 1; n <= last.getDate(); n++) {
      const k = iso(new Date(first.getFullYear(), first.getMonth(), n));
      cells += dayCell(k, n, byDay[k], C, hoy);
    }

    const mt = totals(txs);
    const pend = occs.filter((o) => o.fecha >= hoy || o.next);
    const sumBy = (tipo) => pend.filter((o) => o.s.tipo === tipo).reduce((s, o) => s + o.s.monto, 0);
    const sel = byDay[C.sel] || { tx: [], occ: [], inc: 0, exp: 0 };

    let dayList = '';
    if (sel.occ.length) dayList += `<div class="card list">${sel.occ.map(occurrenceRow).join('')}</div>`;
    if (sel.tx.length) dayList += `<div class="card list" id="day-tx">${sel.tx.map((x) => txRow(x)).join('')}</div>`;
    if (!dayList) dayList = '<div class="card empty">Sin movimientos este día. Toca + para agregar uno.</div>';

    el.innerHTML = `
      <div class="chips" id="cal-filter">${FILTERS.map(([v, l, d]) => `<button class="chip ${C.filter === v ? 'active' : ''}" data-f="${v}">${d ? `<i class="dot ${d}"></i>` : ''}${l}</button>`).join('')}</div>
      <div class="card">
        <div class="cal-head">
          <h2>${MESES[first.getMonth()]} ${first.getFullYear()}</h2>
          <div class="btns">
            ${C.offset === 0 ? '' : '<button class="btn sm ghost" data-cal="0">Hoy</button>'}
            <button class="icon-btn" data-cal="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
            <button class="icon-btn" data-cal="1" aria-label="Mes siguiente"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
          </div>
        </div>
        <div class="cal-week">${DIAS_C.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal-grid" id="cal-grid">${cells}</div>
        <div class="cal-legend"><span><i class="dot inc"></i>Ingresos</span><span><i class="dot exp"></i>Gastos</span><span><i class="dot sched"></i>Programados</span></div>
      </div>

      <div class="summary">
        <div><span>Ingresos del mes</span><b class="inc">${money(mt.ingresos)}</b></div>
        <div><span>Gastos del mes</span><b class="exp">${money(mt.gastos)}</b></div>
        <div><span>Programado</span><b style="color:var(--sched)">+${short(sumBy('ingreso'))} / −${short(sumBy('gasto'))}</b></div>
      </div>

      <div class="day-head"><span>${dayLabel(C.sel)}</span>
        <span>${sel.inc ? `<span class="inc">+${money(sel.inc)}</span> ` : ''}${sel.exp ? `<span class="exp">−${money(sel.exp)}</span>` : ''}</span></div>
      ${dayList}`;

    bindTxRows(el.querySelector('#day-tx'));
    el.querySelector('#cal-filter').addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (b) { C.filter = b.dataset.f; render(); }
    });
    el.querySelectorAll('[data-cal]').forEach((b) => b.addEventListener('click', () => {
      const v = Number(b.dataset.cal);
      C.offset = v === 0 ? 0 : C.offset + v;
      C.sel = null;
      render();
    }));
    el.querySelector('#cal-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-day]');
      if (b) { C.sel = b.dataset.day; render(); }
    });
  },
};
