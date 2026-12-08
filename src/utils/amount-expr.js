/**
 * Operaciones de suma y resta para los campos de monto.
 * La operación se guarda como texto crudo, sin separadores de miles y con "." como decimal:
 * "20000+15000", "-500000+100000", "12.5+0.25".
 */

const MAX_DIGITS = 12;
const MAX_DECIMALS = 2;
const MAX_LENGTH = 60;

const isOp = (c) => c === '+' || c === '-';
/** Número que se está escribiendo al final de la operación (sin signo). */
const currentNumber = (expr) => expr.match(/[0-9.]*$/)[0];

function pushDigit(expr, d) {
  if (expr.length >= MAX_LENGTH) return expr;
  const cur = currentNumber(expr);
  if (cur.includes('.')) {
    return cur.split('.')[1].length >= MAX_DECIMALS ? expr : expr + d;
  }
  if (cur === '0') return d === '0' ? expr : expr.slice(0, -1) + d; // sin ceros a la izquierda
  if (cur.length >= MAX_DIGITS) return expr;
  return expr + d;
}

/**
 * Devuelve la operación después de pulsar `key`: '0'–'9', '00', '000', ',', '+', '-' o 'borrar'.
 * Una tecla que no se permite en ese momento devuelve la operación igual.
 */
export function pushKey(expr, key, { negativo = false, decimales = false } = {}) {
  if (key === 'borrar') return expr.slice(0, -1);

  if (isOp(key)) {
    if (expr === '') return key === '-' && negativo ? '-' : '';
    if (expr === '-') return expr;
    const base = expr.replace(/\.$/, '');
    if (isOp(base.at(-1))) return base.slice(0, -1) + key; // el segundo operador reemplaza al primero
    return base.length + 1 > MAX_LENGTH ? expr : base + key;
  }

  if (key === ',') {
    if (!decimales || currentNumber(expr).includes('.')) return expr;
    if (expr.length + 2 > MAX_LENGTH) return expr;
    return currentNumber(expr) === '' ? `${expr}0.` : `${expr}.`;
  }

  if (/^\d+$/.test(key)) {
    let out = expr;
    for (const d of key) out = pushDigit(out, d);
    return out;
  }
  return expr;
}

/** Resultado de la operación, o `null` si no hay ningún número. Ignora un operador al final. */
export function evalExpr(expr) {
  const e = String(expr ?? '').replace(/[+\-.]+$/, '');
  if (!/\d/.test(e)) return null;
  const parts = e.match(/^-?[0-9.]+|[+-][0-9.]+/g) || [];
  const total = parts.reduce((t, p) => t + Number(p), 0);
  const r = Math.round(total * 100) / 100;
  return r === 0 ? 0 : r; // evita -0
}

/** Hay más de un número (hay que mostrar el total). */
export const hasOperator = (expr) => /[0-9.][+-]/.test(expr);

const fmtNumber = (raw) => {
  const [int, dec] = raw.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec === undefined ? grouped : `${grouped},${dec}`;
};

/** Texto para mostrar: "20.000 + 15.000", "-500.000 + 100.000", "12,5 + 0,25". */
export function formatExpr(expr) {
  return String(expr ?? '')
    .replace(/([0-9.])([+-])/g, '$1 $2 ')
    .replace(/[0-9]+(?:\.[0-9]*)?/g, fmtNumber);
}

/** Resultado formateado para la línea del total. */
export function formatResult(n) {
  if (n === null) return '';
  const neg = n < 0;
  const s = String(Math.abs(n));
  return (neg ? '-' : '') + fmtNumber(s);
}

/** Operación inicial a partir de un monto guardado (al editar). */
export function fromNumber(n) {
  if (n === '' || n === null || n === undefined) return '';
  const num = Number(n);
  if (!Number.isFinite(num)) return '';
  return String(Math.round(num * 100) / 100);
}
