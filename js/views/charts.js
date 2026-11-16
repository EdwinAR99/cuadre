/* Vista: Reportes con gráficos por semana / mes / año. */
Views.reportes = {
  title: 'Reportes',
  nav: 'mas',
  back: '#/mas',
  render(el) {
    const S = Store.state;
    const r = U.periodRange(App.period.type, App.period.offset);
    const data = App.bucketTotals(r);
    const list = Store.txIn(r.start, r.end);
    const tot = Store.totals(null, null, list);
    const tasa = tot.ingresos > 0 ? Math.round((tot.neto / tot.ingresos) * 100) : 0;
    const hoy = U.todayISO();
    const diasTranscurridos = Math.max(1, U.diffDays(hoy < r.end ? hoy : r.end, r.start) + 1);

    // Gastos por categoría
    const byCat = {};
    list.filter((t) => t.tipo === 'gasto').forEach((t) => { byCat[t.categoriaId] = (byCat[t.categoriaId] || 0) + t.monto; });
    const cats = Object.entries(byCat)
      .map(([id, v]) => ({ c: Store.find('categories', id) || { nombre: 'Sin categoría', color: '#94a3b8', icono: '❔' }, v }))
      .sort((a, b) => b.v - a.v);

    // Gastos por cuenta
    const byAcc = S.accounts.map((a) => ({ a, v: list.filter((t) => t.tipo === 'gasto' && t.cuentaId === a.id).reduce((s, t) => s + t.monto, 0) }))
      .filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    const maxAcc = Math.max(1, ...byAcc.map((x) => x.v));

    el.innerHTML = `
      ${App.periodBar()}
      <div class="stats">
        <div class="stat"><span>Ingresos</span><b class="inc">${U.money(tot.ingresos)}</b></div>
        <div class="stat"><span>Gastos</span><b class="exp">${U.money(tot.gastos)}</b></div>
        <div class="stat"><span>Ahorro neto</span><b class="${tot.neto < 0 ? 'exp' : ''}">${U.money(tot.neto)}</b></div>
        <div class="stat"><span>Tasa de ahorro · gasto/día</span><b>${tasa}% · ${U.short(tot.gastos / diasTranscurridos)}</b></div>
      </div>

      <div class="card"><h3>Ingresos vs gastos</h3><div class="chart-box" style="height:210px"><canvas id="ch-bar"></canvas></div></div>

      <div class="card"><h3>Gastos por categoría</h3>
        ${cats.length ? `<div class="chart-box" style="height:200px"><canvas id="ch-donut"></canvas></div>
          <div style="margin-top:10px">${cats.map(({ c, v }) => `<div class="legend-row"><span class="sw" style="background:${c.color}"></span>
            <span class="nm">${c.icono} ${U.esc(c.nombre)}</span><span class="pc">${Math.round((v / tot.gastos) * 100)}%</span><span class="vl">${U.money(v)}</span></div>`).join('')}</div>`
          : '<div class="empty">Sin gastos en este periodo.</div>'}
      </div>

      <div class="card"><h3>Evolución del saldo total</h3><div class="chart-box" style="height:180px"><canvas id="ch-line"></canvas></div></div>

      <div class="card"><h3>Gastos por cuenta</h3>
        ${byAcc.length ? byAcc.map(({ a, v }) => `<div class="hbar"><div class="hbar-top"><span>${U.esc(a.nombre)}</span><b>${U.money(v)}</b></div>
          <div class="progress" style="--c:${a.color}"><i style="width:${(v / maxAcc) * 100}%"></i></div></div>`).join('')
          : '<div class="empty">Sin gastos en este periodo.</div>'}
      </div>`;

    App.bindPeriod(el);
    App.chart(el.querySelector('#ch-bar'), App.barConfig(data));

    if (cats.length) {
      App.chart(el.querySelector('#ch-donut'), {
        type: 'doughnut',
        data: { labels: cats.map((x) => x.c.nombre), datasets: [{ data: cats.map((x) => x.v), backgroundColor: cats.map((x) => x.c.color), borderColor: App.cssVar('--surface'), borderWidth: 2 }] },
        options: {
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.label}: ${U.money(c.parsed)}` } } },
        },
      });
    }

    const saldo = data.buckets.map((b) => (b.start > hoy ? null : Store.totalBalance(b.end)));
    const primary = App.cssVar('--primary');
    App.chart(el.querySelector('#ch-line'), {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'Saldo', data: saldo, borderColor: primary, borderWidth: 2.5, tension: .35, pointRadius: 0, pointHoverRadius: 4, fill: true,
          backgroundColor: (ctx) => {
            const { chart } = ctx;
            if (!chart.chartArea) return 'transparent';
            const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
            g.addColorStop(0, primary + '55');
            g.addColorStop(1, primary + '00');
            return g;
          },
        }],
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `Saldo: ${U.money(c.parsed.y)}` } } },
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
          y: { ticks: { callback: (v) => U.short(v), maxTicksLimit: 5 }, grid: { color: App.cssVar('--border') }, border: { display: false } },
        },
      },
    });
  },
};
