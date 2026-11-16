/* Vista: Metas de ahorro. */
Views.metas = {
  title: 'Metas de ahorro',
  nav: 'metas',
  fab() { Forms.goal(); },
  render(el) {
    const goals = Store.state.goals;
    const totalAhorrado = goals.reduce((s, g) => s + (g.ahorrado || 0), 0);
    const totalObjetivo = goals.reduce((s, g) => s + (g.objetivo || 0), 0);
    const pctTotal = totalObjetivo ? Math.min(100, (totalAhorrado / totalObjetivo) * 100) : 0;
    const hoy = U.todayISO();

    const cards = goals.map((g) => {
      const p = App.goalProgress(g);
      const done = p.falta <= 0;
      let meta = '';
      if (done) meta = '<span class="tag ok">🎉 Meta cumplida</span>';
      else if (g.fechaLimite) {
        const dias = U.diffDays(g.fechaLimite, hoy);
        if (dias < 0) meta = `<span class="tag danger">Fecha límite vencida</span><span>Faltan ${U.money(p.falta)}</span>`;
        else {
          const meses = Math.max(1, Math.ceil(dias / 30.4));
          meta = `<span>📅 ${U.shortDate(g.fechaLimite)} · ${meses} mes${meses > 1 ? 'es' : ''}</span><span>Sugerido: <b>${U.money(Math.ceil(p.falta / meses))}</b>/mes</span>`;
        }
      } else meta = `<span>Faltan ${U.money(p.falta)}</span>`;
      const ult = (g.aportes || []).slice(-1)[0];
      return `
        <div class="card goal-card">
          <div class="goal-top" data-action="edit-goal" data-id="${g.id}" style="cursor:pointer">
            <span class="ico" style="--c:${g.color}">${g.icono}</span>
            <div class="row-main"><b>${U.esc(g.nombre)}</b><small>${ult ? `Último movimiento: ${ult.monto >= 0 ? '+' : '−'}${U.money(Math.abs(ult.monto))} · ${U.shortDate(ult.fecha)}` : 'Toca para editar'}</small></div>
            <span class="chev">›</span>
          </div>
          <div class="goal-amts"><b>${U.money(g.ahorrado)}</b><span class="muted">de ${U.money(g.objetivo)} · ${Math.round(p.pct)}%</span></div>
          <div class="progress" style="--c:${g.color};height:10px"><i style="width:${p.pct}%"></i></div>
          <div class="goal-meta">${meta}</div>
          <div class="goal-actions">
            <button class="btn sm primary" data-action="aporte" data-id="${g.id}">+ Aportar</button>
            <button class="btn sm ghost" data-action="retiro" data-id="${g.id}" ${g.ahorrado > 0 ? '' : 'disabled'}>Retirar</button>
          </div>
        </div>`;
    }).join('');

    el.innerHTML = `
      <section class="hero">
        <span class="hero-lbl">Total ahorrado en ${goals.length} meta${goals.length === 1 ? '' : 's'}</span>
        <strong class="hero-amt">${U.money(totalAhorrado)}</strong>
        <div class="progress" style="--c:#fff;background:rgba(255,255,255,.25);position:relative;z-index:1"><i style="width:${pctTotal}%"></i></div>
        <small style="display:block;margin-top:8px;opacity:.85;position:relative;z-index:1">${Math.round(pctTotal)}% de ${U.money(totalObjetivo)}</small>
      </section>
      <div class="section-head"><h2>Tus metas</h2><button data-action="new-goal">+ Nueva meta</button></div>
      ${cards || '<div class="card empty"><span class="big">🎯</span>Crea tu primera meta de ahorro con el botón +.</div>'}
      <p class="hint">Al aportar puedes descontar el dinero de una cuenta; así tu saldo refleja lo que apartaste.</p>`;
  },
};
