/** Filas reutilizables: movimientos (con deslizar para eliminar) y programados. */
import { find, remove } from '../data/store.js';
import { FRECUENCIAS } from '../data/constants.js';
import { diffDays, todayISO, inDays, cap, shortDate } from '../utils/date.js';
import { money, esc } from '../utils/format.js';
import { render } from '../core/router.js';
import { confirmSheet, toast } from './sheet.js';
import { openTransactionForm } from '../features/transactions/form.js';

const SWIPE_OPEN = -84;

export function txRow(t, { showDate = false } = {}) {
  const acc = find('accounts', t.cuentaId);
  const accName = acc ? acc.nombre : '—';
  let icon, color, title, sub, amt, cls;
  if (t.tipo === 'transferencia') {
    const dest = find('accounts', t.cuentaDestinoId);
    icon = '⇄'; color = '#64748b'; title = t.nota || 'Transferencia';
    sub = `${accName} → ${dest ? dest.nombre : '—'}`; amt = money(t.monto); cls = 'neutral';
  } else if (t.tipo === 'meta') {
    icon = '🎯'; color = '#0ea5e9'; title = t.nota || 'Meta de ahorro';
    sub = `${accName} · ${t.monto >= 0 ? 'Aporte a meta' : 'Retiro de meta'}`;
    amt = (t.monto >= 0 ? '−' : '+') + money(Math.abs(t.monto)); cls = 'neutral';
  } else {
    const c = find('categories', t.categoriaId) || { icono: '❔', nombre: 'Sin categoría', color: '#94a3b8' };
    icon = c.icono; color = c.color; title = t.nota || c.nombre; sub = `${c.nombre} · ${accName}`;
    amt = (t.tipo === 'ingreso' ? '+' : '−') + money(t.monto); cls = t.tipo;
  }
  if (showDate) sub = `${shortDate(t.fecha)} · ${sub}`;
  return `
    <div class="tx-row" data-id="${t.id}">
      <button class="tx-del" aria-label="Eliminar">Eliminar</button>
      <div class="tx-content row">
        <span class="ico" style="--c:${color}">${icon}</span>
        <div class="row-main"><b>${esc(title)}${t.programadoId ? ' <span class="tag sched">🔁</span>' : ''}</b><small>${esc(sub)}</small></div>
        <span class="amt ${cls}">${amt}</span>
      </div>
    </div>`;
}

/** Tocar = editar · deslizar a la izquierda o mantener pulsado = mostrar "Eliminar". */
export function bindTxRows(root) {
  if (!root) return;
  root.querySelectorAll('.tx-row').forEach((row) => {
    const content = row.querySelector('.tx-content');
    let sx = 0, sy = 0, dx = 0, lock = null, swiped = false;
    content.addEventListener('touchstart', (e) => {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; lock = null;
      content.style.transition = 'none';
    }, { passive: true });
    content.addEventListener('touchmove', (e) => {
      const x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy;
      if (lock === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) lock = Math.abs(x) > Math.abs(y) ? 'x' : 'y';
      if (lock !== 'x') return;
      const base = row.classList.contains('open') ? SWIPE_OPEN : 0;
      dx = Math.min(0, Math.max(-120, base + x));
      content.style.transform = `translateX(${dx}px)`;
    }, { passive: true });
    content.addEventListener('touchend', () => {
      content.style.transition = '';
      content.style.transform = '';
      if (lock === 'x') {
        row.classList.toggle('open', dx < -50);
        swiped = true;
        setTimeout(() => { swiped = false; }, 350);
      }
    });
    content.addEventListener('contextmenu', (e) => { e.preventDefault(); row.classList.add('open'); });
    content.addEventListener('click', () => {
      if (swiped) return;
      if (row.classList.contains('open')) { row.classList.remove('open'); return; }
      openTransactionForm(find('transactions', row.dataset.id));
    });
    row.querySelector('.tx-del').addEventListener('click', () => {
      confirmSheet('¿Eliminar este movimiento?', () => {
        remove('transactions', row.dataset.id);
        toast('Movimiento eliminado');
        render();
      });
    });
  });
}

export function dueTag(s) {
  const d = diffDays(s.proximaFecha, todayISO());
  let cls = '';
  if (d <= 0) cls = 'danger';
  else if (d <= (s.diasAviso ?? 2)) cls = 'warn';
  return `<span class="tag ${cls}">${cap(inDays(d))}</span>`;
}

const payButton = (s) =>
  `<button class="chip-btn ${s.tipo === 'ingreso' ? 'inc' : ''}" data-action="pay" data-id="${s.id}">${s.tipo === 'ingreso' ? 'Registrar' : 'Pagar'}</button>`;

/** Fila de programado. Con `toggle` muestra el interruptor activo/pausado. */
export function schedRow(s, { toggle = false } = {}) {
  const c = find('categories', s.categoriaId) || { icono: '🔁', color: '#8e4ec6' };
  const acc = find('accounts', s.cuentaId);
  const freq = FRECUENCIAS[s.frecuencia]?.label || s.frecuencia;
  const sign = s.tipo === 'ingreso' ? '+' : '−';
  let right = payButton(s);
  if (toggle) {
    right = `<label class="switch" aria-label="Activo"><input type="checkbox" data-toggle-sched="${s.id}" ${s.activo ? 'checked' : ''}><span></span></label>`
      + (s.activo ? payButton(s) : '');
  }
  return `
    <div class="row" data-action="edit-sched" data-id="${s.id}" style="${s.activo ? '' : 'opacity:.55'}">
      <span class="ico" style="--c:${c.color}">${c.icono}</span>
      <div class="row-main">
        <b>${esc(s.nombre)}</b>
        <small><span class="${s.tipo === 'ingreso' ? 'inc' : 'exp'}">${sign}${money(s.monto)}</span> · ${freq} · ${esc(acc ? acc.nombre : '—')}</small>
        <small style="margin-top:4px">${s.activo ? dueTag(s) : '<span class="tag">Pausado</span>'} <span class="muted">${shortDate(s.proximaFecha)}</span></small>
      </div>
      <div class="row-end">${right}</div>
    </div>`;
}
