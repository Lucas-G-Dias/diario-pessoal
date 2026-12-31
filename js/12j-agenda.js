/* Agenda: compromissos do Google Agenda (ou iCloud/Outlook) lidos pelo endereço iCal secreto.
   Os endereços ficam em config/agenda.urls (só na conta da pessoa); a função "agenda" do Supabase lê e devolve de 31 dias atrás até 62 dias à frente (a versão antiga, 7 dias). */
const agendaUrls = () => store.doc('config/agenda')?.urls || [];
const agHora = (iso) => new Date(iso).toTimeString().slice(0, 5);
/* o compromisso aparece em cada dia que ele ocupa */
const agNoDia = (e, d) => e.dia ? e.ini <= d && d < e.fim : isoOf(new Date(e.ini)) <= d && d <= isoOf(new Date(new Date(e.fim).getTime() - 1));
function agendaCarregar(forcar) {
  if (!sb || !agendaUrls().length || S.agendaBusca) return;
  if (!S.agenda) { try { S.agenda = JSON.parse(localStorage.getItem('dp-agenda') || 'null'); } catch { S.agenda = null; } }
  if (!forcar && S.agenda?.v === 2 && Date.now() - S.agenda.em < 10 * 60000) return;
  S.agendaBusca = true;
  sb.functions.invoke('agenda', { body: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, antes: 31, depois: 62 } })
    .then(({ data, error }) => { if (error || !data) throw error; S.agenda = { v: 2, em: Date.now(), ev: data.eventos || [], falhas: data.erros || [], antes: data.antes ?? 1, depois: data.depois ?? 7 }; localStorage.setItem('dp-agenda', JSON.stringify(S.agenda)); })
    .catch(() => { S.agenda = { ...(S.agenda || { ev: [] }), em: Date.now(), erro: true }; })
    .finally(() => { S.agendaBusca = false; if ((S.page === 'inicio' || S.page === 'agenda') && !$('#modal')?.open) render(); });
}

/* bloco no Início */
function tileAgenda() {
  if (!agendaUrls().length) return '';
  agendaCarregar();
  const d = habDia(), A = S.agenda, agora = Date.now(), evs = (A?.ev || []).filter((e) => agNoDia(e, d)).sort((a, b) => b.dia - a.dia || a.ini.localeCompare(b.ini));
  const prox = d === today() ? evs.find((e) => !e.dia && new Date(e.fim) > agora) : null;
  const linha = (e) => { const passou = !e.dia && new Date(e.fim) < agora, ja = !e.dia && new Date(e.ini) <= agora && !passou, min = Math.round((new Date(e.ini) - agora) / 60000);
    return `<div class="ag-l ${passou ? 'passou' : ''} ${e === prox ? 'prox' : ''}"><span class="bl-m">${e.dia ? 'dia todo' : agHora(e.ini)}</span>
      <span class="grow"><b>${esc(e.t)}</b>${e === prox ? `<small class="ag-quando">${ja ? 'agora' : min < 60 ? `em ${min} min` : `às ${agHora(e.ini)}`}</small>` : ''}${e.local ? `<small class="muted">${esc(e.local)}</small>` : ''}</span></div>`; };
  const corpo = !A ? `<p class="tiny muted">Carregando a agenda…</p>`
    : A.erro && !evs.length ? `<p class="tiny muted">Não consegui ler a agenda agora.</p><button class="link tiny" data-act="agendaAtualizar">Tentar de novo</button>`
    : evs.length ? `<div class="ag-lista">${evs.map(linha).join('')}</div>`
    : `<p class="muted ag-vazio">Nada na agenda ${d === today() ? 'hoje' : 'neste dia'}.</p>`;
  return `<section class="card bloco">${tileHead('cal', AREAS.metas[2], d === today() ? 'Agenda de hoje' : 'Agenda', evs.length ? String(evs.length) : '', 'agenda')}${corpo}
    <button class="link tiny ag-ver" data-act="agAbrir" data-id="${d}">Ver agenda completa</button></section>`;
}

