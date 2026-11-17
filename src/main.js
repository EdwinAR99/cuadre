/** Punto de entrada: carga datos, registra vistas y arranca servicios. */
import './styles/index.css';

import { load } from './data/store.js';
import { applyTheme } from './core/theme.js';
import { registerViews, setDefaultFab, startRouter, runFab, render } from './core/router.js';
import { $ } from './utils/dom.js';
import { initActions } from './ui/actions.js';
import { initNativeShell } from './services/native-shell.js';
import * as notifications from './services/notifications/index.js';
import { openTransactionForm } from './features/transactions/form.js';

import dashboard from './features/dashboard/view.js';
import transactions from './features/transactions/view.js';
import calendar from './features/calendar/view.js';
import reports from './features/reports/view.js';
import goals from './features/goals/view.js';
import accounts from './features/accounts/view.js';
import scheduled from './features/scheduled/view.js';
import settings from './features/settings/view.js';
import more from './features/settings/more-view.js';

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
});
setDefaultFab(() => openTransactionForm());

load();
applyTheme();
initActions();
$('#fab').addEventListener('click', runFab);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
startRouter();
initNativeShell();
notifications.init();
