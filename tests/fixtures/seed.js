/** Fixture de pruebas: datos de ejemplo relativos a la fecha actual (deterministas gracias a un PRNG con semilla). */
import { CATEGORIAS } from '../../src/data/constants.js';
import { iso, parse, today, addDays, addMonths } from '../../src/utils/date.js';
import { uid } from '../../src/utils/dom.js';

function mulberry32(seed) {
  let a = seed;
  return function next() {
    a = (a + 0x6d2b79f5) | 0; // aritmética de 32 bits intencional
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANTILLAS = [
  ['c-comida', 'Almuerzo', 18000, 45000], ['c-comida', 'Café', 6000, 15000], ['c-comida', 'Domicilio cena', 35000, 80000],
  ['c-super', 'Mercado semanal', 120000, 280000], ['c-super', 'Tienda del barrio', 15000, 50000],
  ['c-transporte', 'Taxi', 12000, 35000], ['c-transporte', 'Gasolina', 80000, 150000], ['c-transporte', 'Transporte público', 3000, 6000],
  ['c-ocio', 'Cine', 25000, 60000], ['c-ocio', 'Salida con amigos', 60000, 180000],
  ['c-compras', 'Ropa', 80000, 250000], ['c-salud', 'Farmacia', 15000, 70000], ['c-educacion', 'Libro', 40000, 90000],
];
const CUENTAS_PAGO = ['acc-nomina', 'acc-tarjeta', 'acc-efectivo', 'acc-tarjeta', 'acc-nomina'];

export function createSeed(t = today()) {
  const rnd = mulberry32(20261115);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const between = (a, b, step = 100) => Math.round((a + rnd() * (b - a)) / step) * step;
  const hoy = iso(t);
  const windowStart = iso(new Date(t.getFullYear(), t.getMonth() - 2, 1));
  const inN = (n) => iso(addDays(t, n));
  const nextDom = (day) => {
    let d = new Date(t.getFullYear(), t.getMonth(), day);
    if (iso(d) <= hoy) d = new Date(t.getFullYear(), t.getMonth() + 1, day);
    return iso(d);
  };

  const accounts = [
    { id: 'acc-nomina', nombre: 'Cuenta Nómina', tipo: 'banco', saldoInicial: 1200000, color: '#5b5bd6' },
    { id: 'acc-ahorros', nombre: 'Cuenta Ahorros', tipo: 'ahorros', saldoInicial: 3500000, color: '#0d9488' },
    { id: 'acc-tarjeta', nombre: 'Tarjeta Crédito', tipo: 'tarjeta', saldoInicial: -350000, color: '#e11d48' },
    { id: 'acc-efectivo', nombre: 'Efectivo', tipo: 'efectivo', saldoInicial: 250000, color: '#d97706' },
  ];

  const sched = (o) => ({ diasAviso: 2, autoRegistrar: false, activo: true, frecuencia: 'mensual', ...o });
  const scheduled = [
    sched({ id: 's-salario', nombre: 'Salario', tipo: 'ingreso', monto: 4800000, cuentaId: 'acc-nomina', categoriaId: 'c-salario', proximaFecha: nextDom(1), diasAviso: 1, autoRegistrar: true }),
    sched({ id: 's-arriendo', nombre: 'Arriendo', tipo: 'gasto', monto: 1450000, cuentaId: 'acc-nomina', categoriaId: 'c-vivienda', proximaFecha: nextDom(3), diasAviso: 3 }),
    sched({ id: 's-stream', nombre: 'Plataforma de streaming', tipo: 'gasto', monto: 44900, cuentaId: 'acc-tarjeta', categoriaId: 'c-subs', proximaFecha: inN(1) }),
    sched({ id: 's-musica', nombre: 'Música premium', tipo: 'gasto', monto: 19900, cuentaId: 'acc-tarjeta', categoriaId: 'c-subs', proximaFecha: inN(3), diasAviso: 3 }),
    sched({ id: 's-gym', nombre: 'Gimnasio', tipo: 'gasto', monto: 129000, cuentaId: 'acc-nomina', categoriaId: 'c-salud', proximaFecha: inN(6) }),
    sched({ id: 's-internet', nombre: 'Internet hogar', tipo: 'gasto', monto: 95000, cuentaId: 'acc-nomina', categoriaId: 'c-servicios', proximaFecha: inN(11), diasAviso: 3 }),
    sched({ id: 's-nube', nombre: 'Almacenamiento en la nube', tipo: 'gasto', monto: 9900, cuentaId: 'acc-tarjeta', categoriaId: 'c-subs', proximaFecha: inN(18), diasAviso: 1 }),
    sched({ id: 's-cursos', nombre: 'Plataforma de cursos', tipo: 'gasto', monto: 389000, cuentaId: 'acc-tarjeta', categoriaId: 'c-educacion', frecuencia: 'anual', proximaFecha: inN(40), diasAviso: 7 }),
  ];

  const transactions = [];
  const push = (o) => transactions.push({ id: uid(), nota: '', ...o });

  // Pagos pasados de los programados mensuales (últimos 3 meses)
  for (const s of scheduled.filter((x) => x.frecuencia === 'mensual')) {
    const base = parse(s.proximaFecha);
    for (let k = 1; k <= 3; k++) {
      const f = iso(addMonths(base, -k));
      if (f >= windowStart && f <= hoy) {
        push({ tipo: s.tipo, monto: s.monto, cuentaId: s.cuentaId, categoriaId: s.categoriaId, fecha: f, nota: s.nombre, programadoId: s.id });
      }
    }
  }

  for (let m = 2; m >= 0; m--) {
    const y = t.getFullYear(), mo = t.getMonth() - m;
    const dim = new Date(y, mo + 1, 0).getDate();
    const day = (d) => iso(new Date(y, mo, d));
    for (let i = 0; i < 14; i++) {
      const [cat, nota, a, b] = pick(PLANTILLAS);
      const f = day(1 + Math.floor(rnd() * dim));
      if (f > hoy) continue;
      push({ tipo: 'gasto', monto: between(a, b), cuentaId: pick(CUENTAS_PAGO), categoriaId: cat, fecha: f, nota });
    }
    if (day(15) <= hoy) push({ tipo: 'ingreso', monto: between(600000, 1600000, 10000), cuentaId: 'acc-ahorros', categoriaId: 'c-freelance', fecha: day(15), nota: 'Proyecto freelance' });
    if (day(5) <= hoy) push({ tipo: 'transferencia', monto: 500000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-ahorros', categoriaId: null, fecha: day(5), nota: 'Ahorro mensual' });
    if (day(8) <= hoy) push({ tipo: 'transferencia', monto: 300000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-efectivo', categoriaId: null, fecha: day(8), nota: 'Retiro en cajero' });
    if (day(20) <= hoy) push({ tipo: 'transferencia', monto: 700000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-tarjeta', categoriaId: null, fecha: day(20), nota: 'Pago tarjeta' });
    if (m === 1) push({ tipo: 'ingreso', monto: 185000, cuentaId: 'acc-ahorros', categoriaId: 'c-inversion', fecha: day(25), nota: 'Rendimientos CDT' });
  }

  const goals = [
    { id: 'g-viaje', nombre: 'Viaje a la playa', icono: '🏖️', color: '#0ea5e9', objetivo: 3000000, ahorrado: 1250000, fechaLimite: iso(addMonths(t, 5)), aportes: [] },
    { id: 'g-emergencia', nombre: 'Fondo de emergencia', icono: '🛟', color: '#16a34a', objetivo: 10000000, ahorrado: 4600000, fechaLimite: iso(addMonths(t, 12)), aportes: [] },
    { id: 'g-portatil', nombre: 'Portátil nuevo', icono: '💻', color: '#8b5cf6', objetivo: 4200000, ahorrado: 900000, fechaLimite: iso(addMonths(t, 8)), aportes: [] },
  ];

  return {
    accounts,
    categories: CATEGORIAS.map((c) => ({ ...c })),
    transactions,
    scheduled,
    goals,
    settings: { moneda: 'COP', tema: 'sistema', notificaciones: false },
    notified: {},
  };
}
