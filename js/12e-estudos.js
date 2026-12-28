/* ============ Estudos: matérias, sessões com cronômetro, revisões espaçadas e "teste-se" ============
   materias/<id> { nome, cor, metaMin (min por semana) } · estudo/<id> { date, materia, min, topico, lembrei, revs: { <data>: true } }
   session/estudo { materia, start, topico, alvo (min; 0 = livre), pomo }  — tempo escolhido em config/main.estTempo (tempoChips, 12g)
   O que mais funciona (Dunlosky e outros): testar-se sem olhar e espaçar o estudo. Revisões em 1, 3, 7, 14 e 30 dias. */
const REVISOES_EST = [1, 3, 7, 14, 30];
const CORES_EST = ['#64d2ff', '#5e5ce6', '#ff9f0a', '#30b158', '#ff375f', '#bf5af2', '#ff5a1f', '#a2845e'];
const materias = () => store.col('materias').sort((a, b) => porOrdem(a, b) || a.nome.localeCompare(b.nome));
const estudosDe = () => store.col('estudo').sort((a, b) => (b.date + (b.fim || '')).localeCompare(a.date + (a.fim || '')));
const minEstudo = (dias) => estudosDe().filter((e) => dias.includes(e.date)).reduce((a, e) => a + (e.min || 0), 0);
const estudoSess = () => store.doc('session/estudo');
const nomeMat = (id) => store.doc('materias/' + id)?.nome || 'Estudo livre';
const corMat = (id) => store.doc('materias/' + id)?.cor || 'var(--faint)';
/* revisões que vencem até hoje e ainda não foram feitas */
function revisoesHoje() {
  const t = today(), out = [];
  for (const e of estudosDe()) { if (e.semRev) continue; const pend = REVISOES_EST.map((n, k) => [addDays(e.date, n), k]).filter(([d]) => d <= t && !e.revs?.[d]);
    if (pend.length) { const [d, k] = pend[pend.length - 1]; out.push({ e, d, k, atraso: pend.length > 1 }); } }
  return out;
}
const diasEstudo = () => { let n = 0, d = today(); const tem = new Set(estudosDe().map((e) => e.date)); if (!tem.has(d)) d = addDays(d, -1); while (tem.has(d)) { n++; d = addDays(d, -1); } return n; };

/* bloco do Início */
function tileEstudos() {
  const s = estudoSess(), hoje = minEstudo([today()]), revs = revisoesHoje().length;
  return `<section class="card bloco ${hoje ? 'feito' : ''}">${tileHead('school', AREAS.estudos[2], 'Estudos', '', 'estudos')}
    ${s ? `<button class="live" data-page="estudos">${ic('school', 18)}<span>${esc(nomeMat(s.materia))}</span><b class="tick" data-since="${s.start}">${mmss(Date.now() - s.start)}</b>${ic('chev', 16)}</button>`
    : `<b class="big-n">${hoje}<small>min hoje</small></b>${revs ? `<span class="tiny bl-aviso-l">${ic('sparkle', 12)} ${plural(revs, 'revisão', 'revisões')} para hoje</span>` : ''}
    <div class="mini-bts"><button data-act="estudoComecar" data-id="">${ic('play', 13)} Estudar · ${TEMPOS.find(([v]) => v === tempoEsc('estTempo'))?.[1] || 'Livre'}</button>${revs ? `<button data-page="estudos">Revisar</button>` : ''}</div>`}</section>`;
}

