/** Vista Cuentas: saldos y resumen del mes por cuenta. */
import { store } from '../../data/store.js';
import { TIPOS_CUENTA } from '../../data/constants.js';
import { balance, totalBalance, txIn, totals } from '../../data/finance.js';
import { periodRange } from '../../utils/date.js';
import { money, esc } from '../../utils/format.js';
import { openAccountForm } from './form.js';

function accountCard(a, monthTx) {
  const t = TIPOS_CUENTA[a.tipo] || TIPOS_CUENTA.banco;
  const b = balance(a.id);
  const tm = totals(monthTx.filter((x) => x.cuentaId === a.id));
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div class="row" data-action="edit-acc" data-id="${a.id}" style="cursor:pointer;border-left:4px solid ${a.color}">
        <span class="ico" style="--c:${a.color}">${t.icono}</span>
        <div class="row-main"><b>${esc(a.nombre)}</b><small>${t.label}</small></div>
        <div class="row-end"><span class="amt ${b < 0 ? 'gasto' : ''}">${money(b)}</span></div>
      </div>
      <div class="row" style="border-top:1px solid var(--border);padding-top:9px;padding-bottom:9px">
        <div class="row-main"><small>Este mes: <span class="inc">+${money(tm.ingresos)}</span> · <span class="exp">−${money(tm.gastos)}</span></small></div>
        <button class="chip-btn" data-action="acc-movs" data-id="${a.id}">Ver movimientos</button>
      </div>
    </div>`;
}

export default {
  title: 'Cuentas',
  nav: 'mas',
  back: '#/mas',
  fab: () => openAccountForm(),
  render(el) {
    const { accounts } = store.state;
    const r = periodRange('mes', 0);
    const monthTx = txIn(r.start, r.end);
    const n = accounts.length;
    el.innerHTML = `
      <section class="hero">
        <span class="hero-lbl">Patrimonio total</span>
        <strong class="hero-amt">${money(totalBalance())}</strong>
        <small style="opacity:.85;position:relative;z-index:1">${n} cuenta${n === 1 ? '' : 's'} · toca una cuenta para editarla</small>
      </section>
      <div class="section-head"><h2>Tus cuentas</h2><button data-action="new-acc">+ Nueva cuenta</button></div>
      ${accounts.map((a) => accountCard(a, monthTx)).join('')}
      <p class="hint">Para mover dinero entre cuentas, agrega un movimiento de tipo “Transferencia”.</p>`;
  },
};
