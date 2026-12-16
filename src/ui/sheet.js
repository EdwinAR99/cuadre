/** Bottom sheet modal, confirmaciones y toasts. */
import { $ } from '../utils/dom.js';
import { esc } from '../utils/format.js';
import { bindAmountFields, unbindAmountFields } from './amount-keypad.js';

let sheetTimer = null;
let toastTimer = null;

export const isSheetOpen = () => $('#sheet').classList.contains('open');

export function openSheet(title, html, onMount) {
  clearTimeout(sheetTimer);
  const ov = $('#sheet');
  ov.innerHTML = `
    <div class="sheet-backdrop" data-close></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h3>${title}</h3>
        <button class="icon-btn" data-close aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="sheet-body">${html}</div>
    </div>`;
  ov.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeSheet));
  onMount?.(ov.querySelector('.sheet-body'));
  bindAmountFields(ov.querySelector('.sheet'));
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('open')));
}

export function closeSheet() {
  const ov = $('#sheet');
  ov.classList.remove('open');
  unbindAmountFields();
  clearTimeout(sheetTimer);
  sheetTimer = setTimeout(() => { ov.innerHTML = ''; }, 300);
}

export function confirmSheet(msg, onYes, yesLabel = 'Eliminar') {
  openSheet('Confirmar', `
    <p class="confirm-msg">${msg}</p>
    <div class="btn-row"><button class="btn ghost" data-close>Cancelar</button><button class="btn danger" id="cf-yes">${yesLabel}</button></div>`,
  (body) => {
    body.querySelector('#cf-yes').addEventListener('click', () => { closeSheet(); onYes(); });
  });
}

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
