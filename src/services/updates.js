/**
 * Actualización de la app en Android: consulta el último release, descarga el APK y abre el instalador.
 * La verificación y el instalador están en el plugin nativo ApkInstaller (android/app/.../ApkInstallerPlugin.java).
 */
import { registerPlugin } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';
import { RELEASE_API, parseRelease, apkName, versionOfApk, compareVersions } from '../data/updates.js';

const ApkInstaller = registerPlugin('ApkInstaller');
const DIR = 'actualizaciones'; // dentro de la caché; el plugin nativo solo acepta archivos de esta carpeta
const TIMEOUT_MS = 10000;

/** Último release publicado (ver parseRelease). Lanza un error si no se pudo consultar o no es instalable. */
export async function fetchLatest() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(RELEASE_API, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
    const release = parseRelease(await res.json());
    if (!release) throw new Error('El release no tiene un APK verificable');
    return release;
  } finally {
    clearTimeout(timer);
  }
}

async function verify(path, sha256) {
  try {
    return (await ApkInstaller.verify({ path, sha256 })).ok;
  } catch {
    return false; // no existe o no se pudo leer
  }
}

async function downloadVerified({ version, apkUrl, size, sha256 }, onProgress) {
  await Filesystem.mkdir({ directory: Directory.Cache, path: DIR, recursive: true }).catch(() => { /* ya existe */ });
  const { uri } = await Filesystem.getUri({ directory: Directory.Cache, path: `${DIR}/${apkName(version)}` });
  if (await verify(uri, sha256)) return uri; // descargado en un intento anterior

  const listener = await FileTransfer.addListener('progress', (p) => {
    if (p.url === apkUrl) onProgress(Math.min(1, p.bytes / (p.contentLength > 0 ? p.contentLength : size)));
  });
  try {
    await FileTransfer.downloadFile({ url: apkUrl, path: uri, progress: true });
  } finally {
    listener.remove();
  }
  if (!(await verify(uri, sha256))) throw Object.assign(new Error('La huella no coincide'), { code: 'huella' });
  return uri;
}

let enCurso = null; // { version, promesa, avisar }

/**
 * Descarga y verifica el APK; devuelve su ruta. onProgress recibe de 0 a 1.
 * Si ya se está descargando esa versión, se une a esa descarga en vez de escribir otra vez el mismo archivo.
 * Lanza un error con code 'huella' si el archivo no coincide con el publicado (el plugin ya lo borró).
 */
export function download(release, onProgress) {
  if (enCurso?.version === release.version) {
    enCurso.avisar = onProgress;
    return enCurso.promesa;
  }
  const actual = { version: release.version, avisar: onProgress };
  enCurso = actual;
  actual.promesa = downloadVerified(release, (p) => actual.avisar(p))
    .finally(() => { if (enCurso === actual) enCurso = null; });
  return actual.promesa;
}

export const canInstall = async () => (await ApkInstaller.canInstall()).granted;

/** Abre el ajuste de Android y, al volver, indica si se concedió. Android puede cerrar la app al concederlo. */
export const requestInstallPermission = async () => (await ApkInstaller.requestPermission()).granted;

/** Verifica otra vez el archivo y abre el instalador de Android. Devuelve false si la huella no coincide. */
export const install = async (path, { sha256 }) => (await ApkInstaller.install({ path, sha256 })).ok;

/** Borra los APK descargados de versiones que ya están instaladas o son anteriores. */
export async function cleanOldDownloads(instalada) {
  try {
    const { files } = await Filesystem.readdir({ directory: Directory.Cache, path: DIR });
    const viejos = files.filter(({ name }) => {
      const v = versionOfApk(name);
      return v && compareVersions(v, instalada) <= 0;
    });
    await Promise.all(viejos.map(({ name }) => Filesystem.deleteFile({ directory: Directory.Cache, path: `${DIR}/${name}` })));
  } catch { /* la carpeta no existe o no se pudo borrar: se intenta en otro arranque */ }
}
