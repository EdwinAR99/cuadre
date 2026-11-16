/* Vista: Calendario general con filtro de ingresos, gastos y programados. */
Views.calendario = {
  title: 'Calendario',
  nav: 'calendario',
  fab() { Forms.transaction(null, { fecha: App.cal.sel || U.todayISO() }); },
  render(el) {
    const C = App.cal;
    const t = U.today();
    const first = new Date(t.getFullYear(), t.getMonth() + C.offset, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const start = U.iso(first), end = U.iso(last);
    const hoy = U.todayISO();
    if (!C.sel || C.sel < start || C.sel > end) C.sel = C.offset === 0 ? hoy : start;

    const showTx = (tx) => {
      if (C.filter === 'programados') return false;
      if (C.filter === 'ingresos') return tx.tipo === 'ingreso';
      if (C.filter === 'gastos') return tx.tipo === 'gasto';
      return true;
    };
    const showOcc = (o) => {
      if (C.filter === 'ingresos') return o.s.tipo === 'ingreso';
      if (C.filter === 'gastos') return o.s.tipo === 'gasto';
      return true;
    };
    // Solo mostramos ocurrencias programadas a partir de hoy (o vencidas sin pagar)
    const txs = Store.txIn(start, end).filter(showTx);
    const occs = Store.occurrences(start, end).filter(showOcc);

    const byDay = {};
    const slot = (k) => (byDay[k] ||= { inc: 0, exp: 0, sched: 0, tx: [], occ: [] });
    txs.forEach((x) => {
      const d = slot(x.fecha);
      d.tx.push(x);
      if (x.tipo === 'ingreso') d.inc += x.monto;
      else if (x.tipo === 'gasto') d.exp += x.monto;
    });
    occs.forEach((o) => { const d = slot(o.fecha); d.occ.push(o); d.sched += o.s.monto; });

    let cells = '';
    for (let i = 0; i < U.weekday(first); i++) cells += '<span class="cal-day blank"></span>';
    for (let n = 1; n <= last.getDate(); n++) {
      const k = U.iso(new Date(first.getFullYear(), first.getMonth(), n));
      const d = byDay[k];
      const dots = d ? [d.inc && '<i class="dot inc"></i>', d.exp && '<i class="dot exp"></i>', d.occ.length && '<i class="dot sched"></i>'].filter(Boolean).join('') : '';
      let tiny = '';
      if (d && C.filter === 'gastos' && (d.exp || d.sched)) tiny = `<span class="tiny exp">${U.short(d.exp || d.sched)}</span>`;
      if (d && C.filter === 'ingresos' && (d.inc || d.sched)) tiny = `<span class="tiny inc">${U.short(d.inc || d.sched)}</span>`;
      if (d && C.filter === 'programados' && d.sched) tiny = `<span class="tiny" style="color:var(--sched)">${U.short(d.sched)}</span>`;
      const cls = [k === hoy && 'today', k === C.sel && 'sel', k < hoy && 'past'].filter(Boolean).join(' ');
      cells += `<button class="cal-day ${cls}" data-day="${k}"><span class="n">${n}</span><span class="dots">${dots}</span>${tiny}</button>`;
    }

    const mt = Store.totals(null, null, txs);
    const pend = occs.filter((o) => o.fecha >= hoy || o.next);
    const pendIng = pend.filter((o) => o.s.tipo === 'ingreso').reduce((s, o) => s + o.s.monto, 0);
    const pendGas = pend.filter((o) => o.s.tipo === 'gasto').reduce((s, o) => s + o.s.monto, 0);

    const sel = byDay[C.sel] || { tx: [], occ: [], inc: 0, exp: 0 };
    const filters = [['todos', 'Todos', ''], ['ingresos', 'Ingresos', 'inc'], ['gastos', 'Gastos', 'exp'], ['programados', 'Programados', 'sched']];

    el.innerHTML = `
      <div class="chips" id="cal-filter">${filters.map(([v, l, d]) => `<button class="chip ${C.filter === v ? 'active' : ''}" data-f="${v}">${d ? `<i class="dot ${d}"></i>` : ''}${l}</button>`).join('')}</div>
      <div class="card">
        <div class="cal-head">
          <h2>${U.MESES[first.getMonth()]} ${first.getFullYear()}</h2>
          <div class="btns">
            ${C.offset !== 0 ? '<button class="btn sm ghost" data-cal="0">Hoy</button>' : ''}
            <button class="icon-btn" data-cal="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
            <button class="icon-btn" data-cal="1" aria-label="Mes siguiente"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
          </div>
        </div>
        <div class="cal-week">${U.DIAS_C.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal-grid" id="cal-grid">${cells}</div>
        <div class="cal-legend"><span><i class="dot inc"></i>Ingresos</span><span><i class="dot exp"></i>Gastos</span><span><i class="dot sched"></i>Programados</span></div>
      </div>

      <div class="summary">
        <div><span>Ingresos del mes</span><b class="inc">${U.money(mt.ingresos)}</b></div>
        <div><span>Gastos del mes</span><b class="exp">${U.money(mt.gastos)}</b></div>
        <div><span>Programado</span><b style="color:var(--sched)">+${U.short(pendIng)} / −${U.short(pendGas)}</b></div>
      </div>

      <div class="day-head"><span>${U.dayLabel(C.sel)}</span>
        <span>${sel.inc ? `<span class="inc">+${U.money(sel.inc)}</span> ` : ''}${sel.exp ? `<span class="exp">−${U.money(sel.exp)}</span>` : ''}</span></div>
      ${sel.occ.length ? `<div class="card list">${sel.occ.map((o) => o.next ? App.schedRow(o.s)
        : `<div class="row" data-action="edit-sched" data-id="${o.s.id}"><span class="ico" style="--c:var(--sched)">🔁</span>
            <div class="row-main"><b>${U.esc(o.s.nombre)}</b><small>Programado · ${Store.FRECUENCIAS[o.s.frecuencia]?.label || ''}</small></div>
            <span class="amt ${o.s.tipo}">${o.s.tipo === 'ingreso' ? '+' : '−'}${U.money(o.s.monto)}</span></div>`).join('')}</div>` : ''}
      <div class="card list" id="day-tx">${sel.tx.length ? sel.tx.map((x) => App.txRow(x)).join('')
        : sel.occ.length ? '' : '<div class="empty">Sin movimientos este día. Toca + para agregar uno.</div>'}</div>`;

    if (!sel.tx.length && sel.occ.length) el.querySelector('#day-tx').remove();
    else App.bindTxRows(el.querySelector('#day-tx'));

    el.querySelector('#cal-filter').addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (b) { C.filter = b.dataset.f; App.render(); }
    });
    el.querySelectorAll('[data-cal]').forEach((b) => b.addEventListener('click', () => {
      const v = Number(b.dataset.cal);
      C.offset = v === 0 ? 0 : C.offset + v;
      C.sel = null;
      App.render();
    }));
    el.querySelector('#cal-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-day]');
      if (b) { C.sel = b.dataset.day; App.render(); }
    });
  },
};