VIEWS.estudos = () => {
  const s = estudoSess(), ms = materias(), sem = lastDays(7), revs = revisoesHoje(), hist = estudosDe().slice(0, 10);
  const total = minEstudo(sem), meta = ms.reduce((a, m) => a + (Number(m.metaMin) || 0), 0);
  const fimS = s?.alvo ? s.start + s.alvo * 60000 : 0;
  const live = s ? `<section class="card bloco feito est-live">${tileHead('school', AREAS.estudos[2], 'Estudando agora', tempoTxt(s))}
      <b class="big-n tick" ${fimS ? `data-until="${fimS}"` : `data-since="${s.start}"`}>${mmss(fimS ? Math.max(0, fimS - Date.now()) : Date.now() - s.start)}</b><span class="tiny muted">${esc(nomeMat(s.materia))}${fimS ? ' · tempo que falta' : ''}</span>
      <div class="mini-bts"><button data-act="estudoParar">${ic('stop', 13)} Terminar</button><button data-act="estudoDescartar">Descartar</button></div></section>` : '';
  return `<header class="top"><div><span class="eyebrow">Testar-se e espaçar · o que mais funciona</span><h1>Estudos</h1></div><button class="btn-sm" data-act="materiaNova">${ic('plus', 16)} Matéria</button></header>
    ${live}
    <section class="card bloco">${tileHead('chart', AREAS.estudos[2], 'Últimos 7 dias')}<div class="stats three"><div><b>${fmt(total)}<small> min</small></b><span>${meta ? `de ${fmt(meta)} min de meta` : 'estudados'}</span></div>
      <div><b>${minEstudo([today()])}<small> min</small></b><span>hoje</span></div><div><b>${diasEstudo()}</b><span>dias seguidos</span></div></div>${meta ? progressBar(total / meta, 'estudo') : ''}
      ${s ? '' : `<span class="tiny muted est-q">Quanto tempo vai dedicar?</span>${tempoChips('estTempo')}<button class="btn est-go" data-act="estudoComecar" data-id="">${ic('play', 14)} Começar a estudar</button>`}</section>
    ${relatorioTempo({ esc: 'est', titulo: 'Tempo por matéria', cor: AREAS.estudos[2], regs: estudosDe(), sess: s, chave: 'materia', nomeDe: nomeMat, corDe: corMat })}
    <section class="card bloco">${tileHead('sparkle', '#ff9f0a', 'Revisões de hoje', revs.length ? `${revs.length}` : '')}
      ${revs.length ? `<p class="tiny muted">Feche o material e tente lembrar o que puder; depois confira. Recordar sem olhar fixa mais que reler.</p>${revs.map(({ e, d, k, atraso }) => `<div class="rev-l"><div class="grow"><b>${esc(e.topico || nomeMat(e.materia))}</b>
        <span class="tiny muted">${esc(nomeMat(e.materia))} · ${k + 1}ª revisão (estudado em ${shortDate(e.date)})${atraso ? ' · atrasada' : ''}</span>${e.lembrei ? `<details><summary class="tiny">Ver o que você anotou</summary><p class="tiny">${esc(e.lembrei)}</p></details>` : ''}</div>
        <button class="btn-sm" data-act="estudoRevisei" data-id="${e.id}|${d}">${ic('check', 13)} Revisei</button></div>`).join('')}`
      : '<p class="tiny muted">Nada para revisar hoje. Cada sessão marca revisões em 1, 3, 7, 14 e 30 dias.</p>'}</section>
    <section class="card bloco">${tileHead('book', AREAS.estudos[2], 'Matérias', `${ms.length}`)}
      ${ms.length ? `<div data-sort="materias">${ms.map((m) => { const min = estudosDe().filter((e) => e.materia === m.id && sem.includes(e.date)).reduce((a, e) => a + e.min, 0);
        return `<div class="mat-l" data-sid="${m.id}" style="--c:${m.cor}"><span class="mat-c"></span><div class="grow"><b>${esc(m.nome)}</b><span class="tiny muted">${fmt(min)}${m.metaMin ? ` de ${fmt(m.metaMin)}` : ''} min na semana</span>${m.metaMin ? progressBar(min / m.metaMin, 'estudo') : ''}</div>
          <button class="icon-btn" data-act="materiaEditar" data-id="${m.id}" aria-label="Editar ${esc(m.nome)}">${ic('edit', 15)}</button>${s ? '' : `<button class="btn-sm" data-act="estudoComecar" data-id="${m.id}">${ic('play', 12)} Estudar</button>`}</div>`; }).join('')}</div>`
      : `<p class="muted">Cadastre o que você estuda: um curso, uma língua, a faculdade, um livro técnico.</p><button class="btn" data-act="materiaNova">${ic('plus', 14)} Primeira matéria</button>`}</section>
    <section class="card bloco dicas-est">${tileHead('sparkle', 'var(--brand)', 'Como estudar melhor')}<ul class="acts">
      <li><b>Teste-se.</b> No fim, escreva o que lembra sem olhar. É a técnica com mais evidência.</li><li><b>Espace.</b> Revise em dias diferentes em vez de estudar tudo de uma vez.</li>
      <li><b>Pausas.</b> 25 ou 45 minutos com pausa curta funcionam; o importante é parar antes de cansar.</li><li><b>Cuidado com reler e grifar.</b> Dão sensação de aprender, mas rendem pouco.</li></ul></section>
    ${hist.length ? `<h3 class="eyebrow sec">Últimas sessões</h3><section class="card list">${hist.map((e) => `<div class="w-row"><div class="w-date"><b>${Number(e.date.slice(8))}</b><span>${MESES[Number(e.date.slice(5, 7)) - 1]}</span></div>
      <div class="grow"><strong>${esc(e.topico || nomeMat(e.materia))}</strong><span class="tiny muted">${esc(nomeMat(e.materia))} · ${e.min} min${Object.keys(e.revs || {}).length ? ` · ${plural(Object.keys(e.revs).length, 'revisão', 'revisões')}` : ''}</span></div>
      <button class="icon-btn" data-act="estudoApagar" data-id="${e.id}" aria-label="Apagar sessão">${ic('trash', 15)}</button></div>`).join('')}</section>` : ''}`;
};
