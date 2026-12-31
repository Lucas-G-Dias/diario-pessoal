/* ============ casca: login, navegação, transições, modal, eventos, relógio, início ============ */
const NAV = [['inicio', 'Início', 'home'], ['habitos', 'Hábitos', 'habit'], null, ['treino', 'Treino', 'gym'], ['menu', 'Menu', 'grid']];
const NAV_DE = { sessao: 'treino', ano: 'menu', meuano: 'menu', analises: 'menu', agenda: 'menu', estudos: 'menu', trabalho: 'menu', saude: 'menu', semana: 'menu', dieta: 'menu', leitura: 'menu', devocional: 'menu', escrita: 'menu', metas: 'menu', conquistas: 'menu', ajustes: 'menu' };
const SUB = ['leitura', 'devocional', 'escrita', 'saude', 'semana', 'dieta', 'metas', 'conquistas', 'ajustes', 'meuano', 'estudos', 'trabalho', 'analises', 'agenda'];
/* áreas juntadas: Progresso (Semana, Metas, Conquistas) e Corpo (Dieta e água, Saúde), com abas no topo */
const AREA_GRUPO = { semana: 'progresso', metas: 'progresso', conquistas: 'progresso', dieta: 'corpo', saude: 'corpo' };
const GRUPO_ABAS = { progresso: [['semana', 'Semana'], ['metas', 'Metas'], ['conquistas', 'Medalhas']], corpo: [['dieta', 'Dieta e água'], ['saude', 'Saúde']] };
const corpoPg = () => (areaOn('dieta') ? 'dieta' : 'saude');
function grupoTabs(pg) {
  const g = AREA_GRUPO[pg], abas = GRUPO_ABAS[g].filter(([k]) => g !== 'corpo' || areaOn(k)); if (abas.length < 2) return '';
  return `<div class="tabs-seg grupo" role="tablist" aria-label="${g === 'corpo' ? 'Corpo' : 'Progresso'}">${abas.map(([k, n]) => `<button role="tab" class="${k === pg ? 'on' : ''}" aria-selected="${k === pg}" data-page="${k}">${n}</button>`).join('')}</div>`;
}

/* barra lateral de vidro (computador) */
const SIDE = [['Hoje', [['inicio', 'Início', 'home'], ['agenda', 'Agenda', 'cal'], ['habitos', 'Hábitos', 'habit'], ['treino', 'Treino', 'gym']]],
  ['Áreas', [['leitura', 'Leitura', 'book'], ['devocional', 'Devocional', 'cross'], ['escrita', 'Escrita', 'pen'], ['trabalho', 'Trabalho', 'briefcase'], ['estudos', 'Estudos', 'school'], ['corpo', 'Corpo', 'pulse']]],
  ['Planejar', [['meuano', 'Meu ' + anoPlano(), 'target'], ['analises', 'Análises', 'grid'], ['progresso', 'Progresso', 'chart']]]];
function sidebar(ativo) {
  const g = game(), nome = cfg().name || 'Você', v = verseOfDay(), tema = S.theme || 'auto';
  const temaIc = tema === 'dark' ? 'moon' : tema === 'light' ? 'sun' : 'auto', temaNome = tema === 'dark' ? 'Escuro' : tema === 'light' ? 'Claro' : 'Automático';
  return `<aside class="side" aria-label="Navegação"><div class="brand">${LOGO(34)}<span class="lbl">${APP}</span>
      <button class="side-tog" data-act="sideTog" aria-label="${S.sideMini ? 'Fixar a barra lateral aberta' : 'Recolher a barra lateral'}" title="${S.sideMini ? 'Fixar aberta' : 'Recolher'}">${ic('side', 18)}</button></div>
    <button class="me" data-act="perfil" aria-label="Seu perfil">${avatarHTML(40)}
      <span class="grow lbl"><b>${esc(nome.split(' ')[0])}</b><span class="tiny muted me-l">${ic('flame', 12)} ${plural(g.streak, 'dia', 'dias')} · ${ic('medal', 12)} ${g.conq.reduce((a, c) => a + c.tier, 0)}</span></span></button>
    ${SIDE.map(([t, items]) => [t, items.filter(([pg]) => (pg === 'corpo' ? areaOn('dieta') || areaOn('saude') : !['treino', 'leitura', 'devocional', 'escrita', 'estudos'].includes(pg) || areaOn(pg)))]).filter(([, it]) => it.length).map(([t, items]) => `<span class="side-t lbl">${t}</span>${items.map(([k, n, i]) => { const pg = k === 'corpo' ? corpoPg() : k === 'progresso' ? 'semana' : k, on = (AREA_GRUPO[ativo] || ativo) === k;
      return `<button class="side-i ${on ? 'on' : ''}" data-page="${pg}" ${on ? 'aria-current="page"' : ''} title="${n}">${ic(i, 18)}<span class="lbl">${n}</span>${k === 'inicio' && g.streak ? `<em class="lbl">${ic('flame', 12)}${g.streak}</em>` : ''}</button>`; }).join('')}`).join('')}
    <button class="side-i" data-act="buscar" title="Buscar">${ic('search', 18)}<span class="lbl">Buscar</span></button>
    <button class="side-note" data-page="devocional"><span class="eyebrow">Versículo do dia</span><span class="vtxt">“${esc(v[1])}”</span><b>${esc(v[0])}</b></button>
    <div class="side-foot"><button class="side-i ${ativo === 'ajustes' ? 'on' : ''}" data-page="ajustes" title="Ajustes">${ic('gear', 18)}<span class="lbl">Ajustes</span></button>
      <button class="side-i tema" data-act="temaCiclo" title="Tema: ${temaNome}" aria-label="Tema: ${temaNome}. Trocar">${ic(temaIc, 18)}<span class="lbl">${temaNome}</span></button></div></aside>`;
}

