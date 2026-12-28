/* ============ Trabalho: frentes, começar e parar o cronômetro, tempo dedicado e Pomodoro, lançar e editar tempo ============ */
function formEmpresa(e = {}) {
  return `<form data-form="empresa" data-id="${e.id || ''}"><label>Nome da frente<input name="nome" value="${esc(e.nome || '')}" required maxlength="40" placeholder="Ex.: uma empresa, um projeto, um ministério" autocomplete="off"></label>
    <fieldset><legend>Cor</legend><div class="cores-area">${CORES_TRAB.map((c) => `<label><input type="radio" name="cor" value="${c}" ${(e.cor || CORES_TRAB[empresas().length % CORES_TRAB.length]) === c ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></fieldset>
    <div class="form-actions">${e.id ? `<button type="button" class="btn ghost danger" data-act="empresaApagar" data-id="${e.id}">${ic('trash', 15)} Apagar</button>` : ''}<button class="btn">${e.id ? 'Salvar' : 'Cadastrar'}</button></div></form>`;
}
const salvarSessTrab = (fimMs) => { const s = sessTrab(); if (!s) return 0; const fim = fimMs || Date.now(), min = Math.max(1, Math.round((fim - s.start) / 60000));
  store.set('trabalho/' + uid(), { date: isoOf(new Date(s.start)), empresa: s.empresa, ini: s.start, fim, min, tarefa: s.tarefa || '' }, true); store.del('session/trabalho'); return min; };
function formTempo(t = {}) {
  const ini = t.ini ? new Date(t.ini).toTimeString().slice(0, 5) : '', fim = t.fim ? new Date(t.fim).toTimeString().slice(0, 5) : '';
  return `<form data-form="trabTempo" data-id="${t.id || ''}"><label>Frente<select name="empresa">${empresas().map((e) => `<option value="${e.id}" ${t.empresa === e.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select></label>
    <div class="grid2"><label>Dia<input type="date" name="date" value="${t.date || today()}" max="${today()}" required></label><label>Tarefa<input name="tarefa" value="${esc(t.tarefa || '')}" maxlength="80" autocomplete="off"></label></div>
    <div class="grid2"><label>Começou<input type="time" name="ini" value="${ini}" required></label><label>Terminou<input type="time" name="fim" value="${fim}" required></label></div>
    <div class="form-actions">${t.id ? `<button type="button" class="btn ghost danger" data-act="trabApagar" data-id="${t.id}">${ic('trash', 15)} Apagar</button>` : ''}<button class="btn">Salvar</button></div></form>`;
}
Object.assign(ACT, {
  empresaNova: () => openModal('Nova frente', formEmpresa()),
  empresaEditar: (id) => { const e = store.doc('empresas/' + id); if (e) openModal('Editar frente', formEmpresa({ id, ...e })); },
  empresaApagar: (id) => { if (!confirm('Apagar esta frente? As horas já registradas continuam no histórico.')) return; store.del('empresas/' + id); closeModal(); },
  tempoEscolher: (k) => { const [chave, v] = k.split('|'); store.merge('config/main', { [chave]: v }); },
  tempoTipo: (k) => { const [e, t] = k.split('|'); S['tt_' + e] = t; S['to_' + e] = 0; render(); },
  tempoHoje: (e) => { S['to_' + e] = 0; render(); },
  tempoNav: (k) => { const [e, n] = k.split('|'); S['to_' + e] = Math.min(0, (S['to_' + e] || 0) + Number(n)); render(); },
  trabComecar: (id) => { if (sessTrab()) return; S.trabAvisos = 0; const t = tempoDe('trabTempo');
    store.set('session/trabalho', { empresa: id, tarefa: '', start: Date.now(), ...t }); haptic(20);
    toast(t.alvo ? `${fmtHoras(t.alvo)} para ${nomeEmp(id)}. O cronômetro avisa e fecha sozinho no fim.` : t.pomo ? `Pomodoro em ${nomeEmp(id)}: aviso a cada 25 min para a pausa.` : `Cronômetro de ${nomeEmp(id)} ligado.`); },
  trabParar: () => { const s = sessTrab(); if (!s) return; const min = (Date.now() - s.start) / 60000;
    if (min > 14 * 60 && !confirm(`O cronômetro está ligado há ${fmtHoras(min)}. Esqueceu de parar? Salvar assim mesmo? (Depois dá para corrigir o horário.)`)) return;
    const m = salvarSessTrab(); haptic(12); toast(`${fmtHoras(m)} em ${nomeEmp(s.empresa)} · ${fmtHoras(resumoTrab({ ini: today(), fim: today() }).total)} hoje`); },
  trabTrocar: () => { const s = sessTrab(); if (!s) return; openModal('Trocar de frente', `<div class="guia-lista">${empresas().filter((e) => e.id !== s.empresa).map((e) => `<button class="guia-item" data-act="trabTrocarPara" data-id="${e.id}"><span class="mat-c" style="--c:${e.cor}"></span><b class="grow">${esc(e.nome)}</b>${ic('play', 14)}</button>`).join('')}</div>`); },
  trabTrocarPara: (id) => { const s = sessTrab(); salvarSessTrab(); store.set('session/trabalho', { empresa: id, tarefa: '', start: Date.now(), alvo: 0, pomo: !!s?.pomo }); closeModal(); toast(`Agora em ${nomeEmp(id)}`); },
  trabManual: () => { if (!empresas().length) { ACT.empresaNova(); return; } openModal('Lançar tempo', formTempo()); },
  trabEditar: (id) => { const t = store.doc('trabalho/' + id); if (t) openModal('Editar registro', formTempo({ id, ...t })); },
  trabApagar: (id) => { if (!confirm('Apagar este registro?')) return; store.del('trabalho/' + id); closeModal(); },
});
CHG.trabTarefa = (el) => { const s = sessTrab(); if (s) store.set('session/trabalho', { ...s, tarefa: el.value.trim() }, true); };
Object.assign(FORMS, {
  empresa: (v, f) => { const id = f.dataset.id || uid(); store.set('empresas/' + id, { ...(store.doc('empresas/' + id) || {}), nome: v.nome.trim(), cor: v.cor || CORES_TRAB[0] }); closeModal(); },
  trabTempo: (v, f) => {
    const a = new Date(`${v.date}T${v.ini}:00`).getTime(); let b = new Date(`${v.date}T${v.fim}:00`).getTime(); if (b <= a) b += 864e5; // passou da meia-noite
    const min = Math.round((b - a) / 60000); if (!(min > 0 && min <= 24 * 60)) { toast('Confira os horários'); return; }
    store.set('trabalho/' + (f.dataset.id || uid()), { date: v.date, empresa: v.empresa, ini: a, fim: b, min, tarefa: (v.tarefa || '').trim() }); closeModal(); toast(`${fmtHoras(min)} lançadas`);
  },
});
/* a cada segundo (relógio de 16-boot.js): com tempo definido fecha sozinho no fim; no Pomodoro avisa a cada 25 min */
function tickTrabalho() {
  const s = sessTrab(); if (!s) return;
  if (s.alvo && Date.now() >= s.start + s.alvo * 60000) { salvarSessTrab(s.start + s.alvo * 60000); haptic([200, 100, 200]); confetti(30);
    toast(`Pronto: ${fmtHoras(s.alvo)} dedicados a ${nomeEmp(s.empresa)}. ${fmtHoras(resumoTrab({ ini: today(), fim: today() }).total)} hoje.`); return; }
  const pomo = s.pomo || s.modo === 25, bloco = pomo ? 25 : s.modo === 50 ? 50 : 0; if (!bloco) return;
  const n = Math.floor((Date.now() - s.start) / (bloco * 60000));
  if (n > (S.trabAvisos || 0)) { S.trabAvisos = n; haptic([200, 100, 200]); toast(`${bloco * n} min de foco. Pausa de ${bloco === 25 ? 5 : 10} minutos: levante, beba água.`); }
}
