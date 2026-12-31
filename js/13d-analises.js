/* ============ Análises: como estou indo em tudo, por semana, mês, trimestre, ano ou período escolhido ============
   Só lê o que já existe (hábitos, dieta, água, dia/<data> humor e energia, treino, trabalho, estudos, leitura, devocional, tarefas).
   Estado da tela: S.anPer ('semana' | 'mes' | 'tri' | 'ano' | 'pers'), S.anOff (quantos períodos para trás), S.anDe / S.anAte (personalizado). */
const AN_PER = [['semana', 'Semana'], ['mes', 'Mês'], ['tri', 'Trimestre'], ['ano', 'Ano'], ['pers', '<span class="so-largo">Personalizado</span><span class="so-curto">Outro</span>']];

/* período mostrado e o anterior, do mesmo tamanho, para comparar */
function periodoAn(off = S.anOff || 0, comPrev = true) {
  const t = today(), tipo = S.anPer || 'semana', y = +t.slice(0, 4), m = +t.slice(5, 7) - 1;
  const mes = (yy, mm) => { const d = new Date(yy, mm, 1); return isoOf(d); }, fimMes = (yy, mm) => isoOf(new Date(yy, mm + 1, 0));
  let start, end, label;
  if (tipo === 'semana') { start = addDays(segundaDe(t), 7 * off); end = addDays(start, 6); label = `${shortDate(start)} a ${shortDate(end)}`; }
  else if (tipo === 'mes') { const d = new Date(y, m + off, 1); start = isoOf(d); end = fimMes(d.getFullYear(), d.getMonth()); label = `${MESES_L[d.getMonth()]} de ${d.getFullYear()}`; }
  else if (tipo === 'tri') { const q0 = Math.floor(m / 3) + off, yy = y + Math.floor(q0 / 4), q = ((q0 % 4) + 4) % 4; start = mes(yy, q * 3); end = fimMes(yy, q * 3 + 2); label = `${q + 1}º trimestre de ${yy}`; }
  else if (tipo === 'ano') { start = `${y + off}-01-01`; end = `${y + off}-12-31`; label = String(y + off); }
  else { start = S.anDe || addDays(t, -29); end = S.anAte || t; if (end < start) [start, end] = [end, start]; label = `${shortDate(start)} a ${shortDate(end)}`; }
  const n = daysBetween(start, end).length;
  const prev = !comPrev ? null : tipo === 'pers' || tipo === 'semana' ? { start: addDays(start, -n), end: addDays(start, -1) } : (({ start, end }) => ({ start, end }))(periodoAn(off - 1, false));
  return { tipo, start, end, label, key: start + end, prev };
}

const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const um = (v) => (v == null ? '—' : fmt(Math.round(v * 10) / 10));

