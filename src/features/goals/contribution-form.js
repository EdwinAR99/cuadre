/** Formulario para aportar o retirar dinero de una meta. */
import { store, find } from '../../data/store.js';
import { contribute } from '../../data/goals.js';
import { todayISO } from '../../utils/date.js';
import { esc, money, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { openSheet, closeSheet, toast } from '../../ui/sheet.js';
import { accountOptions, segmentedHTML, bindSegmented, amountFieldHTML } from '../../ui/form-controls.js';

export function openContributionForm(goal, modo = 'aporte') {
  const { accounts } = store.state;
  const defAcc = (accounts.find((a) => a.tipo === 'ahorros') || accounts[0] || {}).id || '';
  const html = `
    <form class="form" id="f-ap" novalidate>
      ${segmentedHTML('ap-modo', [['aporte', 'Aportar'], ['retiro', 'Retirar']], modo)}
      <p class="muted center" style="margin:-4px 0 12px;font-size:13px">${goal.icono} ${esc(goal.nombre)} · ahorrado ${money(goal.ahorrado)} de ${money(goal.objetivo)}</p>
      ${amountFieldHTML('')}
      <label><span id="ap-lbl">Descontar de la cuenta</span><select name="cuentaId">${accountOptions(defAcc, 'No mover dinero (solo registrar)')}</select></label>
      <label>Fecha<input type="date" name="fecha" value="${todayISO()}"></label>
      <button class="btn primary block" type="submit">Guardar</button>
    </form>`;

  openSheet('Movimiento de ahorro', html, (body) => {
    const form = body.querySelector('#f-ap');
    const lbl = body.querySelector('#ap-lbl');
    const setModo = (m) => { modo = m; lbl.textContent = m === 'aporte' ? 'Descontar de la cuenta' : 'Devolver a la cuenta'; };
    setModo(modo);
    bindSegmented(body, 'ap-modo', setModo);
    setTimeout(() => form.monto.focus(), 320);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const monto = toNumber(form.monto.value);
      if (monto <= 0) return toast('Ingresa un monto mayor a 0');
      if (modo === 'retiro' && monto > goal.ahorrado) return toast('No puedes retirar más de lo ahorrado');
      const antes = goal.ahorrado;
      contribute(goal.id, monto, form.cuentaId.value, modo === 'retiro', form.fecha.value || todayISO());
      const meta = find('goals', goal.id);
      closeSheet();
      if (modo === 'aporte' && antes < meta.objetivo && meta.ahorrado >= meta.objetivo) toast(`🎉 ¡Cumpliste la meta "${meta.nombre}"!`);
      else toast(`${modo === 'aporte' ? 'Aporte' : 'Retiro'} de ${money(monto)} registrado`);
      render();
    });
  });
}
