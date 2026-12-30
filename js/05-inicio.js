/* ============ Início: painel do dia em mosaico (cada bloco mostra um número e um controle para mexer ali mesmo) ============
   dia/<data> { top: [{ t, ok }], linha, humor: 1-5, energia: 1-5 }  — Top 3, uma linha por dia e o check-in do dia */
/* o dia que a tela mostra: hoje ou um dia anterior escolhido no seletor (habDia, 06-habitos.js) */
const diaDoc = (d = habDia()) => store.doc('dia/' + d) || {};
const salvarDia = (patch, silent) => store.set('dia/' + habDia(), { ...diaDoc(), ...patch }, silent);

/* cabeçalho de um bloco: ícone da área, rótulo em letra de máquina e um número pequeno à direita */
const tileHead = (icon, cor, label, meta = '', page = '') => `<div class="bl-h"><span class="bl-ic" style="--c:${cor}">${ic(icon, 15)}</span><span class="bl-l">${label}</span>
  ${meta ? `<span class="bl-m">${meta}</span>` : ''}${page ? `<button class="bl-go" data-page="${page}" aria-label="Abrir ${label}">${ic('chev', 14)}</button>` : ''}</div>`;

/* 1. o dia: saudação, anel da missão e sequência */
function tileHoje() {
  const g = game(), m = mission(), nome = cfg().name, falta = m.items.filter((i) => !i.opt && !i.ok).length;
  const live = store.doc('session/treino'), rd = store.doc('session/leitura');
  return `<section class="card bloco hoje ${m.complete ? 'feito' : ''}"><div class="hoje-top">
      ${ring(m.pct / 100, 'var(--brand)', 92, `<b>${m.pct}%</b><small>hoje</small>`)}
      <div class="grow"><span class="bl-l">${longDate(today())}</span><h1>${greeting()}${nome ? `, <span class="grad-t">${esc(nome.split(' ')[0])}</span>` : ''}</h1>
        <span class="muted">${m.complete ? 'Dia cumprido. Bom trabalho.' : falta === 1 ? 'Falta 1 coisa para fechar o dia' : `Faltam ${falta} coisas para fechar o dia`}</span>
        ${habDia() === today() ? `<button class="link tiny dia-ontem" data-act="habDiaNav" data-id="-1">${ic('chev', 11)} Esqueceu de anotar? Editar ontem</button>` : ''}</div>
      <button class="selo-mini ${g.streak ? 'lit' : ''}" data-page="conquistas" aria-label="${g.streak} dias seguidos, ver medalhas">${ic('flame', 16)}<b>${g.streak}</b><small>${g.streak === 1 ? 'dia' : 'dias'}</small></button></div>
    ${ehAniversario() ? `<p class="bday-l">${ic('cake', 16)} Feliz aniversário! ${idade(cfg().birth)} anos.</p>` : ''}
    ${live ? `<button class="live" data-page="sessao">${ic('gym', 18)}<span>Treino em andamento</span><b class="tick" data-since="${live.start}">${mmss(Date.now() - live.start)}</b>${ic('chev', 16)}</button>` : ''}
    ${rd ? `<button class="live" data-act="pararLeitura">${ic('book', 18)}<span>Lendo ${esc(store.doc('books/' + rd.bookId)?.title || '')}</span><b class="tick" data-since="${rd.start}">${mmss(Date.now() - rd.start)}</b>${ic('stop', 16)}</button>` : ''}</section>`;
}

/* 2. hábitos de hoje: tocar marca; com contagem, cada toque soma 1 */
function tileHabitos() {
  const t = habDia(), hs = activeHabits().filter((h) => habitDueOn(h, t)), log = habitsDone(t), feitos = hs.filter((h) => hDone(h, log)).length;
  const ontem = addDays(t, -1), faltaO = t === today() && new Date().getHours() < 5 ? activeHabits().filter((h) => habitDueOn(h, ontem) && !hDone(h, habitsDone(ontem))).length : 0;
  return `<section class="card bloco ${hs.length && feitos === hs.length ? 'feito' : ''}">${tileHead('habit', AREAS.habitos[2], 'Hábitos', hs.length ? `${feitos}/${hs.length}` : '', 'habitos')}
    ${faltaO ? `<button class="bl-aviso" data-act="habOntem">${ic('chev', 12)} Ontem ficaram ${plural(faltaO, 'hábito', 'hábitos')} sem marcar</button>` : ''}
    ${hs.length ? `<div class="hab-lista">${hs.map((h) => { const n = h.target || 1, v = hVal(h, log), ok = v >= n;
      return `<button class="hab-l ${ok ? 'on' : ''}" style="--hc:${h.color || 'var(--green)'}" data-act="marcarHabito" data-id="${h.id}" aria-pressed="${ok}">
        <span class="hab-c">${ok ? ic('check', 14) : n > 1 ? `<b>${v}</b>` : ''}</span><span class="grow">${esc(h.name)}</span>${n > 1 ? `<span class="bl-m">${v}/${n}</span>` : ''}</button>`; }).join('')}</div>`
    : `<button class="bl-vazio" data-act="novoHabito">${ic('plus', 14)} Criar o primeiro hábito</button>`}</section>`;
}

