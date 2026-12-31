/* ============ Meu ano: roda da vida, visão ("melhor eu possível"), propósito e valores ============
   planos/<ano> ganha: roda { inicio: { fe: 0-10, … }, t1..t4: {…} }, visao, proposito, valores: [até 3]
   Boas práticas e fontes em docs/boas-praticas.md (Planejamento do ano). */
const RODA = [['fe', 'Fé', '#5e5ce6'], ['saude', 'Saúde e corpo', '#30b0c7'], ['familia', 'Família', '#ff2d55'], ['trabalho', 'Trabalho', '#ff5a1f'],
  ['financas', 'Finanças', '#30b158'], ['estudos', 'Estudos', '#ff9f0a'], ['mente', 'Mente e emoções', '#64d2ff'], ['lazer', 'Lazer e amizades', '#bf5af2']];
const VALORES = ['Fé', 'Família', 'Saúde', 'Honestidade', 'Disciplina', 'Generosidade', 'Liberdade', 'Aprendizado', 'Excelência', 'Serviço', 'Paz', 'Coragem', 'Gratidão', 'Simplicidade', 'Amizade', 'Crescimento'];

/* qual momento da roda: antes do ano (ou sem nota inicial) = início; durante o ano = trimestre atual */
const rodaMomento = (P, a) => { const t = today(); if (!P.roda?.inicio || t < `${a}-01-01`) return 'inicio'; return 't' + (Math.floor((Number(t.slice(5, 7)) - 1) / 3) + 1); };
const rodaNome = (k) => (k === 'inicio' ? 'no começo do ano' : `no ${k.slice(1)}º trimestre`);
/* a nota mais recente e a do começo, para comparar */
const rodaAtual = (P) => { const R = P.roda || {}, ks = ['t4', 't3', 't2', 't1'].filter((k) => R[k]); return ks.length ? [ks[0], R[ks[0]]] : R.inicio ? ['inicio', R.inicio] : null; };

function cardVisao(P, a) {
  const at = rodaAtual(P), ini = P.roda?.inicio, temV = P.visao || P.proposito || P.valores?.length;
  const baixas = at ? RODA.filter(([k]) => at[1][k] != null).sort((x, y) => at[1][x[0]] - at[1][y[0]]).slice(0, 2).filter(([k]) => at[1][k] <= 6) : [];
  const roda = at ? `<div class="roda">${RODA.map(([k, n, c]) => { const v = at[1][k] ?? 0, i0 = ini?.[k];
      return `<div class="roda-l"><span>${n}</span><span class="an-bt"><i style="width:${v * 10}%;background:${c}"></i>${at[0] !== 'inicio' && i0 != null ? `<em style="left:${i0 * 10}%" title="Começo do ano: ${i0}"></em>` : ''}</span><b>${v}</b></div>`; }).join('')}</div>
    <p class="tiny muted">Notas ${rodaNome(at[0])}${at[0] !== 'inicio' && ini ? ' · o tracinho mostra o começo do ano' : ''}.</p>
    ${baixas.length ? `<p class="tiny roda-sug"><b>Sugestão:</b> suas notas mais baixas são ${baixas.map(([, n]) => n).join(' e ')}. Vale ter uma área de foco ou uma meta pequena aí.</p>` : ''}` : '';
  return `<section class="card bloco visao-ano ${P.visao && P.proposito ? 'feito' : ''}">${tileHead('star', 'var(--brand)', `Visão de ${a}`)}
    ${temV ? `${P.proposito ? `<p class="proposito"><b>Propósito:</b> ${esc(P.proposito)}</p>` : ''}${P.visao ? `<p class="serif visao-txt">${esc(P.visao)}</p>` : ''}
      ${P.valores?.length ? `<div class="hab-chips">${P.valores.map((v) => `<span class="chip on">${esc(v)}</span>`).join('')}</div>` : ''}`
      : `<p class="muted">Escreva como seria o fim de ${a} se tudo corresse bem, o seu propósito em uma frase e 3 valores que vão guiar as escolhas.</p>`}
    <div class="row-gap tight"><button class="btn-sm ${temV ? 'ghost' : ''}" data-act="anoVisao">${ic('edit', 13)} ${temV ? 'Editar visão' : 'Escrever a visão'}</button>
      <button class="btn-sm ghost" data-act="anoRoda">${ic('target', 13)} ${at ? 'Dar notas de novo' : 'Roda da vida'}</button></div>
    ${roda}</section>`;
}

