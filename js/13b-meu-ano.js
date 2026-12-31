/* ============ Meu ano: palavra do ano, áreas de foco em bolhas, metas do ano, revisão a cada 3 meses ============
   planos/<ano> { palavra, porque, areas: [{ id, nome, icon, cor }], metas: [{ id, area, titulo, tipo: 'auto'|'numero'|'etapas',
                  fonte, alvo, atual, unid, etapas: [{ id, t, ok, em }] }], revisoes: { 1..4: { avancei, ajustar, foco } } }
   Metas automáticas puxam dos registros do próprio app no ano (livros, páginas, treinos, devocionais, Bíblia, peso, dieta, hábito). */
const anoPlano = () => { const d = new Date(); return d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear(); }; // de novembro em diante, planeja o ano que vem
const anoVisto = () => S.anoVisto || anoPlano();
const planoDe = (a = anoVisto()) => ({ palavra: '', porque: '', areas: [], metas: [], revisoes: {}, ...(store.doc('planos/' + a) || {}) });
const salvarPlano = (patch, silent, a = anoVisto()) => store.set('planos/' + a, { ...planoDe(a), ...patch }, silent);

const AREAS_ANO = [['fe', 'Fé', 'cross', '#5e5ce6'], ['saude', 'Saúde', 'pulse', '#30b0c7'], ['corpo', 'Corpo e treino', 'gym', '#ff375f'], ['estudos', 'Estudos e leitura', 'book', '#ff9f0a'],
  ['trabalho', 'Trabalho', 'target', '#ff5a1f'], ['financas', 'Finanças', 'chart', '#30b158'], ['familia', 'Família', 'heart', '#ff2d55'], ['viagens', 'Viagens', 'sun', '#bf5af2']];
/* de onde uma meta automática tira o número */
const FONTES = { livros: ['Livros terminados', 'livros'], paginas: ['Páginas lidas', 'páginas'], treinos: ['Treinos feitos', 'treinos'], devocionais: ['Devocionais feitos', 'devocionais'],
  capitulos: ['Capítulos da Bíblia', 'capítulos'], biblia: ['Bíblia em um ano (dias do plano)', 'dias'], peso: ['Chegar a um peso', 'kg'], dieta: ['Dias na dieta (80% ou mais)', 'dias'], habito: ['Dias de um hábito', 'dias'] };
/* sugestões para começar, por área */
const SUG_ANO = { fe: [['Ler a Bíblia toda', 'auto', 'biblia', 312], ['Fazer 250 devocionais', 'auto', 'devocionais', 250]], saude: [['Chegar ao peso ideal', 'auto', 'peso', 78], ['200 dias na dieta', 'auto', 'dieta', 200]],
  corpo: [['Treinar 150 vezes', 'auto', 'treinos', 150]], estudos: [['Ler 12 livros', 'auto', 'livros', 12], ['Ler 5.000 páginas', 'auto', 'paginas', 5000]],
  trabalho: [['Projeto principal do ano', 'etapas']], financas: [['Guardar dinheiro', 'numero', '', 10000, 'R$']], familia: [['Momentos em família', 'etapas']], viagens: [['Viagem do ano', 'etapas']] };

