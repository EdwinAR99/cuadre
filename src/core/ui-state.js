/** Estado efímero de la interfaz (no se persiste): periodo, filtros y calendario. */
export const ui = {
  period: { type: 'mes', offset: 0 },
  txFilter: { tipo: 'todos', cuenta: '', cat: '', q: '' },
  cal: { offset: 0, filter: 'todos', sel: null },
};

export function resetTxFilter(overrides = {}) {
  ui.txFilter = { tipo: 'todos', cuenta: '', cat: '', q: '', ...overrides };
}
