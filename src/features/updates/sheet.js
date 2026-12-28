/** Actualizar la app (solo Android): búsqueda manual y automática, y la hoja que descarga e instala. */
import { store } from '../../data/store.js';
import { readUpdatePrefs, writeUpdatePrefs } from '../../data/storage.js';
import { compareVersions, shouldAutoCheck, shouldOffer } from '../../data/updates.js';
import { iso } from '../../utils/date.js';
import { esc } from '../../utils/format.js';
import { openSheet, closeSheet, isSheetOpen, toast } from '../../ui/sheet.js';
import { exportBackup } from '../../ui/export-backup.js';
import * as updates from '../../services/updates.js';

const megas = (bytes) => `${(bytes / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} MB`;

function openUpdateSheet(release) {
  const { version, size, notesUrl } = release;
  openSheet(`Cuadre ${esc(version)} disponible`, `
    <p class="confirm-msg">Tienes la ${__APP_VERSION__}. La descarga pesa ${megas(size)} y tus datos se conservan. <a href="${esc(notesUrl)}" target="_blank" rel="noopener">Ver novedades</a></p>
    ${store.state ? '<div class="setting-row update-backup"><div class="row-main"><b>Exportar respaldo</b><small>Opcional: guarda una copia antes de actualizar</small></div><button class="btn sm ghost" id="up-backup">Exportar</button></div>' : ''}
    <div class="update-status" aria-live="polite"><p id="up-msg" hidden></p><div class="progress" id="up-bar" hidden><i></i></div></div>
    <div class="btn-row"><button class="btn ghost" id="up-later">Ahora no</button><button class="btn primary" id="up-go">Actualizar</button></div>`,
  (body) => {
    const msg = body.querySelector('#up-msg');
    const bar = body.querySelector('#up-bar');
    const go = body.querySelector('#up-go');
    // Cerrar la hoja (botón, fondo o atrás) cancela: lo que termine después no abre nada.
    const abierta = () => body.isConnected && isSheetOpen();
    let accion = descargar;
    let ruta = null;

    const estado = (texto, { boton, sigue = accion, avance = false } = {}) => {
      msg.hidden = !texto;
      msg.textContent = texto;
      bar.hidden = !avance;
      go.disabled = !boton;
      if (boton) go.textContent = boton;
      accion = sigue;
    };
    const progreso = (p) => {
      bar.firstElementChild.style.width = `${Math.round(p * 100)}%`;
      msg.textContent = `Descargando… ${Math.round(p * 100)} %`;
    };

    async function descargar() {
      bar.firstElementChild.style.width = '0';
      estado('Descargando…', { avance: true });
      try {
        ruta = await updates.download(release, progreso);
      } catch (err) {
        if (!abierta()) return;
        estado(err?.code === 'huella'
          ? 'El archivo descargado no coincide con el publicado y se borró. No se instaló nada.'
          : 'No se pudo descargar. Revisa tu conexión.', { boton: 'Reintentar', sigue: descargar });
        return;
      }
      if (abierta()) await instalar();
    }

    async function instalar() {
      estado('Abriendo el instalador…');
      try {
        if (!(await updates.canInstall())) {
          if (abierta()) estado('Android necesita tu permiso para que Cuadre instale la actualización. Actívalo y vuelve a la app.', { boton: 'Dar permiso', sigue: pedirPermiso });
          return;
        }
        if (!abierta()) return;
        if (await updates.install(ruta, release)) {
          estado('Confirma la instalación en la ventana de Android.', { boton: 'Abrir de nuevo', sigue: instalar });
        } else {
          estado('El archivo descargado cambió y se borró. No se instaló nada.', { boton: 'Reintentar', sigue: descargar });
        }
      } catch {
        // El archivo pudo borrarse de la caché: descargar lo reutiliza si sigue ahí.
        if (abierta()) estado('No se pudo abrir el instalador.', { boton: 'Reintentar', sigue: descargar });
      }
    }

    async function pedirPermiso() {
      estado('Esperando el permiso…');
      const concedido = await updates.requestInstallPermission().catch(() => false);
      if (!abierta()) return;
      if (concedido) await instalar();
      else estado('Falta el permiso para instalar. Sin él, Android no deja actualizar desde la app.', { boton: 'Dar permiso', sigue: pedirPermiso });
    }

    go.addEventListener('click', () => accion());
    body.querySelector('#up-backup')?.addEventListener('click', exportBackup);
    body.querySelector('#up-later').addEventListener('click', () => {
      writeUpdatePrefs({ pospuesta: version });
      closeSheet();
    });
  });
}

/** Búsqueda pedida por el usuario: siempre informa del resultado. `boton` se desactiva mientras busca. */
export async function checkManually(boton) {
  boton.disabled = true;
  try {
    const release = await updates.fetchLatest();
    writeUpdatePrefs({ ultimaBusqueda: iso(new Date()) });
    if (compareVersions(release.version, __APP_VERSION__) <= 0) toast('Ya tienes la última versión');
    else if (!isSheetOpen()) openUpdateSheet(release);
  } catch {
    toast('No se pudo buscar actualizaciones. Inténtalo más tarde.');
  } finally {
    boton.disabled = false;
  }
}

let buscando = false;

/** Búsqueda automática (al abrir la app o volver a ella): solo se nota si hay una versión que ofrecer. */
export async function checkInBackground() {
  const hoy = new Date();
  if (buscando || isSheetOpen() || !shouldAutoCheck(readUpdatePrefs(), hoy)) return;
  buscando = true;
  try {
    const release = await updates.fetchLatest();
    const prefs = readUpdatePrefs();
    // Apagada mientras buscaba, o el usuario abrió una hoja: no interrumpir; se intenta al volver a la app.
    if (!prefs.auto || isSheetOpen()) return;
    writeUpdatePrefs({ ultimaBusqueda: iso(hoy) });
    if (shouldOffer(release.version, __APP_VERSION__, prefs)) openUpdateSheet(release);
  } catch { /* sin conexión o sin release válido: se intenta en la siguiente apertura */ } finally {
    buscando = false;
  }
}
