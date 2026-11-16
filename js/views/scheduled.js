/* Vista: Cobros e ingresos programados (suscripciones, arriendo, salario…). */
Views.programados = {
  title: 'Programados',
  nav: 'mas',
  back: '#/mas',
  fab() { Forms.scheduled(); },
  render(el) {
    const list = [...Store.state.scheduled].sort((a, b) => (a.activo !== b.activo ? (a.activo ? -1 : 1) : a.proximaFecha < b.proximaFecha ? -1 : 1));
    const activos = list.filter((s) => s.activo);
    const gastoMes = activos.filter((s) => s.tipo === 'gasto').reduce((t, s) => t + Store.monthly(s), 0);
    const ingresoMes = activos.filter((s) => s.tipo === 'ingreso').reduce((t, s) => t + Store.monthly(s), 0);
    const subs = activos.filter((s) => s.tipo === 'gasto' && s.categoriaId === 'c-subs');
    const gastos = list.filter((s) => s.tipo === 'gasto');
    const ingresos = list.filter((s) => s.tipo === 'ingreso');

    el.innerHTML = `
      <div class="stats">
        <div class="stat"><span>Cobros fijos / mes</span><b class="exp">${U.money(gastoMes)}</b></div>
        <div class="stat"><span>Ingresos fijos / mes</span><b class="inc">${U.money(ingresoMes)}</b></div>
        <div class="stat"><span>Suscripciones activas</span><b>${subs.length}</b></div>
        <div class="stat"><span>Suscripciones / año</span><b>${U.money(subs.reduce((t, s) => t + Store.monthly(s) * 12, 0))}</b></div>
      </div>
      <div class="section-head"><h2>Cobros y suscripciones</h2><button data-action="new-sched">+ Programar</button></div>
      <div class="card list">${gastos.length ? gastos.map((s) => App.schedRow(s, { toggle: true })).join('') : '<div class="empty">Sin cobros programados.</div>'}</div>
      <div class="section-head"><h2>Ingresos recurrentes</h2></div>
      <div class="card list">${ingresos.length ? ingresos.map((s) => App.schedRow(s, { toggle: true })).join('') : '<div class="empty">Sin ingresos programados.</div>'}</div>
      <p class="hint">“Pagar” registra el movimiento y adelanta la próxima fecha. Con el registro automático activado se registra solo al vencer. Los recordatorios llegan según los días de aviso configurados.</p>`;
  },
};