/* todas as contas de um período */
function analise(P) {
  const ck = 'an' + P.start + P.end; if (STATS.has(ck)) return STATS.get(ck);
  const dias = pastDays(P), dentro = (d) => d && d >= P.start && d <= P.end, s = statsOf(P);
  const D = dias.map((d) => ({ d, ...(store.doc('dia/' + d) || {}) }));
  const humor = D.filter((x) => x.humor).map((x) => x.humor), energia = D.filter((x) => x.energia).map((x) => x.energia);
  const ws = workouts().filter((w) => dentro(w.date)), diasTreino = new Set(ws.map((w) => w.date));
  const trab = trabalhos().filter((x) => dentro(x.date)), est = estudosDe().filter((x) => dentro(x.date));
  const porEmp = {}, porMat = {}; trab.forEach((x) => (porEmp[x.empresa] = (porEmp[x.empresa] || 0) + (x.min || 0))); est.forEach((x) => (porMat[x.materia] = (porMat[x.materia] || 0) + (x.min || 0)));
  const leMin = dias.reduce((a, d) => a + (store.doc('reading/' + d)?.min || 0), 0);
  const ml = dias.map((d) => aguaDia(d)), meta = aguaMeta(), comAgua = ml.filter((x) => x > 0);
  /* hábitos um a um (só os que estavam previstos em pelo menos 3 dias) */
  const habs = habits().map((h) => ({ h, r: habitRate([h], dias) })).filter((x) => x.r && x.r.due >= 3).sort((a, b) => b.r.pct - a.r.pct || b.r.due - a.r.due);
  /* dieta: onde escapou */
  const motivos = {}, refs = Object.fromEntries((dietaCfg().refeicoes || []).map((r) => [r.id, r.nome])), porRef = {};
  let fora = 0, pulei = 0;
  dias.forEach((d) => { const L = store.doc('dietalog/' + d); if (!L?.r) return; for (const [id, st] of Object.entries(L.r)) { if (st !== 'fora' && st !== 'pulei') continue;
    st === 'fora' ? fora++ : pulei++; porRef[refs[id] || 'Refeição'] = (porRef[refs[id] || 'Refeição'] || 0) + 1; const mo = L.motivos?.[id]; if (mo) motivos[mo] = (motivos[mo] || 0) + 1; } });
  const pesos = medidas().filter((x) => x.peso && dentro(x.date)).sort((a, b) => a.date.localeCompare(b.date));
  /* dias com registro em cada área */
  const areaDias = { habitos: 0, dieta: 0, treino: diasTreino.size, leitura: 0, devocional: 0, escrita: 0, estudos: new Set(est.map((x) => x.date)).size, trabalho: new Set(trab.map((x) => x.date)).size };
  const act = game().act; dias.forEach((d) => { const a = act.get(d); if (a) for (const k of ['habitos', 'dieta', 'leitura', 'devocional', 'escrita']) if (a.has(k)) areaDias[k]++; });
  /* energia e humor com e sem treino (padrão, não causa) */
  const comT = D.filter((x) => x.energia && diasTreino.has(x.d)).map((x) => x.energia), semT = D.filter((x) => x.energia && !diasTreino.has(x.d)).map((x) => x.energia);
  const r = { dias: dias.length, s, full: s.full, hab: s.hab, habs, humor: media(humor), energia: media(energia), nHumor: humor.length, D,
    trabMin: trab.reduce((a, x) => a + (x.min || 0), 0), estMin: est.reduce((a, x) => a + (x.min || 0), 0), porEmp, porMat, leMin,
    treinos: ws.length, treinoMin: s.min, aguaMedia: comAgua.length ? media(comAgua) : null, aguaMeta: meta, aguaDias: ml.filter((x) => x >= meta).length, aguaReg: comAgua.length,
    dieta: s.dieta, fora, pulei, motivos: Object.entries(motivos).sort((a, b) => b[1] - a[1]), porRef: Object.entries(porRef).sort((a, b) => b[1] - a[1]),
    peso: pesos.length ? { ini: pesos[0].peso, fim: pesos[pesos.length - 1].peso, n: pesos.length } : null, areaDias,
    energiaTreino: comT.length >= 3 && semT.length >= 3 ? [media(comT), media(semT)] : null,
    tarefas: store.col('tarefas').filter((x) => dentro(x.feito)).length };
  STATS.set(ck, r); return r;
}

/* ▲ ▼ comparado ao período anterior */
const deltaAn = (v, w, suf = '', inverso) => {
  if (v == null || w == null || Math.round(v * 10) === Math.round(w * 10)) return '<small class="muted">igual ao anterior</small>';
  const sobe = v > w, bom = inverso ? !sobe : sobe;
  return `<small class="${bom ? 'up' : 'down'}">${sobe ? '▲' : '▼'} ${fmt(Math.round(Math.abs(v - w) * 10) / 10)}${suf} vs. anterior</small>`;
};

