/* ============ Meu ano: criar e editar áreas, metas, etapas, palavra do ano e revisões ============ */
const metaPorId = (id) => planoDe().metas.find((m) => m.id === id);
const salvarMetas = (metas) => salvarPlano({ metas });
const ICONES_AREA = ['target', 'cross', 'pulse', 'gym', 'book', 'chart', 'heart', 'sun', 'home', 'pen', 'star', 'flame'];
const CORES_AREA = ['#ff5a1f', '#5e5ce6', '#30b0c7', '#ff375f', '#ff9f0a', '#30b158', '#ff2d55', '#bf5af2', '#0a84ff', '#a2845e'];

function formArea(ar = {}) {
  return `<form data-form="anoArea" data-id="${ar.id || ''}"><label>Nome da área<input name="nome" value="${esc(ar.nome || '')}" required maxlength="30" placeholder="Ex.: Ministério" autocomplete="off"></label>
    <fieldset><legend>Ícone</legend><div class="ref-icons">${ICONES_AREA.map((i) => `<label class="ref-ico"><input type="radio" name="icon" value="${i}" ${(ar.icon || 'target') === i ? 'checked' : ''}><span>${ic(i, 18)}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Cor</legend><div class="cores-area">${CORES_AREA.map((c) => `<label><input type="radio" name="cor" value="${c}" ${(ar.cor || CORES_AREA[0]) === c ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></fieldset>
    <div class="form-actions">${ar.id ? `<button type="button" class="btn ghost danger" data-act="anoApagarArea" data-id="${ar.id}">${ic('trash', 15)} Apagar área</button>` : ''}<button class="btn">${ar.id ? 'Salvar' : 'Criar área'}</button></div></form>`;
}
function formMetaAno(m = {}, area = '') {
  const tipo = m.tipo || 'auto', hs = activeHabits();
  const fontes = [...Object.entries(FONTES).filter(([k]) => k !== 'habito').map(([k, [n]]) => [k, n]), ...hs.map((h) => [`habito:${h.id}`, `Dias de "${h.name}"`])];
  return `<form data-form="anoMeta" data-id="${m.id || ''}" data-area="${m.area || area}" class="meta-form"><label>Meta<input name="titulo" value="${esc(m.titulo || '')}" required maxlength="80" placeholder="Ex.: Ler 12 livros" autocomplete="off"></label>
    <fieldset><legend>Como acompanhar</legend><div class="seg">${[['auto', 'Automática'], ['numero', 'Número'], ['etapas', 'Etapas']].map(([k, n]) => `<label class="seg-op"><input type="radio" name="tipo" value="${k}" ${tipo === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <div class="so-auto"><label>De onde vem o número<select name="fonte">${fontes.map(([k, n]) => `<option value="${k}" ${m.fonte === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
    <div class="grid2 so-num"><label>Alvo no ano<input name="alvo" type="text" inputmode="decimal" value="${m.alvo ?? ''}" placeholder="Ex.: 12"></label><label class="so-numero">Unidade<input name="unid" value="${esc(m.unid || '')}" placeholder="Ex.: R$, km" maxlength="10"></label></div>
    <label class="so-etapas">Etapas (uma por linha)<textarea name="etapas" rows="4" placeholder="Ex.:\nDefinir o roteiro\nReservar as passagens">${esc((m.etapas || []).map((e) => e.t).join('\n'))}</textarea></label>
    <p class="tiny muted">Automática: o app conta sozinho com o que você registra. Número: você atualiza o valor. Etapas: uma lista para marcar.</p>
    <fieldset class="meta-forte-f"><legend>Deixe a meta forte <span class="tiny muted">(opcional, mas é o que mais ajuda)</span></legend>
      <label>Por que isso importa para você<input name="porque" value="${esc(m.porque || '')}" maxlength="140" placeholder="Ex.: Ter energia para a família" autocomplete="off"></label>
      <label>O que pode atrapalhar<input name="obstaculo" value="${esc(m.obstaculo || '')}" maxlength="120" placeholder="Ex.: Chegar cansado do trabalho" autocomplete="off"></label>
      <label>Se acontecer, então eu vou…<input name="seEntao" value="${esc(m.seEntao || '')}" maxlength="140" placeholder="Ex.: Se chegar cansado, faço só 15 minutos" autocomplete="off"></label>
      <div class="grid2"><label>Primeiro passo<input name="passo" value="${esc(m.passo || '')}" maxlength="100" placeholder="Ex.: Comprar o tênis" autocomplete="off"></label>
      <label>Foco em qual trimestre<select name="tri">${[['', 'O ano todo'], ['1', '1º (jan–mar)'], ['2', '2º (abr–jun)'], ['3', '3º (jul–set)'], ['4', '4º (out–dez)']].map(([k, n]) => `<option value="${k}" ${String(m.tri || '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div></fieldset>
    <div class="form-actions">${m.id ? `<button type="button" class="btn ghost danger" data-act="anoApagarMeta" data-id="${m.id}">${ic('trash', 15)} Apagar</button>` : ''}<button class="btn">${m.id ? 'Salvar' : 'Criar meta'}</button></div></form>`;
}
/* número digitado no jeito brasileiro: "78,5", "10.000" ou "10.000,50" */
const numBR = (x) => { let s = String(x ?? '').trim().replace(/^R\$\s*/, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return Number(s); };

Object.assign(ACT, {
  anoTrocar: (n) => { S.anoVisto = anoVisto() + Number(n); S.anoTri = null; S.lastPage = ''; render(); },
  anoTri: (q) => { S.anoTri = Number(q); render(); },
  anoIrArea: (id, el) => { document.getElementById('area-' + id)?.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' }); },
  anoPalavra: () => { const P = planoDe(); openModal(`Palavra de ${anoVisto()}`, `<form data-form="anoPalavra"><label>Palavra do ano<input name="palavra" value="${esc(P.palavra)}" maxlength="24" placeholder="Ex.: Constância" autofocus autocomplete="off"></label>
    <label>Por que essa palavra<textarea name="porque" rows="3" maxlength="240" placeholder="O que ela significa para você neste ano">${esc(P.porque)}</textarea></label><div class="form-actions"><button class="btn">Salvar</button></div></form>`); },
  anoAddArea: (k) => { const P = planoDe(), d = AREAS_ANO.find((x) => x[0] === k); if (!d || P.areas.some((a) => a.id === k)) return;
    salvarPlano({ areas: [...P.areas, { id: k, nome: d[1], icon: d[2], cor: d[3] }] }); haptic(8); },
  anoAreaNova: () => openModal('Nova área de foco', formArea()),
  anoArea: (id) => { const ar = planoDe().areas.find((a) => a.id === id); if (ar) openModal('Editar área', formArea(ar)); },
  anoApagarArea: (id) => { const P = planoDe(), n = P.metas.filter((m) => m.area === id).length;
    if (!confirm(n ? `Apagar a área e as ${n} metas dela?` : 'Apagar esta área?')) return; salvarPlano({ areas: P.areas.filter((a) => a.id !== id), metas: P.metas.filter((m) => m.area !== id) }); closeModal(); },
  anoNovaMeta: (area) => openModal('Nova meta do ano', formMetaAno({}, area)),
  anoEditarMeta: (id) => { const m = metaPorId(id); if (m) openModal('Editar meta', formMetaAno(m)); },
  anoApagarMeta: (id) => { if (!confirm('Apagar esta meta?')) return; salvarMetas(planoDe().metas.filter((m) => m.id !== id)); closeModal(); },
  anoSugestao: (k) => { const [area, i] = k.split(':'), [titulo, tipo, fonte, alvo, unid] = SUG_ANO[area][Number(i)];
    salvarMetas([...planoDe().metas, { id: 'm' + uid().slice(-6), area, titulo, tipo, fonte: fonte || '', alvo: alvo ?? '', unid: unid || '', atual: 0, etapas: [] }]); toast(`Meta criada: ${titulo}. Toque no lápis para ajustar.`); },
  anoNumero: (id) => { const m = metaPorId(id); if (!m) return; openModal(m.titulo, `<form data-form="anoNumero" data-id="${id}"><label>Valor atual${m.unid ? ` (${esc(m.unid)})` : ''}<input name="atual" type="text" inputmode="decimal" value="${m.atual ?? 0}" autofocus autocomplete="off"></label>
    <p class="tiny muted">Meta: ${fmt(m.alvo)}${m.unid ? ' ' + esc(m.unid) : ''}</p><div class="form-actions"><button class="btn">Salvar</button></div></form>`); },
  anoEtapa: (k) => { const [mid, eid] = k.split(':'); salvarMetas(planoDe().metas.map((m) => (m.id !== mid ? m : { ...m, etapas: m.etapas.map((e) => (e.id !== eid ? e : { ...e, ok: !e.ok, em: e.ok ? '' : today() })) })));
    const e = metaPorId(mid)?.etapas.find((x) => x.id === eid); if (e?.ok) { haptic(12); if (metaPorId(mid).etapas.every((x) => x.ok)) { confetti(70); toast('Meta do ano concluída!'); } } },
});
CHG.anoNovaEtapa = (el) => { const t = el.value.trim(); el.value = ''; /* limpa antes: um segundo aviso de mudança não repete a etapa */ if (!t) return; salvarMetas(planoDe().metas.map((m) => (m.id !== el.dataset.id ? m : { ...m, etapas: [...(m.etapas || []), { id: 'e' + uid().slice(-6), t, ok: false }] }))); };
CHG.anoRev = (el) => { const [q, k] = el.dataset.id.split(':'), P = planoDe(); salvarPlano({ revisoes: { ...P.revisoes, [q]: { ...(P.revisoes[q] || {}), [k]: el.value } } }, true); };

ACT.anoRetro = () => { const r = planoDe().retro || {}, a = anoVisto();
  openModal(`Retrospectiva de ${a - 1}`, `<form data-form="anoRetro"><p class="muted">Antes de planejar ${a}, olhe para ${a - 1}. Respostas curtas bastam.</p>
    <button type="button" class="btn ghost wide" data-act="anoAnalises" data-id="${a - 1}">${ic('grid', 15)} Ver ${a - 1} em números (Análises)</button>
    <label>Do que me orgulho<textarea name="orgulho" rows="2" placeholder="O que você fez e quer lembrar">${esc(r.orgulho || '')}</textarea></label>
    <label>O que deu certo<textarea name="certo" rows="2" placeholder="Conquistas, hábitos que pegaram, momentos bons">${esc(r.certo || '')}</textarea></label>
    <label>O que não quero repetir<textarea name="naoRepetir" rows="2" placeholder="O que atrapalhou ou cansou">${esc(r.naoRepetir || '')}</textarea></label>
    <label>O que aprendi<textarea name="aprendi" rows="2" placeholder="Uma lição para levar para ${a}">${esc(r.aprendi || '')}</textarea></label>
    <label>Quem me ajudou<textarea name="quem" rows="2" placeholder="Pessoas a quem agradecer">${esc(r.quem || '')}</textarea></label><div class="form-actions"><button class="btn">Salvar</button></div></form>`); };
Object.assign(FORMS, {
  anoRetro: (v) => { salvarPlano({ retro: { orgulho: (v.orgulho || '').trim(), certo: v.certo.trim(), naoRepetir: v.naoRepetir.trim(), aprendi: v.aprendi.trim(), quem: (v.quem || '').trim() } }); closeModal(); toast('Retrospectiva salva'); },
  anoPalavra: (v) => { salvarPlano({ palavra: v.palavra.trim(), porque: v.porque.trim() }); closeModal(); if (v.palavra.trim()) confetti(40); },
  anoArea: (v, f) => { const P = planoDe(), id = f.dataset.id, dado = { nome: v.nome.trim(), icon: v.icon || 'target', cor: v.cor || CORES_AREA[0] }; if (!dado.nome) return;
    salvarPlano({ areas: id ? P.areas.map((a) => (a.id === id ? { ...a, ...dado } : a)) : [...P.areas, { id: 'a' + uid().slice(-6), ...dado }] }); closeModal(); },
  anoMeta: (v, f) => {
    const id = f.dataset.id, old = id ? metaPorId(id) : null, tipo = v.tipo || 'auto', alvo = numBR(v.alvo);
    if (!v.titulo.trim()) return; if (tipo !== 'etapas' && !(alvo > 0)) { toast('Diga o alvo da meta (um número)'); return; }
    const linhas = String(v.etapas || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const etapas = linhas.map((t) => old?.etapas?.find((e) => e.t === t) || { id: 'e' + uid().slice(-6), t, ok: false });
    const m = { ...(old || { id: 'm' + uid().slice(-6), area: f.dataset.area, atual: 0 }), titulo: v.titulo.trim(), tipo, fonte: tipo === 'auto' ? v.fonte : '', alvo: tipo === 'etapas' ? '' : alvo, unid: tipo === 'numero' ? v.unid.trim() : '', etapas: tipo === 'etapas' ? etapas : [], porque: (v.porque || '').trim(), obstaculo: (v.obstaculo || '').trim(), seEntao: (v.seEntao || '').trim(), passo: (v.passo || '').trim(), tri: v.tri || '' };
    salvarMetas(old ? planoDe().metas.map((x) => (x.id === id ? m : x)) : [...planoDe().metas, m]); closeModal(); toast(old ? 'Meta salva' : 'Meta criada');
  },
  anoNumero: (v, f) => { const n = numBR(v.atual); if (isNaN(n)) { toast('Digite um número'); return; } salvarMetas(planoDe().metas.map((m) => (m.id === f.dataset.id ? { ...m, atual: n } : m))); closeModal(); },
});
