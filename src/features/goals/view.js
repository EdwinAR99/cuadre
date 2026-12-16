/** Vista Metas de ahorro. */
import { store } from '../../data/store.js';
import { goalProgress } from '../../data/goals.js';
import { todayISO, diffDays, shortDate } from '../../utils/date.js';
import { money, esc } from '../../utils/format.js';
import { openGoalForm } from './form.js';

function goalMeta(g, p) {
  if (p.falta <= 0) return '<span class="tag ok">🎉 Meta cumplida</span>';
  if (!g.fechaLimite) return `<span>Faltan ${money(p.falta)}</span>`;
  const dias = diffDays(g.fechaLimite, todayISO());
  if (dias < 0) return `<span class="tag danger">Fecha límite vencida</span><span>Faltan ${money(p.falta)}</span>`;
  const meses = Math.max(1, Math.ceil(dias / 30.4));
  return `<span>📅 ${shortDate(g.fechaLimite)} · ${meses} mes${meses > 1 ? 'es' : ''}</span><span>Sugerido: <b>${money(Math.ceil(p.falta / meses))}</b>/mes</span>`;
}

function goalCard(g) {
  const p = goalProgress(g);
  const ult = (g.aportes || []).at(-1);
  const ultTxt = ult
    ? `Último movimiento: ${ult.monto >= 0 ? '+' : '−'}${money(Math.abs(ult.monto))} · ${shortDate(ult.fecha)}`
    : 'Toca para editar';
  return `
    <div class="card goal-card">
      <div class="goal-top" data-action="edit-goal" data-id="${g.id}" style="cursor:pointer">
        <span class="ico" style="--c:${g.color}">${g.icono}</span>
        <div class="row-main"><b>${esc(g.nombre)}</b><small>${ultTxt}</small></div>
        <span class="chev">›</span>
      </div>
      <div class="goal-amts"><b>${money(g.ahorrado)}</b><span class="muted">de ${money(g.objetivo)} · ${Math.round(p.pct)}%</span></div>
      <div class="progress" style="--c:${g.color};height:10px"><i style="width:${p.pct}%"></i></div>
      <div class="goal-meta">${goalMeta(g, p)}</div>
      <div class="goal-actions">
        <button class="btn sm primary" data-action="aporte" data-id="${g.id}">+ Aportar</button>
        <button class="btn sm ghost" data-action="retiro" data-id="${g.id}" ${g.ahorrado > 0 ? '' : 'disabled'}>Retirar</button>
      </div>
    </div>`;
}

export default {
  title: 'Metas de ahorro',
  nav: 'mas',
  back: '#/mas',
  fab: () => openGoalForm(),
  render(el) {
    const { goals } = store.state;
    const ahorrado = goals.reduce((s, g) => s + (g.ahorrado || 0), 0);
    const objetivo = goals.reduce((s, g) => s + (g.objetivo || 0), 0);
    const pct = objetivo ? Math.min(100, (ahorrado / objetivo) * 100) : 0;

    el.innerHTML = `
      <section class="hero">
        <span class="hero-lbl">Total ahorrado en ${goals.length} meta${goals.length === 1 ? '' : 's'}</span>
        <strong class="hero-amt">${money(ahorrado)}</strong>
        <div class="progress" style="--c:#fff;background:rgba(255,255,255,.25);position:relative;z-index:1"><i style="width:${pct}%"></i></div>
        <small style="display:block;margin-top:8px;opacity:.85;position:relative;z-index:1">${Math.round(pct)}% de ${money(objetivo)}</small>
      </section>
      <div class="section-head"><h2>Tus metas</h2><button data-action="new-goal">+ Nueva meta</button></div>
      ${goals.map(goalCard).join('') || '<div class="card empty"><span class="big">🎯</span>Crea tu primera meta de ahorro con el botón +.</div>'}
      <p class="hint">Al aportar puedes descontar el dinero de una cuenta; así tu saldo refleja lo que apartaste.</p>`;
  },
};