/* 3. Top 3: as três coisas mais importantes de hoje */
function tileTop3() {
  const top = [0, 1, 2].map((i) => diaDoc().top?.[i] || { t: '', ok: false }), feitos = top.filter((x) => x.t && x.ok).length, com = top.filter((x) => x.t).length;
  return `<section class="card bloco ${com && feitos === com ? 'feito' : ''}">${tileHead('target', 'var(--brand)', 'Top 3 de hoje', com ? `${feitos}/${com}` : '')}
    <div class="top3">${top.map((x, i) => `<div class="top-l ${x.ok ? 'on' : ''}"><button class="hab-c" data-act="topMarcar" data-id="${i}" aria-label="${x.ok ? 'Desmarcar' : 'Marcar'} item ${i + 1}" ${x.t ? '' : 'disabled'}>${x.ok ? ic('check', 14) : ''}</button>
      <input value="${esc(x.t)}" data-chg="topTexto" data-id="${i}" placeholder="${['A mais importante', 'A segunda', 'A terceira'][i]}" aria-label="Prioridade ${i + 1}" maxlength="80"></div>`).join('')}</div>${outrasTarefas()}</section>`;
}

/* outras tarefas (casa, pessoais): ficam até serem feitas; a feita some no dia seguinte (tarefas/<id>: t, criado, feito) */
const tarefasDoDia = (d = habDia()) => store.col('tarefas').filter((x) => (x.criado || '') <= d && (!x.feito || x.feito === d))
  .sort((a, b) => (a.criado || '').localeCompare(b.criado || '') || (a.ts || 0) - (b.ts || 0));
function outrasTarefas() {
  const ts = tarefasDoDia(), ver = S.tarefasTodas ? ts : ts.slice(0, 5), resto = ts.length - ver.length;
  const temFeitas = store.col('tarefas').some((x) => x.feito);
  return `<div class="tarefas"><div class="tarefas-h"><span class="bl-l">Outras tarefas${ts.length ? ` · ${ts.filter((x) => !x.feito).length}` : ''}</span>${temFeitas ? `<button class="link tiny" data-act="tarefasFeitas">Ver feitas</button>` : ''}</div>
    ${ver.map((x) => `<div class="tarefa ${x.feito ? 'on' : ''}"><button class="hab-c" data-act="tarefaMarcar" data-id="${x.id}" aria-label="${x.feito ? 'Desmarcar' : 'Marcar'} ${esc(x.t)}">${x.feito ? ic('check', 12) : ''}</button>
      <span class="grow">${esc(x.t)}</span><button class="tarefa-x" data-act="tarefaApagar" data-id="${x.id}" aria-label="Apagar ${esc(x.t)}">${ic('x', 13)}</button></div>`).join('')}
    ${resto > 0 ? `<button class="link tiny" data-act="tarefasMais">Ver mais ${resto}</button>` : S.tarefasTodas && ts.length > 5 ? `<button class="link tiny" data-act="tarefasMais">Mostrar menos</button>` : ''}
    <form data-form="tarefaNova" class="tarefa-nova"><input name="t" maxlength="100" placeholder="+ Adicionar tarefa" aria-label="Nova tarefa" autocomplete="off"></form></div>`;
}

/* 4. água: copo que enche */
function tileAgua() {
  const ml = aguaDia(habDia()), meta = aguaMeta(), p = Math.min(1, ml / meta), bts = aguaRapido().slice(0, 2);
  return `<section class="card bloco agua-t ${ml >= meta ? 'feito' : ''}">${tileHead('drop', '#0a84ff', 'Água', '', 'dieta')}
    <div class="copo-row"><div class="copo-v" aria-hidden="true"><i style="height:${p * 100}%"></i></div>
      <div><b class="big-n">${ml >= 1000 ? fmt(Math.round(ml / 100) / 10) : ml}<small>${ml >= 1000 ? 'L' : 'ml'}</small></b><span class="tiny muted">de ${litros(meta)}</span></div></div>
    <div class="mini-bts">${bts.map((v) => `<button data-act="aguaMais" data-id="${v}" aria-label="Somar ${litros(v)}">+${v >= 1000 ? litros(v) : v}</button>`).join('')}<button data-act="aguaOutro" aria-label="Outra quantidade">${ic('plus', 14)}</button></div></section>`;
}

