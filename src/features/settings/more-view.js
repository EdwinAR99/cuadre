/** Vista Más: menú de secciones secundarias. */
import { store } from '../../data/store.js';
import { totalBalance } from '../../data/finance.js';
import { money } from '../../utils/format.js';
import { isNative } from '../../services/platform.js';
import { checkManually } from '../updates/sheet.js';

const item = (href, ico, color, title, sub) => `
  <a class="row" href="${href}"><span class="ico" style="--c:${color}">${ico}</span>
    <div class="row-main"><b>${title}</b><small>${sub}</small></div><span class="chev">›</span></a>`;

export default {
  title: 'Más',
  nav: 'mas',
  render(el) {
    const { accounts, scheduled, goals } = store.state;
    const activos = scheduled.filter((s) => s.activo).length;
    const ahorrado = goals.reduce((s, g) => s + (g.ahorrado || 0), 0);
    const where = isNative() ? 'en este teléfono' : 'en este navegador';
    el.innerHTML = `
      <div class="card list">
        ${item('#/cuentas', '🏦', '#5b5bd6', 'Cuentas', `${accounts.length} cuentas · ${money(totalBalance())}`)}
        ${item('#/programados', '🔁', '#8e4ec6', 'Cobros programados', `${activos} activos · suscripciones y pagos fijos`)}
        ${item('#/metas', '🎯', '#0ea5e9', 'Metas de ahorro', `${goals.length} meta${goals.length === 1 ? '' : 's'} · ${money(ahorrado)} ahorrado`)}
        ${item('#/reportes', '📊', '#0d9488', 'Reportes y gráficos', 'Semana, mes y año')}
        ${item('#/ajustes', '⚙️', '#64748b', 'Ajustes', 'Tema, moneda, notificaciones y categorías')}
      </div>
      <div class="card">
        <h3>Acerca de</h3>
        <p style="font-size:14.5px;margin-bottom:4px"><b>Cuadre</b> ${__APP_VERSION__}</p>
        <p class="muted" style="font-size:13.5px">Tus datos se guardan solo ${where}. Haz un respaldo de vez en cuando desde Ajustes → Datos.</p>
        ${isNative() ? '<button class="btn sm ghost" id="check-update" style="margin-top:12px">Buscar actualizaciones</button>' : ''}
      </div>`;
    el.querySelector('#check-update')?.addEventListener('click', (e) => checkManually(e.currentTarget));
  },
};
