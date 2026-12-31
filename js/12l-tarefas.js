/* Tarefas: etiquetas personalizadas (config/tarefas.tags: [{ id, nome, cor }], tarefa ganha "tag") e a janela com a lista completa.
   No Início ficam só 3 tarefas; "Ver todas" abre a janela, com filtro por etiqueta, adicionar, editar e apagar. */
const TAG_CORES = ['#ff5a1f', '#0a84ff', '#30b158', '#bf5af2', '#ff9f0a', '#ff375f', '#64d2ff', '#a2845e'];
const tagsTarefa = () => store.doc('config/tarefas')?.tags || [];
const tagDe = (x) => tagsTarefa().find((g) => g.id === x?.tag);
/* não feitas primeiro, na ordem em que foram criadas */
const tarefasOrdem = (ts) => [...ts.filter((x) => !x.feito), ...ts.filter((x) => x.feito)];

function tarefaLinha(x, naJanela) {
  const g = tagDe(x);
  return `<div class="tarefa ${x.feito ? 'on' : ''}"><button class="hab-c" data-act="tarefaMarcar" data-id="${x.id}" aria-label="${x.feito ? 'Desmarcar' : 'Marcar'} ${esc(x.t)}">${x.feito ? ic('check', 12) : ''}</button>
    ${naJanela ? `<button class="grow tf-txt" data-act="tfEditar" data-id="${x.id}" aria-label="Editar ${esc(x.t)}">${esc(x.t)}${g ? `<small class="tf-tag" style="--c:${g.cor}">${esc(g.nome)}</small>` : ''}</button>`
      : `<span class="grow">${g ? `<i class="tf-pt" style="background:${g.cor}" title="${esc(g.nome)}"></i>` : ''}${esc(x.t)}</span>`}
    <button class="tarefa-x" data-act="tarefaApagar" data-id="${x.id}" aria-label="Apagar ${esc(x.t)}">${ic('x', 13)}</button></div>`;
}
/* escolher a etiqueta da tarefa nova (só aparece quando há etiquetas) */
const tagChips = () => (tagsTarefa().length ? `<div class="tf-chips" role="group" aria-label="Etiqueta da tarefa nova">${tagsTarefa().map((g) => `<button type="button" class="tf-chip ${S.tfTagNova === g.id ? 'on' : ''}" style="--c:${g.cor}" data-act="tfTagNova" data-id="${g.id}" aria-pressed="${S.tfTagNova === g.id}">${esc(g.nome)}</button>`).join('')}</div>` : '');

