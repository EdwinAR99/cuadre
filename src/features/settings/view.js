/** Vista Ajustes: tema, moneda, notificaciones, categorías y datos. */
import {
  store, save, upsert, remove, reset, clearAll, restoreFrom, undoRestore, hasRestoreSnapshot,
} from '../../data/store.js';
import { COLORES, MONEDAS } from '../../data/constants.js';
import { buildBackup, parseBackup, backupFileName } from '../../data/backup.js';
import { esc } from '../../utils/format.js';
import { render } from '../../core/router.js';
import { applyTheme } from '../../core/theme.js';
import { resetTxFilter } from '../../core/ui-state.js';
import { confirmSheet, openSheet, closeSheet, toast } from '../../ui/sheet.js';
import { isNative } from '../../services/platform.js';
import { saveBackupFile } from '../../services/backup-file.js';
import * as notifications from '../../services/notifications/index.js';

const PERM_TEXT = {
  granted: 'Permiso concedido',
  denied: 'Permiso bloqueado. Actívalo en la configuración del sistema.',
  default: 'Permiso aún no solicitado',
  unsupported: 'No soportado en este dispositivo',
};
const TEMAS = [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Auto']];

function categoryChips(tipo) {
  return store.state.categories.filter((c) => c.tipo === tipo)
    .map((c) => `<span class="cat-chip">${c.icono} ${esc(c.nombre)}<button data-delcat="${c.id}" aria-label="Eliminar ${esc(c.nombre)}">✕</button></span>`).join('');
}

const PARSE_ERRORS = {
  json: 'El archivo no es un respaldo válido',
  formato: 'Este archivo no es un respaldo de la app',
  version: 'Este respaldo viene de una versión más nueva de la app. Actualízala para restaurarlo.',
  estructura: 'El respaldo está incompleto o dañado',
};
const RESTORE_ERRORS = {
  copia: 'No hay espacio para guardar la copia de tus datos actuales. No se restauró nada.',
  guardar: 'No se pudo guardar el respaldo. Tus datos no cambiaron.',
};

async function exportBackup() {
  const now = new Date();
  try {
    const r = await saveBackupFile(backupFileName(now), JSON.stringify(buildBackup(store.state, now), null, 2));
    if (r === 'ok' && !isNative()) toast('Respaldo descargado');
  } catch {
    toast('No se pudo exportar el respaldo');
  }
}

/** Refresca todo lo que depende de los datos tras reemplazarlos. */
function afterDataReplaced(msg) {
  applyTheme();
  resetTxFilter();
  notifications.refresh();
  render();
  toast(msg);
}

function formatCreado(creado) {
  const d = creado ? new Date(creado) : null;
  if (!d || Number.isNaN(d.getTime())) return 'Sin fecha (exportación antigua)';
  return d.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
}

function confirmRestore({ datos, creado, resumen }) {
  openSheet('Restaurar respaldo', `
    <ul class="backup-summary">
      <li><span>Creado</span><b>${esc(formatCreado(creado))}</b></li>
      <li><span>Cuentas</span><b>${resumen.cuentas}</b></li>
      <li><span>Movimientos</span><b>${resumen.movimientos}</b></li>
      <li><span>Programados</span><b>${resumen.programados}</b></li>
      <li><span>Metas</span><b>${resumen.metas}</b></li>
    </ul>
    <p class="confirm-msg">Tus datos actuales se <b>reemplazarán</b> por los de este respaldo. Podrás deshacerlo desde Ajustes → Datos.</p>
    <div class="btn-row"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="rs-yes">Restaurar</button></div>`,
  (body) => {
    body.querySelector('#rs-yes').addEventListener('click', () => {
      closeSheet();
      const r = restoreFrom(datos);
      if (r.ok) afterDataReplaced('Respaldo restaurado');
      else toast(RESTORE_ERRORS[r.error]);
    });
  });
}

async function onBackupFileChosen(input) {
  const file = input.files?.[0];
  input.value = ''; // permite volver a elegir el mismo archivo
  if (!file) return;
  let text;
  try {
    text = await file.text();
  } catch {
    return toast('No se pudo leer el archivo');
  }
  const r = parseBackup(text);
  if (!r.ok) return toast(PARSE_ERRORS[r.error]);
  confirmRestore(r);
}

async function onToggleNotifications(checked) {
  const st = store.state.settings;
  if (!checked) {
    st.notificaciones = false;
    save();
    toast('Recordatorios desactivados');
  } else {
    const p = await notifications.requestPermission();
    st.notificaciones = p === 'granted';
    save();
    if (p === 'granted') toast('🔔 Recordatorios activados');
    else if (p === 'unsupported') toast('Este dispositivo no soporta notificaciones');
    else toast('Permiso denegado. Actívalo en la configuración del sistema.');
  }
  await notifications.refresh();
  render();
}

export default {
  title: 'Ajustes',
  nav: 'mas',
  back: '#/mas',
  fab: null,
  render(el) {
    const st = store.state.settings;
    const native = isNative();
    const notifHelp = native
      ? 'Los avisos se programan en el teléfono a las 9:00 a. m. y llegan aunque la app esté cerrada.'
      : 'En el navegador los avisos solo llegan mientras la app está abierta.';

    el.innerHTML = `
      <div class="card">
        <h3>Apariencia</h3>
        <div class="setting-row"><div class="row-main"><b>Tema</b></div>
          <div class="seg" id="tema">${TEMAS.map(([v, l]) => `<button data-v="${v}" class="${st.tema === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
        <div class="setting-row"><div class="row-main"><b>Moneda</b></div>
          <select id="moneda">${MONEDAS.map(([v, l]) => `<option value="${v}" ${st.moneda === v ? 'selected' : ''}>${v} · ${l}</option>`).join('')}</select></div>
      </div>

      <div class="card">
        <h3>Notificaciones</h3>
        <div class="setting-row"><div class="row-main"><b>Recordatorios de cobros</b><small id="perm-txt">Comprobando permiso…</small></div>
          <label class="switch"><input type="checkbox" id="notif" ${st.notificaciones ? 'checked' : ''}><span></span></label></div>
        <div class="setting-row"><div class="row-main"><small>${notifHelp}</small></div>
          <button class="btn sm ghost" id="test-notif">Probar</button></div>
      </div>

      <div class="card">
        <h3>Categorías</h3>
        <p class="muted" style="font-size:12.5px;margin-bottom:6px">Gastos</p>
        <div class="cat-chips">${categoryChips('gasto')}</div>
        <p class="muted" style="font-size:12.5px;margin-bottom:6px">Ingresos</p>
        <div class="cat-chips">${categoryChips('ingreso')}</div>
        <form class="inline-form" id="f-cat">
          <input name="icono" maxlength="4" placeholder="🙂" value="🏷️" aria-label="Emoji">
          <input name="nombre" maxlength="24" placeholder="Nueva categoría" aria-label="Nombre">
          <select name="tipo" aria-label="Tipo"><option value="gasto">Gasto</option><option value="ingreso">Ingreso</option></select>
          <button class="btn sm primary" type="submit">Agregar</button>
        </form>
      </div>

      <div class="card">
        <h3>Datos</h3>
        <div class="setting-row"><div class="row-main"><b>Exportar respaldo</b><small>${native ? 'Guárdalo en Drive o envíalo por WhatsApp o correo' : 'Descarga un archivo con todos tus datos'}</small></div><button class="btn sm ghost" id="export">Exportar</button></div>
        <div class="setting-row"><div class="row-main"><b>Restaurar respaldo</b><small>Reemplaza tus datos por los de un archivo</small></div><button class="btn sm ghost" id="restore">Elegir</button>
          <input type="file" id="restore-file" hidden></div>
        ${hasRestoreSnapshot() ? '<div class="setting-row"><div class="row-main"><b>Deshacer restauración</b><small>Vuelve a los datos que tenías antes de restaurar</small></div><button class="btn sm ghost" id="undo-restore">Deshacer</button></div>' : ''}
        <div class="setting-row"><div class="row-main"><b>Restablecer demo</b><small>Vuelve a cargar los datos de ejemplo</small></div><button class="btn sm ghost" id="reset">Restablecer</button></div>
        <div class="setting-row"><div class="row-main"><b>Empezar desde cero</b><small>Borra movimientos, metas y programados</small></div><button class="btn sm danger" id="clear">Borrar</button></div>
      </div>`;

    notifications.permission().then((p) => {
      const txt = el.querySelector('#perm-txt');
      if (txt) txt.textContent = PERM_TEXT[p] || p;
      const sw = el.querySelector('#notif');
      if (sw && p !== 'granted') sw.checked = false;
    });

    el.querySelector('#tema').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      st.tema = b.dataset.v;
      save();
      applyTheme();
      render();
    });
    el.querySelector('#moneda').addEventListener('change', (e) => {
      st.moneda = e.target.value;
      save();
      toast(`Moneda: ${st.moneda}`);
      notifications.refresh();
      render();
    });
    el.querySelector('#notif').addEventListener('change', (e) => onToggleNotifications(e.target.checked));
    el.querySelector('#test-notif').addEventListener('click', async () => { await notifications.test(); render(); });

    el.querySelectorAll('[data-delcat]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delcat;
      const { transactions, scheduled } = store.state;
      if (transactions.some((t) => t.categoriaId === id) || scheduled.some((s) => s.categoriaId === id)) {
        toast('Esta categoría está en uso y no se puede eliminar');
        return;
      }
      remove('categories', id);
      toast('Categoría eliminada');
      render();
    }));
    el.querySelector('#f-cat').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const nombre = f.nombre.value.trim();
      if (!nombre) return toast('Escribe un nombre para la categoría');
      const color = COLORES[store.state.categories.length % COLORES.length];
      upsert('categories', { nombre, icono: f.icono.value.trim() || '🏷️', tipo: f.tipo.value, color });
      toast('Categoría agregada');
      render();
    });

    el.querySelector('#export').addEventListener('click', exportBackup);
    const fileInput = el.querySelector('#restore-file');
    el.querySelector('#restore').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => onBackupFileChosen(fileInput));
    el.querySelector('#undo-restore')?.addEventListener('click', () => confirmSheet('¿Volver a los datos que tenías antes de restaurar el respaldo?', () => {
      if (undoRestore()) afterDataReplaced('Restauración deshecha');
      else toast('No se pudo deshacer la restauración');
    }, 'Deshacer'));
    el.querySelector('#reset').addEventListener('click', () => confirmSheet('¿Restablecer los datos de ejemplo? Se perderán tus cambios.', () => {
      reset();
      applyTheme();
      toast('Datos de ejemplo restablecidos');
      notifications.refresh();
      render();
    }, 'Restablecer'));
    el.querySelector('#clear').addEventListener('click', () => confirmSheet('¿Borrar todos los movimientos, cuentas, metas y programados?', () => {
      clearAll();
      resetTxFilter();
      toast('Datos borrados');
      notifications.refresh();
      render();
    }, 'Borrar todo'));
  },
};