const noAno = (d, a) => !!d && d.slice(0, 4) === String(a);
function valorAuto(m, a) {
  const ck = `ano|${a}|${m.fonte}|${m.alvo}`; if (STATS.has(ck)) return STATS.get(ck);
  const docs = Object.entries(store.docs).filter(([, x]) => !x.deleted), fim = a === Number(today().slice(0, 4)) ? today() : `${a}-12-31`;
  let v = 0;
  if (m.fonte === 'livros') v = books().filter((b) => b.status === 'lido' && noAno(b.finished, a)).length;
  else if (m.fonte === 'paginas') v = docs.filter(([p]) => p.startsWith('reading/') && noAno(p.slice(8), a)).reduce((s, [, x]) => s + (x.data.pages || 0), 0);
  else if (m.fonte === 'treinos') v = workouts().filter((w) => noAno(w.date, a)).length;
  else if (m.fonte === 'devocionais') v = devos().filter((d) => noAno(d.date, a)).length;
  else if (m.fonte === 'capitulos') v = Object.values(bibleRead()).filter((d) => noAno(d, a)).length;
  else if (m.fonte === 'biblia') v = anoCfg() ? anoFeitos() : 0;
  else if (m.fonte === 'dieta') { for (let d = `${a}-01-01`; d <= fim; d = addDays(d, 1)) if ((adesaoDia(d)?.pct || 0) >= 0.8) v++; }
  else if (m.fonte?.startsWith('habito:')) { const id = m.fonte.slice(7), h = store.doc('habits/' + id); if (h) v = docs.filter(([p, x]) => p.startsWith('habitlog/') && noAno(p.slice(9), a) && hDone({ id, ...h }, x.data.ids || {})).length; }
  STATS.set(ck, v); return v;
}
/* progresso de uma meta: { v, alvo, pct, txt } */
function progressoMeta(m, a = anoVisto()) {
  if (m.tipo === 'etapas') { const n = (m.etapas || []).length, f = (m.etapas || []).filter((e) => e.ok).length; return { v: f, alvo: n, pct: n ? f / n : 0, txt: n ? `${f} de ${n} etapas` : 'Sem etapas ainda' }; }
  if (m.tipo === 'numero') { const v = Number(m.atual) || 0, alvo = Number(m.alvo) || 1, u = m.unid || ''; return { v, alvo, pct: clamp(v / alvo, 0, 1), txt: `${u === 'R$' ? 'R$ ' : ''}${fmt(v)} de ${u === 'R$' ? 'R$ ' : ''}${fmt(alvo)}${u && u !== 'R$' ? ' ' + esc(u) : ''}` }; }
  if (m.fonte === 'peso') {
    const s = serie('peso'), atual = s[0]?.v, ini = (s.filter((p) => p.d < `${a}-01-01`)[0] || s[s.length - 1])?.v, alvo = Number(m.alvo);
    if (atual == null) return { v: 0, alvo, pct: 0, txt: `Meta ${fmt(alvo)} kg · registre o peso em Corpo` };
    const pct = ini === alvo ? 1 : clamp((ini - atual) / (ini - alvo), 0, 1); return { v: atual, alvo, pct, txt: `${fmt(atual)} kg agora · meta ${fmt(alvo)} kg` };
  }
  const v = valorAuto(m, a), alvo = Number(m.alvo) || 1; return { v, alvo, pct: clamp(v / alvo, 0, 1), txt: `${fmt(v)} de ${fmt(alvo)} ${FONTES[m.fonte]?.[1] || ''}` };
}
const pctArea = (P, id) => { const ms = P.metas.filter((m) => m.area === id); return ms.length ? ms.reduce((s, m) => s + progressoMeta(m).pct, 0) / ms.length : 0; };
function planoAnoResumo() { const P = planoDe(anoPlano()); return P.palavra ? `"${P.palavra}" · ${plural(P.metas.length, 'meta', 'metas')}` : P.metas.length ? plural(P.metas.length, 'meta', 'metas') : 'Palavra do ano, áreas e metas'; }

/* mapa em bolhas: o ano no centro, as áreas em volta */
function mapaFoco(P, a) {
  const n = P.areas.length, R = 37, pos = P.areas.map((ar, i) => { const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [50 + R * Math.cos(ang), 50 + R * Math.sin(ang)]; });
  return `<div class="mapa" role="group" aria-label="Áreas de foco de ${a}"><svg viewBox="0 0 100 100" aria-hidden="true">${pos.map(([x, y]) => `<line x1="50" y1="50" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`).join('')}</svg>
    <div class="m-centro"><small>Meu ${a}</small><b>${esc(P.palavra || 'Foco')}</b></div>
    ${P.areas.map((ar, i) => { const pc = pctArea(P, ar.id); return `<a class="m-bolha" href="#area-${ar.id}" style="left:${pos[i][0].toFixed(1)}%;top:${pos[i][1].toFixed(1)}%;--c:${ar.cor}" data-act="anoIrArea" data-id="${ar.id}">
      ${ic(ar.icon, 16)}<b>${esc(ar.nome)}</b><small>${P.metas.some((m) => m.area === ar.id) ? Math.round(pc * 100) + '%' : 'sem metas'}</small></a>`; }).join('')}</div>`;
}

