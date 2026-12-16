/** Vista Movimientos: lista filtrable agrupada por día. */
import { store, find } from '../../data/store.js';
import { txIn, totals } from '../../data/finance.js';
import { dayLabel } from '../../utils/date.js';
import { money, esc } from '../../utils/format.js';
import { ui } from '../../core/ui-state.js';
import { periodBarHTML, bindPeriodBar, currentRange } from '../../ui/period-bar.js';
import { txRow, bindTxRows } from '../../ui/rows.js';

const TIPOS = [['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['transferencia', 'Transferencias'], ['meta', 'Ahorros']];

function matches(t, f, q) {
  if (f.tipo !== 'todos' && t.tipo !== f.tipo) return false;
  if (f.cuenta && t.cuentaId !== f.cuenta && t.cuentaDestinoId !== f.cuenta) return false;
  if (f.cat && t.categoriaId !== f.cat) return false;
  if (!q) return true;
  const c = find('categories', t.categoriaId);
  const a = find('accounts', t.cuentaId);
  return `${t.nota} ${c ? c.nombre : ''} ${a ? a.nombre : ''}`.toLowerCase().includes(q);
}

function netClass(n) {
  if (n < 0) return 'exp';
  if (n > 0) return 'inc';
  return '';
}

export default {
  title: 'Movimientos',
  nav: 'movimientos',
  render(el) {
    const { accounts, categories } = store.state;
    const f = ui.txFilter;
    const r = currentRange();

    el.innerHTML = `
      ${periodBarHTML()}
      <div class="search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" placeholder="Buscar por nota, categoría o cuenta" value="${esc(f.q)}" autocomplete="off">
      </div>
      <div class="chips" id="tipo-chips">${TIPOS.map(([v, l]) => `<button class="chip ${f.tipo === v ? 'active' : ''}" data-t="${v}">${l}</button>`).join('')}</div>
      <div class="filters">
        <select id="f-cuenta"><option value="">Todas las cuentas</option>${accounts.map((a) => `<option value="${a.id}" ${a.id === f.cuenta ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select>
        <select id="f-cat"><option value="">Todas las categorías</option>${categories.map((c) => `<option value="${c.id}" ${c.id === f.cat ? 'selected' : ''}>${c.icono} ${esc(c.nombre)}</option>`).join('')}</select>
      </div>
      <div class="summary" id="summary"></div>
      <div id="tx-list"></div>
      <p class="hint">Toca un movimiento para editarlo · desliza a la izquierda o mantén pulsado para eliminarlo</p>`;

    const listEl = el.querySelector('#tx-list');
    const sumEl = el.querySelector('#summary');

    const draw = () => {
      const q = f.q.trim().toLowerCase();
      const list = txIn(r.start, r.end).filter((t) => matches(t, f, q));
      const tot = totals(list);
      sumEl.innerHTML = `
        <div><span>Ingresos</span><b class="inc">${money(tot.ingresos)}</b></div>
        <div><span>Gastos</span><b class="exp">${money(tot.gastos)}</b></div>
        <div><span>Balance</span><b class="${tot.neto < 0 ? 'exp' : ''}">${money(tot.neto)}</b></div>`;

      if (!list.length) {
        listEl.innerHTML = `<div class="card empty"><span class="big">🔍</span>No hay movimientos para estos filtros en ${r.label.toLowerCase()}.</div>`;
        return;
      }
      const groups = {};
      list.forEach((t) => (groups[t.fecha] ||= []).push(t));
      listEl.innerHTML = Object.keys(groups).sort().reverse().map((d) => {
        const { neto } = totals(groups[d]);
        const netTxt = neto ? (neto > 0 ? '+' : '') + money(neto) : '';
        return `<div class="day-head"><span>${dayLabel(d)}</span><span class="${netClass(neto)}">${netTxt}</span></div>
          <div class="card list">${groups[d].map((t) => txRow(t)).join('')}</div>`;
      }).join('');
      bindTxRows(listEl);
    };

    bindPeriodBar(el);
    el.querySelector('#q').addEventListener('input', (e) => { f.q = e.target.value; draw(); });
    el.querySelector('#tipo-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      f.tipo = b.dataset.t;
      el.querySelectorAll('#tipo-chips .chip').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    });
    el.querySelector('#f-cuenta').addEventListener('change', (e) => { f.cuenta = e.target.value; draw(); });
    el.querySelector('#f-cat').addEventListener('change', (e) => { f.cat = e.target.value; draw(); });
    draw();
  },
};
