/** Controles de formulario compartidos: selects, segmentados, colores y campo de monto. */
import { store } from '../data/store.js';
import { COLORES } from '../data/constants.js';
import { esc } from '../utils/format.js';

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

export const amountFieldHTML = (value) =>
  `<label class="amount-field"><span>$</span><input name="monto" type="number" inputmode="decimal" min="0" step="any" required placeholder="0" value="${value ?? ''}"></label>`;