/* frases do "Em resumo": o que foi bem, o que pede atenção, um padrão */
function frasesAn(a, b) {
  const out = [], pct = (x) => Math.round(x * 100) + '%';
  const top = a.habs[0], pior = a.habs.length > 1 ? a.habs[a.habs.length - 1] : null;
  if (top && top.r.pct >= 0.6) out.push(['bom', `<b>Mais firme:</b> ${esc(top.h.name)} (${pct(top.r.pct)} dos dias previstos).`]);
  if (pior && pior.r.pct < 0.6) out.push(['atencao', `<b>Pede atenção:</b> ${esc(pior.h.name)} (${pct(pior.r.pct)}). Tente a versão mínima ou um gatilho fixo.`]);
  if (a.energiaTreino) { const [c, s] = a.energiaTreino; if (Math.abs(c - s) >= 0.3) out.push(['', `<b>Padrão:</b> nos dias com treino sua energia foi ${um(c)}; nos outros, ${um(s)}.`]); }
  if (a.dieta != null && b.dieta != null && Math.abs(a.dieta - b.dieta) >= 0.05) out.push([a.dieta > b.dieta ? 'bom' : 'atencao', `<b>Dieta:</b> ${pct(a.dieta)} de adesão, ${a.dieta > b.dieta ? 'melhor' : 'pior'} que o período anterior (${pct(b.dieta)}).`]);
  if (a.motivos[0] && a.motivos[0][1] >= 2) out.push(['atencao', `<b>Onde mais escapou:</b> "${esc(a.motivos[0][0])}" (${plural(a.motivos[0][1], 'vez', 'vezes')}).`]);
  if (a.aguaReg >= 3 && a.aguaMedia < a.aguaMeta * 0.8) out.push(['atencao', `<b>Água:</b> média de ${litros(Math.round(a.aguaMedia))} por dia, abaixo da meta de ${litros(a.aguaMeta)}.`]);
  const foco = a.trabMin + a.estMin, focoB = b.trabMin + b.estMin; if (foco && focoB && Math.abs(foco - focoB) >= 60) out.push([foco > focoB ? 'bom' : '', `<b>Foco:</b> ${fmtHoras(foco)} em trabalho e estudos (${foco > focoB ? 'mais' : 'menos'} que as ${fmtHoras(focoB)} do anterior).`]);
  return out.slice(0, 4);
}

/* barras simples: [nome, valor, cor, texto] */
const barrasAn = (xs) => { const max = Math.max(1, ...xs.map((x) => x[1]));
  return `<div class="an-barras">${xs.map(([n, v, c, t]) => `<div class="an-b"><span class="an-bn">${n}</span><span class="an-bt"><i style="width:${Math.max(3, (v / max) * 100)}%;background:${c}"></i></span><b>${t}</b></div>`).join('')}</div>`; };

/* mapa do período (no Ano e no Trimestre): quantas áreas por dia */
function mapaPeriodoAn(P) {
  const act = game().act, ini = addDays(P.start, -((dow(P.start) + 6) % 7)), cols = [];
  for (let d = ini; d <= P.end;) { const col = [];
    for (let i = 0; i < 7; i++, d = addDays(d, 1)) { if (d < P.start || d > P.end || d > today()) { col.push('<i class="void"></i>'); continue; }
      const n = act.get(d)?.size || 0; col.push(`<i class="l${Math.min(4, n)}" title="${shortDate(d)}: ${plural(n, 'área', 'áreas')}"></i>`); }
    cols.push(`<div class="hm-col">${col.join('')}</div>`); }
  return `<div class="heatmap an-mapa">${cols.join('')}</div><span class="hm-leg tiny muted">menos <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> mais áreas no dia</span>`;
}

const AN_AREAS = [['habitos', 'Hábitos', 'habitos'], ['dieta', 'Dieta', 'dieta'], ['treino', 'Treino', 'treino'], ['leitura', 'Leitura', 'leitura'], ['devocional', 'Devocional', 'devocional'], ['escrita', 'Escrita', 'escrita'], ['estudos', 'Estudos', 'estudos'], ['trabalho', 'Trabalho', 'metas']];

