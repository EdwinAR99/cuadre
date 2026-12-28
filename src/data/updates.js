/**
 * Actualizaciones de la app: interpretar el release de GitHub y decidir cuándo buscar y qué ofrecer.
 * Sin red ni DOM; la consulta y la descarga están en services/updates.js.
 *
 * IMPORTANTE: el repositorio, la etiqueta vX.Y.Z y el nombre cuadre-vX.Y.Z.apk son un contrato con las
 * apps ya instaladas. Si cambian, dejan de encontrar versiones nuevas (ver docs/mantenimiento.md).
 */
import { iso } from '../utils/date.js';

const REPO = 'EdwinAR99/cuadre';
export const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const RELEASES_URL = `https://github.com/${REPO}/releases`;

const partes = (v) => /^(\d+)\.(\d+)\.(\d+)$/.exec(v)?.slice(1).map(Number);

/** Negativo si a < b, 0 si son iguales, positivo si a > b. Recibe versiones 'X.Y.Z'. */
export function compareVersions(a, b) {
  const pa = partes(a), pb = partes(b);
  if (!pa || !pb) throw new Error(`Versión inválida: ${pa ? b : a}`);
  const i = pa.findIndex((n, k) => n !== pb[k]);
  return i < 0 ? 0 : pa[i] - pb[i];
}

export const apkName = (version) => `cuadre-v${version}.apk`;

/** Versión de un archivo cuadre-vX.Y.Z.apk, o null si el nombre es otro. */
export const versionOfApk = (name) => /^cuadre-v(\d+\.\d+\.\d+)\.apk$/.exec(name)?.[1] ?? null;

/**
 * Datos de la actualización a partir de la respuesta de GitHub:
 * { version, apkUrl, size, sha256, notesUrl }, o null si el release no se puede instalar de forma verificada.
 */
export function parseRelease(json) {
  const version = /^v(\d+\.\d+\.\d+)$/.exec(json?.tag_name)?.[1];
  if (!version || !Array.isArray(json.assets)) return null;
  const apk = json.assets.find((a) => a?.name === apkName(version));
  const sha256 = /^sha256:([0-9a-f]{64})$/i.exec(apk?.digest)?.[1].toLowerCase();
  if (!sha256 || !Number.isInteger(apk.size) || apk.size <= 0) return null;
  if (apk.browser_download_url !== `${RELEASES_URL}/download/v${version}/${apk.name}`) return null;
  return { version, apkUrl: apk.browser_download_url, size: apk.size, sha256, notesUrl: `${RELEASES_URL}/tag/v${version}` };
}

/** ¿Toca la búsqueda automática? Una búsqueda completada por día, si está encendida. */
export const shouldAutoCheck = (prefs, hoy) => prefs.auto && prefs.ultimaBusqueda !== iso(hoy);

/** ¿Se ofrece esta versión en una búsqueda automática? Las pospuestas con "Ahora no" se omiten. */
export const shouldOffer = (version, instalada, prefs) =>
  compareVersions(version, instalada) > 0 && version !== prefs.pospuesta;
