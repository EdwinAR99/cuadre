/**
 * Recordatorios de cobros con la misma API en web y en Android:
 * - Web: notificación al detectar un cobro dentro de su ventana de aviso (app abierta).
 * - Android: avisos programados en el sistema (app cerrada), re-sincronizados ante cada cambio.
 */
import { store, find, save } from '../../data/store.js';
import { dueAlerts, processAutoPay } from '../../data/scheduled.js';
import { todayISO, inDays, cap } from '../../utils/date.js';
import { money } from '../../utils/format.js';
import { render, navigate } from '../../core/router.js';
import { toast } from '../../ui/sheet.js';
import { updateBell } from '../../ui/bell.js';
import { isNative } from '../platform.js';
import * as web from './web.js';
import * as native from './native.js';

const impl = () => (isNative() ? native : web);
const CHECK_INTERVAL = 60_000;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function describe(s, dias) {
  const acc = find('accounts', s.cuentaId);
  const kind = s.tipo === 'ingreso' ? 'Ingreso' : 'Cobro';
  let state = 'próximo';
  if (dias < 0) state = 'vencido';
  else if (dias === 0) state = 'para hoy';
  return {
    title: `${kind} ${state}: ${s.nombre}`,
    body: `${money(s.monto)} · ${cap(inDays(dias))}${acc ? ' · ' + acc.nombre : ''}`,
  };
}

export async function init() {
  if (isNative()) await native.init((extra) => navigate(extra.route || 'programados'));
  else await web.init();
  await check(true);
  setInterval(() => check(false), CHECK_INTERVAL);
}

export const permission = () => impl().permission();
export const requestPermission = () => impl().requestPermission();

/** Reprograma los avisos nativos (no hace nada en web). */
export async function sync() {
  if (!isNative()) return;
  try {
    const enabled = store.state.settings.notificaciones && (await native.permission()) === 'granted';
    await native.sync(store.state.scheduled, { enabled, describe });
  } catch (e) {
    console.warn('No se pudieron programar las notificaciones', e);
  }
}

/** Auto-registra vencidos, actualiza la campana y envía avisos web pendientes. */
export async function check(initial = false) {
  const n = processAutoPay();
  if (n) toast(`✅ ${plural(n, 'movimiento')} programado${n === 1 ? '' : 's'} registrado${n === 1 ? '' : 's'} automáticamente`);

  const list = dueAlerts();
  updateBell(list.length);

  if (!isNative() && store.state.settings.notificaciones) {
    const hoy = todayISO();
    for (const a of list) {
      const key = `${a.s.id}|${a.s.proximaFecha}`;
      if (store.state.notified[key] === hoy) continue;
      const { title, body } = describe(a.s, a.dias);
      if (await web.show(title, body, a.s.id)) {
        store.state.notified[key] = hoy;
        save();
      }
    }
  }

  if (initial && list.length && !n) toast(`🔔 Tienes ${plural(list.length, 'cobro')} próximo${list.length === 1 ? '' : 's'}. Toca la campana.`);
  if (n || initial) await sync();
  if (n) render();
}

/** Llamar después de crear/editar/pagar/pausar/eliminar programados. */
export async function refresh() {
  await sync();
  await check(false);
}

export async function test() {
  let p = await permission();
  if (p === 'unsupported') { toast('Este dispositivo no soporta notificaciones'); return; }
  if (p !== 'granted') {
    p = await requestPermission();
    if (p !== 'granted') { toast('Permiso de notificaciones denegado'); return; }
  }
  const ok = await impl().show('🔔 Notificación de prueba', 'Así se verán los recordatorios de tus cobros y suscripciones.', 'test');
  toast(ok ? 'Notificación enviada' : 'No se pudo mostrar la notificación');
}
