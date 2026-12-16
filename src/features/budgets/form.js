/** Formulario de presupuesto: crear, editar o crear a partir de un borrador (Duplicar). */
import { find } from '../../data/store.js';
import { saveBudget, txOutsideRange } from '../../data/budgets.js';
import { EMOJIS_PRESUPUESTO } from '../../data/constants.js';
import { iso, today } from '../../utils/date.js';
import { esc, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { openSheet, closeSheet, confirmSheet, toast } from '../../ui/sheet.js';
import { swatchesHTML, bindSwatches, amountFieldHTML } from '../../ui/form-controls.js';

/** Por defecto: de hoy al último día del mes. */
function emptyBudget() {
  const t = today();
  return { nombre: '', icono: '🛒', color: '#22c55e', monto: '', inicio: iso(t), fin: iso(new Date(t.getFullYear(), t.getMonth() + 1, 0)) };
}

/**
 * `budget`: presupuesto existente a editar. `draft`: datos iniciales de un presupuesto nuevo
 * (los usa Duplicar); no se crea nada hasta guardar.
 */
export function openBudgetForm(budget, draft) {
  const b = budget ? { ...budget } : { ...emptyBudget(), ...draft };
  let icono = b.icono, color = b.color;
  const emojis = EMOJIS_PRESUPUESTO.includes(icono) ? EMOJIS_PRESUPUESTO : [icono, ...EMOJIS_PRESUPUESTO.slice(0, 11)];

  const html = `
    <form class="form" id="f-budget" novalidate>
      <label>Nombre<input name="nombre" required maxlength="40" placeholder="Ej. Viaje, mercado del mes, Navidad" value="${esc(b.nombre)}"></label>
      ${amountFieldHTML(b.monto, { label: 'Monto del presupuesto' })}
      <div class="grid2">
        <label>Inicio<input type="date" name="inicio" required value="${b.inicio}"></label>
        <label>Fin<input type="date" name="fin" required value="${b.fin}"></label>
      </div>
      <div class="field">Icono<div class="emoji-grid" id="emoji-grid">${emojis.map((e) => `<button type="button" data-e="${e}" class="${e === icono ? 'active' : ''}">${e}</button>`).join('')}</div></div>
      <div class="field">Color${swatchesHTML(color)}</div>
      <button class="btn primary block" type="submit">${budget ? 'Guardar cambios' : 'Crear presupuesto'}</button>
    </form>`;

  const title = budget ? 'Editar presupuesto' : draft ? 'Duplicar presupuesto' : 'Nuevo presupuesto';
  openSheet(title, html, (body) => {
    const form = body.querySelector('#f-budget');
    const grid = body.querySelector('#emoji-grid');
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-e]');
      if (!btn) return;
      icono = btn.dataset.e;
      grid.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === btn));
    });
    bindSwatches(body, (c) => { color = c; });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = form.nombre.value.trim();
      const monto = toNumber(form.monto.value);
      const inicio = form.inicio.value, fin = form.fin.value;
      if (!nombre) return toast('Escribe un nombre');
      if (monto <= 0) return toast('Ingresa un monto mayor a 0');
      if (!inicio || !fin) return toast('Elige las fechas de inicio y fin');
      if (fin < inicio) return toast('La fecha de fin debe ser igual o posterior al inicio');

      const obj = { ...(budget ? { id: budget.id } : {}), nombre, icono, color, monto, inicio, fin };
      const done = (desvincular = []) => {
        saveBudget(obj, desvincular);
        closeSheet();
        toast(budget ? 'Presupuesto actualizado' : 'Presupuesto creado');
        render();
      };

      // Editar el rango: los gastos que queden fuera dejan de contar (se pide confirmación).
      const fuera = budget ? txOutsideRange(find('budgets', budget.id), inicio, fin) : [];
      if (!fuera.length) return done();
      const n = fuera.length;
      confirmSheet(
        `${n} gasto${n === 1 ? '' : 's'} ${n === 1 ? 'queda' : 'quedan'} fuera de las nuevas fechas y ${n === 1 ? 'dejará' : 'dejarán'} de contar en este presupuesto. Seguirán registrados en sus cuentas.`,
        () => done(fuera.map((t) => t.id)),
        'Guardar',
      );
    });
  });
}
