/* Recordatorios de cobros programados: notificaciones del sistema + avisos dentro de la app. */
const Notif = (() => {
  let reg = null;
  const supported = () => 'Notification' in window;
  const permission = () => (supported() ? Notification.permission : 'unsupported');

  async function init() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      try { reg = await navigator.serviceWorker.register('sw.js'); } catch (e) { console.warn('SW no registrado', e); }
    }
    check(true);
    setInterval(() => check(false), 60000);
  }

  async function requestPermission() {
    if (!supported()) return 'unsupported';
    try { return await Notification.requestPermission(); } catch (e) { return 'denied'; }
  }

  /** Muestra una notificación del sistema. Devuelve true si se pudo mostrar. */
  async function show(title, body, tag, force = false) {
    if (!force && !Store.state.settings.notificaciones) return false;
    if (permission() !== 'granted') return false;
    const opts = { body, tag, icon: 'icon.svg', badge: 'icon.svg' };
    try {
      const r = reg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration());
      if (r) { await r.showNotification(title, opts); return true; }
      new Notification(title, opts);
      return true;
    } catch (e) {
      try { new Notification(title, opts); return true; } catch (_) { return false; }
    }
  }

  /** Programados activos que están dentro de su ventana de aviso (o vencidos). */
  function alerts() {
    const hoy = U.todayISO();
    return Store.state.scheduled
      .filter((s) => s.activo)
      .map((s) => ({ s, dias: U.diffDays(s.proximaFecha, hoy) }))
      .filter((a) => a.dias <= (a.s.diasAviso ?? 2))
      .sort((a, b) => a.dias - b.dias);
  }

  /** Registra automáticamente los cobros vencidos que tienen auto-registro. */
  function processAuto() {
    const hoy = U.todayISO();
    let n = 0;
    for (const s of Store.state.scheduled) {
      if (!s.activo || !s.autoRegistrar) continue;
      let guard = 0;
      while (s.proximaFecha <= hoy && guard++ < 60) { Store.pay(s.id); n++; }
    }
    return n;
  }

  const titleFor = (a) => `${a.s.tipo === 'ingreso' ? 'Ingreso' : 'Cobro'} ${a.dias < 0 ? 'vencido' : 'próximo'}: ${a.s.nombre}`;
  function bodyFor(a) {
    const acc = Store.find('accounts', a.s.cuentaId);
    return `${U.money(a.s.monto)} · ${U.cap(U.inDays(a.dias))}${acc ? ' · ' + acc.nombre : ''}`;
  }

  async function check(initial) {
    const n = processAuto();
    if (n) App.toast(`✅ ${n} movimiento${n > 1 ? 's' : ''} programado${n > 1 ? 's' : ''} registrado${n > 1 ? 's' : ''} automáticamente`);
    const hoy = U.todayISO();
    const list = alerts();
    for (const a of list) {
      const key = `${a.s.id}|${a.s.proximaFecha}`;
      if (Store.state.notified[key] === hoy) continue;
      if (await show(titleFor(a), bodyFor(a), a.s.id)) {
        Store.state.notified[key] = hoy;
        Store.save();
      }
    }
    if (initial && list.length && !n) {
      App.toast(`🔔 Tienes ${list.length} cobro${list.length > 1 ? 's' : ''} próximo${list.length > 1 ? 's' : ''}. Toca la campana.`);
    }
    App.updateBell(list.length);
    if (n) App.render();
  }

  async function test() {
    if (permission() === 'unsupported') { App.toast('Este navegador no soporta notificaciones'); return; }
    if (permission() !== 'granted') {
      const p = await requestPermission();
      if (p !== 'granted') { App.toast('Permiso de notificaciones denegado'); return; }
    }
    const ok = await show('🔔 Notificación de prueba', 'Así se verán los recordatorios de tus cobros y suscripciones.', 'test', true);
    App.toast(ok ? 'Notificación enviada' : 'No se pudo mostrar la notificación');
  }

  return { init, check, alerts, requestPermission, permission, supported, test, titleFor, bodyFor };
})();
