/* Vista: Movimientos (lista filtrable agrupada por día). */
Views.movimientos = {
  title: 'Movimientos',
  nav: 'movimientos',
  render(el) {
    const S = Store.state;
    const f = App.txFilter;
    const r = U.periodRange(App.period.type, App.period.offset);
    const tipos = [['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['transferencia', 'Transferencias'], ['meta', 'Ahorros']];

    el.innerHTML = `
      ${App.periodBar()}
      <div class="search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" placeholder="Buscar por nota, categoría o cuenta" value="${U.esc(f.q)}" autocomplete="off">
      </div>
      <div class="chips" id="tipo-chips">${tipos.map(([v, l]) => `<button class="chip ${f.tipo === v ? 'active' : ''}" data-t="${v}">${l}</button>`).join('')}</div>
      <div class="filters">
        <select id="f-cuenta"><option value="">Todas las cuentas</option>${S.accounts.map((a) => `<option value="${a.id}" ${a.id === f.cuenta ? 'selected' : ''}>${U.esc(a.nombre)}</option>`).join('')}</select>
        <select id="f-cat"><option value="">Todas las categorías</option>${S.categories.map((c) => `<option value="${c.id}" ${c.id === f.cat ? 'selected' : ''}>${c.icono} ${U.esc(c.nombre)}</option>`).join('')}</select>
      </div>
      <div class="summary" id="summary"></div>
      <div id="tx-list"></div>
      <p class="hint">Toca un movimiento para editarlo · desliza a la izquierda o mantén pulsado para eliminarlo</p>`;

    const listEl = el.querySelector('#tx-list');
    const sumEl = el.querySelector('#summary');

    const draw = () => {
      const q = f.q.trim().toLowerCase();
      const list = Store.txIn(r.start, r.end).filter((t) => {
        if (f.tipo !== 'todos' && t.tipo !== f.tipo) return false;
        if (f.cuenta && t.cuentaId !== f.cuenta && t.cuentaDestinoId !== f.cuenta) return false;
        if (f.cat && t.categoriaId !== f.cat) return false;
        if (q) {
          const c = Store.find('categories', t.categoriaId);
          const a = Store.find('accounts', t.cuentaId);
          const hay = `${t.nota} ${c ? c.nombre : ''} ${a ? a.nombre : ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const tot = Store.totals(null, null, list);
      sumEl.innerHTML = `
        <div><span>Ingresos</span><b class="inc">${U.money(tot.ingresos)}</b></div>
        <div><span>Gastos</span><b class="exp">${U.money(tot.gastos)}</b></div>
        <div><span>Balance</span><b class="${tot.neto < 0 ? 'exp' : ''}">${U.money(tot.neto)}</b></div>`;

      if (!list.length) {
        listEl.innerHTML = `<div class="card empty"><span class="big">🔍</span>No hay movimientos para estos filtros en ${r.label.toLowerCase()}.</div>`;
        return;
      }
      const groups = {};
      list.forEach((t) => (groups[t.fecha] ||= []).push(t));
      listEl.innerHTML = Object.keys(groups).sort().reverse().map((d) => {
        const dt = Store.totals(null, null, groups[d]);
        return `<div class="day-head"><span>${U.dayLabel(d)}</span><span class="${dt.neto < 0 ? 'exp' : dt.neto > 0 ? 'inc' : ''}">${dt.neto ? (dt.neto > 0 ? '+' : '') + U.money(dt.neto) : ''}</span></div>
          <div class="card list">${groups[d].map((t) => App.txRow(t)).join('')}</div>`;
      }).join('');
      App.bindTxRows(listEl);
    };

    App.bindPeriod(el);
    el.querySelector('#q').addEventListener('input', (e) => { f.q = e.target.value; draw(); });
    el.querySelector('#tipo-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      f.tipo = b.dataset.t;
      el.querySelectorAll('#tipo-chips .chip').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    });
    el.querySelector('#f-cuenta').addEventListener('change', (e) => { f.cuenta = e.target.value; draw(); });
    el.querySelector('#f-cat').addEventListener('change', (e) => { f.cat = e.target.value; draw(); });
    draw();
  },
};
