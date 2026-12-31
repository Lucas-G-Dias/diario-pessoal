/* Agenda completa: dia, semana e mês, detalhes de cada compromisso, abrir e criar no Google Agenda.
   Lê os mesmos compromissos de S.agenda (função "agenda" do Supabase, 31 dias para trás e 62 para frente).
   Estado da tela: S.agVis ('dia' | 'semana' | 'mes') e S.agData (dia de referência). */
const AG_CORES = ['#bf5af2', '#0a84ff', '#30b158', '#ff9f0a', '#ff375f'];
const agCor = (e) => AG_CORES[(e.cal || 0) % AG_CORES.length];
const agDoDia = (d) => (S.agenda?.ev || []).map((e, i) => ({ ...e, i })).filter((e) => agNoDia(e, d)).sort((a, b) => b.dia - a.dia || a.ini.localeCompare(b.ini));
const agDiaNome = (d) => { const n = diaNome(d); return n[0].toUpperCase() + n.slice(1); };
/* até onde a agenda carregada vai */
const agLimites = () => { const t = today(); return { de: addDays(t, -(S.agenda?.antes ?? 1)), ate: addDays(t, S.agenda?.depois ?? 7) }; };
const agGoogleDia = (d) => `https://calendar.google.com/calendar/r/day/${d.replace(/-/g, '/')}`;
const agGoogleNovo = (d) => `https://calendar.google.com/calendar/render?action=TEMPLATE&dates=${d.replace(/-/g, '')}T120000/${d.replace(/-/g, '')}T130000`;

function agLinha(e, curto) {
  const agora = Date.now(), passou = e.dia ? e.fim <= today() : new Date(e.fim) < agora;
  return `<button class="ag-ev ${passou ? 'passou' : ''}" style="--c:${agCor(e)}" data-act="agVer" data-id="${e.i}">
    <span class="ag-h">${e.dia ? 'dia todo' : `${agHora(e.ini)}${curto ? '' : `<small>${agHora(e.fim)}</small>`}`}</span>
    <span class="grow"><b>${esc(e.t)}</b>${!curto && e.local ? `<small class="muted">${esc(e.local)}</small>` : ''}</span></button>`;
}

function agMes(ref) {
  const ini = ref.slice(0, 8) + '01', y = +ref.slice(0, 4), m = +ref.slice(5, 7), n = new Date(y, m, 0).getDate(), pad0 = (dow(ini) + 6) % 7, cel = [];
  for (let k = 0; k < pad0; k++) cel.push('<span class="ag-c vazio"></span>');
  for (let k = 1; k <= n; k++) { const d = `${ref.slice(0, 8)}${pad(k)}`, evs = agDoDia(d);
    cel.push(`<button class="ag-c ${d === today() ? 'hoje' : ''} ${d === S.agData ? 'sel' : ''}" data-act="agDia" data-id="${d}" aria-label="${agDiaNome(d)}: ${plural(evs.length, 'compromisso', 'compromissos')}">
      <b>${k}</b><span class="ag-pts">${evs.slice(0, 3).map((e) => `<i style="background:${agCor(e)}"></i>`).join('')}</span></button>`); }
  return `<div class="ag-mes"><div class="ag-sem">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div><div class="ag-grade">${cel.join('')}</div></div>`;
}

