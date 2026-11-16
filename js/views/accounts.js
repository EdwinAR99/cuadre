/* Vista: Gestión de cuentas. */
Views.cuentas = {
  title: 'Cuentas',
  nav: 'mas',
  back: '#/mas',
  fab() { Forms.account(); },
  render(el) {
    const S = Store.state;
    const r = U.periodRange('mes', 0);
    const total = Store.totalBalance();
    const rows = S.accounts.map((a) => {
      const t = Store.TIPOS_CUENTA[a.tipo] || Store.TIPOS_CUENTA.banco;
      const b = Store.balance(a.id);
      const mes = Store.txIn(r.start, r.end).filter((x) => x.cuentaId === a.id);
      const tm = Store.totals(null, null, mes);
      return `
        <div class="card" style="padding:0;overflow:hidden">
          <div class="row" data-action="edit-acc" data-id="${a.id}" style="cursor:pointer;border-left:4px solid ${a.color}">
            <span class="ico" style="--c:${a.color}">${t.icono}</span>
            <div class="row-main"><b>${U.esc(a.nombre)}</b><small>${t.label}</small></div>
            <div class="row-end"><span class="amt ${b < 0 ? 'gasto' : ''}">${U.money(b)}</span></div>
          </div>
          <div class="row" style="border-top:1px solid var(--border);padding-top:9px;padding-bottom:9px">
            <div class="row-main"><small>Este mes: <span class="inc">+${U.money(tm.ingresos)}</span> · <span class="exp">−${U.money(tm.gastos)}</span></small></div>
            <button class="chip-btn" data-action="acc-movs" data-id="${a.id}">Ver movimientos</button>
          </div>
        </div>`;
    }).join('');

    el.innerHTML = `
      <section class="hero">
        <span class="hero-lbl">Patrimonio total</span>
        <strong class="hero-amt">${U.money(total)}</strong>
        <small style="opacity:.85;position:relative;z-index:1">${S.accounts.length} cuenta${S.accounts.length === 1 ? '' : 's'} · toca una cuenta para editarla</small>
      </section>
      <div class="section-head"><h2>Tus cuentas</h2><button data-action="new-acc">+ Nueva cuenta</button></div>
      ${rows}
      <p class="hint">Para mover dinero entre cuentas, agrega un movimiento de tipo “Transferencia”.</p>`;
  },
};
