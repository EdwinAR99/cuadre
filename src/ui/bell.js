/** Campana de recordatorios: contador y hoja con los cobros próximos. */
import { $ } from '../utils/dom.js';
import { store } from '../data/store.js';
import { dueAlerts } from '../data/scheduled.js';
import { openSheet, closeSheet } from './sheet.js';
import { schedRow } from './rows.js';

export function updateBell(n) {
  const b = $('#bell-badge');
  b.hidden = !n;
  b.textContent = n;
}

export function openAlerts() {
  const list = dueAlerts();
  const on = store.state.settings.notificaciones;
  const html = `
    ${list.length
      ? `<div class="card list">${list.map((a) => schedRow(a.s)).join('')}</div>`
      : '<div class="empty"><span class="big">🔕</span>No hay cobros próximos dentro de su ventana de aviso.</div>'}
    <p class="hint">${on ? '🔔 Notificaciones activadas.' : 'Las notificaciones están desactivadas.'}
      <a href="#/ajustes" data-close-link>Configurar</a></p>
    <a class="btn ghost block" href="#/programados" data-close-link>Ver todos los programados</a>`;
  openSheet('Recordatorios', html, (body) => {
    body.querySelectorAll('[data-close-link]').forEach((a) => a.addEventListener('click', closeSheet));
  });
}