VIEWS.agenda = () => {
  const head = `<header class="top"><div><span class="eyebrow">Seus compromissos</span><h1>Agenda</h1></div>
    ${agendaUrls().length ? `<button class="icon-btn" data-act="agendaAtualizar" aria-label="Atualizar a agenda">${ic('clock', 17)}</button>` : ''}</header>`;
  if (!agendaUrls().length) return `${head}<section class="card"><p class="muted">Ligue o seu Google Agenda para ver os compromissos aqui e no Início.</p>
    <button class="btn" data-act="agIrAjustes">${ic('gear', 15)} Ligar em Ajustes › Agenda</button></section>`;
  agendaCarregar();
  const vis = S.agVis || 'dia', d = S.agData || today(), A = S.agenda, L = agLimites();
  let titulo, corpo;
  if (vis === 'mes') { const [y, m] = d.split('-'); titulo = `${MESES_L[+m - 1]} de ${y}`;
    const evs = agDoDia(d);
    corpo = `<section class="card">${agMes(d)}</section><section class="card"><span class="eyebrow">${agDiaNome(d)}</span>
      ${evs.length ? `<div class="ag-evs">${evs.map((e) => agLinha(e)).join('')}</div>` : '<p class="muted ag-vazio">Nada neste dia.</p>'}</section>`; }
  else if (vis === 'semana') { const s = segundaDe(d), dias = Array.from({ length: 7 }, (_, k) => addDays(s, k)); titulo = `${shortDate(s)} a ${shortDate(dias[6])}`;
    corpo = `<section class="card ag-semanal">${dias.map((x) => { const evs = agDoDia(x);
      return `<div class="ag-sd ${x === today() ? 'hoje' : ''}"><button class="ag-sd-h" data-act="agDia" data-id="${x}"><b>${DIAS[dow(x)].slice(0, 3)}</b><span>${+x.slice(8)}</span></button>
        <div class="grow">${evs.length ? evs.map((e) => agLinha(e, true)).join('') : '<span class="tiny muted ag-livre">livre</span>'}</div></div>`; }).join('')}</section>`; }
  else { const evs = agDoDia(d); titulo = agDiaNome(d);
    corpo = `<section class="card">${evs.length ? `<div class="ag-evs">${evs.map((e) => agLinha(e)).join('')}</div>` : `<p class="muted ag-vazio">Nada na agenda ${d === today() ? 'hoje' : 'neste dia'}.</p>`}</section>`; }
  const fora = d < L.de || d > L.ate;
  return `${head}<div class="tp-barra an-barra ag-barra"><div class="seg an-per">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, n]) => `<button class="${vis === k ? 'on' : ''}" data-act="agVis" data-id="${k}" aria-pressed="${vis === k}">${n}</button>`).join('')}</div>
      <div class="tp-nav"><button class="icon-btn" data-act="agNav" data-id="-1" aria-label="Anterior">${ic('chev', 16)}</button><b class="grow">${esc(titulo)}</b>
        ${d !== today() ? '<button class="btn-sm ghost" data-act="agNav" data-id="0">Hoje</button>' : ''}<button class="icon-btn prox" data-act="agNav" data-id="1" aria-label="Próximo">${ic('chev', 16)}</button></div></div>
    ${!A ? '<section class="card"><p class="muted">Carregando a agenda…</p></section>' : ''}${A?.erro ? '<p class="tiny muted">Não consegui atualizar agora; mostrando o que já estava guardado.</p>' : ''}
    ${fora && A ? `<p class="tiny muted ag-fora">O Ritmo guarda a agenda de ${shortDate(L.de)} até ${shortDate(L.ate)}. Para outras datas, abra no Google Agenda.</p>` : ''}
    ${corpo}
    <div class="row-gap ag-acoes"><a class="btn" href="${agGoogleNovo(d)}" target="_blank" rel="noopener">${ic('plus', 15)} Novo no Google Agenda</a>
      <a class="btn ghost" href="${agGoogleDia(d)}" target="_blank" rel="noopener">Abrir este dia no Google</a></div>`;
};

Object.assign(ACT, {
  agVis: (k) => { S.agVis = k; render(); },
  agDia: (d) => { S.agData = d; if (S.agVis === 'semana') S.agVis = 'dia'; render(); },
  agNav: (n) => { n = Number(n); const d = S.agData || today(), vis = S.agVis || 'dia';
    if (!n) S.agData = today();
    else if (vis === 'mes') { const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1 + n, 1); S.agData = isoOf(x); }
    else S.agData = addDays(d, n * (vis === 'semana' ? 7 : 1));
    render(); },
  agVer: (i) => { const e = S.agenda?.ev?.[Number(i)]; if (!e) return; const d = e.dia ? e.ini : isoOf(new Date(e.ini));
    const quando = e.dia ? (addDays(e.ini, 1) < e.fim ? `${shortDate(e.ini)} a ${shortDate(addDays(e.fim, -1))} · dia todo` : `${agDiaNome(e.ini)} · dia todo`) : `${agDiaNome(d)} · ${agHora(e.ini)} às ${agHora(e.fim)}`;
    openModal(e.t, `<div class="ag-det" style="--c:${agCor(e)}"><p><b>${ic('clock', 14)} ${quando}</b></p>
      ${e.local ? `<p>${esc(e.local)} <a class="link tiny" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.local)}" target="_blank" rel="noopener">ver no mapa</a></p>` : ''}
      ${e.desc ? `<p class="ag-desc">${esc(e.desc)}</p>` : ''}<p class="tiny muted"><i class="ag-bola"></i> Agenda ${(e.cal || 0) + 1}</p>
      <div class="form-actions"><a class="btn" href="${agGoogleDia(d)}" target="_blank" rel="noopener">Abrir no Google Agenda</a></div></div>`); },
  agIrAjustes: () => { (S.ajOpen ||= new Set()).add('agenda'); S.page = 'ajustes'; render(); },
});
