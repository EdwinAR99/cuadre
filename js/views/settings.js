/* Vistas: Más (menú) y Ajustes (tema, moneda, notificaciones, categorías, datos). */
Views.mas = {
  title: 'Más',
  nav: 'mas',
  render(el) {
    const S = Store.state;
    const activos = S.scheduled.filter((s) => s.activo).length;
    const item = (href, ico, color, title, sub) => `
      <a class="row" href="${href}"><span class="ico" style="--c:${color}">${ico}</span>
        <div class="row-main"><b>${title}</b><small>${sub}</small></div><span class="chev">›</span></a>`;
    el.innerHTML = `
      <div class="card list">
        ${item('#/cuentas', '🏦', '#5b5bd6', 'Cuentas', `${S.accounts.length} cuentas · ${U.money(Store.totalBalance())}`)}
        ${item('#/programados', '🔁', '#8e4ec6', 'Cobros programados', `${activos} activos · suscripciones y pagos fijos`)}
        ${item('#/reportes', '📊', '#0d9488', 'Reportes y gráficos', 'Semana, mes y año')}
        ${item('#/ajustes', '⚙️', '#64748b', 'Ajustes', 'Tema, moneda, notificaciones y categorías')}
      </div>
      <div class="card">
        <h3>Acerca de esta demo</h3>
        <p class="muted" style="font-size:13.5px">Los datos se guardan solo en este navegador (localStorage). Puedes restablecer los datos de ejemplo cuando quieras desde Ajustes.</p>
      </div>`;
  },
};

