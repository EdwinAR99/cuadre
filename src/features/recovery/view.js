/**
 * Pantalla de recuperación: se muestra en lugar de la app cuando los datos guardados no se
 * pudieron cargar (ver `load()` en store.js). Nunca escribe sobre los datos originales sin que
 * el usuario elija una acción, y aun entonces guarda antes una copia del texto original.
 */
import { replaceUnreadable, createEmpty } from '../../data/store.js';
import { iso } from '../../utils/date.js';
import { $ } from '../../utils/dom.js';
import { confirmSheet, toast } from '../../ui/sheet.js';
import { bindRestorePicker } from '../../ui/restore-picker.js';
import { saveBackupFile } from '../../services/backup-file.js';
import { isNative } from '../../services/platform.js';
import { checkManually } from '../updates/sheet.js';

const MENSAJES = {
  json: 'Los datos guardados en este dispositivo están dañados y no se pueden leer.',
  estructura: 'Los datos guardados en este dispositivo están incompletos o dañados.',
  version: 'Tus datos fueron guardados por una versión más nueva de la app. Actualiza la app para abrirlos.',
  migracion: 'No se pudieron convertir tus datos al formato de esta versión de la app.',
  acceso: 'No se pudo acceder al almacenamiento del dispositivo.',
};

const REPLACE_ERRORS = {
  copia: 'No se pudo guardar una copia de los datos originales. No se cambió nada.',
  guardar: 'No se pudieron guardar los datos nuevos. Los originales no cambiaron.',
  migracion: 'No se pudieron convertir los datos del respaldo a esta versión de la app. No se cambió nada.',
};

function isJson(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

async function exportOriginal(raw) {
  const ext = isJson(raw) ? 'json' : 'txt';
  try {
    const r = await saveBackupFile(`cuadre-datos-originales-${iso(new Date())}.${ext}`, raw);
    if (r === 'ok' && !isNative()) toast('Datos originales descargados');
  } catch {
    toast('No se pudieron exportar los datos originales');
  }
}

/** Reemplaza los datos ilegibles y reinicia la app por el camino normal. */
function replaceAndReload(nuevoEstado) {
  const r = replaceUnreadable(nuevoEstado);
  if (r.ok) location.reload();
  else toast(REPLACE_ERRORS[r.error]);
}

const row = (titulo, detalle, boton) => `
  <div class="setting-row"><div class="row-main"><b>${titulo}</b><small>${detalle}</small></div>${boton}</div>`;

/** Muestra la pantalla de recuperación para un resultado fallido de `load()`. */
export function renderRecovery({ motivo, raw }) {
  $('#view-title').textContent = 'Recuperar datos';
  $('#view-sub').textContent = '';
  $('#btn-back').hidden = true;

  const el = $('#view');
  const acciones = [
    motivo === 'acceso' && row('Reintentar', 'Vuelve a intentar leer tus datos', '<button class="btn sm primary" id="rc-retry">Reintentar</button>'),
    motivo === 'version' && isNative() && row('Buscar actualización', 'Instala la versión más nueva de la app para abrir tus datos', '<button class="btn sm primary" id="rc-update">Buscar</button>'),
    row('Restaurar respaldo', 'Reemplaza los datos por los de un archivo de respaldo', '<button class="btn sm ghost" id="rc-restore">Elegir</button>'),
    raw != null && row('Exportar datos originales', 'Guarda el texto tal como estaba, para revisarlo o pedir ayuda', '<button class="btn sm ghost" id="rc-export">Exportar</button>'),
    row('Empezar de cero', 'Abre la app vacía. Se guarda aparte una copia de los datos originales', '<button class="btn sm danger" id="rc-clear">Empezar</button>'),
  ].filter(Boolean).join('');

  el.innerHTML = `
    <div class="card recovery-card">
      <span class="recovery-icon" aria-hidden="true">⚠️</span>
      <h3>No se pudieron abrir tus datos</h3>
      <p class="recovery-msg" id="rc-msg">${MENSAJES[motivo] || MENSAJES.json}</p>
      <p class="recovery-msg">No se ha modificado nada. Elige qué hacer:</p>
    </div>
    <div class="card">${acciones}</div>`;

  el.querySelector('#rc-retry')?.addEventListener('click', () => location.reload());
  el.querySelector('#rc-update')?.addEventListener('click', (e) => checkManually(e.currentTarget));
  el.querySelector('#rc-export')?.addEventListener('click', () => exportOriginal(raw));
  bindRestorePicker(el.querySelector('#rc-restore'), {
    mensaje: 'Los datos del respaldo <b>reemplazarán</b> a los que no se pudieron leer. Se guardará aparte una copia de los datos originales.',
    onConfirm: replaceAndReload,
  });
  el.querySelector('#rc-clear').addEventListener('click', () => confirmSheet(
    '¿Empezar de cero? La app se abrirá vacía. Los datos originales se guardarán aparte en el dispositivo.',
    () => replaceAndReload(createEmpty()),
    'Empezar de cero',
  ));
}
