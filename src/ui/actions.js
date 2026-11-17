/**
 * Acciones delegadas: cualquier elemento con data-action="..." y data-id="..." dispara la acción,
 * así las vistas solo generan HTML sin enlazar eventos uno por uno.
 */
import { find, save } from '../data/store.js';
import { pay } from '../data/scheduled.js';
import { shortDate } from '../utils/date.js';
import { render, navigate } from '../core/router.js';
import { resetTxFilter } from '../core/ui-state.js';
import { isSheetOpen, closeSheet, toast } from './sheet.js';
import { openAlerts } from './bell.js';
import { openScheduledForm } from '../features/scheduled/form.js';
import { openAccountForm } from '../features/accounts/form.js';
import { openGoalForm } from '../features/goals/form.js';
import { openContributionForm } from '../features/goals/contribution-form.js';
import * as notifications from '../services/notifications/index.js';

const ACTIONS = {
  pay(id) {
    const s = find('scheduled', id);
    if (!s) return;
    pay(id);
    toast(`${s.tipo === 'ingreso' ? 'Ingreso registrado' : 'Pago registrado'}: ${s.nombre}. Próximo: ${shortDate(s.proximaFecha)}`);
    if (isSheetOpen()) closeSheet();
    notifications.refresh();
    render();
  },
  'edit-sched': (id) => openScheduledForm(find('scheduled', id)),
  'new-sched': () => openScheduledForm(),
  'edit-acc': (id) => openAccountForm(find('accounts', id)),
  'new-acc': () => openAccountForm(),
  'acc-movs': (id) => { resetTxFilter({ cuenta: id }); navigate('movimientos'); },
  'edit-goal': (id) => openGoalForm(find('goals', id)),
  'new-goal': () => openGoalForm(),
  aporte: (id) => openContributionForm(find('goals', id), 'aporte'),
  retiro: (id) => openContributionForm(find('goals', id), 'retiro'),
  alerts: () => openAlerts(),
};

function onClick(e) {
  if (e.target.closest('.switch')) return; // los interruptores se manejan en 'change'
  const el = e.target.closest('[data-action]');
  const fn = el && ACTIONS[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  fn(el.dataset.id);
}

function onChange(e) {
  const input = e.target.closest('[data-toggle-sched]');
  if (!input) return;
  const s = find('scheduled', input.dataset.toggleSched);
  if (!s) return;
  s.activo = input.checked;
  save();
  toast(s.activo ? `"${s.nombre}" activado` : `"${s.nombre}" pausado`);
  notifications.refresh();
  render();
}

export function initActions() {
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
}
