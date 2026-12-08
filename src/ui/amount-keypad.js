/**
 * Teclado propio para los campos de monto (`[data-amount]`, ver `amountFieldHTML`).
 * `openSheet` llama a `bindAmountFields` al montar cada hoja; hay un solo teclado por hoja,
 * compartido por todos sus campos de monto.
 */
import { store } from '../data/store.js';
import { pushKey, evalExpr, formatExpr, formatResult, hasOperator } from '../utils/amount-expr.js';

const LONG_PRESS_MS = 500;
const LABELS = { borrar: '⌫', listo: 'Listo', '-': '−' };

let unbind = null;

/** Quita los manejadores del documento de la hoja anterior. */
export function unbindAmountFields() {
  unbind?.();
  unbind = null;
}

function keyRows(decimales) {
  return [
    ['7', '8', '9', 'borrar'],
    ['4', '5', '6', '+'],
    ['1', '2', '3', '-'],
    decimales ? [',', '0', '00', 'listo'] : ['00', '0', '000', 'listo'],
  ];
}

function render(field) {
  const expr = field.dataset.expr || '';
  const result = evalExpr(expr);
  const display = field.querySelector('.amount-display');
  display.textContent = expr ? formatExpr(expr) : '0';
  display.classList.toggle('empty', !expr);
  display.classList.toggle('long', expr.length > 11);
  field.querySelector('.amount-total').textContent = hasOperator(expr) ? `= ${formatResult(result)}` : '';
  field.querySelector('input[type="hidden"]').value = result ?? '';
}

export function bindAmountFields(sheet) {
  unbindAmountFields();
  const fields = [...sheet.querySelectorAll('[data-amount]')];
  if (!fields.length) return;

  const decimales = (store.state.settings?.moneda || 'COP') !== 'COP';
  const body = sheet.querySelector('.sheet-body');
  const pad = document.createElement('div');
  pad.className = 'keypad';
  pad.hidden = true;
  pad.innerHTML = keyRows(decimales).flat().map((k) => {
    const cls = k === 'listo' ? 'listo' : (k === '+' || k === '-' || k === 'borrar') ? 'op' : '';
    const aria = k === 'borrar' ? ' aria-label="Borrar"' : '';
    return `<button type="button" data-k="${k}" class="${cls}"${aria}>${LABELS[k] ?? k}</button>`;
  }).join('');
  sheet.appendChild(pad);

  let active = null;

  const open = (f) => {
    if (active && active !== f) active.classList.remove('active');
    active = f;
    f.classList.add('active');
    pad.hidden = false;
    requestAnimationFrame(() => f.scrollIntoView({ block: 'nearest' }));
  };
  const close = () => {
    active?.classList.remove('active');
    active = null;
    pad.hidden = true;
  };
  const press = (k) => {
    if (!active) return;
    if (k === 'listo') { close(); return; }
    active.dataset.expr = pushKey(active.dataset.expr || '', k, { negativo: active.dataset.negativo === '1', decimales });
    render(active);
  };

  fields.forEach((f) => {
    render(f);
    f.querySelector('.amount-display').addEventListener('click', () => open(f));
  });

  // Teclas del teclado en pantalla; mantener "borrar" borra todo.
  let timer = null, longPressed = false;
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // no quitar el foco ni seleccionar texto
    const b = e.target.closest('button[data-k]');
    if (b?.dataset.k !== 'borrar') return;
    longPressed = false;
    timer = setTimeout(() => {
      longPressed = true;
      if (active) { active.dataset.expr = ''; render(active); }
    }, LONG_PRESS_MS);
  });
  const stopTimer = () => { clearTimeout(timer); timer = null; };
  pad.addEventListener('pointerup', stopTimer);
  pad.addEventListener('pointerleave', stopTimer);
  pad.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    if (b.dataset.k === 'borrar' && longPressed) { longPressed = false; return; }
    press(b.dataset.k);
  });

  // Tocar cualquier otra cosa de la hoja o guardar cierra el teclado. Se cierra en `click` y no en
  // `pointerdown`: si se cerrara al empezar el toque, la hoja cambia de alto, el botón tocado se mueve
  // y el clic se pierde (por ejemplo "Guardar"). Tocar otro campo de texto lo cierra al enfocarlo.
  body.addEventListener('click', (e) => {
    if (active && !active.contains(e.target)) close();
  });
  body.addEventListener('focusin', (e) => {
    // Solo campos de escritura: un botón también recibe foco al presionarlo y cerrar ahí perdería su clic.
    if (active && e.target.matches('input, select, textarea') && !active.contains(e.target)) close();
  });
  sheet.addEventListener('submit', close, true);

  // Teclado físico en el computador.
  const onKey = (e) => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
    let k = null;
    if (/^\d$/.test(e.key) || e.key === '+' || e.key === '-') k = e.key;
    else if (e.key === ',' || e.key === '.') k = ',';
    else if (e.key === 'Backspace') k = 'borrar';
    else if (e.key === 'Enter' || e.key === 'Escape') k = 'listo';
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    press(k);
  };
  document.addEventListener('keydown', onKey, true);
  unbind = () => document.removeEventListener('keydown', onKey, true);

  const auto = fields.find((f) => f.dataset.autoOpen === '1');
  if (auto) open(auto);
}
