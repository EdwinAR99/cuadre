/** Fechas en formato ISO local (YYYY-MM-DD), rangos de periodo y etiquetas en español. */

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DIAS_C = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

const pad = (n) => String(n).padStart(2, '0');

export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const todayISO = () => iso(new Date());
export const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
export function addMonths(d, n) {
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(d.getDate(), last));
  return r;
}
/** Día de la semana con lunes = 0. */
export const weekday = (d) => (d.getDay() + 6) % 7;
export const startOfWeek = (d) => { const r = new Date(d); r.setHours(0, 0, 0, 0); r.setDate(r.getDate() - weekday(r)); return r; };
/** Diferencia en días entre dos fechas ISO (a - b). */
export const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Rango del periodo (semana | mes | año) desplazado `offset` unidades respecto al actual. */
export function periodRange(type, offset = 0, ref = today()) {
  let start, end, label;
  if (type === 'semana') {
    start = addDays(startOfWeek(ref), offset * 7);
    end = addDays(start, 6);
    label = offset === 0 ? 'Esta semana' : `${start.getDate()} ${MESES_C[start.getMonth()]} – ${end.getDate()} ${MESES_C[end.getMonth()]}`;
  } else if (type === 'mes') {
    start = new Date(ref.getFullYear(), ref.getMonth() + offset, 1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    label = `${cap(MESES[start.getMonth()])} ${start.getFullYear()}`;
  } else {
    start = new Date(ref.getFullYear() + offset, 0, 1);
    end = new Date(start.getFullYear(), 11, 31);
    label = String(start.getFullYear());
  }
  return { type, start: iso(start), end: iso(end), label };
}

export function dayLabel(s) {
  const d = diffDays(s, todayISO());
  if (d === 0) return 'Hoy';
  if (d === -1) return 'Ayer';
  if (d === 1) return 'Mañana';
  const x = parse(s);
  const y = x.getFullYear() === today().getFullYear() ? '' : ` ${x.getFullYear()}`;
  return `${cap(DIAS[weekday(x)])} ${x.getDate()} de ${MESES[x.getMonth()]}${y}`;
}

export function shortDate(s) {
  const x = parse(s);
  const y = x.getFullYear() === today().getFullYear() ? '' : ` ${x.getFullYear()}`;
  return `${x.getDate()} ${MESES_C[x.getMonth()]}${y}`;
}

export function inDays(n) {
  if (n < 0) return `vencido hace ${-n} día${n === -1 ? '' : 's'}`;
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  return `en ${n} días`;
}
