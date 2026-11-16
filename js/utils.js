/* Utilidades: fechas, rangos de periodo, formato de moneda y helpers de DOM. */
window.Views = window.Views || {}; // registro de vistas (cada archivo de js/views agrega la suya)

const U = (() => {
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const DIAS_C = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

  const pad = (n) => String(n).padStart(2, '0');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const todayISO = () => iso(new Date());
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const addMonths = (d, n) => {
    const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
    const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    r.setDate(Math.min(d.getDate(), last));
    return r;
  };
  const weekday = (d) => (d.getDay() + 6) % 7; // 0 = lunes
  const startOfWeek = (d) => { const r = new Date(d); r.setHours(0, 0, 0, 0); r.setDate(r.getDate() - weekday(r)); return r; };
  const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000); // a - b
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /** Rango del periodo (semana | mes | año) desplazado `offset` unidades respecto al actual. */
  function periodRange(type, offset = 0) {
    const t = today();
    let start, end, label;
    if (type === 'semana') {
      start = addDays(startOfWeek(t), offset * 7);
      end = addDays(start, 6);
      label = `${start.getDate()} ${MESES_C[start.getMonth()]} – ${end.getDate()} ${MESES_C[end.getMonth()]}`;
      if (offset === 0) label = 'Esta semana';
    } else if (type === 'mes') {
      start = new Date(t.getFullYear(), t.getMonth() + offset, 1);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
      label = `${cap(MESES[start.getMonth()])} ${start.getFullYear()}`;
    } else {
      start = new Date(t.getFullYear() + offset, 0, 1);
      end = new Date(start.getFullYear(), 11, 31);
      label = String(start.getFullYear());
    }
    return { type, start: iso(start), end: iso(end), label };
  }

  function currency() {
    return (typeof Store !== 'undefined' && Store.state?.settings?.moneda) || 'COP';
  }
  function money(n) {
    const cur = currency();
    const dec = cur === 'COP' ? 0 : 2;
    try {
      return new Intl.NumberFormat('es-CO', { style: 'currency', currency: cur, minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n || 0);
    } catch (e) {
      return (n || 0).toFixed(dec);
    }
  }
  /** Monto abreviado para ejes y celdas pequeñas: 1,2M · 45k */
  function short(n) {
    const a = Math.abs(n);
    const s = n < 0 ? '-' : '';
    if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (a >= 1e3) return s + Math.round(a / 1e3) + 'k';
    return s + Math.round(a);
  }

  function dayLabel(s) {
    const d = diffDays(s, todayISO());
    if (d === 0) return 'Hoy';
    if (d === -1) return 'Ayer';
    if (d === 1) return 'Mañana';
    const x = parse(s);
    const y = x.getFullYear() !== today().getFullYear() ? ` ${x.getFullYear()}` : '';
    return `${cap(DIAS[weekday(x)])} ${x.getDate()} de ${MESES[x.getMonth()]}${y}`;
  }
  function shortDate(s) {
    const x = parse(s);
    const y = x.getFullYear() !== today().getFullYear() ? ` ${x.getFullYear()}` : '';
    return `${x.getDate()} ${MESES_C[x.getMonth()]}${y}`;
  }
  function inDays(n) {
    if (n < 0) return `vencido hace ${-n} día${n === -1 ? '' : 's'}`;
    if (n === 0) return 'hoy';
    if (n === 1) return 'mañana';
    return `en ${n} días`;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  return {
    MESES, MESES_C, DIAS, DIAS_C, uid, iso, parse, today, todayISO, addDays, addMonths, weekday,
    startOfWeek, diffDays, cap, periodRange, money, short, dayLabel, shortDate, inDays, esc, $, $$,
  };
})();
