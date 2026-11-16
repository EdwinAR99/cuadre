/* Vista: Inicio (resumen general). */
Views.inicio = {
  title: 'Mis finanzas',
  nav: 'inicio',
  sub() {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días 👋' : h < 19 ? 'Buenas tardes 👋' : 'Buenas noches 👋';
  },
  render(el) {
    const S = Store.state;
    const r = U.periodRange(App.period.type, App.period.offset);
    const tot = Store.totals(r.start, r.end);
    const total = Store.totalBalance();

    const accCards = S.accounts.map((a) => {
      const t = Store.TIPOS_CUENTA[a.tipo] || Store.TIPOS_CUENTA.banco;
      const b = Store.balance(a.id);
      return `<button class="acc-card" style="--c:${a.color}" data-action="acc-movs" data-id="${a.id}">
        <span class="acc-ico">${t.icono}</span><small>${U.esc(a.nombre)}</small>
        <b class="${b < 0 ? 'exp' : ''}">${U.money(b)}</b></button>`;
    }).join('');

    const upcoming = S.scheduled.filter((s) => s.activo).sort((a, b) => (a.proximaFecha < b.proximaFecha ? -1 : 1)).slice(0, 4);
    const goals = S.goals.slice(0, 3);
    const recent = Store.txIn('0000-01-01', '9999-12-31').slice(0, 5);

    el.innerHTML = `
      ${App.periodBar()}
      <section class="hero">
        <span class="hero-lbl">Saldo total en ${S.accounts.length} cuenta${S.accounts.length === 1 ? '' : 's'}</span>
        <strong class="hero-amt">${U.money(total)}</strong>
        <div class="hero-row">
          <div><span>↑ Ingresos del periodo</span><b>${U.money(tot.ingresos)}</b></div>
          <div><span>↓ Gastos del periodo</span><b>${U.money(tot.gastos)}</b></div>
        </div>
      </section>

      <div class="section-head"><h2>Cuentas</h2><a href="#/cuentas">Gestionar</a></div>
      <div class="carousel">${accCards}<button class="acc-card add" data-action="new-acc">+ Nueva cuenta</button></div>

      <div class="section-head"><h2>Ingresos vs gastos</h2><a href="#/reportes">Ver reportes</a></div>
      <div class="card"><div class="chart-box" style="height:150px"><canvas id="mini-chart"></canvas></div></div>

      <div class="section-head"><h2>Próximos cobros</h2><a href="#/programados">Ver todos</a></div>
      <div class="card list">${upcoming.length ? upcoming.map((s) => App.schedRow(s)).join('')
        : '<div class="empty">Sin cobros programados. <a href="#/programados">Programar uno</a></div>'}</div>

      <div class="section-head"><h2>Metas de ahorro</h2><a href="#/metas">Ver metas</a></div>
      <div class="card">${goals.length ? goals.map((g) => {
        const p = App.goalProgress(g);
        return `<div class="goal-mini" data-action="aporte" data-id="${g.id}" style="cursor:pointer">
          <span class="ico" style="--c:${g.color}">${g.icono}</span>
          <div class="row-main"><b>${U.esc(g.nombre)}</b><small>${U.money(g.ahorrado)} de ${U.money(g.objetivo)} · ${Math.round(p.pct)}%</small>
          <div class="progress" style="--c:${g.color}"><i style="width:${p.pct}%"></i></div></div></div>`;
      }).join('') : '<div class="empty">Aún no tienes metas. <a href="#/metas">Crear una</a></div>'}</div>

      <div class="section-head"><h2>Últimos movimientos</h2><a href="#/movimientos">Ver todos</a></div>
      <div class="card list" id="recent">${recent.length ? recent.map((t) => App.txRow(t, { showDate: true })).join('')
        : '<div class="empty"><span class="big">🧾</span>Aún no hay movimientos. Toca + para agregar uno.</div>'}</div>`;

    App.bindPeriod(el);
    App.bindTxRows(el.querySelector('#recent'));
    App.chart(el.querySelector('#mini-chart'), App.barConfig(App.bucketTotals(r), { legend: false }));
  },
};
