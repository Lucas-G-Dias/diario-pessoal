/* ============ Trabalho: cronômetro por frente (empresa, projeto, ministério), tempo dedicado, horas por dia, semana, mês e ano ============
   empresas/<id> { nome, cor } · trabalho/<id> { date, empresa, ini, fim (ms), min, tarefa }
   session/trabalho { empresa, tarefa, start, alvo (min; 0 = livre), pomo (aviso a cada 25 min) }
   O relatório (relatorioTempo) e a escolha do tempo (tempoChips) servem também aos Estudos. */
const CORES_TRAB = ['#ff5a1f', '#0a84ff', '#30b158', '#bf5af2', '#ff9f0a', '#5e5ce6', '#ff375f', '#a2845e'];
/* [valor, rótulo]: 'pomo' avisa a cada 25 min sem parar; número = minutos dedicados, fecha sozinho no fim */
const TEMPOS = [['0', 'Livre'], ['pomo', 'Pomodoro 25/5'], ['30', '30 min'], ['60', '1h'], ['90', '1h30'], ['120', '2h']];
const empresas = () => store.col('empresas').sort((a, b) => porOrdem(a, b) || a.nome.localeCompare(b.nome));
const trabalhos = () => store.col('trabalho').sort((a, b) => (b.ini || 0) - (a.ini || 0));
const sessTrab = () => store.doc('session/trabalho');
const nomeEmp = (id) => store.doc('empresas/' + id)?.nome || 'Sem frente';
const corEmp = (id) => store.doc('empresas/' + id)?.cor || 'var(--faint)';
const fmtHoras = (min) => { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h${m ? ' ' + pad(m) : ''}` : `${m} min`; };
/* escolha do tempo, guardada em config/main (trabTempo ou estTempo) */
const tempoEsc = (k) => String(cfg()[k] ?? '0');
const tempoChips = (k) => `<div class="tempo-chips" role="group" aria-label="Quanto tempo">${TEMPOS.map(([v, t]) => `<button class="${tempoEsc(k) === v ? 'on' : ''}" data-act="tempoEscolher" data-id="${k}|${v}">${t}</button>`).join('')}</div>`;
const tempoDe = (k) => { const v = tempoEsc(k); return v === 'pomo' ? { alvo: 0, pomo: true } : { alvo: Number(v) || 0, pomo: false }; };
const tempoTxt = (s) => (s.alvo ? `${fmtHoras(s.alvo)} dedicados` : s.pomo ? 'Pomodoro 25/5' : 'livre');

/* período com deslocamento: dia, semana (segunda a domingo), mês ou ano */
function periodoTrab(tipo, off = 0) {
  const t = today();
  if (tipo === 'dia') { const d = addDays(t, off); return { ini: d, fim: d, nome: d === t ? 'Hoje' : d === addDays(t, -1) ? 'Ontem' : longDate(d) }; }
  if (tipo === 'semana') { const ini = addDays(segundaDe(t), 7 * off), fim = addDays(ini, 6); return { ini, fim, nome: off ? `${shortDate(ini)} a ${shortDate(fim)}` : 'Esta semana' }; }
  if (tipo === 'mes') { const k = shiftMonth(t.slice(0, 7), off), fim = addDays(shiftMonth(k, 1) + '-01', -1); return { ini: k + '-01', fim, nome: `${MESES_L[Number(k.slice(5)) - 1]} de ${k.slice(0, 4)}` }; }
  const a = Number(t.slice(0, 4)) + off; return { ini: `${a}-01-01`, fim: `${a}-12-31`, nome: String(a) };
}
/* soma os minutos por chave (empresa ou matéria) no período, contando o cronômetro ligado */
function resumoTempo(regs, sess, chave, p) {
  const dentro = (d) => d >= p.ini && d <= p.fim, por = {}, dias = new Set();
  for (const t of regs) if (dentro(t.date)) { por[t[chave] || ''] = (por[t[chave] || ''] || 0) + (t.min || 0); dias.add(t.date); }
  if (sess && dentro(today())) { por[sess[chave] || ''] = (por[sess[chave] || ''] || 0) + (Date.now() - sess.start) / 60000; dias.add(today()); }
  return { por, total: Object.values(por).reduce((a, b) => a + b, 0), dias: dias.size };
}
const resumoTrab = (p) => resumoTempo(trabalhos(), sessTrab(), 'empresa', p);
/* cartão de relatório: abas Dia/Semana/Mês/Ano, total, divisão por frente ou matéria e barras empilhadas */
function relatorioTempo(o) {
  const tipo = S['tt_' + o.esc] || 'semana', off = S['to_' + o.esc] || 0, p = periodoTrab(tipo, off), r = resumoTempo(o.regs, o.sess, o.chave, p);
  const ids = Object.keys(r.por).filter((id) => r.por[id] >= 0.5).sort((a, b) => r.por[b] - r.por[a]);
  return `<section class="card bloco">${tileHead('chart', o.cor, o.titulo)}<div class="tabs-seg trab-tipos" role="tablist">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([k, n]) => `<button role="tab" class="${tipo === k ? 'on' : ''}" data-act="tempoTipo" data-id="${o.esc}|${k}">${n}</button>`).join('')}</div>
    <div class="row-between trab-nav"><button class="icon-btn ano-nav" data-act="tempoNav" data-id="${o.esc}|-1" aria-label="Período anterior">${ic('chev', 16)}</button><b>${p.nome}</b><button class="icon-btn" data-act="tempoNav" data-id="${o.esc}|1" aria-label="Próximo período" ${off >= 0 ? 'disabled' : ''}>${ic('chev', 16)}</button></div>
    <div class="trab-total"><b class="big-n">${fmtHoras(r.total)}</b><span class="tiny muted">no total${r.dias > 1 ? ` · ${r.dias} dias · média de ${fmtHoras(r.total / r.dias)} por dia` : ''}</span></div>
    ${ids.map((id) => `<div class="emp-l"><span class="mat-c" style="--c:${o.corDe(id)}"></span><span class="grow">${esc(o.nomeDe(id))}</span><b>${fmtHoras(r.por[id])}</b><span class="tiny muted">${Math.round((r.por[id] / r.total) * 100)}%</span></div>
      <div class="bar"><i style="width:${(r.por[id] / r.total) * 100}%;background:${o.corDe(id)}"></i></div>`).join('') || '<p class="tiny muted">Nenhum tempo registrado neste período.</p>'}
    ${barrasTempo(o, tipo, p)}</section>`;
}
/* barras empilhadas do período: dias (semana e mês) ou meses (ano); no dia não há barras */
function barrasTempo(o, tipo, p) {
  const baldes = tipo === 'ano' ? Array.from({ length: 12 }, (_, i) => { const k = `${p.ini.slice(0, 4)}-${pad(i + 1)}`; return [MESES[i], resumoTempo(o.regs, o.sess, o.chave, { ini: k + '-01', fim: addDays(shiftMonth(k, 1) + '-01', -1) }), '']; })
    : tipo === 'dia' ? [] : (() => { const out = []; for (let d = p.ini; d <= p.fim; d = addDays(d, 1)) out.push([tipo === 'semana' ? DIAS[dow(d)].slice(0, 3) : String(Number(d.slice(8))), resumoTempo(o.regs, o.sess, o.chave, { ini: d, fim: d }), d]); return out; })();
  if (!baldes.length) return ''; const maxB = Math.max(60, ...baldes.map(([, x]) => x.total));
  return `<div class="trab-barras ${tipo}">${baldes.map(([n, x, d]) => `<div class="tb ${d === today() ? 'hoje' : ''}" title="${n}: ${fmtHoras(x.total)}"><div class="tb-c">${Object.entries(x.por).map(([id, m]) => `<i style="height:${(m / maxB) * 100}%;background:${o.corDe(id)}"></i>`).join('')}</div><small>${n}</small></div>`).join('')}</div>`;
}

/* cronômetro ligado (Início e página): conta para cima ou, com tempo definido, mostra quanto falta */
function trabAoVivo(s) {
  const fim = s.alvo ? s.start + s.alvo * 60000 : 0, es = empresas();
  return `<section class="card bloco feito trab-t">${tileHead('briefcase', corEmp(s.empresa), 'Dedicando agora', tempoTxt(s), 'trabalho')}
    <b class="big-n tick" ${fim ? `data-until="${fim}"` : `data-since="${s.start}"`}>${mmss(fim ? Math.max(0, fim - Date.now()) : Date.now() - s.start)}</b><span class="bl-sub">${esc(nomeEmp(s.empresa))}${fim ? ' · tempo que falta' : ''}</span>
    <input class="trab-tarefa" data-chg="trabTarefa" value="${esc(s.tarefa || '')}" placeholder="Qual tarefa? (opcional)" aria-label="Tarefa" maxlength="80">
    <div class="mini-bts"><button data-act="trabParar">${ic('stop', 13)} Parar</button>${es.length > 1 ? `<button data-act="trabTrocar">Trocar de frente</button>` : ''}</div></section>`;
}
const botoesFrente = (es, hoje) => `<div class="trab-emp">${es.map((e) => { const m = hoje?.por[e.id] || 0; return `<button class="emp-b" style="--c:${e.cor}" data-act="trabComecar" data-id="${e.id}"><span class="emp-play">${ic('play', 13)}</span><span class="grow"><b>${esc(e.nome)}</b>${hoje ? `<span class="tiny muted">${m >= 1 ? fmtHoras(m) + ' hoje' : 'começar'}</span>` : ''}</span></button>`; }).join('')}</div>`;

/* bloco do Início: escolhe o tempo, toca na frente e começa */
function tileTrabalho() {
  const s = sessTrab(), es = empresas(), hoje = resumoTrab({ ini: today(), fim: today() });
  if (s) return trabAoVivo(s);
  return `<section class="card bloco trab-t">${tileHead('briefcase', 'var(--brand)', 'Trabalho e projetos', hoje.total >= 1 ? fmtHoras(hoje.total) + ' hoje' : '', 'trabalho')}
    ${es.length ? tempoChips('trabTempo') + botoesFrente(es, hoje) : `<button class="bl-vazio" data-act="empresaNova">${ic('plus', 14)} Cadastrar uma frente (empresa, projeto…)</button>`}</section>`;
}

/* página Trabalho, no estilo painel: período no topo, três números, registros e divisão por frente */
VIEWS.trabalho = () => {
  const s = sessTrab(), es = empresas(), tipo = S.tt_trab || 'semana', off = S.to_trab || 0, p = periodoTrab(tipo, off);
  const o = { regs: trabalhos(), sess: s, chave: 'empresa', corDe: corEmp }, r = resumoTempo(o.regs, s, 'empresa', p);
  const ids = Object.keys(r.por).filter((id) => r.por[id] >= 0.5).sort((a, b) => r.por[b] - r.por[a]), top = ids[0];
  const lista = trabalhos().filter((t) => t.date >= p.ini && t.date <= p.fim).slice(0, 60), hora = (ms) => new Date(ms).toTimeString().slice(0, 5);
  const periodo = `<div class="tp-barra"><div class="tabs-seg trab-tipos" role="tablist">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([k, n]) => `<button role="tab" class="${tipo === k ? 'on' : ''}" data-act="tempoTipo" data-id="trab|${k}">${n}</button>`).join('')}</div>
    <div class="tp-nav"><button class="icon-btn ano-nav" data-act="tempoNav" data-id="trab|-1" aria-label="Período anterior">${ic('chev', 16)}</button><b>${p.nome}</b><button class="icon-btn" data-act="tempoNav" data-id="trab|1" aria-label="Próximo período" ${off >= 0 ? 'disabled' : ''}>${ic('chev', 16)}</button>${off ? `<button class="btn-sm" data-act="tempoHoje" data-id="trab">Hoje</button>` : ''}</div></div>`;
  const kpis = `<div class="tp-kpis"><div class="card tp-k destaque"><span>${ic('briefcase', 14)} Horas no período</span><b>${fmtHoras(r.total)}</b><small>${plural(lista.length, 'registro', 'registros')}</small></div>
    <div class="card tp-k"><span>${ic('chart', 14)} Média por dia</span><b>${r.dias ? fmtHoras(r.total / r.dias) : '—'}</b><small>${plural(r.dias, 'dia com registro', 'dias com registro')}</small></div>
    <div class="card tp-k"><span>${ic('target', 14)} Onde mais foi</span><b class="tp-nome">${top ? esc(nomeEmp(top)) : '—'}</b><small>${top ? `${fmtHoras(r.por[top])} · ${Math.round((r.por[top] / r.total) * 100)}% do tempo` : 'sem registros'}</small></div></div>`;
  const porFrente = `<section class="card bloco">${tileHead('chart', 'var(--brand)', 'Por frente')}${ids.map((id) => `<div class="emp-l"><span class="mat-c" style="--c:${corEmp(id)}"></span><span class="grow">${esc(nomeEmp(id))}</span><b>${fmtHoras(r.por[id])}</b><span class="tiny muted">${Math.round((r.por[id] / r.total) * 100)}%</span></div>
    <div class="bar"><i style="width:${(r.por[id] / r.total) * 100}%;background:${corEmp(id)}"></i></div>`).join('') || '<p class="tiny muted">Nenhum tempo neste período.</p>'}${barrasTempo(o, tipo, p)}</section>`;
  const registros = `<section class="card bloco"><div class="row-between tp-reg-h"><span class="eyebrow">Registros</span><button class="btn-sm" data-act="trabManual">${ic('plus', 13)} Lançar tempo</button></div>
    ${lista.map((t) => `<div class="tp-reg"><span class="mat-c" style="--c:${corEmp(t.empresa)}"></span><div class="grow"><b>${shortDate(t.date)} · ${t.ini ? hora(t.ini) : ''}${t.fim ? ' → ' + hora(t.fim) : ''}</b>
      <span class="tiny muted">${esc(nomeEmp(t.empresa))} · ${fmtHoras(t.min)}${t.tarefa ? ' · ' + esc(t.tarefa) : ''}</span></div>
      <button class="link" data-act="trabEditar" data-id="${t.id}">Editar</button><button class="icon-btn" data-act="trabApagar" data-id="${t.id}" aria-label="Apagar registro">${ic('x', 15)}</button></div>`).join('') || '<p class="tiny muted">Nenhum registro neste período. Esqueceu de ligar o cronômetro? Use "Lançar tempo".</p>'}
    ${lista.length ? '<p class="tiny muted">Use Editar para corrigir um horário esquecido e × para apagar.</p>' : ''}</section>`;
  const frentes = es.length ? `<section class="card bloco">${tileHead('briefcase', 'var(--brand)', 'Frentes', `${es.length}`)}${es.map((e) => `<div class="emp-l"><span class="mat-c" style="--c:${e.cor}"></span><span class="grow">${esc(e.nome)}</span><button class="icon-btn" data-act="empresaEditar" data-id="${e.id}" aria-label="Editar ${esc(e.nome)}">${ic('edit', 15)}</button></div>`).join('')}</section>` : '';
  return `<header class="top"><div><span class="eyebrow">Quanto tempo você dedica a cada frente</span><h1>Trabalho</h1></div><button class="btn-sm" data-act="empresaNova">${ic('plus', 16)} Frente</button></header>
    ${s ? trabAoVivo(s) : `<section class="card bloco tp-comecar">${tileHead('play', 'var(--brand)', 'Começar agora')}${tempoChips('trabTempo')}${es.length ? botoesFrente(es) : '<p class="tiny muted">Cadastre a primeira frente: uma empresa, um projeto, um ministério.</p>'}</section>`}
    ${periodo}${kpis}${mural([[2, registros]], [[1, porFrente], [3, frentes]])}`;
};