function render() {
  const app = $('#app');
  if (S.auth === 'loading') { app.innerHTML = `<div class="loading">${LOGO(72)}<span>${APP}</span></div>`; return; }
  if (S.auth === 'out') { app.innerHTML = loginView(); return; }
  if (S.recuperar) { app.innerHTML = novaSenhaView(); return; }
  const view = VIEWS[S.page] || VIEWS.inicio, novo = S.page !== S.lastPage, y = novo ? 0 : scrollY, ativo = NAV_DE[S.page] || S.page, g = game();
  S.lastPage = S.page;
  const tr = areaOn('treino') ? NAV[3] : [['leitura', 'Leitura', 'book'], ['devocional', 'Devocional', 'cross'], ['escrita', 'Escrita', 'pen']].find(([k]) => areaOn(k)) || ['metas', 'Metas', 'target'];
  document.documentElement.dataset.accent = cfg().accent; document.documentElement.dataset.fs = cfg().fonte;
  const navAtivo = tr[0] === S.page ? S.page : ativo;
  const nav = [NAV[0], NAV[1], NAV[2], tr, NAV[4]].map((n) => n ? `<button class="nav-i ${navAtivo === n[0] ? 'on' : ''}" data-page="${n[0]}" ${navAtivo === n[0] ? 'aria-current="page"' : ''}><span class="nav-ic">${ic(n[2])}</span><span class="nav-l">${n[1]}</span></button>`
    : `<button class="nav-plus" data-act="rapido" aria-label="Registrar algo">${ic('plus', 26)}</button>`).join('');
  app.innerHTML = `${!S.online ? '<div class="banner">Sem internet. Os registros ficam guardados e sobem quando voltar.</div>' : ''}
    ${LOCAL && !S.hideLocal ? '<div class="banner">Modo local (servidor não conectado). <button class="link" data-act="ocultarAviso">Ok</button></div>' : ''}
    <div class="shell ${S.sideMini ? 'mini' : ''}">${sidebar(S.page === 'ano' ? 'devocional' : S.page)}<div class="col">
    <header class="appbar"><div class="brand">${LOGO(28)}<span>${APP}</span></div><div class="app-acts"><button class="icon-btn" data-act="buscar" aria-label="Buscar em tudo">${ic('search', 18)}</button><button class="icon-btn" data-act="temaCiclo" aria-label="Trocar tema claro ou escuro">${ic(S.theme === 'dark' ? 'moon' : S.theme === 'light' ? 'sun' : 'auto', 18)}</button>
      <button class="lvl-chip" data-act="perfil" aria-label="Seu perfil: ${g.streak} dias de sequência">${ic('flame', 14)}<b>${g.streak}</b>${avatarHTML(28)}</button></div></header>
    <main class="page pg-${S.page} ${novo ? 'enter' : ''}">${S.page === 'ano' ? `<button class="back" data-page="devocional">${ic('chev', 16)} Devocional</button>` : SUB.includes(S.page) ? `<button class="back" data-page="menu">${ic('chev', 16)} Menu</button>` : ''}${AREA_GRUPO[S.page] ? grupoTabs(S.page) : ''}${view()}</main></div></div>
    <nav class="nav" aria-label="Abas">${nav}</nav>`;
  if (S.page === 'inicio') equilibrarInicio();
  scrollTo(0, y);
  tourTalvez();
  if (S.page === 'inicio' && !S.bdayFesta && ehAniversario()) { S.bdayFesta = true; setTimeout(() => confetti(160), 700); }
}