/* Ajustes → Agenda */
function ajustesAgenda() {
  const us = agendaUrls(), A = S.agenda;
  return `<details class="card ajs" ${S.ajOpen?.has('agenda') ? 'open' : ''}><summary data-act="ajTog" data-id="agenda"><span class="ajs-ic">${ic('cal', 17)}</span><span class="grow"><b>Agenda</b><span class="tiny muted">${us.length ? `${plural(us.length, 'agenda ligada', 'agendas ligadas')}` : 'Mostrar os compromissos do Google Agenda no Início'}</span></span>${ic('chev', 14)}</summary>
    ${us.length ? `<div class="ag-urls">${us.map((u, i) => { let h = ''; try { h = new URL(u.replace(/^webcal:/i, 'https:')).hostname; } catch { h = 'endereço'; }
      return `<div class="ag-url"><span class="grow"><b>Agenda ${i + 1}</b><span class="tiny muted">${esc(h)}${A?.falhas?.includes(i) ? ' · não consegui ler' : ''}</span></span><button class="icon-btn" data-act="agendaTirar" data-id="${i}" aria-label="Desligar a agenda ${i + 1}">${ic('x', 15)}</button></div>`; }).join('')}</div>` : ''}
    <form data-form="agendaCfg"><label>Endereço secreto no formato iCal<input name="url" type="url" inputmode="url" autocomplete="off" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" required></label>
      <p class="tiny muted">No Google Agenda (no computador): engrenagem → Configurações → clique na sua agenda → "Integrar agenda" → copie o "Endereço secreto no formato iCal". Ele fica guardado só na sua conta; não compartilhe com ninguém.</p>
      <div class="form-actions"><button class="btn">${us.length ? 'Ligar mais uma agenda' : 'Ligar agenda'}</button></div></form></details>`;
}
Object.assign(ACT, {
  agAbrir: (d) => { S.agData = d || today(); S.agVis = 'dia'; S.page = 'agenda'; render(); },
  agendaAtualizar: () => { S.agenda = { ...(S.agenda || { ev: [] }), em: 0, erro: false }; agendaCarregar(true); render(); },
  agendaTirar: (i) => { if (!confirm('Desligar esta agenda do Ritmo?')) return; const us = agendaUrls().filter((_, k) => k !== Number(i)); store.set('config/agenda', { urls: us }); S.agenda = null; localStorage.removeItem('dp-agenda'); },
});
FORMS.agendaCfg = (v) => {
  const u = (v.url || '').trim().replace(/^webcal:/i, 'https:'); let ok = false;
  try { const x = new URL(u); ok = x.protocol === 'https:' && /(^|\.)(calendar\.google\.com|outlook\.live\.com|outlook\.office365\.com|icloud\.com)$/.test(x.hostname); } catch { ok = false; }
  if (!ok) { toast('Esse não parece um endereço de agenda (Google, iCloud ou Outlook).'); return; }
  if (agendaUrls().includes(u)) { toast('Essa agenda já está ligada.'); return; }
  store.set('config/agenda', { urls: [...agendaUrls(), u].slice(0, 5) }); S.agenda = null; localStorage.removeItem('dp-agenda'); toast('Agenda ligada. Os compromissos aparecem no Início.');
};

/* tarefas concluídas (aberto pelo "Ver feitas" do cartão do Top 3) */
function tarefasFeitasHTML() {
  const fs = store.col('tarefas').filter((x) => x.feito).sort((a, b) => b.feito.localeCompare(a.feito) || (b.ts || 0) - (a.ts || 0));
  if (!fs.length) return `<p class="muted">Nenhuma tarefa concluída ainda.</p>`;
  const sem = fs.filter((x) => x.feito >= addDays(today(), -6)).length, dias = [...new Set(fs.map((x) => x.feito))].slice(0, 30);
  const nome = (d) => { const n = diaNome(d); return n[0].toUpperCase() + n.slice(1); };
  return `<p class="muted tf-res"><b>${plural(sem, 'tarefa concluída', 'tarefas concluídas')}</b> nos últimos 7 dias</p>
    ${dias.map((d) => `<div class="tf-dia"><span class="bl-l">${nome(d)}</span>${fs.filter((x) => x.feito === d).map((x) => `<div class="tarefa on"><span class="hab-c">${ic('check', 12)}</span><span class="grow">${esc(x.t)}</span>
      <button class="btn-sm ghost" data-act="tarefaDesfazer" data-id="${x.id}">Desfazer</button></div>`).join('')}</div>`).join('')}`;
}
Object.assign(ACT, {
  tarefasFeitas: () => openModal('Tarefas feitas', tarefasFeitasHTML()),
  tarefaDesfazer: (id) => { const x = store.doc('tarefas/' + id); if (!x) return; store.set('tarefas/' + id, { ...x, feito: null }); $('#modal .modal-b').innerHTML = tarefasFeitasHTML(); toast('Voltou para a lista'); },
});
