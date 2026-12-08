/** Hoja de pago manual de un programado: monto y cuenta editables antes de registrar. */
import { find } from '../../data/store.js';
import { pay } from '../../data/scheduled.js';
import { shortDate } from '../../utils/date.js';
import { esc, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { openSheet, closeSheet, toast } from '../../ui/sheet.js';
import { accountOptions, amountFieldHTML } from '../../ui/form-controls.js';
import * as notifications from '../../services/notifications/index.js';

export function openPayForm(s) {
  if (!s) return;
  const ingreso = s.tipo === 'ingreso';
  const html = `
    <form class="form ${ingreso ? 'is-ingreso' : 'is-gasto'}" id="f-pay" novalidate>
      ${amountFieldHTML(s.monto)}
      <label>${ingreso ? 'Cuenta donde recibes' : 'Cuenta de pago'}<select name="cuentaId">${accountOptions(s.cuentaId)}</select></label>
      <label class="check">Usar este monto en adelante
        <span class="switch"><input type="checkbox" name="actualizarMonto"><span></span></span></label>
      <button class="btn primary block" type="submit">${ingreso ? 'Registrar ingreso' : 'Confirmar pago'}</button>
    </form>`;

  openSheet(`${ingreso ? 'Registrar' : 'Pagar'}: ${esc(s.nombre)}`, html, (body) => {
    const form = body.querySelector('#f-pay');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const monto = toNumber(form.monto.value);
      if (monto <= 0) return toast('Ingresa un monto mayor a 0');
      const cuentaId = form.cuentaId.value;
      if (!find('accounts', cuentaId)) return toast('Elige una cuenta');
      pay(s.id, undefined, { monto, cuentaId, actualizarMonto: form.actualizarMonto.checked });
      closeSheet();
      toast(`${ingreso ? 'Ingreso registrado' : 'Pago registrado'}: ${s.nombre}. Próximo: ${shortDate(s.proximaFecha)}`);
      notifications.refresh();
      render();
    });
  });
}
