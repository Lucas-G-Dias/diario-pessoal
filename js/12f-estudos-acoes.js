/* ============ Estudos: matérias, começar e terminar sessão, revisões, aviso de pausa ============ */
function formMateria(m = {}) {
  return `<form data-form="materia" data-id="${m.id || ''}"><label>Nome<input name="nome" value="${esc(m.nome || '')}" required maxlength="40" placeholder="Ex.: Inglês, Teologia, Excel" autocomplete="off"></label>
    <label>Meta por semana (minutos)<input name="metaMin" type="text" inputmode="numeric" value="${m.metaMin || ''}" placeholder="Ex.: 150"></label>
    <fieldset><legend>Cor</legend><div class="cores-area">${CORES_EST.map((c) => `<label><input type="radio" name="cor" value="${c}" ${(m.cor || CORES_EST[materias().length % CORES_EST.length]) === c ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></fieldset>
    <div class="form-actions">${m.id ? `<button type="button" class="btn ghost danger" data-act="materiaApagar" data-id="${m.id}">${ic('trash', 15)} Apagar</button>` : ''}<button class="btn">${m.id ? 'Salvar' : 'Criar matéria'}</button></div></form>`;
}
Object.assign(ACT, {
  materiaNova: () => openModal('Nova matéria', formMateria()),
  materiaEditar: (id) => { const m = store.doc('materias/' + id); if (m) openModal('Editar matéria', formMateria({ id, ...m })); },
  materiaApagar: (id) => { if (!confirm('Apagar esta matéria? As sessões já feitas continuam no histórico.')) return; store.del('materias/' + id); closeModal(); },
  /* começa na matéria com o tempo escolhido (estTempo); sem matéria pergunta qual */
  estudoComecar: (mat = '') => {
    const ms = materias();
    if (!mat && ms.length) return openModal('O que vai estudar?', `<p class="tiny muted">Tempo: ${TEMPOS.find(([v]) => v === tempoEsc('estTempo'))?.[1] || 'Livre'}</p>${tempoChips('estTempo')}<div class="guia-lista">${ms.map((m) => `<button class="guia-item" data-act="estudoComecar" data-id="${m.id}"><span class="mat-c" style="--c:${m.cor}"></span><b class="grow">${esc(m.nome)}</b>${ic('play', 14)}</button>`).join('')}
      <button class="guia-item" data-act="estudoComecar" data-id="livre"><span class="mat-c"></span><b class="grow">Estudo livre</b>${ic('play', 14)}</button></div>`);
    closeModal(); S.estudoAvisado = false; S.estAvisos = 0; const t = tempoDe('estTempo');
    store.set('session/estudo', { materia: mat === 'livre' ? '' : mat, start: Date.now(), ...t }); haptic(20);
    toast(t.alvo ? `${fmtHoras(t.alvo)} de ${nomeMat(mat === 'livre' ? '' : mat)}. No fim, abre o "teste-se".` : t.pomo ? 'Pomodoro: aviso a cada 25 min para a pausa.' : 'Cronômetro ligado. Bom estudo!');
  },
  estudoDescartar: () => { if (confirm('Descartar esta sessão sem salvar?')) store.del('session/estudo'); },
  estudoParar: () => { const s = estudoSess(); if (!s) return; const min = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    openModal('Fim da sessão', `<form data-form="estudoFim"><div class="grid2"><label>Minutos<input name="min" type="text" inputmode="numeric" value="${min}"></label><label>Tema de hoje<input name="topico" value="${esc(s.topico || '')}" placeholder="Ex.: Verbos irregulares" autocomplete="off" maxlength="80"></label></div>
      <label>Teste-se: o que você lembra sem olhar? <span class="tiny muted">(escrever de cabeça fixa o conteúdo; serve de guia nas revisões)</span><textarea name="lembrei" rows="4" placeholder="Os pontos principais, com as suas palavras"></textarea></label>
      <label>Dia<input name="dia" type="date" value="${isoOf(new Date(s.start))}" max="${today()}" min="${addDays(today(), -30)}"></label>
      <label class="check"><input type="checkbox" name="rev" checked> Marcar revisões em 1, 3, 7, 14 e 30 dias</label><div class="form-actions"><button class="btn">Salvar sessão</button></div></form>`); },
  estudoRevisei: (k) => { const [id, d] = k.split('|'), e = store.doc('estudo/' + id); if (!e) return; store.set('estudo/' + id, { ...e, revs: { ...(e.revs || {}), [d]: today() } }); haptic(12); toast('Revisão feita. A próxima já está marcada.'); },
  estudoApagar: (id) => { if (confirm('Apagar esta sessão?')) store.del('estudo/' + id); },
});
Object.assign(FORMS, {
  materia: (v, f) => { const id = f.dataset.id || uid(), m = Number(String(v.metaMin).replace(/\D/g, '')) || 0;
    store.set('materias/' + id, { ...(store.doc('materias/' + id) || {}), nome: v.nome.trim(), metaMin: m, cor: v.cor || CORES_EST[0] }); closeModal(); },
  estudoFim: (v) => { const s = estudoSess(); if (!s) { closeModal(); return; } const agora = new Date();
    const dia = v.dia && v.dia <= today() ? v.dia : today();
    store.set('estudo/' + uid(), { date: dia, fim: `${pad(agora.getHours())}:${pad(agora.getMinutes())}`, materia: s.materia || '', min: clamp(Number(String(v.min).replace(/\D/g, '')) || 1, 1, 600), topico: (v.topico || '').trim(), lembrei: (v.lembrei || '').trim(), semRev: !v.rev, revs: {} }, true);
    store.del('session/estudo'); closeModal(); confetti(40); toast(v.rev ? `Sessão salva. Primeira revisão ${dia === today() ? 'amanhã' : 'em ' + shortDate(addDays(dia, 1))}.` : 'Sessão salva.'); checkFullDay(); },
});
/* a cada segundo (relógio de 16-boot.js): com tempo definido, no fim abre o "Fim da sessão"; no Pomodoro avisa a cada 25 min */
function tickEstudo() {
  const s = estudoSess(); if (!s) return;
  if (s.alvo && !S.estudoAvisado && Date.now() >= s.start + s.alvo * 60000) { S.estudoAvisado = true; haptic([200, 100, 200]); confetti(30); ACT.estudoParar();
    const m = document.querySelector('form[data-form=estudoFim] [name=min]'); if (m) m.value = s.alvo; toast(`${fmtHoras(s.alvo)} de estudo! Agora o teste-se.`); return; }
  if (!s.pomo) return; const n = Math.floor((Date.now() - s.start) / 1500000);
  if (n > (S.estAvisos || 0)) { S.estAvisos = n; haptic([200, 100, 200]); toast(`${25 * n} min de foco. Pausa de 5 minutos e volte.`); }
}