Views.ajustes = {
  title: 'Ajustes',
  nav: 'mas',
  back: '#/mas',
  fab: null,
  render(el) {
    const S = Store.state;
    const st = S.settings;
    const perm = Notif.permission();
    const permTxt = { granted: 'Permiso concedido', denied: 'Permiso bloqueado en el navegador', default: 'Permiso aún no solicitado', unsupported: 'No soportado en este navegador' }[perm];
    const catChips = (tipo) => S.categories.filter((c) => c.tipo === tipo)
      .map((c) => `<span class="cat-chip">${c.icono} ${U.esc(c.nombre)}<button data-delcat="${c.id}" aria-label="Eliminar ${U.esc(c.nombre)}">✕</button></span>`).join('');

    el.innerHTML = `
      <div class="card">
        <h3>Apariencia</h3>
        <div class="setting-row"><div class="row-main"><b>Tema</b></div>
          <div class="seg" id="tema">${[['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Auto']].map(([v, l]) => `<button data-v="${v}" class="${st.tema === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
        <div class="setting-row"><div class="row-main"><b>Moneda</b></div>
          <select id="moneda">${[['COP', 'Peso colombiano'], ['MXN', 'Peso mexicano'], ['USD', 'Dólar'], ['EUR', 'Euro']].map(([v, l]) => `<option value="${v}" ${st.moneda === v ? 'selected' : ''}>${v} · ${l}</option>`).join('')}</select></div>
      </div>

      <div class="card">
        <h3>Notificaciones</h3>
        <div class="setting-row"><div class="row-main"><b>Recordatorios de cobros</b><small>${permTxt}</small></div>
          <label class="switch"><input type="checkbox" id="notif" ${st.notificaciones && perm === 'granted' ? 'checked' : ''}><span></span></label></div>
        <div class="setting-row"><div class="row-main"><small>En esta demo no hay servidor push: las notificaciones se envían mientras la app está abierta (también en segundo plano en la pestaña).</small></div>
          <button class="btn sm ghost" id="test-notif">Probar</button></div>
      </div>

      <div class="card">
        <h3>Categorías</h3>
        <p class="muted" style="font-size:12.5px;margin-bottom:6px">Gastos</p>
        <div class="cat-chips">${catChips('gasto')}</div>
        <p class="muted" style="font-size:12.5px;margin-bottom:6px">Ingresos</p>
        <div class="cat-chips">${catChips('ingreso')}</div>
        <form class="inline-form" id="f-cat">
          <input name="icono" maxlength="4" placeholder="🙂" value="🏷️" aria-label="Emoji">
          <input name="nombre" maxlength="24" placeholder="Nueva categoría" aria-label="Nombre">
          <select name="tipo" aria-label="Tipo"><option value="gasto">Gasto</option><option value="ingreso">Ingreso</option></select>
          <button class="btn sm primary" type="submit">Agregar</button>
        </form>
      </div>

      <div class="card">
        <h3>Datos</h3>
        <div class="setting-row"><div class="row-main"><b>Exportar</b><small>Descarga tus datos en JSON</small></div><button class="btn sm ghost" id="export">Exportar</button></div>
        <div class="setting-row"><div class="row-main"><b>Restablecer demo</b><small>Vuelve a cargar los datos de ejemplo</small></div><button class="btn sm ghost" id="reset">Restablecer</button></div>
        <div class="setting-row"><div class="row-main"><b>Empezar desde cero</b><small>Borra movimientos, metas y programados</small></div><button class="btn sm danger" id="clear">Borrar</button></div>
      </div>`;

    el.querySelector('#tema').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      st.tema = b.dataset.v;
      Store.save();
      App.applyTheme();
      App.render();
    });
    el.querySelector('#moneda').addEventListener('change', (e) => { st.moneda = e.target.value; Store.save(); App.toast(`Moneda: ${st.moneda}`); App.render(); });

    el.querySelector('#notif').addEventListener('change', async (e) => {
      if (e.target.checked) {
        const p = await Notif.requestPermission();
        if (p === 'granted') {
          st.notificaciones = true;
          Store.save();
          App.toast('🔔 Recordatorios activados');
          Notif.check(false);
        } else {
          st.notificaciones = false;
          Store.save();
          App.toast(p === 'unsupported' ? 'Tu navegador no soporta notificaciones' : 'Permiso denegado. Actívalo en la configuración del navegador.');
        }
      } else {
        st.notificaciones = false;
        Store.save();
        App.toast('Recordatorios desactivados');
      }
      App.render();
    });
    el.querySelector('#test-notif').addEventListener('click', async () => { await Notif.test(); App.render(); });

    el.querySelectorAll('[data-delcat]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delcat;
      const used = S.transactions.some((t) => t.categoriaId === id) || S.scheduled.some((s) => s.categoriaId === id);
      if (used) return App.toast('Esta categoría está en uso y no se puede eliminar');
      Store.remove('categories', id);
      App.toast('Categoría eliminada');
      App.render();
    }));
    el.querySelector('#f-cat').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const nombre = f.nombre.value.trim();
      if (!nombre) return App.toast('Escribe un nombre para la categoría');
      const color = Store.COLORES[Math.floor(Math.random() * Store.COLORES.length)];
      Store.upsert('categories', { nombre, icono: f.icono.value.trim() || '🏷️', tipo: f.tipo.value, color });
      App.toast('Categoría agregada');
      App.render();
    });

    el.querySelector('#export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(Store.state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `gestor-gastos-${U.todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    el.querySelector('#reset').addEventListener('click', () => App.confirm('¿Restablecer los datos de ejemplo? Se perderán tus cambios.', () => {
      Store.reset();
      App.applyTheme();
      App.toast('Datos de ejemplo restablecidos');
      Notif.check(false);
      App.render();
    }, 'Restablecer'));
    el.querySelector('#clear').addEventListener('click', () => App.confirm('¿Borrar todos los movimientos, cuentas, metas y programados?', () => {
      Store.clearAll();
      App.txFilter = { tipo: 'todos', cuenta: '', cat: '', q: '' };
      App.toast('Datos borrados');
      Notif.check(false);
      App.render();
    }, 'Borrar todo'));
  },
};
