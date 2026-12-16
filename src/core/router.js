/**
 * Router por hash (#/ruta). Cada vista es un objeto { title, nav, back?, fab?, sub?, render(el) }.
 * - fab: función para el botón +; null lo oculta; si se omite, abre "nuevo movimiento".
 */
import { $, $$ } from '../utils/dom.js';
import { destroyCharts, applyChartDefaults } from '../ui/charts.js';

const views = {};
const DEFAULT_ROUTE = 'inicio';
let lastRoute = null;
let defaultFab = () => {};

export function registerViews(map) { Object.assign(views, map); }
export function setDefaultFab(fn) { defaultFab = fn; }

export const route = () => (location.hash.replace(/^#\/?/, '') || DEFAULT_ROUTE).split('?')[0];
export const currentView = () => views[route()] || views[DEFAULT_ROUTE];
export const isHome = () => !views[route()] || route() === DEFAULT_ROUTE;
export const navigate = (r) => { location.hash = `#/${r}`; };

export function runFab() {
  const v = currentView();
  (v.fab || defaultFab)();
}

export function render() {
  destroyCharts();
  const r = route();
  const view = currentView();
  const main = $('#view');
  const keepScroll = r === lastRoute ? main.scrollTop : 0;
  lastRoute = r;

  $('#view-title').textContent = typeof view.title === 'function' ? view.title() : view.title;
  $('#view-sub').textContent = view.sub ? view.sub() : '';
  const back = $('#btn-back');
  back.hidden = !view.back;
  if (view.back) back.setAttribute('href', view.back);
  $('#fab').hidden = view.fab === null;
  $$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.nav === (view.nav || r)));

  applyChartDefaults();
  view.render(main);
  main.scrollTop = keepScroll;
}

export function startRouter() {
  window.addEventListener('hashchange', render);
  if (!location.hash) history.replaceState(null, '', `#/${DEFAULT_ROUTE}`);
  render();
}