/* 5. leitura: páginas de hoje com − e + */
function tileLeitura() {
  const b = books().find((x) => x.status === 'lendo'), lidas = readingOn(habDia()), meta = cfg().goalPages;
  if (!b) return `<section class="card bloco">${tileHead('book', AREAS.leitura[2], 'Leitura', '', 'leitura')}<button class="bl-vazio" data-page="leitura">${ic('plus', 14)} Escolher um livro</button></section>`;
  return `<section class="card bloco ${lidas >= meta ? 'feito' : ''}">${tileHead('book', AREAS.leitura[2], 'Leitura', '', 'leitura')}
    <span class="bl-sub">${esc(b.title)}</span><b class="big-n">${lidas}<small>/${meta} pág.</small></b>${progressBar(lidas / meta, 'leitura')}
    <div class="mini-bts"><button data-act="paginasHoje" data-id="-1" aria-label="Menos uma página" ${lidas ? '' : 'disabled'}>${ic('minus', 14)}</button><button data-act="paginasHoje" data-id="1">+1</button><button data-act="paginasHoje" data-id="5">+5</button></div></section>`;
}

/* 6. refeições de hoje, compactas */
function tileRefeicoes() {
  const t = habDia(), rs = refsDoDia(t); if (!rs.length) return '';
  const L = dietaLog(t), feitas = rs.filter((r) => L.r[r.id]).length, prox = proximaRefeicao();
  return `<section class="card bloco ${feitas === rs.length ? 'feito' : ''}">${tileHead('food', AREAS.dieta[2], 'Refeições', `${feitas}/${rs.length}`, 'dieta')}
    <div class="ref-lista">${rs.map((r) => { const s = L.r[r.id];
      return `<div class="ref-l ${s ? 'st-' + s : ''} ${prox?.id === r.id && !s ? 'prox' : ''}"><span class="bl-m">${r.hora}</span><span class="grow ref-nm">${esc(r.nome)}${(s === 'fora' || s === 'pulei') && (L.notas?.[r.id] || L.motivos?.[r.id]) ? `<button class="ref-nota" data-act="dietaDetalhe" data-id="${r.id}">${esc(L.motivos?.[r.id] || '')}${L.motivos?.[r.id] && L.notas?.[r.id] ? ' · ' : ''}${esc(L.notas?.[r.id] || '')}</button>` : (s === 'fora' || s === 'pulei') ? `<button class="ref-nota vazia" data-act="dietaDetalhe" data-id="${r.id}">+ anotar</button>` : ''}</span>
        <span class="ref-bts">${Object.entries(ST_DIETA).map(([k, [n, ico, cor]]) => `<button class="${s === k ? 'on' : ''}" style="--bc:${cor}" data-act="dietaMarcar" data-id="${r.id}:${k}" aria-label="${esc(r.nome)}: ${n}" title="${n}">${ic(ico, 13)}</button>`).join('')}</span></div>`; }).join('')}</div></section>`;
}

/* 7. devocional: leitura de hoje (plano anual) ou devocional livre, com o versículo do dia */
function tileDevocional() {
  const t = today(), v = verseOfDay(), ano = store.doc('bible/main')?.plan === 'ano' && anoCfg(), feito = devoOn(t);
  let corpo;
  if (ano && dow(t) === 0) corpo = `<b class="bl-t">Domingo de revisão</b><button class="btn-sm" data-act="anoDomingo" data-id="${t}">Abrir</button>`;
  else if (ano && t >= ano.start && anoIdxOn(t) >= 0) { const i = anoIdxOn(t); corpo = `<span class="bl-sub">Dia ${i + 1} de ${anoN()}</span><b class="bl-t">${anoRefs(i)}</b>${feito ? `<span class="tag ok">${ic('check', 12)} feito</span>` : `<button class="btn-sm" data-act="anoAbrir" data-id="${i}">${ic('play', 12)} Abrir</button>`}`; }
  else corpo = feito ? `<span class="tag ok">${ic('check', 12)} devocional feito</span>` : `<button class="btn-sm" data-act="novoDevocional">${ic('pen', 12)} Fazer o devocional</button>`;
  return `<section class="card bloco devo-t ${feito ? 'feito' : ''}">${tileHead('cross', AREAS.devocional[2], 'Devocional', '', 'devocional')}${corpo}
    <blockquote class="serif">“${esc(v[1])}”<span>${esc(v[0])}</span></blockquote></section>`;
}

