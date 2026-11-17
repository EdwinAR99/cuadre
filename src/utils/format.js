/** Formato de montos y escape de HTML. */
import { store } from '../data/store.js';

export function money(n) {
  const cur = store.state?.settings?.moneda || 'COP';
  const dec = cur === 'COP' ? 0 : 2;
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: cur, minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n || 0);
  } catch {
    return (n || 0).toFixed(dec);
  }
}

/** Monto abreviado para ejes y celdas pequeñas: 1,2M · 45k */
export function short(n) {
  const a = Math.abs(n);
  const s = n < 0 ? '-' : '';
  if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'k';
  return s + Math.round(a);
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Convierte el valor de un input numérico (acepta coma decimal). */
export function toNumber(v) {
  const n = Number.parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
