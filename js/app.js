/* Núcleo: router por hash, render de vistas, bottom sheet, toasts y componentes compartidos. */
window.Views = window.Views || {};

const App = {
  period: { type: 'mes', offset: 0 },
  txFilter: { tipo: 'todos', cuenta: '', cat: '', q: '' },
  cal: { offset: 0, filter: 'todos', sel: null },
  charts: [],
  lastRoute: null,
  _sheetTimer: null,
  _toastTimer: null,

  init() {
    Store.load();
    this.applyTheme();
    window.addEventListener('hashchange', () => this.render());
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render());
    U.$('#fab').addEventListener('click', () => {
      const v = this.currentView();
      (v.fab || (() => Forms.transaction()))();
    });
    document.addEventListener('click', (e) => this.handleAction(e));
    document.addEventListener('change', (e) => {
      const t = e.target.closest('[data-toggle-sched]');
      if (!t) return;
      const s = Store.find('scheduled', t.dataset.toggleSched);
      if (!s) return;
      s.activo = t.checked;
      Store.save();
      this.toast(s.activo ? `"${s.nombre}" activado` : `"${s.nombre}" pausado`);
      Notif.check(false);
      this.render();
    });
    if (!location.hash) history.replaceState(null, '', '#/inicio');
    this.render();
    Notif.init();
  },

  /* ---------- Router ---------- */
  route() { return (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0]; },
  currentView() { return Views[this.route()] || Views.inicio; },

  render() {
    this.charts.forEach((c) => c.destroy());
    this.charts = [];
    const r = this.route();
    const view = this.currentView();
    const main = U.$('#view');
    const keepScroll = r === this.lastRoute ? main.scrollTop : 0;
    this.lastRoute = r;

    U.$('#view-title').textContent = typeof view.title === 'function' ? view.title() : view.title;
    U.$('#view-sub').textContent = view.sub ? view.sub() : '';
    const back = U.$('#btn-back');
    back.hidden = !view.back;
    if (view.back) back.setAttribute('href', view.back);
    U.$('#fab').hidden = view.fab === null;
    U.$$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.nav === (view.nav || r)));

    if (window.Chart) {
      Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
      Chart.defaults.color = this.cssVar('--text-3');
      Chart.defaults.borderColor = this.cssVar('--border');
    }
    view.render(main);
    main.scrollTop = keepScroll;
  },

  applyTheme() {
    const t = Store.state.settings.tema;
    if (t === 'claro') document.documentElement.dataset.theme = 'light';
    else if (t === 'oscuro') document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
  },
  cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); },

  /* ---------- Acciones delegadas (data-action) ---------- */
  handleAction(e) {
    if (e.target.closest('.switch')) return; // los interruptores se manejan en 'change'
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const id = el.dataset.id;
    const actions = {
      pay: () => {
        const s = Store.find('scheduled', id);
        if (!s) return;
        Store.pay(id);
        this.toast(`${s.tipo === 'ingreso' ? 'Ingreso registrado' : 'Pago registrado'}: ${s.nombre}. Próximo: ${U.shortDate(s.proximaFecha)}`);
        if (U.$('#sheet').classList.contains('open')) this.closeSheet();
        Notif.check(false);
        this.render();
      },
      'edit-sched': () => Forms.scheduled(Store.find('scheduled', id)),
      'new-sched': () => Forms.scheduled(),
      'edit-acc': () => Forms.account(Store.find('accounts', id)),
      'new-acc': () => Forms.account(),
      'acc-movs': () => { this.txFilter = { tipo: 'todos', cuenta: id, cat: '', q: '' }; location.hash = '#/movimientos'; },
      'edit-goal': () => Forms.goal(Store.find('goals', id)),
      'new-goal': () => Forms.goal(),
      aporte: () => Forms.contribution(Store.find('goals', id), 'aporte'),
      retiro: () => Forms.contribution(Store.find('goals', id), 'retiro'),
      alerts: () => this.openAlerts(),
    };
    const fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(); }
  },

  /* ---------- Bottom sheet ---------- */
  openSheet(title, html, onMount) {
    clearTimeout(this._sheetTimer);
    const ov = U.$('#sheet');
    ov.innerHTML = `
      <div class="sheet-backdrop" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${U.esc(title)}">
        <div class="sheet-handle"></div>
        <div class="sheet-head"><h3>${title}</h3>
          <button class="icon-btn" data-close aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div class="sheet-body">${html}</div>
      </div>`;
    ov.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => this.closeSheet()));
    if (onMount) onMount(ov.querySelector('.sheet-body'));
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('open')));
  },
  closeSheet() {
    const ov = U.$('#sheet');
    ov.classList.remove('open');
    clearTimeout(this._sheetTimer);
    this._sheetTimer = setTimeout(() => { ov.innerHTML = ''; }, 300);
  },
  confirm(msg, onYes, yesLabel = 'Eliminar') {
    this.openSheet('Confirmar', `
      <p class="confirm-msg">${msg}</p>
      <div class="btn-row"><button class="btn ghost" data-close>Cancelar</button><button class="btn danger" id="cf-yes">${yesLabel}</button></div>`,
    (body) => {
      body.querySelector('#cf-yes').addEventListener('click', () => { this.closeSheet(); onYes(); });
    });
  },
  toast(msg) {
    const t = U.$('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  },

  /* ---------- Recordatorios (campana) ---------- */
  updateBell(n) {
    const b = U.$('#bell-badge');
    b.hidden = !n;
    b.textContent = n;
  },
  openAlerts() {
    const list = Notif.alerts();
    const perm = Notif.permission();
    const on = Store.state.settings.notificaciones && perm === 'granted';
    const html = `
      ${list.length ? `<div class="card list">${list.map((a) => this.schedRow(a.s)).join('')}</div>`
        : '<div class="empty"><span class="big">🔕</span>No hay cobros próximos dentro de su ventana de aviso.</div>'}
      <p class="hint">${on ? '🔔 Notificaciones del sistema activadas.' : 'Las notificaciones del sistema están desactivadas.'}
        <a href="#/ajustes" data-close-link>Configurar</a></p>
      <a class="btn ghost block" href="#/programados" data-close-link>Ver todos los programados</a>`;
    this.openSheet('Recordatorios', html, (body) => {
      body.querySelectorAll('[data-close-link]').forEach((a) => a.addEventListener('click', () => this.closeSheet()));
    });
  },

  /* ---------- Periodo (semana / mes / año) ---------- */
  periodBar() {
    const r = U.periodRange(this.period.type, this.period.offset);
    return `
      <div class="period">
        <div class="seg">${[['semana', 'Semana'], ['mes', 'Mes'], ['año', 'Año']].map(([v, l]) =>
          `<button data-p="${v}" class="${v === this.period.type ? 'active' : ''}">${l}</button>`).join('')}</div>
        <div class="period-nav">
          <button class="icon-btn" data-pnav="-1" aria-label="Anterior"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
          <span>${r.label}</span>
          <button class="icon-btn" data-pnav="1" aria-label="Siguiente"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
        </div>
      </div>`;
  },
  bindPeriod(el) {
    el.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { this.period = { type: b.dataset.p, offset: 0 }; this.render(); }));
    el.querySelectorAll('[data-pnav]').forEach((b) => b.addEventListener('click', () => { this.period.offset += Number(b.dataset.pnav); this.render(); }));
  },
  /** Subdivide el rango: semana/mes → días, año → meses. */
  buckets(r) {
    const out = [];
    const s = U.parse(r.start), e = U.parse(r.end);
    if (r.type === 'año') {
      for (let m = 0; m < 12; m++) {
        out.push({ label: U.cap(U.MESES_C[m]), start: U.iso(new Date(s.getFullYear(), m, 1)), end: U.iso(new Date(s.getFullYear(), m + 1, 0)) });
      }
    } else {
      for (let d = new Date(s); d <= e; d = U.addDays(d, 1)) {
        const k = U.iso(d);
        out.push({ label: r.type === 'semana' ? U.cap(U.DIAS_C[U.weekday(d)]) : String(d.getDate()), start: k, end: k });
      }
    }
    return out;
  },
  bucketTotals(r) {
    const list = Store.txIn(r.start, r.end);
    const b = this.buckets(r);
    const ing = b.map(() => 0), gas = b.map(() => 0);
    for (const t of list) {
      const i = b.findIndex((x) => t.fecha >= x.start && t.fecha <= x.end);
      if (i < 0) continue;
      if (t.tipo === 'ingreso') ing[i] += t.monto;
      else if (t.tipo === 'gasto') gas[i] += t.monto;
    }
    return { buckets: b, labels: b.map((x) => x.label), ing, gas };
  },

  /* ---------- Gráficos ---------- */
  chart(canvas, cfg) {
    if (!canvas) return null;
    if (!window.Chart) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'No se pudo cargar la librería de gráficos (requiere conexión a internet).';
      canvas.replaceWith(p);
      return null;
    }
    const c = new Chart(canvas, cfg);
    this.charts.push(c);
    return c;
  },
  barConfig(data, { legend = true } = {}) {
    return {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [
          { label: 'Ingresos', data: data.ing, backgroundColor: this.cssVar('--inc'), borderRadius: 4, maxBarThickness: 16 },
          { label: 'Gastos', data: data.gas, backgroundColor: this.cssVar('--exp'), borderRadius: 4, maxBarThickness: 16 },
        ],
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: legend, position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8 } },
          tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${U.money(c.parsed.y)}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 10 } },
          y: { beginAtZero: true, ticks: { callback: (v) => U.short(v), maxTicksLimit: 5 }, grid: { color: this.cssVar('--border') }, border: { display: false } },
        },
      },
    };
  },

  /* ---------- Filas compartidas ---------- */
  txRow(t, { showDate = false } = {}) {
    const acc = Store.find('accounts', t.cuentaId);
    const accName = acc ? acc.nombre : '—';
    let icon, color, title, sub, amt, cls;
    if (t.tipo === 'transferencia') {
      const dest = Store.find('accounts', t.cuentaDestinoId);
      icon = '⇄'; color = '#64748b'; title = t.nota || 'Transferencia';
      sub = `${accName} → ${dest ? dest.nombre : '—'}`; amt = U.money(t.monto); cls = 'neutral';
    } else if (t.tipo === 'meta') {
      icon = '🎯'; color = '#0ea5e9'; title = t.nota || 'Meta de ahorro';
      sub = `${accName} · ${t.monto >= 0 ? 'Aporte a meta' : 'Retiro de meta'}`;
      amt = (t.monto >= 0 ? '−' : '+') + U.money(Math.abs(t.monto)); cls = 'neutral';
    } else {
      const c = Store.find('categories', t.categoriaId) || { icono: '❔', nombre: 'Sin categoría', color: '#94a3b8' };
      icon = c.icono; color = c.color; title = t.nota || c.nombre; sub = `${c.nombre} · ${accName}`;
      amt = (t.tipo === 'ingreso' ? '+' : '−') + U.money(t.monto); cls = t.tipo;
    }
    if (showDate) sub = `${U.shortDate(t.fecha)} · ${sub}`;
    return `
      <div class="tx-row" data-id="${t.id}">
        <button class="tx-del" aria-label="Eliminar">Eliminar</button>
        <div class="tx-content row">
          <span class="ico" style="--c:${color}">${icon}</span>
          <div class="row-main"><b>${U.esc(title)}${t.programadoId ? ' <span class="tag sched">🔁</span>' : ''}</b><small>${U.esc(sub)}</small></div>
          <span class="amt ${cls}">${amt}</span>
        </div>
      </div>`;
  },
  /** Deslizar a la izquierda para eliminar, tocar para editar, mantener pulsado para mostrar eliminar. */
  bindTxRows(root) {
    root.querySelectorAll('.tx-row').forEach((row) => {
      const content = row.querySelector('.tx-content');
      let sx = 0, sy = 0, dx = 0, lock = null, swiped = false;
      content.addEventListener('touchstart', (e) => {
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; lock = null;
        content.style.transition = 'none';
      }, { passive: true });
      content.addEventListener('touchmove', (e) => {
        const x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy;
        if (lock === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) lock = Math.abs(x) > Math.abs(y) ? 'x' : 'y';
        if (lock !== 'x') return;
        const base = row.classList.contains('open') ? -84 : 0;
        dx = Math.min(0, Math.max(-120, base + x));
        content.style.transform = `translateX(${dx}px)`;
      }, { passive: true });
      content.addEventListener('touchend', () => {
        content.style.transition = '';
        content.style.transform = '';
        if (lock === 'x') {
          row.classList.toggle('open', dx < -50);
          swiped = true;
          setTimeout(() => { swiped = false; }, 350);
        }
      });
      content.addEventListener('contextmenu', (e) => { e.preventDefault(); row.classList.add('open'); });
      content.addEventListener('click', () => {
        if (swiped) return;
        if (row.classList.contains('open')) { row.classList.remove('open'); return; }
        Forms.transaction(Store.find('transactions', row.dataset.id));
      });
      row.querySelector('.tx-del').addEventListener('click', () => {
        this.confirm('¿Eliminar este movimiento?', () => {
          Store.remove('transactions', row.dataset.id);
          this.toast('Movimiento eliminado');
          this.render();
        });
      });
    });
  },
  dueTag(s) {
    const d = U.diffDays(s.proximaFecha, U.todayISO());
    const cls = d <= 0 ? 'danger' : d <= (s.diasAviso ?? 2) ? 'warn' : '';
    return `<span class="tag ${cls}">${U.cap(U.inDays(d))}</span>`;
  },
  schedRow(s, { toggle = false } = {}) {
    const c = Store.find('categories', s.categoriaId) || { icono: '🔁', color: '#8e4ec6' };
    const acc = Store.find('accounts', s.cuentaId);
    const freq = Store.FRECUENCIAS[s.frecuencia]?.label || s.frecuencia;
    const right = toggle
      ? `<label class="switch" aria-label="Activo"><input type="checkbox" data-toggle-sched="${s.id}" ${s.activo ? 'checked' : ''}><span></span></label>`
      : `<button class="chip-btn ${s.tipo === 'ingreso' ? 'inc' : ''}" data-action="pay" data-id="${s.id}">${s.tipo === 'ingreso' ? 'Registrar' : 'Pagar'}</button>`;
    return `
      <div class="row" data-action="edit-sched" data-id="${s.id}" style="${s.activo ? '' : 'opacity:.55'}">
        <span class="ico" style="--c:${c.color}">${c.icono}</span>
        <div class="row-main">
          <b>${U.esc(s.nombre)}</b>
          <small><span class="${s.tipo === 'ingreso' ? 'inc' : 'exp'}">${s.tipo === 'ingreso' ? '+' : '−'}${U.money(s.monto)}</span> · ${freq} · ${U.esc(acc ? acc.nombre : '—')}</small>
          <small style="margin-top:4px">${s.activo ? this.dueTag(s) : '<span class="tag">Pausado</span>'} <span class="muted">${U.shortDate(s.proximaFecha)}</span></small>
        </div>
        <div class="row-end">${right}${toggle && s.activo ? `<button class="chip-btn ${s.tipo === 'ingreso' ? 'inc' : ''}" data-action="pay" data-id="${s.id}">${s.tipo === 'ingreso' ? 'Registrar' : 'Pagar'}</button>` : ''}</div>
      </div>`;
  },
  goalProgress(g) {
    const pct = g.objetivo > 0 ? Math.min(100, (g.ahorrado / g.objetivo) * 100) : 0;
    return { pct, falta: Math.max(0, g.objetivo - g.ahorrado) };
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