Object.assign(ACT, {
  anoRoda: () => { const a = anoVisto(), P = planoDe(a), k = rodaMomento(P, a), R = P.roda?.[k] || rodaAtual(P)?.[1] || {};
    openModal('Roda da vida', `<form data-form="anoRoda" data-id="${k}"><p class="muted">De 0 a 10, quanto você está satisfeito com cada área hoje? Não existe nota certa: é uma foto para enxergar o equilíbrio ${rodaNome(k)}.</p>
      ${RODA.map(([id, n, c]) => `<label class="roda-in" style="--c:${c}"><span>${n} <output>${R[id] ?? 5}</output></span><input type="range" name="${id}" min="0" max="10" step="1" value="${R[id] ?? 5}" data-inp="rodaVal"></label>`).join('')}
      <div class="form-actions"><button class="btn">Salvar notas</button></div></form>`); },
  anoVisao: () => { const a = anoVisto(), P = planoDe(a), vs = P.valores || [];
    openModal(`Visão de ${a}`, `<form data-form="anoVisao"><p class="muted">Imagine que ${a} terminou e tudo correu bem, com esforço e de forma realista. Escreva no presente, como se já fosse verdade: como está a sua fé, a família, o corpo, o trabalho, o dinheiro?</p>
      <label>Minha visão para o fim de ${a}<textarea name="visao" rows="6" maxlength="1500" placeholder="Ex.: Termino ${a} mais perto de Deus e da minha família. Treino 3 vezes por semana, estou no meu peso e…">${esc(P.visao || '')}</textarea></label>
      <label>Meu propósito em uma frase<input name="proposito" maxlength="160" value="${esc(P.proposito || '')}" placeholder="Ex.: Servir a Deus e às pessoas com o que eu faço"></label>
      <fieldset><legend>3 valores que vão guiar as escolhas</legend><div class="hab-chips valores">${VALORES.concat(vs.filter((v) => !VALORES.includes(v))).map((v) => `<label class="chip-op"><input type="checkbox" name="valor" value="${esc(v)}" ${vs.includes(v) ? 'checked' : ''}><span>${esc(v)}</span></label>`).join('')}</div>
        <input name="outro" maxlength="30" placeholder="Outro valor (opcional)"></fieldset>
      <div class="form-actions"><button class="btn">Salvar</button></div></form>`); },
  anoAnalises: (a) => { S.anPer = 'ano'; S.anOff = Number(a || anoVisto() - 1) - new Date().getFullYear(); S.page = 'analises'; closeModal(); render(); },
});
CHG.rodaVal = (el) => { el.previousElementSibling.lastElementChild.value = el.value; };
Object.assign(FORMS, {
  anoRoda: (v, f) => { const a = anoVisto(), P = planoDe(a), notas = Object.fromEntries(RODA.map(([k]) => [k, Number(v[k]) || 0]));
    salvarPlano({ roda: { ...(P.roda || {}), [f.dataset.id]: notas } }); closeModal(); toast('Notas salvas'); },
  anoVisao: (v, f) => { const marcados = [...f.querySelectorAll('[name=valor]:checked')].map((x) => x.value), outro = (v.outro || '').trim();
    const valores = [...marcados, ...(outro ? [outro] : [])].slice(0, 3); if (marcados.length + (outro ? 1 : 0) > 3) toast('Fiquei com os 3 primeiros valores');
    salvarPlano({ visao: (v.visao || '').trim(), proposito: (v.proposito || '').trim(), valores }); closeModal(); if (v.visao?.trim()) confetti(40); },
});
