/** Selector de periodo Semana / Mes / Año con navegación anterior / siguiente. */
import { ui } from '../core/ui-state.js';
import { render } from '../core/router.js';
import { periodRange } from '../utils/date.js';

export const currentRange = () => periodRange(ui.period.type, ui.period.offset);

export function periodBarHTML() {
  const r = currentRange();
  const opts = [['semana', 'Semana'], ['mes', 'Mes'], ['año', 'Año']];
  return `
    <div class="period">
      <div class="seg">${opts.map(([v, l]) => `<button data-p="${v}" class="${v === ui.period.type ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div class="period-nav">
        <button class="icon-btn" data-pnav="-1" aria-label="Anterior"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
        <span>${r.label}</span>
        <button class="icon-btn" data-pnav="1" aria-label="Siguiente"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
      </div>
    </div>`;
}

export function bindPeriodBar(el) {
  el.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    ui.period = { type: b.dataset.p, offset: 0 };
    render();
  }));
  el.querySelectorAll('[data-pnav]').forEach((b) => b.addEventListener('click', () => {
    ui.period.offset += Number(b.dataset.pnav);
    render();
  }));
}
