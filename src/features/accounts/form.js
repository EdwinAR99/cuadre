/** Formulario de cuenta (crear / editar / eliminar). */
import { store, upsert, removeAccount } from '../../data/store.js';
import { TIPOS_CUENTA, COLORES } from '../../data/constants.js';
import { esc, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { ui } from '../../core/ui-state.js';
import { openSheet, closeSheet, confirmSheet, toast } from '../../ui/sheet.js';
import { swatchesHTML, bindSwatches, amountFieldHTML } from '../../ui/form-controls.js';
import * as notifications from '../../services/notifications/index.js';

export function openAccountForm(acc) {
  const { accounts, transactions } = store.state;
  const a = acc ? { ...acc } : { nombre: '', tipo: 'banco', saldoInicial: '', color: COLORES[accounts.length % COLORES.length] };
  let color = a.color;
  const html = `
    <form class="form" id="f-acc" novalidate>
      <label>Nombre<input name="nombre" required maxlength="30" placeholder="Ej. Cuenta corriente" value="${esc(a.nombre)}"></label>
      <label>Tipo<select name="tipo">${Object.entries(TIPOS_CUENTA).map(([k, v]) => `<option value="${k}" ${k === a.tipo ? 'selected' : ''}>${v.icono} ${v.label}</option>`).join('')}</select></label>
      <div class="field">Saldo inicial${amountFieldHTML(a.saldoInicial, { small: true, name: 'saldoInicial', negativo: true, label: 'Saldo inicial' })}
        <span class="help">Para tarjetas de crédito escribe − al principio si tienes deuda.</span></div>
      <div class="field">Color${swatchesHTML(color)}</div>
      <button class="btn primary block" type="submit">${acc ? 'Guardar cambios' : 'Crear cuenta'}</button>
      ${acc ? '<button type="button" class="btn danger-ghost block" id="acc-del">Eliminar cuenta</button>' : ''}
    </form>`;

  openSheet(acc ? 'Editar cuenta' : 'Nueva cuenta', html, (body) => {
    const form = body.querySelector('#f-acc');
    bindSwatches(body, (c) => { color = c; });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = form.nombre.value.trim();
      if (!nombre) return toast('Escribe un nombre');
      upsert('accounts', { ...acc, nombre, tipo: form.tipo.value, saldoInicial: toNumber(form.saldoInicial.value), color });
      closeSheet();
      toast(acc ? 'Cuenta actualizada' : 'Cuenta creada');
      render();
    });

    body.querySelector('#acc-del')?.addEventListener('click', () => {
      if (accounts.length <= 1) return toast('Debe existir al menos una cuenta');
      const n = transactions.filter((t) => t.cuentaId === acc.id || t.cuentaDestinoId === acc.id).length;
      confirmSheet(`¿Eliminar "${esc(acc.nombre)}"? También se eliminarán sus ${n} movimientos y sus cobros programados.`, () => {
        removeAccount(acc.id);
        if (ui.txFilter.cuenta === acc.id) ui.txFilter.cuenta = '';
        toast('Cuenta eliminada');
        notifications.refresh();
        render();
      });
    });
  });
}
