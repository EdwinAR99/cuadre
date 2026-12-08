/** Controles de formulario compartidos: selects, segmentados, colores y campo de monto. */
import { store } from '../data/store.js';
import { COLORES } from '../data/constants.js';
import { esc } from '../utils/format.js';
import { evalExpr, formatExpr, formatResult, fromNumber, hasOperator } from '../utils/amount-expr.js';

export const accountOptions = (selected, emptyLabel) =>
  (emptyLabel ? `<option value="">${emptyLabel}</option>` : '') +
  store.state.accounts.map((a) => `<option value="${a.id}" ${a.id === selected ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('');

export const categoryOptions = (tipo, selected) =>
  store.state.categories.filter((c) => c.tipo === tipo)
    .map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${c.icono} ${esc(c.nombre)}</option>`).join('');

export const segmentedHTML = (id, options, value) =>
  `<div class="seg seg-full" id="${id}">${options.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === value ? 'active' : ''}">${l}</button>`).join('')}</div>`;

export function bindSegmented(root, id, onChange) {
  const el = root.querySelector(`#${id}`);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    el.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    onChange(b.dataset.v);
  });
}

export const swatchesHTML = (selected) =>
  `<div class="swatches" id="swatches">${COLORES.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" class="${c === selected ? 'active' : ''}" aria-label="Color ${c}"></button>`).join('')}</div>`;

export function bindSwatches(root, onChange) {
  const el = root.querySelector('#swatches');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    el.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    onChange(b.dataset.c);
  });
}

/**
 * Campo de monto con el teclado propio (ver `amount-keypad.js`, que lo conecta al abrir la hoja).
 * El botón muestra la operación; el `input` oculto `name` guarda el resultado, así que los
 * formularios lo leen igual que un input normal.
 */
export function amountFieldHTML(value, { name = 'monto', small = false, negativo = false, autoOpen = false, label = 'Monto' } = {}) {
  const expr = fromNumber(value);
  const result = evalExpr(expr);
  return `<div class="amount-field${small ? ' small' : ''}" data-amount data-expr="${expr}"${negativo ? ' data-negativo="1"' : ''}${autoOpen ? ' data-auto-open="1"' : ''}>
    <span>$</span>
    <button type="button" class="amount-display${expr ? '' : ' empty'}" aria-label="${esc(label)}">${expr ? formatExpr(expr) : '0'}</button>
    <small class="amount-total">${hasOperator(expr) ? `= ${formatResult(result)}` : ''}</small>
    <input type="hidden" name="${name}" value="${result ?? ''}">
  </div>`;
}