function loginView() {
  const criar = S.authMode === 'criar';
  return `<main class="login enter">${LOGO(88)}<h1>${APP}</h1>
    <p class="muted">Hábitos, treino, leitura, fé e escrita.<br>Um dia de cada vez.</p>
    <form class="card" data-form="login"><label>E-mail<input name="email" type="email" required autocomplete="email"></label>
    <label>Senha<input name="password" type="password" required minlength="${criar ? 8 : 6}" autocomplete="${criar ? 'new-password' : 'current-password'}">${criar ? '<span class="tiny muted">Pelo menos 8 caracteres, com letras e números.</span>' : ''}</label>
    <p class="err" role="alert">${esc(S.authErr || '')}</p><button class="btn wide">${criar ? 'Criar conta' : 'Entrar'}</button>
    <div class="row-between"><button type="button" class="link" data-act="trocarLogin">${criar ? 'Já tenho conta' : 'Criar conta'}</button>${criar ? '' : '<button type="button" class="link" data-act="esqueci">Esqueci a senha</button>'}</div></form><p class="tiny muted versao">Versão ${VERSAO}</p></main>`;
}

/* espera no máximo ms; depois desiste com o erro 'tempo' (para nunca ficar parado sem resposta) */
const comLimite = (p, ms) => Promise.race([p, new Promise((_, nao) => setTimeout(() => nao(new Error('tempo')), ms))]);
const VERSAO = '32'; // igual ao número do CACHE em sw.js
FORMS.login = async (v) => {
  S.authErr = '';
  if (S.authMode === 'criar' && (v.password.length < 8 || !/[a-z]/i.test(v.password) || !/\d/.test(v.password))) { S.authErr = 'Use uma senha com pelo menos 8 caracteres, com letras e números.'; render(); return; }
  const bt = $('form[data-form="login"] .btn'); if (bt) { bt.disabled = true; bt.textContent = S.authMode === 'criar' ? 'Criando…' : 'Entrando…'; }
  let data, error;
  try {
    const fn = S.authMode === 'criar' ? sb.auth.signUp({ email: v.email, password: v.password }) : sb.auth.signInWithPassword({ email: v.email, password: v.password });
    ({ data, error } = await comLimite(fn, 15000));
  } catch (e) { error = e; }
  if (error) { S.authErr = error.message === 'tempo' ? 'O servidor não respondeu. Confira a internet e tente de novo. Se continuar, feche e abra o app.' : erroAuth(error); render(); return; }
  if (!data.session) { S.authErr = 'Conta criada. Confirme pelo link que chegou no seu e-mail e depois entre.'; S.authMode = ''; render(); }
};

/* ---- modal (folha que sobe de baixo) ---- */
function openModal(title, html) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-h"><h2 id="modal-t" class="serif">${esc(title)}</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></div><div class="modal-b">${html}</div>`;
  if (!m.open) m.showModal();
  const f = m.querySelector('[autofocus]'); if (f) f.focus();
}
function closeModal() { const m = $('#modal'); if (m.open) m.close(); }

Object.assign(ACT, {
  fechar: closeModal,
  ocultarAviso: () => { S.hideLocal = true; render(); },
  trocarLogin: () => { S.authMode = S.authMode === 'criar' ? '' : 'criar'; S.authErr = ''; render(); },
  esqueci: async () => {
    const email = $('form[data-form="login"] [name=email]').value;
    if (!email) { S.authErr = 'Digite seu e-mail acima primeiro.'; render(); return; }
    let error; try { ({ error } = await comLimite(sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }), 15000)); } catch (e) { error = e; }
    if (error?.message === 'tempo') { S.authErr = 'O servidor não respondeu. Confira a internet e tente de novo.'; render(); return; }
    S.authErr = error && /rate limit|too many|429/i.test(error.message + error.status) ? erroAuth(error) : 'Se esse e-mail tiver conta, vai chegar um link para criar uma senha nova. Confira também o spam.'; render();
  },
  rapido: () => {
    const lendo = books().find((b) => b.status === 'lendo'), tr = store.doc('session/treino');
    const q = (act, id, icon, t, sub) => `<button class="qbtn" ${act.startsWith('#') ? `data-page="${act.slice(1)}"` : `data-act="${act}"`} ${id ? `data-id="${id}"` : ''}>${ic(icon, 24)}<b>${t}</b><span class="tiny muted">${sub}</span></button>`;
    openModal('Registrar', `<div class="quick-grid">
      ${tr ? q('#sessao', '', 'gym', 'Continuar treino', 'em andamento') : q('iniciarTreino', '', 'gym', 'Começar treino', 'cronômetro e séries')}
      ${lendo ? q('iniciarLeitura', lendo.id, 'clock', 'Ler agora', 'cronômetro') : q('novoLivro', '', 'book', 'Novo livro', '')}
      ${lendo ? q('registrarLeitura', lendo.id, 'book', 'Páginas lidas', esc(lendo.title)) : ''}
      ${q('novoDevocional', '', 'cross', 'Devocional', 'livre')}${q('novaEntrada', 'prompt', 'pen', 'Escrever', 'pergunta do dia')}
      ${q('#habitos', '', 'habit', 'Hábitos', 'marcar os de hoje')}${q('treinoRapido', '', 'flame', 'Atividade', 'corrida, bike…')}${q('novaMeta', '', 'target', 'Nova meta', 'semana, mês ou ano')}</div>`);
  },
});

