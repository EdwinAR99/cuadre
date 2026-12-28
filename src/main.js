/**
 * Punto de entrada: carga datos, registra vistas y arranca servicios.
 * Si los datos guardados no se pueden cargar, muestra la pantalla de recuperación.
 */
import './styles/index.css';

import { load } from './data/store.js';
import { applyTheme } from './core/theme.js';
import { registerViews, setDefaultFab, startRouter, runFab, render } from './core/router.js';
import { $ } from './utils/dom.js';
import { initActions } from './ui/actions.js';
import { initNativeShell } from './services/native-shell.js';
import { isNative } from './services/platform.js';
import { cleanOldDownloads } from './services/updates.js';
import * as notifications from './services/notifications/index.js';
import { openTransactionForm } from './features/transactions/form.js';
import { checkInBackground } from './features/updates/sheet.js';
import { renderRecovery } from './features/recovery/view.js';

import dashboard from './features/dashboard/view.js';
import transactions from './features/transactions/view.js';
import calendar from './features/calendar/view.js';
import reports from './features/reports/view.js';
import goals from './features/goals/view.js';
import accounts from './features/accounts/view.js';
import scheduled from './features/scheduled/view.js';
import settings from './features/settings/view.js';
import more from './features/settings/more-view.js';
import budgets from './features/budgets/view.js';
import budgetDetail from './features/budgets/detail.js';

registerViews({
  inicio: dashboard,
  movimientos: transactions,
  calendario: calendar,
  reportes: reports,
  metas: goals,
  cuentas: accounts,
  programados: scheduled,
  ajustes: settings,
  mas: more,
  presupuestos: budgets,
  presupuesto: budgetDetail,
});
setDefaultFab(() => openTransactionForm());

const carga = load();
if (carga.ok) {
  applyTheme();
  initActions();
  $('#fab').addEventListener('click', runFab);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
  startRouter();
  initNativeShell({ onResume: checkInBackground });
  notifications.init();
  if (isNative()) {
    cleanOldDownloads(__APP_VERSION__);
    checkInBackground();
  }
} else {
  // Modo recuperación: sin router ni notificaciones, porque dependen de los datos.
  $('#app').classList.add('recovery');
  renderRecovery(carga);
  initNativeShell({ recovery: true });
}
