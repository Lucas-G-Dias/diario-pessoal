/* ============ Bíblia em um ano: ações, calendário, livros ============ */
function anoAbrir(i) { S.anoDom = null; S.anoDia = clamp(Number(i), 0, anoN() - 1); closeModal(); S.page = 'ano'; history.replaceState(null, '', '#ano'); render(); }

/* marca os capítulos lidos em bible/main (conta nas conquistas e no plano livre) */
function marcarCaps(caps, data) {
  const b = store.doc('bible/main') || {}, read = { ...(b.read || {}) };
  caps.forEach((k) => { if (!read[k]) read[k] = data; });
  store.set('bible/main', { ...b, read }, true);
}
function capsDoDia(i, d) {
  const out = []; diasPlano()[i].forEach(([b, a, z]) => { for (let n = a; n <= z; n++) out.push(`${capCode(b)}:${n}`); });
  const ps = psOf(i); if (ps && (ps.length === 1 || ps[2] === 176)) out.push(`Sl:${ps[0]}`);
  if ((anoCfg().pv || {})[d] && pvOf(d)) pvOf(d).forEach((n) => out.push(`Pv:${n}`));
  return out;
}
function tempoSessao(key, padrao) {
  const s = store.doc('session/ano');
  if (s && String(s.key) === String(key)) { store.del('session/ano'); return clamp(Math.round((Date.now() - s.start) / 60000), 1, 240); }
  return padrao;
}

/* calendário do mês */
function anoCalHTML() {
  const ds = anoDates(), byDate = Object.fromEntries(ds.map((d, i) => [d, i])), k = S.anoMes || today().slice(0, 7);
  const [y, m] = k.split('-').map(Number), first = `${k}-01`, last = new Date(y, m, 0).getDate(), cells = [];
  for (let b = 0; b < dow(first); b++) cells.push('<span></span>');
  for (let n = 1; n <= last; n++) {
    const d = `${k}-${pad(n)}`, i = byDate[d], dom = dow(d) === 0 && d >= ds[0] && d <= addDays(ds[anoN() - 1], 7);
    let cls = 'fora', act = '';
    if (i !== undefined) { cls = anoDone(i) ? 'feito' : d < today() ? 'pend' : 'futuro'; act = `data-act="anoAbrir" data-id="${i}" aria-label="${shortDate(d)}: ${esc(anoRefs(i))}"`; }
    else if (dom) { cls = store.doc('anodom/' + d)?.c ? 'feito dom' : 'dom'; act = `data-act="anoDomingo" data-id="${d}" aria-label="Domingo ${shortDate(d)}: revisão"`; }
    cells.push(`<button class="cd ${cls} ${d === today() ? 'hoje' : ''}" ${act || 'disabled'}>${n}</button>`);
  }
  return `<div class="mnav"><button class="icon-btn" data-act="anoMes" data-id="-1" aria-label="Mês anterior">‹</button><strong>${monthLabel(k)}</strong><button class="icon-btn" data-act="anoMes" data-id="1" aria-label="Próximo mês">›</button></div>
    <div class="cal">${DIAS_C.map((x) => `<span class="cw">${x}</span>`).join('')}${cells.join('')}</div>
    <div class="cal-leg tiny muted"><span><i class="feito"></i>feito</span><span><i class="pend"></i>em aberto</span><span><i class="futuro"></i>a fazer</span><span><i class="dom"></i>domingo</span></div>`;
}

/* livros na ordem do plano, com quanto já foi lido de cada um */
function anoLivrosHTML() {
  const ordem = []; diasPlano().forEach((d) => d.forEach(([b]) => { if (!ordem.includes(b)) ordem.push(b); }));
  const lido = {}; diasPlano().forEach((d, i) => { if (anoDone(i)) d.forEach(([b, a, z]) => { lido[b] = (lido[b] || 0) + z - a + 1; }); });
  const linha = (b) => { const [n, caps, t] = ANO.books[b], v = Math.min(caps, lido[b] || 0);
    return `<button class="pr-row" data-act="anoLivro" data-id="${b}"><span class="grow">${esc(n)}<span class="tiny muted">${t === 'NT' ? 'Novo' : 'Antigo'} Testamento · ${v}/${caps} capítulos</span></span>${v >= caps ? `<span class="tag ok">${ic('check', 12)}</span>` : ''}${ic('chev', 14)}</button>`; };
  return `<p class="tiny muted">Na ordem em que aparecem no plano. Salmos e Provérbios são lidos aos poucos, todos os dias.</p>${ordem.map(linha).join('')}${['Sl', 'Pv'].filter((b) => !ordem.includes(b)).map(linha).join('')}`;
}

