/** Formulario de movimiento: gasto, ingreso o transferencia. */
import { store, upsert } from '../../data/store.js';
import { activeOn, budgetSpent } from '../../data/budgets.js';
import { removeTransaction } from '../../data/scheduled.js';
import { todayISO, shortDate } from '../../utils/date.js';
import { esc, toNumber, money } from '../../utils/format.js';
import { render, navigate } from '../../core/router.js';
import { openSheet, closeSheet, confirmSheet, toast } from '../../ui/sheet.js';
import { accountOptions, segmentedHTML, bindSegmented, amountFieldHTML } from '../../ui/form-controls.js';
import { openAccountForm } from '../accounts/form.js';
import * as notifications from '../../services/notifications/index.js';

const TIPOS = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['transferencia', 'Transferencia']];
const ACC_LABEL = { transferencia: 'Cuenta origen', ingreso: 'Cuenta donde recibes', gasto: 'Cuenta de pago' };
const SAVED_MSG = { ingreso: 'Ingreso agregado', gasto: 'Gasto agregado', transferencia: 'Transferencia registrada' };

/**
 * Borra un movimiento (ya confirmado por el usuario). Si era el último pago de un programado,
 * el cobro vuelve a quedar pendiente; el aviso lo indica.
 */
export function deleteTransaction(id) {
  const { deshecho, motivo, programado } = removeTransaction(id);
  let msg = 'Movimiento eliminado';
  if (deshecho) msg += `. ${deshecho.nombre} vuelve a quedar pendiente para el ${shortDate(deshecho.proximaFecha)}`;
  else if (motivo === 'auto') msg += `. ${programado.nombre} se registra automáticamente: su próxima fecha no cambió`;
  toast(msg);
  notifications.refresh();
  render();
}

export function openTransactionForm(tx, defaults = {}) {
  const { accounts, categories } = store.state;
  if (tx?.tipo === 'meta') { toast('Los aportes a metas se gestionan desde Metas'); navigate('metas'); return; }
  if (!accounts.length) { toast('Primero crea una cuenta'); openAccountForm(); return; }

  // Un movimiento nuevo empieza sin cuenta: el usuario debe elegirla (evita que todo caiga en la primera cuenta).
  const t = tx ? { ...tx } : { tipo: 'gasto', monto: '', cuentaId: '', categoriaId: '', fecha: todayISO(), nota: '', ...defaults };
  let tipo = t.tipo;
  let cat = t.categoriaId;
  const dest = t.cuentaDestinoId || (accounts.find((a) => a.id !== t.cuentaId) || accounts[0]).id;

  const html = `
    <form class="form" id="f-tx" novalidate>
      ${segmentedHTML('tx-tipo', TIPOS, tipo)}
      ${amountFieldHTML(t.monto, { autoOpen: !tx })}
      <label><span class="lbl-acc">Cuenta</span><select name="cuentaId">${accountOptions(t.cuentaId, 'Elige una cuenta')}</select></label>
      <label class="only-transfer">Cuenta destino<select name="cuentaDestinoId">${accountOptions(dest)}</select></label>
      <div class="field only-cat">Categoría<div class="cat-grid" id="cat-grid"></div></div>
      <div class="grid2">
        <label>Fecha<input type="date" name="fecha" required value="${t.fecha}"></label>
        <label>Nota<input name="nota" maxlength="60" placeholder="Opcional" value="${esc(t.nota)}"></label>
      </div>
      <label id="budget-field" style="display:none">Presupuesto<select name="presupuestoId"></select></label>
      <button class="btn primary block" type="submit">${tx ? 'Guardar cambios' : 'Agregar movimiento'}</button>
      ${tx ? '<button type="button" class="btn danger-ghost block" id="tx-del">Eliminar movimiento</button>' : ''}
    </form>`;

  openSheet(tx ? 'Editar movimiento' : 'Nuevo movimiento', html, (body) => {
    const form = body.querySelector('#f-tx');
    const grid = body.querySelector('#cat-grid');
    const lblAcc = body.querySelector('.lbl-acc');
    const budgetField = body.querySelector('#budget-field');
    const budgetSel = form.presupuestoId;
    let presupuesto = t.presupuestoId || '';

    // Solo gastos, y solo los presupuestos activos en la fecha del gasto ("Ninguno" por defecto).
    const drawBudgets = () => {
      const opts = tipo === 'gasto' && form.fecha.value ? activeOn(form.fecha.value) : [];
      if (!opts.some((b) => b.id === presupuesto)) presupuesto = '';
      budgetField.style.display = opts.length ? '' : 'none';
      budgetSel.innerHTML = '<option value="">Ninguno</option>' + opts.map((b) => {
        const queda = b.monto - budgetSpent(b);
        const estado = queda >= 0 ? `quedan ${money(queda)}` : `excedido por ${money(-queda)}`;
        return `<option value="${b.id}" ${b.id === presupuesto ? 'selected' : ''}>${b.icono} ${esc(b.nombre)} · ${estado}</option>`;
      }).join('');
    };
    budgetSel.addEventListener('change', () => { presupuesto = budgetSel.value; });
    form.fecha.addEventListener('change', drawBudgets);

    const drawCats = () => {
      const cats = categories.filter((c) => c.tipo === tipo);
      if (!cats.some((c) => c.id === cat)) cat = cats[0]?.id || '';
      grid.innerHTML = cats.map((c) =>
        `<button type="button" class="cat ${c.id === cat ? 'active' : ''}" data-id="${c.id}" style="--c:${c.color}"><span>${c.icono}</span><small>${esc(c.nombre)}</small></button>`).join('');
    };
    const refresh = () => {
      form.classList.toggle('is-transfer', tipo === 'transferencia');
      form.classList.toggle('is-gasto', tipo === 'gasto');
      form.classList.toggle('is-ingreso', tipo === 'ingreso');
      lblAcc.textContent = ACC_LABEL[tipo];
      if (tipo !== 'transferencia') drawCats();
      drawBudgets();
    };

    grid.addEventListener('click', (e) => {
      const b = e.target.closest('.cat');
      if (!b) return;
      cat = b.dataset.id;
      drawCats();
    });
    bindSegmented(body, 'tx-tipo', (v) => { tipo = v; refresh(); });
    refresh();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const monto = toNumber(fd.get('monto'));
      if (monto <= 0) return toast('Ingresa un monto mayor a 0');
      if (!fd.get('cuentaId')) return toast(tipo === 'transferencia' ? 'Elige la cuenta origen' : 'Elige una cuenta');
      if (!fd.get('fecha')) return toast('Elige una fecha');
      const obj = { ...tx, tipo, monto, cuentaId: fd.get('cuentaId'), fecha: fd.get('fecha'), nota: String(fd.get('nota') || '').trim() };
      if (tipo === 'transferencia') {
        obj.cuentaDestinoId = fd.get('cuentaDestinoId');
        obj.categoriaId = null;
        if (obj.cuentaDestinoId === obj.cuentaId) return toast('Elige dos cuentas distintas');
      } else {
        obj.categoriaId = cat;
        delete obj.cuentaDestinoId;
      }
      // undefined (no delete): upsert mezcla con el guardado, así se quita una asignación anterior.
      obj.presupuestoId = (tipo === 'gasto' && presupuesto) || undefined;
      upsert('transactions', obj);
      closeSheet();
      toast(tx ? 'Movimiento actualizado' : SAVED_MSG[tipo]);
      render();
    });

    body.querySelector('#tx-del')?.addEventListener('click', () => {
      confirmSheet('¿Eliminar este movimiento? Esta acción no se puede deshacer.', () => deleteTransaction(tx.id));
    });
  });
}
