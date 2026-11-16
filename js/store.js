/* Estado de la app, persistencia en localStorage, cálculos y datos de ejemplo. */
const Store = (() => {
  const KEY = 'gestor-gastos-demo-v1';
  const api = { state: null };

  const FRECUENCIAS = {
    semanal: { label: 'Semanal', perMonth: 52 / 12 },
    quincenal: { label: 'Quincenal', perMonth: 26 / 12 },
    mensual: { label: 'Mensual', perMonth: 1 },
    trimestral: { label: 'Trimestral', perMonth: 1 / 3 },
    anual: { label: 'Anual', perMonth: 1 / 12 },
  };
  const TIPOS_CUENTA = {
    banco: { label: 'Cuenta bancaria', icono: '🏦' },
    ahorros: { label: 'Ahorros', icono: '🐷' },
    tarjeta: { label: 'Tarjeta de crédito', icono: '💳' },
    efectivo: { label: 'Efectivo', icono: '💵' },
    digital: { label: 'Billetera digital', icono: '📱' },
  };
  const COLORES = ['#5b5bd6', '#0d9488', '#e11d48', '#d97706', '#0ea5e9', '#16a34a', '#8b5cf6', '#ec4899', '#64748b'];

  const CATEGORIAS = [
    ['c-comida', 'Comida', '🍔', '#f97316', 'gasto'],
    ['c-super', 'Supermercado', '🛒', '#22c55e', 'gasto'],
    ['c-transporte', 'Transporte', '🚌', '#3b82f6', 'gasto'],
    ['c-vivienda', 'Vivienda', '🏠', '#8b5cf6', 'gasto'],
    ['c-servicios', 'Servicios', '💡', '#eab308', 'gasto'],
    ['c-subs', 'Suscripciones', '📺', '#ec4899', 'gasto'],
    ['c-salud', 'Salud', '💊', '#14b8a6', 'gasto'],
    ['c-ocio', 'Ocio', '🎮', '#6366f1', 'gasto'],
    ['c-compras', 'Compras', '🛍️', '#f43f5e', 'gasto'],
    ['c-educacion', 'Educación', '📚', '#0ea5e9', 'gasto'],
    ['c-otros-g', 'Otros gastos', '📦', '#64748b', 'gasto'],
    ['c-salario', 'Salario', '💼', '#16a34a', 'ingreso'],
    ['c-freelance', 'Freelance', '💻', '#0d9488', 'ingreso'],
    ['c-inversion', 'Inversiones', '📈', '#2563eb', 'ingreso'],
    ['c-regalo', 'Regalos', '🎁', '#d946ef', 'ingreso'],
    ['c-otros-i', 'Otros ingresos', '💰', '#65a30d', 'ingreso'],
  ].map(([id, nombre, icono, color, tipo]) => ({ id, nombre, icono, color, tipo }));

  /* ---------- Persistencia ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        api.state = migrate(JSON.parse(raw));
        return;
      }
    } catch (e) { /* almacenamiento no disponible */ }
    api.state = seed();
    save();
  }
  function migrate(s) {
    s.accounts ||= [];
    s.categories ||= CATEGORIAS.map((c) => ({ ...c }));
    s.transactions ||= [];
    s.scheduled ||= [];
    s.goals ||= [];
    s.settings = { moneda: 'COP', tema: 'sistema', notificaciones: false, ...(s.settings || {}) };
    s.notified ||= {};
    return s;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(api.state)); } catch (e) { /* ignorar */ }
  }
  function reset() { api.state = seed(); save(); }
  function clearAll() {
    const st = api.state;
    api.state = migrate({
      accounts: [{ id: U.uid(), nombre: 'Efectivo', tipo: 'efectivo', saldoInicial: 0, color: '#d97706' }],
      categories: st.categories,
      settings: st.settings,
    });
    save();
  }

  /* ---------- CRUD genérico ---------- */
  const find = (coll, id) => api.state[coll].find((x) => x.id === id) || null;
  function upsert(coll, obj) {
    const list = api.state[coll];
    const i = obj.id ? list.findIndex((x) => x.id === obj.id) : -1;
    if (i >= 0) list[i] = { ...list[i], ...obj };
    else list.push({ ...obj, id: obj.id || U.uid() });
    save();
  }
  function remove(coll, id) {
    api.state[coll] = api.state[coll].filter((x) => x.id !== id);
    save();
  }
  function removeAccount(id) {
    const s = api.state;
    s.transactions = s.transactions.filter((t) => t.cuentaId !== id && t.cuentaDestinoId !== id);
    s.scheduled = s.scheduled.filter((x) => x.cuentaId !== id);
    remove('accounts', id);
  }

  /* ---------- Cálculos ---------- */
  function balance(accId, until) {
    const acc = find('accounts', accId);
    let b = acc ? Number(acc.saldoInicial) || 0 : 0;
    for (const t of api.state.transactions) {
      if (until && t.fecha > until) continue;
      if (t.tipo === 'ingreso' && t.cuentaId === accId) b += t.monto;
      else if (t.tipo === 'gasto' && t.cuentaId === accId) b -= t.monto;
      else if (t.tipo === 'meta' && t.cuentaId === accId) b -= t.monto; // aporte (+) descuenta, retiro (-) suma
      else if (t.tipo === 'transferencia') {
        if (t.cuentaId === accId) b -= t.monto;
        if (t.cuentaDestinoId === accId) b += t.monto;
      }
    }
    return b;
  }
  const totalBalance = (until) => api.state.accounts.reduce((s, a) => s + balance(a.id, until), 0);

  function txIn(start, end) {
    return api.state.transactions
      .map((t, i) => [t, i])
      .filter(([t]) => t.fecha >= start && t.fecha <= end)
      .sort((a, b) => (a[0].fecha === b[0].fecha ? b[1] - a[1] : a[0].fecha < b[0].fecha ? 1 : -1))
      .map(([t]) => t);
  }
  function totals(start, end, list) {
    let ingresos = 0, gastos = 0;
    for (const t of list || txIn(start, end)) {
      if (t.tipo === 'ingreso') ingresos += t.monto;
      else if (t.tipo === 'gasto') gastos += t.monto;
    }
    return { ingresos, gastos, neto: ingresos - gastos };
  }

  /* ---------- Cobros programados ---------- */
  function advance(fecha, freq) {
    const d = U.parse(fecha);
    switch (freq) {
      case 'semanal': return U.iso(U.addDays(d, 7));
      case 'quincenal': return U.iso(U.addDays(d, 14));
      case 'trimestral': return U.iso(U.addMonths(d, 3));
      case 'anual': return U.iso(U.addMonths(d, 12));
      default: return U.iso(U.addMonths(d, 1));
    }
  }
  /** Registra el movimiento del cobro programado y avanza su próxima fecha. */
  function pay(id) {
    const s = find('scheduled', id);
    if (!s) return null;
    const hoy = U.todayISO();
    const tx = {
      id: U.uid(), tipo: s.tipo, monto: s.monto, cuentaId: s.cuentaId, categoriaId: s.categoriaId,
      fecha: s.proximaFecha <= hoy ? s.proximaFecha : hoy, nota: s.nombre, programadoId: s.id,
    };
    api.state.transactions.push(tx);
    s.proximaFecha = advance(s.proximaFecha, s.frecuencia);
    save();
    return tx;
  }
  /** Ocurrencias proyectadas de los programados activos entre dos fechas. */
  function occurrences(start, end) {
    const out = [];
    for (const s of api.state.scheduled) {
      if (!s.activo) continue;
      let d = s.proximaFecha, guard = 0;
      while (d <= end && guard++ < 500) {
        if (d >= start) out.push({ s, fecha: d, next: d === s.proximaFecha });
        d = advance(d, s.frecuencia);
      }
    }
    return out.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  }
  const monthly = (s) => s.monto * (FRECUENCIAS[s.frecuencia]?.perMonth ?? 1);

  /* ---------- Metas ---------- */
  function contribute(goalId, monto, cuentaId, retiro, fecha) {
    const g = find('goals', goalId);
    if (!g) return;
    const signed = retiro ? -monto : monto;
    g.ahorrado = Math.max(0, (g.ahorrado || 0) + signed);
    g.aportes ||= [];
    g.aportes.push({ id: U.uid(), fecha, monto: signed, cuentaId: cuentaId || null });
    if (cuentaId) {
      api.state.transactions.push({
        id: U.uid(), tipo: 'meta', monto: signed, cuentaId, categoriaId: null, fecha,
        nota: `${retiro ? 'Retiro de' : 'Aporte a'} ${g.nombre}`, metaId: g.id,
      });
    }
    save();
  }

  /* ---------- Datos de ejemplo ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seed() {
    const rnd = mulberry32(20261115);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const between = (a, b, step = 100) => Math.round((a + rnd() * (b - a)) / step) * step;
    const t = U.today();
    const hoy = U.iso(t);
    const windowStart = U.iso(new Date(t.getFullYear(), t.getMonth() - 2, 1));
    const inN = (n) => U.iso(U.addDays(t, n));
    const nextDom = (day) => {
      let d = new Date(t.getFullYear(), t.getMonth(), day);
      if (U.iso(d) <= hoy) d = new Date(t.getFullYear(), t.getMonth() + 1, day);
      return U.iso(d);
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
    const push = (o) => transactions.push({ id: U.uid(), nota: '', ...o });

    // Pagos pasados de los programados mensuales (últimos 3 meses)
    for (const s of scheduled) {
      if (s.frecuencia !== 'mensual') continue;
      const base = U.parse(s.proximaFecha);
      for (let k = 1; k <= 3; k++) {
        const f = U.iso(U.addMonths(base, -k));
        if (f >= windowStart && f <= hoy) {
          push({ tipo: s.tipo, monto: s.monto, cuentaId: s.cuentaId, categoriaId: s.categoriaId, fecha: f, nota: s.nombre, programadoId: s.id });
        }
      }
    }

    const plantillas = [
      ['c-comida', 'Almuerzo', 18000, 45000], ['c-comida', 'Café', 6000, 15000], ['c-comida', 'Domicilio cena', 35000, 80000],
      ['c-super', 'Mercado semanal', 120000, 280000], ['c-super', 'Tienda del barrio', 15000, 50000],
      ['c-transporte', 'Taxi', 12000, 35000], ['c-transporte', 'Gasolina', 80000, 150000], ['c-transporte', 'Transporte público', 3000, 6000],
      ['c-ocio', 'Cine', 25000, 60000], ['c-ocio', 'Salida con amigos', 60000, 180000],
      ['c-compras', 'Ropa', 80000, 250000], ['c-salud', 'Farmacia', 15000, 70000], ['c-educacion', 'Libro', 40000, 90000],
    ];
    const cuentasPago = ['acc-nomina', 'acc-tarjeta', 'acc-efectivo', 'acc-tarjeta', 'acc-nomina'];

    for (let m = 2; m >= 0; m--) {
      const y = t.getFullYear(), mo = t.getMonth() - m;
      const dim = new Date(y, mo + 1, 0).getDate();
      for (let i = 0; i < 14; i++) {
        const [cat, nota, a, b] = pick(plantillas);
        const f = U.iso(new Date(y, mo, 1 + Math.floor(rnd() * dim)));
        if (f > hoy) continue;
        push({ tipo: 'gasto', monto: between(a, b), cuentaId: pick(cuentasPago), categoriaId: cat, fecha: f, nota });
      }
      const f15 = U.iso(new Date(y, mo, 15));
      if (f15 <= hoy) push({ tipo: 'ingreso', monto: between(600000, 1600000, 10000), cuentaId: 'acc-ahorros', categoriaId: 'c-freelance', fecha: f15, nota: 'Proyecto freelance' });
      const f5 = U.iso(new Date(y, mo, 5));
      if (f5 <= hoy) push({ tipo: 'transferencia', monto: 500000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-ahorros', categoriaId: null, fecha: f5, nota: 'Ahorro mensual' });
      const f8 = U.iso(new Date(y, mo, 8));
      if (f8 <= hoy) push({ tipo: 'transferencia', monto: 300000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-efectivo', categoriaId: null, fecha: f8, nota: 'Retiro en cajero' });
      const f20 = U.iso(new Date(y, mo, 20));
      if (f20 <= hoy) push({ tipo: 'transferencia', monto: 700000, cuentaId: 'acc-nomina', cuentaDestinoId: 'acc-tarjeta', categoriaId: null, fecha: f20, nota: 'Pago tarjeta' });
      if (m === 1) push({ tipo: 'ingreso', monto: 185000, cuentaId: 'acc-ahorros', categoriaId: 'c-inversion', fecha: U.iso(new Date(y, mo, 25)), nota: 'Rendimientos CDT' });
    }

    const goals = [
      { id: 'g-viaje', nombre: 'Viaje a la playa', icono: '🏖️', color: '#0ea5e9', objetivo: 3000000, ahorrado: 1250000, fechaLimite: U.iso(U.addMonths(t, 5)), aportes: [] },
      { id: 'g-emergencia', nombre: 'Fondo de emergencia', icono: '🛟', color: '#16a34a', objetivo: 10000000, ahorrado: 4600000, fechaLimite: U.iso(U.addMonths(t, 12)), aportes: [] },
      { id: 'g-portatil', nombre: 'Portátil nuevo', icono: '💻', color: '#8b5cf6', objetivo: 4200000, ahorrado: 900000, fechaLimite: U.iso(U.addMonths(t, 8)), aportes: [] },
    ];

    return migrate({
      accounts,
      categories: CATEGORIAS.map((c) => ({ ...c })),
      transactions,
      scheduled,
      goals,
      settings: { moneda: 'COP', tema: 'sistema', notificaciones: false },
      notified: {},
    });
  }

  return Object.assign(api, {
    FRECUENCIAS, TIPOS_CUENTA, COLORES,
    load, save, reset, clearAll, find, upsert, remove, removeAccount,
    balance, totalBalance, txIn, totals, advance, pay, occurrences, monthly, contribute,
  });
})();
