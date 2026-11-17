/** Formulario de meta de ahorro (crear / editar / eliminar). */
import { upsert, remove } from '../../data/store.js';
import { EMOJIS_META } from '../../data/constants.js';
import { iso, addMonths, today } from '../../utils/date.js';
import { esc, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { openSheet, closeSheet, confirmSheet, toast } from '../../ui/sheet.js';
import { swatchesHTML, bindSwatches } from '../../ui/form-controls.js';

export function openGoalForm(goal) {
  const g = goal ? { ...goal } : { nombre: '', icono: '🎯', color: '#0ea5e9', objetivo: '', ahorrado: '', fechaLimite: iso(addMonths(today(), 6)) };
  let icono = g.icono, color = g.color;
  const emojis = EMOJIS_META.includes(icono) ? EMOJIS_META : [icono, ...EMOJIS_META.slice(0, 11)];

  const html = `
    <form class="form" id="f-goal" novalidate>
      <label>Nombre de la meta<input name="nombre" required maxlength="40" placeholder="Ej. Viaje, carro, fondo de emergencia" value="${esc(g.nombre)}"></label>
      <div class="field">Icono<div class="emoji-grid" id="emoji-grid">${emojis.map((e) => `<button type="button" data-e="${e}" class="${e === icono ? 'active' : ''}">${e}</button>`).join('')}</div></div>
      <div class="grid2">
        <label>Monto objetivo<input name="objetivo" type="number" inputmode="decimal" min="0" step="any" required placeholder="0" value="${g.objetivo}"></label>
        ${goal ? '' : `<label>Ya ahorrado<input name="ahorrado" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${g.ahorrado}"></label>`}
        <label>Fecha límite<input type="date" name="fechaLimite" value="${g.fechaLimite || ''}"></label>
      </div>
      <div class="field">Color${swatchesHTML(color)}</div>
      <button class="btn primary block" type="submit">${goal ? 'Guardar cambios' : 'Crear meta'}</button>
      ${goal ? '<button type="button" class="btn danger-ghost block" id="goal-del">Eliminar meta</button>' : ''}
    </form>`;

  openSheet(goal ? 'Editar meta' : 'Nueva meta de ahorro', html, (body) => {
    const form = body.querySelector('#f-goal');
    const grid = body.querySelector('#emoji-grid');
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-e]');
      if (!b) return;
      icono = b.dataset.e;
      grid.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    });
    bindSwatches(body, (c) => { color = c; });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = form.nombre.value.trim();
      const objetivo = toNumber(form.objetivo.value);
      if (!nombre) return toast('Escribe un nombre');
      if (objetivo <= 0) return toast('El objetivo debe ser mayor a 0');
      const obj = { ...(goal || { aportes: [] }), nombre, objetivo, icono, color, fechaLimite: form.fechaLimite.value || null };
      if (!goal) obj.ahorrado = toNumber(form.ahorrado.value);
      upsert('goals', obj);
      closeSheet();
      toast(goal ? 'Meta actualizada' : 'Meta creada 🎯');
      render();
    });

    body.querySelector('#goal-del')?.addEventListener('click', () => {
      confirmSheet(`¿Eliminar la meta "${esc(goal.nombre)}"?`, () => {
        remove('goals', goal.id);
        toast('Meta eliminada');
        render();
      });
    });
  });
}
