/** "Exportar respaldo": arma el archivo con los datos actuales y lo entrega (Ajustes y hoja de actualización). */
import { store } from '../data/store.js';
import { buildBackup, backupFileName } from '../data/backup.js';
import { isNative } from '../services/platform.js';
import { saveBackupFile } from '../services/backup-file.js';
import { toast } from './sheet.js';

export async function exportBackup() {
  const now = new Date();
  try {
    const r = await saveBackupFile(backupFileName(now), JSON.stringify(buildBackup(store.state, now), null, 2));
    if (r === 'ok' && !isNative()) toast('Respaldo descargado');
  } catch {
    toast('No se pudo exportar el respaldo');
  }
}
