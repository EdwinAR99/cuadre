/* Formularios en bottom sheet: movimientos, cuentas, programados, metas y aportes. */
const Forms = (() => {
  const S = () => Store.state;
  const esc = U.esc;
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

  const accOptions = (sel, empty) =>
    (empty ? `<option value="">${empty}</option>` : '') +
    S().accounts.map((a) => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('');
  const catOptions = (tipo, sel) =>
    S().categories.filter((c) => c.tipo === tipo)
      .map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.icono} ${esc(c.nombre)}</option>`).join('');
  const seg = (id, opts, val) =>
    `<div class="seg seg-full" id="${id}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === val ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  function bindSeg(root, id, onChange) {
    const el = root.querySelector('#' + id);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      el.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      onChange(b.dataset.v);
    });
  }
  const swatches = (sel) =>
    `<div class="swatches" id="swatches">${Store.COLORES.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" class="${c === sel ? 'active' : ''}" aria-label="Color ${c}"></button>`).join('')}</div>`;
  function bindSwatches(root, onChange) {
    const el = root.querySelector('#swatches');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-c]');
      if (!b) return;
      el.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      onChange(b.dataset.c);
    });
  }
  const amountField = (val) =>
    `<label class="amount-field"><span>$</span><input name="monto" type="number" inputmode="decimal" min="0" step="any" required placeholder="0" value="${val ?? ''}"></label>`;

  /* ---------- Movimiento ---------- */
  function transaction(tx, defaults = {}) {
    if (tx && tx.tipo === 'meta') { App.toast('Los aportes a metas se gestionan desde Metas'); location.hash = '#/metas'; return; }
    if (!S().accounts.length) { App.toast('Primero crea una cuenta'); account(); return; }
    const t = tx ? { ...tx } : { tipo: 'gasto', monto: '', cuentaId: S().accounts[0].id, categoriaId: '', fecha: U.todayISO(), nota: '', ...defaults };
    let tipo = t.tipo;
    let cat = t.categoriaId;
    const dest = t.cuentaDestinoId || (S().accounts.find((a) => a.id !== t.cuentaId) || S().accounts[0]).id;

    const html = `
      <form class="form" id="f-tx" novalidate>
        ${seg('tx-tipo', [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['transferencia', 'Transferencia']], tipo)}
        ${amountField(t.monto)}
        <label><span class="lbl-acc">Cuenta</span><select name="cuentaId">${accOptions(t.cuentaId)}</select></label>
        <label class="only-transfer">Cuenta destino<select name="cuentaDestinoId">${accOptions(dest)}</select></label>
        <div class="field only-cat">Categoría<div class="cat-grid" id="cat-grid"></div></div>
        <div class="grid2">
          <label>Fecha<input type="date" name="fecha" required value="${t.fecha}"></label>
          <label>Nota<input name="nota" maxlength="60" placeholder="Opcional" value="${esc(t.nota)}"></label>
        </div>
        <button class="btn primary block" type="submit">${tx ? 'Guardar cambios' : 'Agregar movimiento'}</button>
        ${tx ? '<button type="button" class="btn danger-ghost block" id="tx-del">Eliminar movimiento</button>' : ''}
      </form>`;

    App.openSheet(tx ? 'Editar movimiento' : 'Nuevo movimiento', html, (body) => {
      const form = body.querySelector('#f-tx');
      const grid = body.querySelector('#cat-grid');
      const lblAcc = body.querySelector('.lbl-acc');
      function drawCats() {
        const cats = S().categories.filter((c) => c.tipo === tipo);
        if (!cats.some((c) => c.id === cat)) cat = cats[0]?.id || '';
        grid.innerHTML = cats.map((c) =>
          `<button type="button" class="cat ${c.id === cat ? 'active' : ''}" data-id="${c.id}" style="--c:${c.color}"><span>${c.icono}</span><small>${esc(c.nombre)}</small></button>`).join('');
      }
      function refresh() {
        form.classList.toggle('is-transfer', tipo === 'transferencia');
        form.classList.toggle('is-gasto', tipo === 'gasto');
        form.classList.toggle('is-ingreso', tipo === 'ingreso');
        lblAcc.textContent = tipo === 'transferencia' ? 'Cuenta origen' : tipo === 'ingreso' ? 'Cuenta donde recibes' : 'Cuenta de pago';
        if (tipo !== 'transferencia') drawCats();
      }
      grid.addEventListener('click', (e) => {
        const b = e.target.closest('.cat');
        if (!b) return;
        cat = b.dataset.id;
        drawCats();
      });
      bindSeg(body, 'tx-tipo', (v) => { tipo = v; refresh(); });
      refresh();
      if (!tx) setTimeout(() => form.monto.focus(), 320);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const monto = num(fd.get('monto'));
        if (monto <= 0) return App.toast('Ingresa un monto mayor a 0');
        if (!fd.get('fecha')) return App.toast('Elige una fecha');
        const obj = { ...(tx || {}), tipo, monto, cuentaId: fd.get('cuentaId'), fecha: fd.get('fecha'), nota: String(fd.get('nota') || '').trim() };
        if (tipo === 'transferencia') {
          obj.cuentaDestinoId = fd.get('cuentaDestinoId');
          obj.categoriaId = null;
          if (obj.cuentaDestinoId === obj.cuentaId) return App.toast('Elige dos cuentas distintas');
        } else {
          obj.categoriaId = cat;
          delete obj.cuentaDestinoId;
        }
        Store.upsert('transactions', obj);
        App.closeSheet();
        App.toast(tx ? 'Movimiento actualizado' : tipo === 'ingreso' ? 'Ingreso agregado' : tipo === 'gasto' ? 'Gasto agregado' : 'Transferencia registrada');
        App.render();
      });
      body.querySelector('#tx-del')?.addEventListener('click', () => {
        App.confirm('¿Eliminar este movimiento? Esta acción no se puede deshacer.', () => {
          Store.remove('transactions', tx.id);
          App.toast('Movimiento eliminado');
          App.render();
        });
      });
    });
  }

  /* ---------- Cuenta ---------- */
  function account(acc) {
    const a = acc ? { ...acc } : { nombre: '', tipo: 'banco', saldoInicial: '', color: Store.COLORES[S().accounts.length % Store.COLORES.length] };
    let color = a.color;
    const html = `
      <form class="form" id="f-acc" novalidate>
        <label>Nombre<input name="nombre" required maxlength="30" placeholder="Ej. Cuenta corriente" value="${esc(a.nombre)}"></label>
        <label>Tipo<select name="tipo">${Object.entries(Store.TIPOS_CUENTA).map(([k, v]) => `<option value="${k}" ${k === a.tipo ? 'selected' : ''}>${v.icono} ${v.label}</option>`).join('')}</select></label>
        <label>Saldo inicial<input name="saldoInicial" type="number" inputmode="decimal" step="any" placeholder="0" value="${a.saldoInicial}">
          <span class="help">Para tarjetas de crédito usa un valor negativo si tienes deuda.</span></label>
        <div class="field">Color${swatches(color)}</div>
        <button class="btn primary block" type="submit">${acc ? 'Guardar cambios' : 'Crear cuenta'}</button>
        ${acc ? '<button type="button" class="btn danger-ghost block" id="acc-del">Eliminar cuenta</button>' : ''}
      </form>`;
    App.openSheet(acc ? 'Editar cuenta' : 'Nueva cuenta', html, (body) => {
      const form = body.querySelector('#f-acc');
      bindSwatches(body, (c) => { color = c; });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = form.nombre.value.trim();
        if (!nombre) return App.toast('Escribe un nombre');
        Store.upsert('accounts', { ...(acc || {}), nombre, tipo: form.tipo.value, saldoInicial: num(form.saldoInicial.value), color });
        App.closeSheet();
        App.toast(acc ? 'Cuenta actualizada' : 'Cuenta creada');
        App.render();
      });
      body.querySelector('#acc-del')?.addEventListener('click', () => {
        if (S().accounts.length <= 1) return App.toast('Debe existir al menos una cuenta');
        const n = S().transactions.filter((t) => t.cuentaId === acc.id || t.cuentaDestinoId === acc.id).length;
        App.confirm(`¿Eliminar "${esc(acc.nombre)}"? También se eliminarán sus ${n} movimientos y sus cobros programados.`, () => {
          Store.removeAccount(acc.id);
          if (App.txFilter.cuenta === acc.id) App.txFilter.cuenta = '';
          App.toast('Cuenta eliminada');
          App.render();
        });
      });
    });
  }

  /* ---------- Cobro / ingreso programado ---------- */
  function scheduled(sc) {
    if (!S().accounts.length) { App.toast('Primero crea una cuenta'); return; }
    const s = sc ? { ...sc } : {
      nombre: '', tipo: 'gasto', monto: '', cuentaId: S().accounts[0].id, categoriaId: 'c-subs', frecuencia: 'mensual',
      proximaFecha: U.iso(U.addDays(U.today(), 1)), diasAviso: 2, autoRegistrar: false, activo: true,
    };
    let tipo = s.tipo;
    const html = `
      <form class="form ${tipo === 'gasto' ? 'is-gasto' : 'is-ingreso'}" id="f-sc" novalidate>
        ${seg('sc-tipo', [['gasto', 'Cobro / gasto'], ['ingreso', 'Ingreso']], tipo)}
        ${amountField(s.monto)}
        <label>Nombre<input name="nombre" required maxlength="40" placeholder="Ej. Streaming, gimnasio, salario…" value="${esc(s.nombre)}"></label>
        <div class="grid2">
          <label>Cuenta<select name="cuentaId">${accOptions(s.cuentaId)}</select></label>
          <label>Categoría<select name="categoriaId" id="sc-cat">${catOptions(tipo, s.categoriaId)}</select></label>
        </div>
        <div class="grid2">
          <label>Frecuencia<select name="frecuencia">${Object.entries(Store.FRECUENCIAS).map(([k, v]) => `<option value="${k}" ${k === s.frecuencia ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
          <label>Próxima fecha<input type="date" name="proximaFecha" required value="${s.proximaFecha}"></label>
        </div>
        <label>Recordarme<select name="diasAviso">${[0, 1, 2, 3, 5, 7].map((d) => `<option value="${d}" ${d === Number(s.diasAviso) ? 'selected' : ''}>${d === 0 ? 'El mismo día' : d === 1 ? '1 día antes' : d + ' días antes'}</option>`).join('')}</select></label>
        <label class="check">Registrar automáticamente al vencer
          <span class="switch"><input type="checkbox" name="autoRegistrar" ${s.autoRegistrar ? 'checked' : ''}><span></span></span></label>
        <label class="check">Activo
          <span class="switch"><input type="checkbox" name="activo" ${s.activo ? 'checked' : ''}><span></span></span></label>
        <button class="btn primary block" type="submit">${sc ? 'Guardar cambios' : 'Programar'}</button>
        ${sc ? '<button type="button" class="btn danger-ghost block" id="sc-del">Eliminar programado</button>' : ''}
      </form>`;
    App.openSheet(sc ? 'Editar programado' : 'Nuevo cobro programado', html, (body) => {
      const form = body.querySelector('#f-sc');
      bindSeg(body, 'sc-tipo', (v) => {
        tipo = v;
        form.classList.toggle('is-gasto', v === 'gasto');
        form.classList.toggle('is-ingreso', v === 'ingreso');
        body.querySelector('#sc-cat').innerHTML = catOptions(v, v === 'gasto' ? 'c-subs' : 'c-salario');
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const monto = num(form.monto.value);
        const nombre = form.nombre.value.trim();
        if (monto <= 0) return App.toast('Ingresa un monto mayor a 0');
        if (!nombre) return App.toast('Escribe un nombre');
        if (!form.proximaFecha.value) return App.toast('Elige la próxima fecha');
        Store.upsert('scheduled', {
          ...(sc || {}), nombre, tipo, monto, cuentaId: form.cuentaId.value, categoriaId: form.categoriaId.value,
          frecuencia: form.frecuencia.value, proximaFecha: form.proximaFecha.value, diasAviso: Number(form.diasAviso.value),
          autoRegistrar: form.autoRegistrar.checked, activo: form.activo.checked,
        });
        App.closeSheet();
        App.toast(sc ? 'Programado actualizado' : 'Cobro programado creado');
        Notif.check(false);
        App.render();
      });
      body.querySelector('#sc-del')?.addEventListener('click', () => {
        App.confirm(`¿Eliminar "${esc(sc.nombre)}"? Los movimientos ya registrados se conservan.`, () => {
          Store.remove('scheduled', sc.id);
          App.toast('Programado eliminado');
          Notif.check(false);
          App.render();
        });
      });
    });
  }

  /* ---------- Meta ---------- */
  const EMOJIS = ['🏖️', '🛟', '💻', '🚗', '🏠', '🎓', '💍', '✈️', '📱', '🎸', '🐶', '🎁'];
  function goal(gl) {
    const g = gl ? { ...gl } : { nombre: '', icono: '🎯', color: '#0ea5e9', objetivo: '', ahorrado: '', fechaLimite: U.iso(U.addMonths(U.today(), 6)) };
    let icono = g.icono, color = g.color;
    const emojis = EMOJIS.includes(icono) ? EMOJIS : [icono, ...EMOJIS.slice(0, 11)];
    const html = `
      <form class="form" id="f-goal" novalidate>
        <label>Nombre de la meta<input name="nombre" required maxlength="40" placeholder="Ej. Viaje, carro, fondo de emergencia" value="${esc(g.nombre)}"></label>
        <div class="field">Icono<div class="emoji-grid" id="emoji-grid">${emojis.map((e) => `<button type="button" data-e="${e}" class="${e === icono ? 'active' : ''}">${e}</button>`).join('')}</div></div>
        <div class="grid2">
          <label>Monto objetivo<input name="objetivo" type="number" inputmode="decimal" min="0" step="any" required placeholder="0" value="${g.objetivo}"></label>
          ${gl ? '' : `<label>Ya ahorrado<input name="ahorrado" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${g.ahorrado}"></label>`}
          <label>Fecha límite<input type="date" name="fechaLimite" value="${g.fechaLimite || ''}"></label>
        </div>
        <div class="field">Color${swatches(color)}</div>
        <button class="btn primary block" type="submit">${gl ? 'Guardar cambios' : 'Crear meta'}</button>
        ${gl ? '<button type="button" class="btn danger-ghost block" id="goal-del">Eliminar meta</button>' : ''}
      </form>`;
    App.openSheet(gl ? 'Editar meta' : 'Nueva meta de ahorro', html, (body) => {
      const form = body.querySelector('#f-goal');
      const eg = body.querySelector('#emoji-grid');
      eg.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-e]');
        if (!b) return;
        icono = b.dataset.e;
        eg.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      });
      bindSwatches(body, (c) => { color = c; });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = form.nombre.value.trim();
        const objetivo = num(form.objetivo.value);
        if (!nombre) return App.toast('Escribe un nombre');
        if (objetivo <= 0) return App.toast('El objetivo debe ser mayor a 0');
        const obj = { ...(gl || { aportes: [] }), nombre, objetivo, icono, color, fechaLimite: form.fechaLimite.value || null };
        if (!gl) obj.ahorrado = num(form.ahorrado.value);
        Store.upsert('goals', obj);
        App.closeSheet();
        App.toast(gl ? 'Meta actualizada' : 'Meta creada 🎯');
        App.render();
      });
      body.querySelector('#goal-del')?.addEventListener('click', () => {
        App.confirm(`¿Eliminar la meta "${esc(gl.nombre)}"?`, () => {
          Store.remove('goals', gl.id);
          App.toast('Meta eliminada');
          App.render();
        });
      });
    });
  }

  /* ---------- Aporte / retiro de meta ---------- */
  function contribution(g, modo = 'aporte') {
    const defAcc = (S().accounts.find((a) => a.tipo === 'ahorros') || S().accounts[0] || {}).id || '';
    const html = `
      <form class="form" id="f-ap" novalidate>
        ${seg('ap-modo', [['aporte', 'Aportar'], ['retiro', 'Retirar']], modo)}
        <p class="muted center" style="margin:-4px 0 12px;font-size:13px">${g.icono} ${esc(g.nombre)} · ahorrado ${U.money(g.ahorrado)} de ${U.money(g.objetivo)}</p>
        ${amountField('')}
        <label><span id="ap-lbl">Descontar de la cuenta</span><select name="cuentaId">${accOptions(defAcc, 'No mover dinero (solo registrar)')}</select></label>
        <label>Fecha<input type="date" name="fecha" value="${U.todayISO()}"></label>
        <button class="btn primary block" type="submit" id="ap-btn">Guardar</button>
      </form>`;
    App.openSheet('Movimiento de ahorro', html, (body) => {
      const form = body.querySelector('#f-ap');
      const lbl = body.querySelector('#ap-lbl');
      const setModo = (m) => { modo = m; lbl.textContent = m === 'aporte' ? 'Descontar de la cuenta' : 'Devolver a la cuenta'; };
      setModo(modo);
      bindSeg(body, 'ap-modo', setModo);
      setTimeout(() => form.monto.focus(), 320);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const monto = num(form.monto.value);
        if (monto <= 0) return App.toast('Ingresa un monto mayor a 0');
        if (modo === 'retiro' && monto > g.ahorrado) return App.toast('No puedes retirar más de lo ahorrado');
        const antes = g.ahorrado;
        Store.contribute(g.id, monto, form.cuentaId.value, modo === 'retiro', form.fecha.value || U.todayISO());
        const meta = Store.find('goals', g.id);
        App.closeSheet();
        if (modo === 'aporte' && antes < meta.objetivo && meta.ahorrado >= meta.objetivo) App.toast(`🎉 ¡Cumpliste la meta "${meta.nombre}"!`);
        else App.toast(modo === 'aporte' ? `Aporte de ${U.money(monto)} registrado` : `Retiro de ${U.money(monto)} registrado`);
        App.render();
      });
    });
  }

  return { transaction, account, scheduled, goal, contribution, accOptions, catOptions };
})();