/* passo a passo do planejamento: cada etapa se marca sozinha quando é feita */
function passosPlano(P, a) {
  const r = P.retro || {}, ms = P.metas, fortes = ms.filter((m) => m.porque && m.seEntao).length;
  const passos = [['Olhar para trás', `Retrospectiva de ${a - 1}: os números do ano e o que você aprendeu`, !!(r.certo || r.naoRepetir || r.aprendi || r.orgulho), 'anoRetro'],
    ['Roda da vida', 'Nota de 0 a 10 para cada área, para ver onde está o desequilíbrio', !!P.roda?.inicio, 'anoRoda'],
    ['Visão e propósito', `Como seria o fim de ${a} se tudo corresse bem, em uma frase o seu porquê, e 3 valores`, !!(P.visao && P.proposito), 'anoVisao'],
    ['Palavra do ano', 'Uma palavra que resume o ano que você quer viver', !!P.palavra, 'anoPalavra'],
    ['Áreas de foco', 'De 3 a 6 áreas da vida', P.areas.length >= 3, ''],
    ['Metas claras', 'De 1 a 3 por área, com número ou etapas', ms.length >= P.areas.length && ms.length > 0, ''],
    ['Metas fortes', 'Por quê, obstáculo provável e plano "se acontecer, então…"', ms.length > 0 && fortes === ms.length, ''],
    ['Revisar a cada 3 meses', 'O que avançou, o que ajustar, o foco dos próximos 3 meses e a roda da vida de novo', Object.keys(P.revisoes || {}).length > 0, '']];
  const feitos = passos.filter((x) => x[2]).length;
  return `<section class="card bloco passos-ano ${feitos === passos.length ? 'feito' : ''}">${tileHead('habit', 'var(--brand)', 'Passo a passo do planejamento', `${feitos}/${passos.length}`)}
    <ol>${passos.map(([t, d, ok, act]) => `<li class="${ok ? 'ok' : ''}"><span class="hab-c">${ok ? ic('check', 12) : ''}</span><span class="grow"><b>${t}</b><span class="tiny muted">${d}</span></span>${act && !ok ? `<button class="btn-sm ghost" data-act="${act}">Fazer</button>` : ''}</li>`).join('')}</ol>
    <p class="tiny muted">Poucas metas, específicas e desafiadoras, rendem mais que "fazer o melhor"; pensar no obstáculo e combinar o que fazer quando ele vier ajuda a cumprir; e acompanhar o progresso com frequência aumenta a chance de chegar lá. Fontes em docs/boas-praticas.md.</p>
    <button class="link tiny" data-act="anoAnalises" data-id="${new Date().getFullYear()}">${ic('grid', 12)} Toda semana: ver como estou indo nas Análises</button></section>`;
}
function metaHTML(m) {
  const pr = progressoMeta(m), feito = pr.pct >= 1 && (m.tipo !== 'etapas' || pr.alvo > 0);
  return `<div class="meta-ano ${feito ? 'feito' : ''}"><div class="row-between"><b>${esc(m.titulo)}</b><button class="icon-btn" data-act="anoEditarMeta" data-id="${m.id}" aria-label="Editar ${esc(m.titulo)}">${ic('edit', 15)}</button></div>
    <span class="tiny muted">${pr.txt}${m.tipo === 'auto' ? ' · automática' : ''}${m.tri ? ` · foco no ${m.tri}º trimestre` : ''}</span>${progressBar(pr.pct, feito ? 'green' : 'gold')}
    ${m.porque || m.seEntao || m.passo ? `<div class="meta-forte">${m.porque ? `<span><b>Por quê:</b> ${esc(m.porque)}</span>` : ''}${m.seEntao ? `<span><b>Se atrapalhar:</b> ${esc(m.seEntao)}</span>` : ''}${m.passo ? `<span><b>Primeiro passo:</b> ${esc(m.passo)}</span>` : ''}</div>` : ''}
    ${m.tipo === 'numero' ? `<div class="mini-bts"><button data-act="anoNumero" data-id="${m.id}">${ic('edit', 13)} Atualizar valor</button></div>` : ''}
    ${m.tipo === 'etapas' ? `<div class="etapas">${(m.etapas || []).map((e) => `<button class="hab-l ${e.ok ? 'on' : ''}" data-act="anoEtapa" data-id="${m.id}:${e.id}" aria-pressed="${!!e.ok}"><span class="hab-c">${e.ok ? ic('check', 13) : ''}</span><span class="grow">${esc(e.t)}</span>${e.ok && e.em ? `<span class="bl-m">${shortDate(e.em)}</span>` : ''}</button>`).join('')}
      <input class="etapa-nova" data-chg="anoNovaEtapa" data-id="${m.id}" placeholder="+ Nova etapa (Enter)" aria-label="Nova etapa de ${esc(m.titulo)}" maxlength="90"></div>` : ''}</div>`;
}