/* 8. treino: quantos na semana e um toque para começar */
function tileTreino() {
  const t = today(), c = cfg(), sem = workouts().filter((w) => w.date >= addDays(t, -6)).length, hoje = workouts().find((w) => w.date === t);
  const rs = routines(), ult = (r) => workouts().find((w) => w.routineId === r.id)?.date || '0', prox = [...rs].sort((x, y) => ult(x).localeCompare(ult(y)))[0];
  return `<section class="card bloco ${hoje ? 'feito' : ''}">${tileHead('gym', AREAS.treino[2], 'Treino', '', 'treino')}
    <div class="treino-row">${ring(sem / c.goalWorkouts, AREAS.treino[2], 70, `<b>${sem}</b><small>/${c.goalWorkouts}</small>`)}
      <div class="grow"><span class="bl-sub">${hoje ? 'Feito hoje' : 'nos últimos 7 dias'}</span><b class="bl-t">${hoje ? esc(hoje.name || hoje.type) : prox ? esc(prox.name) : 'Treino livre'}</b>
      ${store.doc('session/treino') ? `<button class="btn-sm" data-page="sessao">${ic('play', 12)} Continuar</button>` : hoje ? '' : `<button class="btn-sm" data-act="iniciarTreino" data-id="${prox?.id || ''}">${ic('play', 12)} Começar</button>`}</div></div></section>`;
}

