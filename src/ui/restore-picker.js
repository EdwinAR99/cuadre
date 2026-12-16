/**
 * "Restaurar respaldo": elegir el archivo, validarlo y mostrar la hoja de resumen.
 * La acción final la decide quien lo usa (Ajustes o la pantalla de recuperación).
 */
import { parseBackup } from '../data/backup.js';
import { esc } from '../utils/format.js';
import { openSheet, closeSheet, toast } from './sheet.js';

export const PARSE_ERRORS = {
  json: 'El archivo no es un respaldo válido',
  formato: 'Este archivo no es un respaldo de la app',
  version: 'Este respaldo viene de una versión más nueva de la app. Actualízala para restaurarlo.',
  estructura: 'El respaldo está incompleto o dañado',
};

function formatCreado(creado) {
  const d = creado ? new Date(creado) : null;
  if (!d || Number.isNaN(d.getTime())) return 'Sin fecha (exportación antigua)';
  return d.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
}

function confirmRestore({ datos, creado, resumen }, { mensaje, onConfirm }) {
  openSheet('Restaurar respaldo', `
    <ul class="backup-summary">
      <li><span>Creado</span><b>${esc(formatCreado(creado))}</b></li>
      <li><span>Cuentas</span><b>${resumen.cuentas}</b></li>
      <li><span>Movimientos</span><b>${resumen.movimientos}</b></li>
      <li><span>Programados</span><b>${resumen.programados}</b></li>
      <li><span>Metas</span><b>${resumen.metas}</b></li>
      <li><span>Presupuestos</span><b>${resumen.presupuestos}</b></li>
    </ul>
    <p class="confirm-msg">${mensaje}</p>
    <div class="btn-row"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="rs-yes">Restaurar</button></div>`,
  (body) => {
    body.querySelector('#rs-yes').addEventListener('click', () => {
      closeSheet();
      onConfirm(datos);
    });
  });
}

async function onFileChosen(input, opts) {
  const file = input.files?.[0];
  input.value = ''; // permite volver a elegir el mismo archivo
  if (!file) return;
  let text;
  try {
    text = await file.text();
  } catch {
    toast('No se pudo leer el archivo');
    return;
  }
  const r = parseBackup(text);
  if (!r.ok) {
    toast(PARSE_ERRORS[r.error]);
    return;
  }
  confirmRestore(r, opts);
}

/**
 * Conecta `button` con la elección de un archivo de respaldo.
 * - mensaje: HTML que explica qué pasará al restaurar (se muestra en la hoja de resumen).
 * - onConfirm(datos): se llama con los datos del respaldo cuando el usuario confirma.
 */
export function bindRestorePicker(button, { mensaje, onConfirm }) {
  const input = document.createElement('input');
  input.type = 'file';
  input.hidden = true;
  button.after(input);
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', () => onFileChosen(input, { mensaje, onConfirm }));
}
