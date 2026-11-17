/** Carga un estado de prueba determinista (datos de ejemplo con fecha fija). */
import { store, migrate } from '../src/data/store.js';
import { createSeed } from '../src/data/seed.js';

export const REF = new Date(2026, 10, 15); // 15 nov 2026 (domingo)

export function loadSeed(ref = REF) {
  store.state = migrate(createSeed(ref));
  return store.state;
}

export function loadEmpty(extra = {}) {
  store.state = migrate({
    accounts: [
      { id: 'a1', nombre: 'Banco', tipo: 'banco', saldoInicial: 1000, color: '#000' },
      { id: 'a2', nombre: 'Efectivo', tipo: 'efectivo', saldoInicial: 0, color: '#000' },
    ],
    ...extra,
  });
  return store.state;
}
