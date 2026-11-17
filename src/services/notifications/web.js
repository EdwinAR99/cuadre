/** Notificaciones en navegador: Notification API + service worker (solo con la app abierta). */
let registration = null;

const supported = () => 'Notification' in window;

export async function init() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    try {
      registration = await navigator.serviceWorker.register('./sw.js');
    } catch (e) {
      console.warn('Service worker no registrado', e);
    }
  }
}

export async function permission() {
  return supported() ? Notification.permission : 'unsupported';
}

export async function requestPermission() {
  if (!supported()) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

export async function show(title, body, tag) {
  if (!supported() || Notification.permission !== 'granted') return false;
  const opts = { body, tag, icon: './icon.svg', badge: './icon.svg' };
  try {
    const reg = registration || (await navigator.serviceWorker?.getRegistration());
    if (reg) await reg.showNotification(title, opts);
    else new Notification(title, opts);
    return true;
  } catch {
    try { new Notification(title, opts); return true; } catch { return false; }
  }
}