/* 9. check-in: humor e energia, um toque cada */
const ENERGIA = ['Vazio', 'Baixa', 'Ok', 'Boa', 'Cheia'];
function tileCheckin() {
  const D = diaDoc(), bar = (n) => `<span class="nivel-b">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  return `<section class="card bloco ${D.humor && D.energia ? 'feito' : ''}">${tileHead('pulse', AREAS.escrita[2], 'Como você está')}
    <span class="bl-sub">Humor</span><div class="chk-row">${[1, 2, 3, 4, 5].map((n) => `<button class="${D.humor === n ? 'on' : ''}" data-act="diaHumor" data-id="${n}" aria-pressed="${D.humor === n}">${moodIc(n, 24)}<small>${MOODS[n - 1][0]}</small></button>`).join('')}</div>
    <span class="bl-sub">Energia</span><div class="chk-row">${[1, 2, 3, 4, 5].map((n) => `<button class="${D.energia === n ? 'on' : ''}" data-act="diaEnergia" data-id="${n}" aria-pressed="${D.energia === n}">${bar(n)}<small>${ENERGIA[n - 1]}</small></button>`).join('')}</div></section>`;
}

/* 10. uma linha por dia */
function tileLinha() {
  const D = diaDoc(), ontem = diaDoc(addDays(habDia(), -1)).linha;
  return `<section class="card bloco ${D.linha ? 'feito' : ''}">${tileHead('pen', AREAS.escrita[2], 'Uma linha por dia', '', 'escrita')}
    <textarea rows="2" maxlength="280" data-inp="diaLinha" placeholder="O que vale lembrar ${habDia() === today() ? 'de hoje' : 'deste dia'}?" aria-label="Uma linha sobre o dia">${esc(D.linha || '')}</textarea>
    ${ontem ? `<p class="tiny muted ontem-l"><b>Ontem:</b> ${esc(ontem)}</p>` : ''}</section>`;
}

/* livro em andamento (usado também na tela de Leitura) */
function lendoMini() {
  const b = books().find((x) => x.status === 'lendo');
  if (!b) return `<button class="card empty-card" data-act="novoLivro"><span class="eyebrow">Lendo agora</span><strong>Nenhum livro em andamento</strong><span class="muted">Toque para começar um</span></button>`;
  const pct = b.pages ? (b.page || 0) / b.pages : 0, sess = store.doc('session/leitura');
  return `<section class="card lendo">${bookCover(b, 'md')}
    <div class="lendo-info"><span class="eyebrow red">Lendo agora</span><h2 class="serif">${esc(b.title)}</h2><em class="muted">${esc(b.author)}</em>
    <div class="row-between"><span class="big serif">${Math.round(pct * 100)}%</span><span class="tiny muted">${etaTxt(b)}</span></div>${progressBar(pct)}
    <div class="lendo-btns">${sess ? '' : `<button class="btn-sm" data-act="iniciarLeitura" data-id="${b.id}">${ic('play', 14)} Ler agora</button>`}
      <button class="btn-sm ghost" data-act="registrarLeitura" data-id="${b.id}">Registrar páginas</button></div></div></section>`;
}

VIEWS.inicio = () => {
  const on = cfg().inicio, dieta = areaOn('dieta');
  /* três colunas montadas de propósito no computador; no celular vira uma lista na ordem do número (água e leitura lado a lado) */
  const A = [[0, on.agenda !== false && tileAgenda()], [0, on.trabalho !== false && tileTrabalho()], [1, on.habitos && tileHabitos()], [2, on.top3 && tileTop3()], [6, on.estudos && areaOn('estudos') && tileEstudos()], [9, on.linha && tileLinha()]];
  const ag = on.agua && dieta, le = on.leitura && areaOn('leitura'), par = ag && le ? 'meio' : '';
  const B = [[3, ag && tileAgua(), par], [4, le && tileLeitura(), par], [5, on.dieta && dieta && tileRefeicoes()]];
  const C = [[6, on.devocional && areaOn('devocional') && tileDevocional()], [7, on.treino && areaOn('treino') && tileTreino()], [8, on.checkin && tileCheckin()]];
  return `${tileHoje()}${habDia() !== today() ? diaNavBar() : ''}<div class="painel-dia">${mural(A, B, C)}</div>`;
};

Object.assign(ACT, {
  tarefaMarcar: (id) => { const x = store.doc('tarefas/' + id); if (!x) return; store.set('tarefas/' + id, { ...x, feito: x.feito ? null : habDia() }); if (!x.feito) haptic(10); },
  tarefaApagar: (id) => store.del('tarefas/' + id),
  tarefasMais: () => { S.tarefasTodas = !S.tarefasTodas; render(); },
  topMarcar: (i) => { const top = [...(diaDoc().top || [])]; if (!top[i]?.t) return; top[i] = { ...top[i], ok: !top[i].ok }; salvarDia({ top }); if (top[i].ok) haptic(10); },
  diaHumor: (n) => { salvarDia({ humor: diaDoc().humor === Number(n) ? 0 : Number(n) }); haptic(8); },
  diaEnergia: (n) => { salvarDia({ energia: diaDoc().energia === Number(n) ? 0 : Number(n) }); haptic(8); },
  /* soma ou tira páginas de hoje no livro em andamento */
  paginasHoje: (n) => {
    n = Number(n); const b = books().find((x) => x.status === 'lendo'); if (!b) return;
    const p = 'reading/' + habDia(), day = store.doc(p) || { pages: 0, byBook: {} }, page = clamp((b.page || 0) + n, 0, b.pages || 9999), diff = page - (b.page || 0); if (!diff) return;
    store.set(p, { ...day, pages: Math.max(0, (day.pages || 0) + diff), byBook: { ...(day.byBook || {}), [b.id]: Math.max(0, (day.byBook?.[b.id] || 0) + diff) } }, true);
    const fim = page >= b.pages; store.set('books/' + b.id, { ...b, page, updated: Date.now(), ...(fim ? { status: 'lido', finished: today() } : {}) });
    if (fim) { confetti(); toast('Livro terminado! Parabéns.'); } else haptic(8); checkFullDay();
  },
});
CHG.topTexto = (el) => { const i = Number(el.dataset.id), top = [0, 1, 2].map((k) => diaDoc().top?.[k] || { t: '', ok: false }); top[i] = { ...top[i], t: el.value.trim(), ok: el.value.trim() ? top[i].ok : false }; salvarDia({ top }); };
FORMS.tarefaNova = (v) => { const t = (v.t || '').trim(); if (!t) return;
  store.set('tarefas/' + uid(), { t, criado: habDia(), feito: null, ts: Date.now() }); setTimeout(() => document.querySelector('.tarefa-nova input')?.focus(), 30); };
CHG.diaLinha = (el) => salvarDia({ linha: el.value }, true);

/* computador largo: cada bloco vai para a coluna mais curta, na ordem de importância (sem buraco embaixo) */
function equilibrarInicio() {
  const m = document.querySelector('.painel-dia .mural.m3'); if (!m || innerWidth < 1280) return;
  const cols = [...m.children], itens = [...m.querySelectorAll('.mural-i')].sort((a, b) => (parseFloat(a.style.order) || 0) - (parseFloat(b.style.order) || 0));
  const alt = itens.map((i) => i.getBoundingClientRect().height), soma = [0, 0, 0];
  itens.forEach((it, k) => { const c = soma.indexOf(Math.min(...soma)); cols[c].appendChild(it); soma[c] += alt[k] + 18; });
}
addEventListener('resize', () => { clearTimeout(S.eqT); S.eqT = setTimeout(() => S.page === 'inicio' && equilibrarInicio(), 150); });
