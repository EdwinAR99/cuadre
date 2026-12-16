/** Formulario de cobro / ingreso programado. */
import { store, upsert, remove } from '../../data/store.js';
import { FRECUENCIAS } from '../../data/constants.js';
import { iso, addDays, today } from '../../utils/date.js';
import { esc, toNumber } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { openSheet, closeSheet, confirmSheet, toast } from '../../ui/sheet.js';
import { accountOptions, categoryOptions, segmentedHTML, bindSegmented, amountFieldHTML } from '../../ui/form-controls.js';
import * as notifications from '../../services/notifications/index.js';

const AVISOS = [0, 1, 2, 3, 5, 7];
const avisoLabel = (d) => {
  if (d === 0) return 'El mismo día';
  if (d === 1) return '1 día antes';
  return `${d} días antes`;
};

export function openScheduledForm(sc) {
  const { accounts } = store.state;
  if (!accounts.length) { toast('Primero crea una cuenta'); return; }
  const s = sc ? { ...sc } : {
    nombre: '', tipo: 'gasto', monto: '', cuentaId: '', categoriaId: 'c-subs', frecuencia: 'mensual',
    proximaFecha: iso(addDays(today(), 1)), diasAviso: 2, autoRegistrar: false, activo: true,
  };
  let tipo = s.tipo;

  const html = `
    <form class="form ${tipo === 'gasto' ? 'is-gasto' : 'is-ingreso'}" id="f-sc" novalidate>
      ${segmentedHTML('sc-tipo', [['gasto', 'Cobro / gasto'], ['ingreso', 'Ingreso']], tipo)}
      ${amountFieldHTML(s.monto)}
      <label>Nombre<input name="nombre" required maxlength="40" placeholder="Ej. Streaming, gimnasio, salario…" value="${esc(s.nombre)}"></label>
      <div class="grid2">
        <label>Cuenta<select name="cuentaId">${accountOptions(s.cuentaId, 'Elige una cuenta')}</select></label>
        <label>Categoría<select name="categoriaId" id="sc-cat">${categoryOptions(tipo, s.categoriaId)}</select></label>
      </div>
      <div class="grid2">
        <label>Frecuencia<select name="frecuencia">${Object.entries(FRECUENCIAS).map(([k, v]) => `<option value="${k}" ${k === s.frecuencia ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
        <label>Próxima fecha<input type="date" name="proximaFecha" required value="${s.proximaFecha}"></label>
      </div>
      <label>Recordarme<select name="diasAviso">${AVISOS.map((d) => `<option value="${d}" ${d === Number(s.diasAviso) ? 'selected' : ''}>${avisoLabel(d)}</option>`).join('')}</select></label>
      <label class="check">Registrar automáticamente al vencer
        <span class="switch"><input type="checkbox" name="autoRegistrar" ${s.autoRegistrar ? 'checked' : ''}><span></span></span></label>
      <label class="check">Activo
        <span class="switch"><input type="checkbox" name="activo" ${s.activo ? 'checked' : ''}><span></span></span></label>
      <button class="btn primary block" type="submit">${sc ? 'Guardar cambios' : 'Programar'}</button>
      ${sc ? '<button type="button" class="btn danger-ghost block" id="sc-del">Eliminar programado</button>' : ''}
    </form>`;

  openSheet(sc ? 'Editar programado' : 'Nuevo cobro programado', html, (body) => {
    const form = body.querySelector('#f-sc');
    bindSegmented(body, 'sc-tipo', (v) => {
      tipo = v;
      form.classList.toggle('is-gasto', v === 'gasto');
      form.classList.toggle('is-ingreso', v === 'ingreso');
      body.querySelector('#sc-cat').innerHTML = categoryOptions(v, v === 'gasto' ? 'c-subs' : 'c-salario');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const monto = toNumber(form.monto.value);
      const nombre = form.nombre.value.trim();
      if (monto <= 0) return toast('Ingresa un monto mayor a 0');
      if (!nombre) return toast('Escribe un nombre');
      if (!form.cuentaId.value) return toast('Elige una cuenta');
      if (!form.proximaFecha.value) return toast('Elige la próxima fecha');
      upsert('scheduled', {
        ...sc, nombre, tipo, monto, cuentaId: form.cuentaId.value, categoriaId: form.categoriaId.value,
        frecuencia: form.frecuencia.value, proximaFecha: form.proximaFecha.value, diasAviso: Number(form.diasAviso.value),
        autoRegistrar: form.autoRegistrar.checked, activo: form.activo.checked,
      });
      closeSheet();
      toast(sc ? 'Programado actualizado' : 'Cobro programado creado');
      notifications.refresh();
      render();
    });

    body.querySelector('#sc-del')?.addEventListener('click', () => {
      confirmSheet(`¿Eliminar "${esc(sc.nombre)}"? Los movimientos ya registrados se conservan.`, () => {
        remove('scheduled', sc.id);
        toast('Programado eliminado');
        notifications.refresh();
        render();
      });
    });
  });
}