VIEWS.meuano = () => {
  const a = anoVisto(), P = planoDe(a), t = today(), dentro = noAno(t, a), dia = dentro ? Math.round((Date.parse(t) - Date.parse(`${a}-01-01`)) / 864e5) + 1 : 0;
  const falta = !dentro && t < `${a}-01-01` ? Math.round((Date.parse(`${a}-01-01`) - Date.parse(t)) / 864e5) : 0, tri = S.anoTri || (dentro ? Math.floor((Number(t.slice(5, 7)) - 1) / 3) + 1 : 1);
  const nav = `<div class="row-gap tight"><button class="icon-btn ano-nav" data-act="anoTrocar" data-id="-1" aria-label="Ano anterior">${ic('chev', 16)}</button><button class="icon-btn" data-act="anoTrocar" data-id="1" aria-label="Próximo ano">${ic('chev', 16)}</button></div>`;
  const head = `<header class="top"><div><span class="eyebrow">Planejamento do ano · ${dentro ? `dia ${dia} de ${a % 4 ? 365 : 366}` : falta ? `começa em ${plural(falta, 'dia', 'dias')}` : 'ano encerrado'}</span><h1>Meu ${a}</h1></div>${nav}</header>`;
  const hero = `<section class="card bloco palavra-ano ${P.palavra ? 'feito' : ''}">${tileHead('sparkle', 'var(--brand)', 'Palavra do ano')}
    ${P.palavra ? `<b class="palavra grad-t">${esc(P.palavra)}</b>${P.porque ? `<p class="serif porque">${esc(P.porque)}</p>` : ''}` : '<p class="muted">Uma palavra que resume o ano que você quer viver. Ex.: Constância, Raiz, Coragem.</p>'}
    <button class="btn-sm ${P.palavra ? 'ghost' : ''}" data-act="anoPalavra">${ic('edit', 13)} ${P.palavra ? 'Mudar' : 'Escolher a palavra'}</button></section>`;
  if (!P.areas.length) return `${head}${passosPlano(P, a)}${cardVisao(P, a)}${hero}<section class="card bloco">${tileHead('target', '#bf5af2', 'Áreas de foco')}
    <p class="muted">Escolha de 3 a 6 áreas da vida para cuidar em ${a}. Depois, cada área ganha as suas metas.</p>
    <div class="hab-chips">${AREAS_ANO.map(([k, n, i]) => `<button class="chip" data-act="anoAddArea" data-id="${k}">${ic(i, 14)} ${n}</button>`).join('')}<button class="chip" data-act="anoAreaNova">${ic('plus', 14)} Outra</button></div></section>`;
  const areas = P.areas.map((ar) => { const ms = P.metas.filter((m) => m.area === ar.id), sug = (SUG_ANO[ar.id] || []).filter(([tt]) => !ms.some((m) => m.titulo === tt));
    return `<section class="card bloco area-ano" id="area-${ar.id}" style="--c:${ar.cor}"><div class="bl-h"><span class="bl-ic" style="--c:${ar.cor}">${ic(ar.icon, 15)}</span><span class="bl-l">${esc(ar.nome)}</span>
      <span class="bl-m">${ms.length ? Math.round(pctArea(P, ar.id) * 100) + '%' : ''}</span><button class="bl-go" data-act="anoArea" data-id="${ar.id}" aria-label="Editar área ${esc(ar.nome)}">${ic('edit', 14)}</button></div>
      ${ms.map(metaHTML).join('') || '<p class="tiny muted">Nenhuma meta nesta área ainda.</p>'}${ms.length > 3 ? '<p class="tiny dois">Mais de 3 metas numa área costuma dividir a energia. Vale escolher as principais.</p>' : ''}
      ${sug.length ? `<div class="hab-chips sug">${sug.map(([tt], i) => `<button class="chip" data-act="anoSugestao" data-id="${ar.id}:${i}">${ic('plus', 13)} ${esc(tt)}</button>`).join('')}</div>` : ''}
      <button class="btn ghost wide" data-act="anoNovaMeta" data-id="${ar.id}">${ic('plus', 14)} Meta nesta área</button></section>`; }).join('');
  const R = P.revisoes[tri] || {}, meses = Array.from({ length: 12 }, (_, i) => { const k = `${a}-${pad(i + 1)}`, n = P.metas.flatMap((m) => m.etapas || []).filter((e) => e.ok && e.em?.startsWith(k)).length;
    return `<div class="mes-c ${dentro && t.startsWith(k) ? 'hoje' : ''} ${dentro && k < t.slice(0, 7) ? 'passou' : ''}"><small>${MESES[i]}</small><b>${n || ''}</b></div>`; }).join('');
  return `${head}${passosPlano(P, a)}${cardVisao(P, a)}<div class="ano-topo">${hero}<section class="card bloco">${tileHead('target', '#bf5af2', 'Áreas de foco', `${P.areas.length}`)}${mapaFoco(P, a)}
      <div class="hab-chips centro-l">${AREAS_ANO.filter(([k]) => !P.areas.some((x) => x.id === k)).map(([k, n, i]) => `<button class="chip" data-act="anoAddArea" data-id="${k}">${ic('plus', 12)} ${n}</button>`).join('')}<button class="chip" data-act="anoAreaNova">${ic('plus', 12)} Outra área</button></div></section></div>
    <div class="bento ano-areas">${areas}</div>
    <div class="ano-baixo"><section class="card bloco">${tileHead('habit', 'var(--brand)', `Os 12 meses de ${a}`, 'etapas concluídas')}<div class="meses">${meses}</div></section>
    <form class="card bloco" data-form="anoRevisao" data-id="${tri}">${tileHead('chart', '#30b0c7', `Revisão do ${tri}º trimestre`)}
      <div class="seg tri">${[1, 2, 3, 4].map((q) => `<button type="button" class="${q === tri ? 'on' : ''}" data-act="anoTri" data-id="${q}">${q}º tri</button>`).join('')}</div>
      <label>O que avancei<textarea rows="2" data-inp="anoRev" data-id="${tri}:avancei" placeholder="Conquistas e passos dados">${esc(R.avancei || '')}</textarea></label>
      <label>O que ajustar<textarea rows="2" data-inp="anoRev" data-id="${tri}:ajustar" placeholder="O que travou e o que mudar">${esc(R.ajustar || '')}</textarea></label>
      <label>Foco dos próximos 3 meses<input data-inp="anoRev" data-id="${tri}:foco" value="${esc(R.foco || '')}" placeholder="Uma coisa só"></label></form>
    <button class="card bloco curto" data-page="metas">${tileHead('target', '#bf5af2', 'Metas da semana e do mês')}<span class="muted">As metas curtas, que ajudam a chegar nas do ano, ficam em Progresso › Metas.</span></button></div>`;
};
