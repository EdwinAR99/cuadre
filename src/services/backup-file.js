/**
 * Entrega del archivo de respaldo según la plataforma.
 * - Android: lo escribe en la caché de la app y abre el menú Compartir del sistema.
 * - Web: lo descarga con <a download>.
 */
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isNative } from './platform.js';

function download(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * Guarda o comparte el respaldo.
 * Devuelve 'ok' | 'cancelado'; lanza un error si no se pudo crear o compartir.
 */
export async function saveBackupFile(name, text) {
  if (!isNative()) {
    download(name, text);
    return 'ok';
  }
  const { uri } = await Filesystem.writeFile({
    path: name,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ title: name, files: [uri], dialogTitle: 'Guardar respaldo' });
    return 'ok';
  } catch (err) {
    // Cerrar el menú Compartir sin elegir una app rechaza la promesa ("Share canceled").
    if (/cancel/i.test(err?.message || '')) return 'cancelado';
    throw err;
  }
}