VIEWS.analises = () => {
  const P = periodoAn(), a = analise(P), b = analise(P.prev), pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
  const futuro = P.start > today(), nDias = a.dias || 1;
  const tabs = `<div class="seg an-per" role="tablist">${AN_PER.map(([k, n]) => `<button role="tab" class="${(S.anPer || 'semana') === k ? 'on' : ''}" data-act="anPer" data-id="${k}" aria-selected="${(S.anPer || 'semana') === k}">${n}</button>`).join('')}</div>`;
  const nav = P.tipo === 'pers' ? `<div class="an-pers grid2"><label>De<input type="date" value="${P.start}" max="${today()}" data-chg="anDe"></label><label>Até<input type="date" value="${P.end}" max="${today()}" data-chg="anAte"></label></div>`
    : `<div class="tp-nav"><button class="icon-btn" data-act="anNav" data-id="-1" aria-label="Período anterior">${ic('chev', 16)}</button><b class="grow">${esc(P.label)}</b>
      ${S.anOff ? `<button class="btn-sm ghost" data-act="anNav" data-id="0">Atual</button>` : ''}<button class="icon-btn prox" data-act="anNav" data-id="1" aria-label="Próximo período" ${S.anOff ? '' : 'disabled'}>${ic('chev', 16)}</button></div>`;
  const kpis = `<div class="tp-kpis an-kpis">
    <div class="tp-k destaque"><span class="bl-l">Constância dos hábitos</span><b>${pct(a.hab?.pct)}</b>${deltaAn(a.hab && a.hab.pct * 100, b.hab && b.hab.pct * 100, ' pts')}</div>
    <div class="tp-k"><span class="bl-l">Dias cumpridos</span><b>${a.full}<small> de ${a.dias}</small></b>${deltaAn(a.full, b.full)}</div>
    <div class="tp-k"><span class="bl-l">Horas de foco</span><b>${fmtHoras(a.trabMin + a.estMin)}</b>${deltaAn((a.trabMin + a.estMin) / 60, (b.trabMin + b.estMin) / 60, 'h')}</div>
    <div class="tp-k"><span class="bl-l">Humor médio</span><b>${um(a.humor)}<small>/5</small></b>${deltaAn(a.humor, b.humor)}</div></div>`;
  const fr = frasesAn(a, b);
  const resumo = `<section class="card"><span class="eyebrow">Em resumo</span>${fr.length ? `<ul class="an-frases">${fr.map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ul>` : `<p class="muted">Ainda há poucos registros neste período para tirar conclusões. Continue marcando e volte aqui.</p>`}</section>`;
  const areas = AN_AREAS.filter(([k]) => k === 'trabalho' || k === 'estudos' || areaOn(k) || k === 'habitos' || k === 'dieta').map(([k, n, c]) => [n, a.areaDias[k], AREAS[c]?.[2] || 'var(--brand)', `${a.areaDias[k]} ${a.areaDias[k] === 1 ? 'dia' : 'dias'}`]).sort((x, y) => y[1] - x[1]);
  const tempo = [['Trabalho', a.trabMin, '#ff5a1f'], ['Estudos', a.estMin, AREAS.estudos[2]], ['Treino', a.treinoMin, AREAS.treino[2]], ['Leitura', a.leMin, AREAS.leitura[2]]].filter((x) => x[1] > 0).map(([n, v, c]) => [n, v, c, fmtHoras(v)]);
  const cArea = `<section class="card"><span class="eyebrow">Onde você mais se dedicou</span>${barrasAn(areas)}
    ${tempo.length ? `<span class="bl-l an-sub">Tempo registrado</span>${barrasAn(tempo)}` : ''}</section>`;
  const linhaH = (x) => `<div class="an-hab"><span class="grow">${esc(x.h.name)}</span><span class="an-bt"><i style="width:${Math.max(3, x.r.pct * 100)}%;background:${x.h.color || 'var(--green)'}"></i></span><b>${Math.round(x.r.pct * 100)}%</b></div>`;
  const cHab = `<section class="card"><span class="eyebrow">Hábitos</span>${a.habs.length ? `<span class="bl-l an-sub">Mais bem feitos</span>${a.habs.slice(0, 3).map(linhaH).join('')}
    ${a.habs.length > 3 ? `<span class="bl-l an-sub">Que mais falham</span>${a.habs.slice(-3).reverse().filter((x) => !a.habs.slice(0, 3).includes(x)).map(linhaH).join('')}` : ''}` : '<p class="muted">Sem hábitos previstos em dias suficientes neste período.</p>'}</section>`;
  const cCorpo = `<section class="card"><span class="eyebrow">Corpo</span><div class="an-nums">
      <div><b>${pct(a.dieta)}</b><span>adesão à dieta</span></div><div><b>${a.aguaMedia ? litros(Math.round(a.aguaMedia)) : '—'}</b><span>água por dia (${a.aguaDias}/${nDias} na meta)</span></div>
      <div><b>${a.treinos}</b><span>${a.treinos === 1 ? 'treino' : 'treinos'} · ${fmtHoras(a.treinoMin)}</span></div>
      <div><b>${a.peso ? fmt(a.peso.fim) + ' kg' : '—'}</b><span>${a.peso && a.peso.n > 1 ? `peso (${a.peso.fim - a.peso.ini > 0 ? '+' : ''}${fmt(Math.round((a.peso.fim - a.peso.ini) * 10) / 10)} kg no período)` : 'peso'}</span></div></div>
    ${a.fora + a.pulei ? `<p class="tiny muted an-esc"><b>Fora do plano:</b> ${a.fora} · <b>pulei:</b> ${a.pulei}${a.porRef[0] ? ` · mais em ${esc(a.porRef[0][0])}` : ''}${a.motivos[0] ? ` · motivo mais comum: "${esc(a.motivos[0][0])}"` : ''}</p>` : ''}</section>`;
  /* humor e energia: por dia (semana e mês) ou por semana (trimestre, ano e períodos longos) */
  const longo = a.dias > 45, pts = (k) => longo ? Object.values(a.D.reduce((g, x) => { if (!x[k]) return g; const w = segundaDe(x.d); (g[w] ||= { d: w, vs: [] }).vs.push(x[k]); return g; }, {})).map((x) => ({ d: x.d, v: Math.round(media(x.vs) * 10) / 10 }))
    : a.D.filter((x) => x[k]).map((x) => ({ d: x.d, v: x[k] }));
  const cHumor = `<section class="card"><div class="row-between"><span class="eyebrow">Humor e energia</span><span class="tiny muted">${longo ? 'média por semana' : 'por dia'}</span></div>
    <div class="an-nums dois"><div><b>${um(a.humor)}</b><span>humor médio</span></div><div><b>${um(a.energia)}</b><span>energia média</span></div></div>
    ${a.nHumor >= 2 ? `<span class="bl-l an-sub">Humor</span>${lineChart(pts('humor'), { cor: AREAS.escrita[2], h: 120 })}<span class="bl-l an-sub">Energia</span>${lineChart(pts('energia'), { cor: '#ff9f0a', h: 120 })}` : '<p class="tiny muted">Marque humor e energia no Início para ver a curva.</p>'}</section>`;
  const emp = Object.entries(a.porEmp).sort((x, y) => y[1] - x[1]).map(([id, v]) => [esc(nomeEmp(id)), v, corEmp(id), fmtHoras(v)]);
  const mat = Object.entries(a.porMat).sort((x, y) => y[1] - x[1]).map(([id, v]) => [esc(store.doc('materias/' + id)?.nome || 'Sem matéria'), v, corMat(id), fmtHoras(v)]);
  const cTempo = emp.length || mat.length ? `<section class="card"><span class="eyebrow">Trabalho e estudos</span>${emp.length ? `<span class="bl-l an-sub">Por frente · ${fmtHoras(a.trabMin)}</span>${barrasAn(emp)}` : ''}${mat.length ? `<span class="bl-l an-sub">Por matéria · ${fmtHoras(a.estMin)}</span>${barrasAn(mat)}` : ''}</section>` : '';
  const cMente = `<section class="card"><span class="eyebrow">Leitura, fé e tarefas</span><div class="an-nums">
    ${areaOn('leitura') ? `<div><b>${fmt(a.s.pages)}</b><span>páginas lidas${a.s.livros ? ` · ${plural(a.s.livros, 'livro', 'livros')}` : ''}</span></div>` : ''}
    ${areaOn('devocional') ? `<div><b>${a.s.devos}</b><span>devocionais · ${plural(a.s.caps, 'capítulo', 'capítulos')}</span></div>` : ''}
    ${areaOn('escrita') ? `<div><b>${a.s.entradas}</b><span>entradas no diário</span></div>` : ''}<div><b>${a.tarefas}</b><span>tarefas concluídas</span></div></div></section>`;
  const cMapa = P.tipo === 'ano' || P.tipo === 'tri' ? `<section class="card an-mapa-c"><span class="eyebrow">${P.tipo === 'ano' ? `Seu ${P.label} dia a dia` : 'O trimestre dia a dia'}</span>${mapaPeriodoAn(P)}</section>` : '';
  return `<header class="top"><div><span class="eyebrow">Como você está indo</span><h1 class="serif">Análises</h1></div></header>
    <div class="tp-barra an-barra">${tabs}${nav}</div>
    ${futuro ? `<section class="card"><p class="muted">Esse período ainda não começou.</p></section>` : `${kpis}${resumo}${cMapa}${mural([[1, cArea], [3, cCorpo], [5, cTempo]], [[2, cHab], [4, cHumor], [6, cMente]])}`}`;
};

Object.assign(ACT, {
  anPer: (k) => { S.anPer = k; S.anOff = 0; render(); },
  anNav: (n) => { n = Number(n); S.anOff = n === 0 ? 0 : Math.min(0, (S.anOff || 0) + n); render(); },
});
CHG.anDe = (el) => { S.anDe = el.value; render(); };
CHG.anAte = (el) => { S.anAte = el.value; render(); };
