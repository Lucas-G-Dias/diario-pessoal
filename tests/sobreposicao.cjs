/* Revisão de sobreposição: abre todas as telas (e as abas do Devocional) em 6 larguras e acusa texto, botão ou campo
   que fica em cima de outro. Uso: python3 -m http.server 8765  (na pasta do projeto)  e depois  node tests/sobreposicao.cjs */
const { chromium } = require('playwright');
const OUT = process.argv[2] || '/tmp'; // pasta para os prints (opcional)
const URL_APP = process.argv[3] || 'http://localhost:8765/';
const WIDTHS = [360, 390, 768, 1024, 1280, 1440];
const PAGES = ['inicio', 'habitos', 'treino', 'leitura', 'devocional', 'escrita', 'saude', 'dieta', 'semana', 'metas', 'conquistas', 'menu', 'ajustes', 'ano', 'sessao', 'meuano', 'estudos', 'trabalho', 'analises', 'agenda'];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 860 } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.route('**/js/00-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "const SB_URL='',SB_KEY='',VAPID='';" }));
  await p.goto(URL_APP); await p.waitForTimeout(900);
  await p.evaluate(() => {
    const t = today(), W = (k, v) => store.set(k, v, true); W('config/main', { name: 'Lucas Dias', birth: '1995-03-10', tourDone: true, altura: 178 }); W('config/agenda', { urls: ['https://calendar.google.com/calendar/ical/teste/basic.ics'] }); S.agenda = { v: 2, em: Date.now(), antes: 31, depois: 62, falhas: [], ev: [{ t: 'Reunião com nome bem comprido para testar quebra de linha', local: 'Rua das Flores, 120', desc: '', dia: false, cal: 0, ini: new Date(t + 'T11:00:00').toISOString(), fim: new Date(t + 'T12:00:00').toISOString() }, { t: 'Culto', local: '', desc: '', dia: false, cal: 1, ini: new Date(t + 'T19:30:00').toISOString(), fim: new Date(t + 'T21:00:00').toISOString() }] }; { const rf = dietaCfg().refeicoes; W('dietalog/' + t, { r: { [rf[0].id]: 'fora', [rf[1].id]: 'pulei' }, motivos: { [rf[0].id]: 'Comi a mais', [rf[1].id]: 'Compromisso' }, notas: { [rf[0].id]: 'Um pedaço de palha italiana depois do café com a família, e mais um copo de suco' } }); W('empresas/e1', { nome: 'Ministério da Comunicação', cor: '#bf5af2' }); W('empresas/e2', { nome: 'Menino da Palha', cor: '#30b158' }); } W('medidas/m1', { date: addDays(t, -9), peso: 82 }); W('medidas/m2', { date: t, peso: 81.4 }); W('exames/e1', { date: t, lab: 'Fleury', itens: { glicose: 92, ldl: 140 } }); W('config/dieta', { refeicoes: DIETA_PADRAO.map(([id, nome, hora]) => ({ id, nome, hora, dias: 'todos' })), agua: 8, desde: addDays(t, -5) }); W('dietalog/' + t, { r: { cafe: 'ok', lanche1: 'fora' }, agua: 3 });
    [['O Temor do sábio', 'Patrick Rothfuss', 1000, 'lendo', 340], ['O nome do vento', 'Patrick Rothfuss', 656, 'lido', 656], ['Hábitos Atômicos', 'James Clear', 320, 'quero', 0], ['A Meta', 'Eliyahu Goldratt', 400, 'quero', 0]]
      .forEach(([title, author, pages, status, page], i) => W('books/b' + i, { title, author, pages, status, page, color: SPINES[(i * 3) % 10], updated: 10 - i, finished: status === 'lido' ? addDays(t, -5) : '' }));
    W('habits/h1', { name: 'Beber água', days: [], target: 8, color: HCORES[3], created: addDays(t, -40) }); W('habits/h2', { name: 'Meditar 10 minutos todos os dias pela manhã', days: [], color: HCORES[0], created: addDays(t, -40) });
    for (let i = 1; i < 40; i++) { const d = addDays(t, -i); W('reading/' + d, { pages: 15 + i % 9 }); W('habitlog/' + d, { ids: { h1: 8, h2: i % 3 > 0 } });
      if (i % 3 === 0) W('workouts/w' + i, { date: d, name: 'Ficha A · Peito e tríceps', type: 'Musculação', min: 50, ex: [{ id: 'supino-reto', sets: [{ kg: 60 + i, reps: 10 }] }], volume: 2000, prs: i % 9 ? [] : [{ ex: 'supino-reto', kind: 'peso', val: 60 + i }] });
      if (i % 4 === 0) W('journal/j' + i, { date: d, mood: 4, text: 'Dia produtivo.', words: 2 }); }
    W('routines/r1', { name: 'Ficha A · Peito e tríceps', ex: ['supino-reto', 'crucifixo', 'triceps-pulley'], color: HCORES[1] });
    W('goals/g1', { kind: 'treinos', target: 16, period: 'mes', created: t.slice(0, 7) + '-01' });
    const s = addDays(t, -5); W('plano/ano', { start: s, ancoras: [{ idx: 0, data: s }], pv: {} }); W('bible/main', { plan: 'ano', read: {} });
    W('session/treino', { start: Date.now() - 600000, name: 'Ficha A', ex: [{ id: 'supino-reto', sets: [{ kg: 60, reps: 10, done: true }, { kg: '', reps: '', done: false }] }] });
    delete store.docs['config/seen']; GAME = null; STATS.clear(); celebrate(); S.anoDia = 3;
  });
  const report = [];
  const telas = [...PAGES.filter((x) => x !== 'devocional').map((x) => [x]), ['devocional', 'hoje'], ['devocional', 'plano'], ['devocional', 'oracao']];
  for (const w of WIDTHS) {
    await p.setViewportSize({ width: w, height: w < 800 ? 860 : w === 1280 ? 720 : w === 1024 ? 680 : 900 });
    for (const [pg, tab] of telas) {
      await p.evaluate(([x, t]) => { closeModal(); document.getElementById('tour')?.remove(); if (t) S.devTab = t; S.page = x; S.lastPage = ''; render(); }, [pg, tab]); await p.waitForTimeout(120);
      const r = await p.evaluate(() => {
        const vis = (e) => { if ([...document.querySelectorAll('details:not([open])')].some((d) => d !== e && d.contains(e) && !d.querySelector('summary').contains(e))) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
        const els = [...document.querySelectorAll('#app *')].filter((e) => !e.closest('svg') && !e.closest('.nav') && (e.matches('input, textarea, select, button, img') || (e.childElementCount === 0 && e.textContent.trim()))).filter(vis)
          .map((e) => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width > 2 && b.height > 2);
        const out = [];
        for (let a = 0; a < els.length; a++) for (let c = a + 1; c < els.length; c++) {
          const [e1, b1] = els[a], [e2, b2] = els[c]; if (e1.contains(e2) || e2.contains(e1)) continue;
          const x = Math.min(b1.right, b2.right) - Math.max(b1.left, b2.left), y = Math.min(b1.bottom, b2.bottom) - Math.max(b1.top, b2.top);
          if (x > 3 && y > 3 && x * y > 0.2 * Math.min(b1.width * b1.height, b2.width * b2.height)) {
            const nome = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (e.textContent || e.value || e.placeholder || '').trim().slice(0, 18) + '"');
            out.push(nome(e1) + ' × ' + nome(e2));
          }
        }
        /* cartões encostados ou um por cima do outro (bordas) */
        const cards = [...document.querySelectorAll('main .card')].filter((e) => e.offsetParent && !e.closest('dialog')).map((e) => [e, e.getBoundingClientRect()]);
        for (let a = 0; a < cards.length; a++) for (let c = a + 1; c < cards.length; c++) { const [e1, b1] = cards[a], [e2, b2] = cards[c]; if (e1.contains(e2) || e2.contains(e1)) continue;
          const hx = Math.min(b1.right, b2.right) - Math.max(b1.left, b2.left), dy = Math.max(b2.top - b1.bottom, b1.top - b2.bottom), dx = Math.max(b2.left - b1.right, b1.left - b2.right), vy = Math.min(b1.bottom, b2.bottom) - Math.max(b1.top, b2.top);
          if ((hx > 20 && dy < 8) || (vy > 20 && dx < 8 && dx > -9999 && hx <= 20)) out.push('cartões colados: ' + (e1.className.split(' ').slice(0, 3).join('.')) + ' / ' + (e2.className.split(' ').slice(0, 3).join('.'))); }
        /* botão ou texto que sai pela borda do próprio cartão */
        for (const c of document.querySelectorAll('main .card')) { if (!c.offsetParent || c.closest('dialog')) continue; const cb = c.getBoundingClientRect();
          for (const e of c.querySelectorAll('button, a, b, strong, input')) { if (!e.offsetParent || e.closest('details:not([open])')) continue; const eb = e.getBoundingClientRect();
            if (eb.width && (eb.right > cb.right + 2 || eb.left < cb.left - 2)) { out.push('sai do cartão: ' + (e.textContent || e.className).trim().slice(0, 30)); break; } } }
        /* barra lateral cortando itens */
        const side = document.querySelector('.side'); if (side && getComputedStyle(side).display !== 'none' && side.scrollHeight > side.clientHeight + 2) out.push('barra lateral não cabe na altura: ' + side.scrollHeight + ' > ' + side.clientHeight);
        return [...new Set(out)].slice(0, 5);
      });
      if (r.length) report.push(`${w}px ${pg}${tab ? '/' + tab : ''}: ${r.join(' | ')}`);
    }
  }
  console.log(report.length ? report.join('\n') : 'nenhuma sobreposição'); console.log('errors:', errs); await b.close();
})();