function tarefasModalHTML() {
  const tags = tagsTarefa(), f = S.tfFiltro || '', todas = tarefasOrdem(tarefasDoDia()), ts = f ? todas.filter((x) => x.tag === f) : todas;
  if (S.tfTags) return `<div class="tf-janela"><p class="muted">Etiquetas ajudam a separar as tarefas: casa, ministério, trabalho…</p>
    <div class="tf-lista-tags">${tags.map((g) => `<div class="tarefa"><i class="tf-pt grande" style="background:${g.cor}"></i><span class="grow">${esc(g.nome)}</span>
      <button class="tarefa-x vis" data-act="tfTagApagar" data-id="${g.id}" aria-label="Apagar a etiqueta ${esc(g.nome)}">${ic('trash', 13)}</button></div>`).join('') || '<p class="tiny muted">Nenhuma etiqueta ainda.</p>'}</div>
    <form data-form="tfTagNova" class="tf-form"><label>Nova etiqueta<input name="nome" maxlength="20" placeholder="Ex.: Casa, Ministério" required autocomplete="off"></label>
      <div class="tf-cores" role="radiogroup" aria-label="Cor">${TAG_CORES.map((c, i) => `<label class="tf-cor"><input type="radio" name="cor" value="${c}" ${i === tags.length % TAG_CORES.length ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>
      <div class="form-actions"><button type="button" class="btn ghost" data-act="tfTagsTog">Voltar</button><button class="btn">Criar etiqueta</button></div></form></div>`;
  if (S.tfEdit) { const x = store.doc('tarefas/' + S.tfEdit); if (x) return `<div class="tf-janela"><form data-form="tfEditar" class="tf-form"><label>Tarefa<input name="t" maxlength="100" value="${esc(x.t)}" required autocomplete="off"></label>
    ${tags.length ? `<fieldset><legend>Etiqueta</legend><div class="tf-chips"><label class="tf-chip-op"><input type="radio" name="tag" value="" ${!x.tag ? 'checked' : ''}><span>Sem etiqueta</span></label>${tags.map((g) => `<label class="tf-chip-op" style="--c:${g.cor}"><input type="radio" name="tag" value="${g.id}" ${x.tag === g.id ? 'checked' : ''}><span>${esc(g.nome)}</span></label>`).join('')}</div></fieldset>` : ''}
    <div class="form-actions"><button type="button" class="btn ghost" data-act="tfEditar" data-id="">Voltar</button><button class="btn">Salvar</button></div></form></div>`; }
  const n = (id) => todas.filter((x) => !x.feito && (!id || x.tag === id)).length;
  return `<div class="tf-janela"><div class="tf-filtros" role="tablist">${[['', 'Todas'], ...tags.map((g) => [g.id, g.nome, g.cor])].map(([id, nm, c]) => `<button role="tab" class="tf-chip ${f === id ? 'on' : ''}" ${c ? `style="--c:${c}"` : ''} data-act="tfFiltro" data-id="${id}" aria-selected="${f === id}">${esc(nm)} <small>${n(id)}</small></button>`).join('')}
      <button class="tf-chip mais" data-act="tfTagsTog">${ic(tags.length ? 'edit' : 'plus', 12)} ${tags.length ? 'Etiquetas' : 'Criar etiqueta'}</button></div>
    <div class="tf-lista">${ts.map((x) => tarefaLinha(x, true)).join('') || `<p class="muted ag-vazio">${f ? 'Nenhuma tarefa com esta etiqueta.' : 'Nenhuma tarefa por aqui.'}</p>`}</div>
    <form data-form="tarefaNova" class="tarefa-nova tf-nova"><input name="t" maxlength="100" placeholder="${f ? `+ Tarefa de ${esc(tagDe({ tag: f })?.nome || '')}` : '+ Adicionar tarefa'}" aria-label="Nova tarefa" autocomplete="off">${f ? '' : tagChips()}</form>
    ${store.col('tarefas').some((x) => x.feito) ? '<button class="link tiny" data-act="tarefasFeitas">Ver tarefas feitas</button>' : ''}</div>`;
}
/* redesenha a janela aberta sem fechar */
const tfRefresh = () => { const b = $('#modal .modal-b'); if (b && $('#modal').open && b.querySelector('.tf-janela')) b.innerHTML = tarefasModalHTML(); };

Object.assign(ACT, {
  tarefasJanela: () => { S.tfEdit = null; S.tfTags = false; openModal('Tarefas', tarefasModalHTML()); },
  tfFiltro: (id) => { S.tfFiltro = id; tfRefresh(); },
  tfTagNova: (id) => { S.tfTagNova = S.tfTagNova === id ? '' : id; document.querySelectorAll('.tf-chips [data-act=tfTagNova]').forEach((b) => { b.classList.toggle('on', b.dataset.id === S.tfTagNova); b.setAttribute('aria-pressed', b.dataset.id === S.tfTagNova); }); },
  tfTagsTog: () => { S.tfTags = !S.tfTags; tfRefresh(); },
  tfEditar: (id) => { S.tfEdit = id || null; tfRefresh(); },
  tfTagApagar: (id) => { const g = tagDe({ tag: id }); if (!g || !confirm(`Apagar a etiqueta "${g.nome}"? As tarefas continuam, só ficam sem etiqueta.`)) return;
    store.col('tarefas').filter((x) => x.tag === id).forEach((x) => store.set('tarefas/' + x.id, { ...x, tag: null }, true));
    store.set('config/tarefas', { tags: tagsTarefa().filter((x) => x.id !== id) }); if (S.tfFiltro === id) S.tfFiltro = ''; if (S.tfTagNova === id) S.tfTagNova = ''; tfRefresh(); },
});
Object.assign(FORMS, {
  tfTagNova: (v) => { const nome = (v.nome || '').trim(); if (!nome) return; if (tagsTarefa().some((g) => g.nome.toLowerCase() === nome.toLowerCase())) { toast('Essa etiqueta já existe'); return; }
    store.set('config/tarefas', { tags: [...tagsTarefa(), { id: 'g' + uid().slice(-6), nome, cor: v.cor || TAG_CORES[0] }].slice(0, 12) }); S.tfTags = false; tfRefresh(); toast('Etiqueta criada'); },
  tfEditar: (v) => { const x = store.doc('tarefas/' + S.tfEdit), t = (v.t || '').trim(); if (!x || !t) return;
    store.set('tarefas/' + S.tfEdit, { ...x, t, tag: v.tag || null }); S.tfEdit = null; tfRefresh(); },
});