function formAno() {
  const c = anoCfg(), amanha = addDays(today(), 1), tipo = c?.tipo || 'livro', ordem = c?.ordemLivros || 'nt', caps = Number(c?.caps) || 3;
  const dur = (n) => { const dias = planoLivro(ordem, n).length, meses = Math.round((dias * 7) / 6 / 30.4); return `${dias} dias · cerca de ${meses} meses`; };
  return `<form data-form="anoIniciar" class="plano-form">
    <fieldset><legend>Plano</legend><div class="ano-modos">${[['livro', 'Um livro de cada vez', 'Você lê um livro inteiro antes de passar ao próximo. Sem Salmo e Provérbios em paralelo.'],
      ['ano', 'Bíblia em um ano', 'Antigo e Novo Testamento intercalados, um Salmo e um Provérbio por dia (312 dias).']].map(([k, t, d]) => `<label class="modo"><input type="radio" name="tipo" value="${k}" ${tipo === k ? 'checked' : ''}><span class="radio"></span><span class="grow"><b>${t}</b><span class="tiny muted">${d}</span></span></label>`).join('')}</div></fieldset>
    <div class="so-livro"><label>Ordem dos livros<select name="ordemLivros">${Object.entries(ORDENS_LIVRO).map(([k, n]) => `<option value="${k}" ${ordem === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <fieldset><legend>Capítulos por dia</legend><div class="ritmos">${[2, 3, 4, 5].map((n) => `<label class="modo mini"><input type="radio" name="caps" value="${n}" ${caps === n ? 'checked' : ''}><span class="grow"><b>${n} capítulos</b><span class="tiny muted">${dur(n)}</span></span></label>`).join('')}</div></fieldset>
      <p class="tiny muted">Começar por um Evangelho é o mais indicado para quem quer constância. Marcos é o mais curto; Lucas começa com o Natal.</p></div>
    <fieldset><legend>Começar em</legend><div class="row-gap tight">${[[today(), 'Hoje'], [amanha, 'Amanhã']].map(([d, n]) => `<button type="button" class="chip" data-act="anoInicioRapido" data-id="${d}">${n}</button>`).join('')}</div></fieldset>
    <label><input type="date" name="start" required value="${amanha}" aria-label="Data de início"></label>
    <p class="tiny muted">De segunda a sábado; o domingo continua livre para revisar a semana, o culto e orar. ${c ? 'Trocar de plano recomeça a contagem do plano; os capítulos que você já leu continuam marcados na Bíblia.' : ''}</p>
    <div class="form-actions"><button class="btn">Começar este plano</button></div></form>`;
}

Object.assign(ACT, {
  anoAbrir: (i) => anoAbrir(i),
  anoDomingo: (d) => { S.anoDom = d; closeModal(); S.page = 'ano'; render(); },
  anoModo: (v) => store.merge('plano/ano', { curto: v === '1' }),
  anoMarca: (k) => { const [i, f] = k.split(':'), L = anoLog(i); store.set(logPre() + i, { ...L, [f]: !L[f] }); if (!L[f]) haptic(10); },
  anoPv: (d) => { const c = anoCfg(), pv = { ...(c.pv || {}) }; pv[d] = !pv[d]; store.merge('plano/ano', { pv }); },
  anoCronometro: (key) => { store.set('session/ano', { key, start: Date.now() }); toast('Tempo marcando. Bom devocional!'); },
  anoUsarVerso: (d, el) => { const D = store.doc('anodom/' + d) || {}; store.set('anodom/' + d, { ...D, versiculo: el.dataset.v }); },
  anoConcluir: (i) => {
    i = Number(i); const L = anoLog(i), d = anoDates()[i], min = tempoSessao(i, anoCfg().curto ? 20 : 60);
    store.set(logPre() + i, { ...L, p: true, c: today(), min }, true);
    marcarCaps(capsDoDia(i, d), today());
    store.set((ehLivro() ? 'devos/liv-' : 'devos/ano-') + i, { date: today(), passage: anoRefs(i), obs: L.observo || L.entendo || '', app: L.aplico || L.mensagem || '', prayer: '', plano: i });
    confetti(); toast(`Dia ${i + 1} concluído`); checkFullDay();
  },
  anoConcluirDom: (d) => {
    const D = store.doc('anodom/' + d) || {}, min = tempoSessao('d' + d, 40);
    store.set('anodom/' + d, { ...D, c: today(), min }, true);
    if ((anoCfg().pv || {})[d] && pvOf(d)) marcarCaps(pvOf(d).map((n) => `Pv:${n}`), today());
    store.set('devos/dom-' + d, { date: today(), passage: 'Revisão da semana', obs: D.culto || '', app: D.aprendi || '', prayer: '', plano: 'dom' });
    confetti(); toast(`Domingo concluído`); checkFullDay();
  },
  anoReorganizar: () => {
    const p = anoPending(); if (!p.length) return;
    let fim = nextReading(today()); for (let i = p[0]; i < anoN() - 1; i++) fim = nextReading(addDays(fim, 1));
    if (!confirm(`O dia ${p[0] + 1} passa a ser ${dow(today()) === 0 ? 'amanhã' : 'hoje'} e o plano termina em ${shortDate(fim)} de ${fim.slice(0, 4)}. As leituras feitas continuam marcadas.`)) return;
    const c = anoCfg(); store.merge('plano/ano', { ancoras: [...c.ancoras.filter((a) => a.idx < p[0]), { idx: p[0], data: nextReading(today()) }] }); toast('Plano reorganizado');
  },
  anoModo: () => { const ordem = anoCfg()?.ordem !== false;
    openModal('Se eu perder um dia', `<div class="ano-modos">${[[true, 'Continuar de onde parei', 'Recomendado. A leitura que ficou para trás vira a de hoje e o plano segue na ordem, sem pular nada. O fim do plano anda junto.'],
      [false, 'Manter as datas do calendário', 'Cada leitura fica presa ao seu dia. O que você perder fica "em aberto" para fazer quando puder.']].map(([v, t, d]) => `<button class="modo ${ordem === v ? 'on' : ''}" data-act="anoModoSet" data-id="${v}"><span class="radio"></span><span class="grow"><b>${t}</b><span class="tiny muted">${d}</span></span></button>`).join('')}</div>`); },
  anoModoSet: (v) => { store.merge('plano/ano', { ordem: v === 'true' }); closeModal(); toast(v === 'true' ? 'O plano vai continuar de onde você parou' : 'O plano vai manter as datas'); },
  anoCalendario: () => { S.devTab = 'calendario'; S.page = 'devocional'; S.lastPage = ''; render(); },
  anoMes: (n) => { S.anoMes = shiftMonth(S.anoMes || today().slice(0, 7), Number(n)); if ($('#modal').open) openModal('Calendário do plano', anoCalHTML()); else render(); },
  anoLivros: () => { closeModal(); S.devTab = 'livros'; S.page = 'devocional'; S.lastPage = ''; render(); },
  anoLivro: (b) => openModal(ANO.books[b][0], bookCard(b, ANO.books[b][2] === 'NT' ? 'Novo Testamento' : 'Antigo Testamento', true) + `<button class="btn ghost wide" data-act="anoLivros">‹ Todos os livros</button>`),
  escolherAno: () => openModal('Plano de leitura bíblica', formAno()),
});

CHG.anoCampo = (el) => { const [i, k] = el.dataset.id.split(':'), L = anoLog(i); store.set(logPre() + i, { ...L, [k]: el.value }, true); };
CHG.anoDomCampo = (el) => { const [d, k] = el.dataset.id.split(':'), D = store.doc('anodom/' + d) || {}; store.set('anodom/' + d, { ...D, [k]: el.value }, true); };

ACT.anoInicioRapido = (d) => { const f = $('form[data-form="anoIniciar"]'); if (f) f.start.value = d; };
FORMS.anoIniciar = (v) => {
  const c = anoCfg(), start = v.start || addDays(today(), 1), tipo = v.tipo || c?.tipo || 'livro';
  if (c && c.tipo !== tipo && !confirm('Trocar de plano? A contagem do plano recomeça; os capítulos já lidos continuam marcados.')) return;
  store.set('plano/ano', { ...(c || {}), tipo, ordemLivros: v.ordemLivros || c?.ordemLivros || 'nt', caps: Number(v.caps) || Number(c?.caps) || 3, start, ancoras: [{ idx: 0, data: start }], curto: c?.curto || false, pv: tipo === 'ano' ? c?.pv || {} : {} }, true);
  store.merge('bible/main', { plan: 'ano' }); closeModal(); confetti(60);
  toast(start > today() ? `Plano começa ${start === addDays(today(), 1) ? 'amanhã' : 'em ' + shortDate(start)}. Bora!` : 'Plano começou. Bora!');
};
