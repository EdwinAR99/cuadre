/** Vista Programados: suscripciones, pagos fijos e ingresos recurrentes. */
import { store } from '../../data/store.js';
import { monthly } from '../../data/scheduled.js';
import { money } from '../../utils/format.js';
import { schedRow } from '../../ui/rows.js';
import { openScheduledForm } from './form.js';

function byStatusAndDate(a, b) {
  if (a.activo !== b.activo) return a.activo ? -1 : 1;
  return a.proximaFecha < b.proximaFecha ? -1 : 1;
}

const listCard = (items, emptyMsg) =>
  `<div class="card list">${items.length ? items.map((s) => schedRow(s, { toggle: true })).join('') : `<div class="empty">${emptyMsg}</div>`}</div>`;

export default {
  title: 'Programados',
  nav: 'mas',
  back: '#/mas',
  fab: () => openScheduledForm(),
  render(el) {
    const list = [...store.state.scheduled].sort(byStatusAndDate);
    const activos = list.filter((s) => s.activo);
    const sumMonthly = (tipo) => activos.filter((s) => s.tipo === tipo).reduce((t, s) => t + monthly(s), 0);
    const subs = activos.filter((s) => s.tipo === 'gasto' && s.categoriaId === 'c-subs');

    el.innerHTML = `
      <div class="stats">
        <div class="stat"><span>Cobros fijos / mes</span><b class="exp">${money(sumMonthly('gasto'))}</b></div>
        <div class="stat"><span>Ingresos fijos / mes</span><b class="inc">${money(sumMonthly('ingreso'))}</b></div>
        <div class="stat"><span>Suscripciones activas</span><b>${subs.length}</b></div>
        <div class="stat"><span>Suscripciones / año</span><b>${money(subs.reduce((t, s) => t + monthly(s) * 12, 0))}</b></div>
      </div>
      <div class="section-head"><h2>Cobros y suscripciones</h2><button data-action="new-sched">+ Programar</button></div>
      ${listCard(list.filter((s) => s.tipo === 'gasto'), 'Sin cobros programados.')}
      <div class="section-head"><h2>Ingresos recurrentes</h2></div>
      ${listCard(list.filter((s) => s.tipo === 'ingreso'), 'Sin ingresos programados.')}
      <p class="hint">“Pagar” registra el movimiento y adelanta la próxima fecha. Con el registro automático activado se registra solo al vencer. Los recordatorios llegan según los días de aviso configurados.</p>`;
  },
};