/* ---- eventos (delegação) ---- */
document.addEventListener('pointerdown', (e) => { S.tap = { x: e.clientX, y: e.clientY }; }, { passive: true });
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]'), p = e.target.closest('[data-page]');
  if (a && ACT[a.dataset.act]) { e.preventDefault(); if (a.disabled) return; ACT[a.dataset.act](a.dataset.id, a); return; }
  if (p) { closeModal(); if (!['habitos', 'inicio', 'dieta'].includes(p.dataset.page)) S.habDia = null; S.page = p.dataset.page; history.replaceState(null, '', '#' + S.page); render(); }
});
document.addEventListener('change', (e) => { const el = e.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-inp]'); if (el && CHG[el.dataset.inp]) CHG[el.dataset.inp](el); });
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f || !FORMS[f.dataset.form]) return;
  e.preventDefault();
  const v = {}; new FormData(f).forEach((val, k) => { v[k] = val; });
  FORMS[f.dataset.form](v, f);
});
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

/* relógio: cronômetros de treino/leitura e descanso, 1× por segundo, sem redesenhar a tela */
setInterval(() => {
  document.querySelectorAll('.tick[data-since]').forEach((el) => { el.textContent = mmss(Date.now() - Number(el.dataset.since)); });
  document.querySelectorAll('.tick[data-until]').forEach((el) => { el.textContent = mmss(Math.max(0, Number(el.dataset.until) - Date.now())); });
  tickRest(); tickEstudo(); tickTrabalho();
}, 1000);

/* ---- início ---- */
/* tema: automático, claro ou escuro (preferência deste aparelho) */
function applyTheme(t) { try { t = t ?? localStorage.getItem('dp-theme') ?? 'auto'; localStorage.setItem('dp-theme', t); } catch { t = t || 'auto'; }
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; S.theme = t; }
ACT.tema = (t) => { applyTheme(t); render(); };
ACT.temaCiclo = () => { const ord = ['auto', 'light', 'dark'], t = ord[(ord.indexOf(S.theme || 'auto') + 1) % 3]; applyTheme(t); render(); toast(`Tema: ${t === 'auto' ? 'automático (segue o aparelho)' : t === 'light' ? 'claro' : 'escuro'}`); };
/* barra lateral recolhida: só ícones; abre ao passar o mouse */
try { S.sideMini = localStorage.getItem('dp-side') === 'mini'; } catch { S.sideMini = false; }
ACT.sideTog = () => { S.sideMini = !S.sideMini; try { localStorage.setItem('dp-side', S.sideMini ? 'mini' : 'full'); } catch { /* sem armazenamento */ } render(); };
applyTheme();

async function boot() {
  const h = location.hash.slice(1); if (VIEWS[h]) S.page = h;
  if ('serviceWorker' in navigator) {
    /* versão nova instalada: recarrega uma vez para mostrá-la (não recarrega na primeira instalação nem no meio de um formulário) */
    const tinha = !!navigator.serviceWorker.controller; let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha || recarregou) return; recarregou = true;
      if ($('#modal')?.open) { toast('Versão nova pronta. Ela aparece quando você recarregar.'); return; } location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  }
  if (LOCAL) { S.auth = 'in'; store.load(); render(); celebrate(); return; }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') S.recuperar = true;
    const was = S.user?.id; S.user = session?.user || null; S.auth = S.user ? 'in' : 'out';
    if (S.user && S.user.id !== was) { store.load(); store.flush(); store.pull(); }
    render();
  });
  const { data } = await sb.auth.getSession();
  if (!data.session) { S.auth = 'out'; render(); }
  if ('serviceWorker' in navigator && 'PushManager' in window) navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => { S.pushOn = !!s; });
}
boot();
