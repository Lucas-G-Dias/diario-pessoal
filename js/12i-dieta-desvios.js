/* ============ Dieta: o que foi diferente (fora do plano) e o que aconteceu (pulei) ============
   dietalog/<dia>.notas[id] = texto livre · dietalog/<dia>.motivos[id] = atalho escolhido
   Não é para se justificar: é para enxergar o padrão e ajustar o plano. */
const MOTIVOS_DIETA = {
  fora: ['Comi a mais', 'Comi outra coisa', 'Doce ou sobremesa', 'Comi fora de casa', 'Bebida', 'Beliscando'],
  pulei: ['Sem tempo', 'Sem fome', 'Esqueci', 'Sem comida pronta', 'Compromisso', 'Acordei tarde'],
};
ACT.dietaDetalhe = (id, dia) => {
  const d = dia || habDia(), r = dietaCfg().refeicoes.find((x) => x.id === id), L = dietaLog(d), s = L.r[id]; if (!r || !MOTIVOS_DIETA[s]) return;
  const fora = s === 'fora', m = L.motivos?.[id] || '';
  openModal(fora ? `${r.nome}: o que foi diferente?` : `${r.nome}: o que aconteceu?`, `<form data-form="dietaDetalhe" data-id="${id}" data-dia="${d}">
    <p class="tiny muted">${fora ? 'Anote o que comeu a mais ou de diferente.' : 'Anote por que não deu.'} Não é para se justificar: é para você enxergar onde o plano escapa e ajustar.</p>
    <div class="hab-chips motivos">${MOTIVOS_DIETA[s].map((x) => `<label class="chip-op"><input type="radio" name="motivo" value="${esc(x)}" ${m === x ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div>
    <label>${fora ? 'O que você comeu' : 'O que aconteceu'} <span class="tiny muted">(opcional)</span><textarea name="nota" rows="3" maxlength="300" placeholder="${fora ? 'Ex.: repeti o arroz; uma fatia de bolo no café' : 'Ex.: reunião até as 14h, não tinha marmita'}">${esc(L.notas?.[id] || '')}</textarea></label>
    <div class="form-actions"><button type="button" class="btn ghost" data-act="fecharModal">Agora não</button><button class="btn">Salvar</button></div></form>`);
};
ACT.fecharModal = () => closeModal();
FORMS.dietaDetalhe = (v, f) => {
  const id = f.dataset.id, d = f.dataset.dia, L = dietaLog(d), notas = { ...(L.notas || {}) }, motivos = { ...(L.motivos || {}) };
  if ((v.nota || '').trim()) notas[id] = v.nota.trim(); else delete notas[id];
  if (v.motivo) motivos[id] = v.motivo; else delete motivos[id];
  store.set('dietalog/' + d, { ...L, notas, motivos }); closeModal(); toast('Anotado');
};
/* resumo de 30 dias: motivos mais comuns, refeição que mais escapa e últimas anotações */
function desviosDieta(n = 30) {
  const refs = Object.fromEntries((dietaCfg().refeicoes || []).map((r) => [r.id, r.nome])), cont = { fora: {}, pulei: {} }, porRef = {}, notas = [];
  for (const d of lastDays(n)) { const L = store.doc('dietalog/' + d); if (!L?.r) continue;
    for (const [id, s] of Object.entries(L.r)) { if (!cont[s]) continue; porRef[id] = (porRef[id] || 0) + 1;
      const m = L.motivos?.[id]; if (m) cont[s][m] = (cont[s][m] || 0) + 1;
      if (L.notas?.[id] || m) notas.push({ d, s, ref: refs[id] || 'Refeição', m, txt: L.notas?.[id] || '' }); } }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return { fora: top(cont.fora), pulei: top(cont.pulei), ref: top(porRef).map(([id, k]) => [refs[id] || 'Refeição', k]), notas: notas.sort((a, b) => b.d.localeCompare(a.d)).slice(0, 6) };
}
function cardDesvios() {
  const x = desviosDieta(); if (!x.ref.length) return '';
  const lista = (arr, cor) => arr.map(([n, k]) => `<span class="chip mini" style="--c:${cor}">${esc(n)} · ${k}</span>`).join('');
  return `<section class="card bloco desvios">${tileHead('chart', '#ff9f0a', 'Onde estou escapando', '30 dias')}
    <p class="tiny muted">Para entender, não para se culpar. O padrão que mais se repete é o melhor lugar para ajustar o plano.</p>
    <div class="desv-g"><div><b class="tiny">Refeições que mais escapam</b><div class="hab-chips">${lista(x.ref, '#ff9f0a')}</div></div>
      ${x.fora.length ? `<div><b class="tiny">Fora do plano, por quê</b><div class="hab-chips">${lista(x.fora, '#ff9f0a')}</div></div>` : ''}
      ${x.pulei.length ? `<div><b class="tiny">Puladas, por quê</b><div class="hab-chips">${lista(x.pulei, '#ff3b30')}</div></div>` : ''}</div>
    ${x.notas.length ? `<ul class="desv-l">${x.notas.map((n) => `<li><span class="desv-p" style="--c:${ST_DIETA[n.s][2]}"></span><span class="grow"><span><b>${esc(n.ref)}</b> · ${shortDate(n.d)}${n.m ? ` · ${esc(n.m)}` : ''}</span>${n.txt ? `<span class="tiny muted">${esc(n.txt)}</span>` : ''}</span></li>`).join('')}</ul>` : ''}</section>`;
}
