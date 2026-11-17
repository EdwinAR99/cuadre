/**
 * Notificaciones nativas (Android) con @capacitor/local-notifications.
 * Se programan en el sistema con fecha, así que llegan aunque la app esté cerrada.
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import { parse, addDays } from '../../utils/date.js';

const HORA_AVISO = 9; // 9:00 a. m.
const CHANNEL_ID = 'cobros';
const MAX_PENDING = 60; // margen bajo el límite de alarmas de Android

const mapPerm = (p) => {
  if (p.display === 'granted') return 'granted';
  if (p.display === 'denied') return 'denied';
  return 'default';
};

/** ID entero y estable a partir de un texto (los IDs de Android deben ser int de 32 bits). */
function hashId(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return Math.abs(h) % 2147483000 || 1;
}

export async function init(onTap) {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID, name: 'Cobros y recordatorios', description: 'Avisos de cobros, suscripciones e ingresos programados',
      importance: 4, visibility: 1, vibration: true,
    });
  } catch { /* createChannel solo existe en Android 8+ */ }
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => onTap?.(a.notification.extra || {}));
}

export async function permission() {
  return mapPerm(await LocalNotifications.checkPermissions());
}

export async function requestPermission() {
  return mapPerm(await LocalNotifications.requestPermissions());
}

/** Notificación inmediata (1 s), usada para "Probar". */
export async function show(title, body) {
  await LocalNotifications.schedule({
    notifications: [{ id: hashId(`test-${Date.now()}`), title, body, channelId: CHANNEL_ID, schedule: { at: new Date(Date.now() + 1000) } }],
  });
  return true;
}

/**
 * Re-sincroniza los avisos: cancela los pendientes y programa, por cada programado activo,
 * un aviso `diasAviso` días antes y otro el día del vencimiento, a las 9:00.
 */
export async function sync(scheduled, { enabled, describe }) {
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }
  if (!enabled) return 0;

  const now = Date.now();
  const list = [];
  for (const s of scheduled.filter((x) => x.activo)) {
    const due = parse(s.proximaFecha);
    const dias = Number(s.diasAviso ?? 2);
    const moments = dias > 0 ? [[addDays(due, -dias), dias], [due, 0]] : [[due, 0]];
    for (const [date, diasAntes] of moments) {
      const at = new Date(date);
      at.setHours(HORA_AVISO, 0, 0, 0);
      if (at.getTime() <= now) continue;
      const { title, body } = describe(s, diasAntes);
      list.push({
        id: hashId(`${s.id}|${s.proximaFecha}|${diasAntes}`),
        title, body, channelId: CHANNEL_ID,
        schedule: { at, allowWhileIdle: true },
        extra: { route: 'programados', scheduledId: s.id },
      });
    }
  }
  list.sort((a, b) => a.schedule.at - b.schedule.at);
  const batch = list.slice(0, MAX_PENDING);
  if (batch.length) await LocalNotifications.schedule({ notifications: batch });
  return batch.length;
}

