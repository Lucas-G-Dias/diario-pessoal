/* ============ Assistente de hábitos: ajuda a escolher, com versão mínima, gatilho ("depois de…") e o porquê ============
   Baseado em: Lally (UCL) — hábito leva em média 66 dias e varia muito; falhar um dia não estraga; gatilho fixo ajuda.
   Tiny Habits (BJ Fogg) — "Depois de [rotina], eu vou [versão mínima]" e comemorar. Fontes em docs/boas-praticas.md.
   Hábito ganha os campos: ancora (depois de…), minima (versão mínima) e porque. */
const AREAS_HAB = [['sono', 'Sono', 'moon'], ['corpo', 'Saúde e corpo', 'pulse'], ['fe', 'Fé', 'cross'], ['mente', 'Mente e foco', 'sparkle'],
  ['estudo', 'Estudo', 'book'], ['casa', 'Casa e organização', 'home'], ['relacoes', 'Pessoas', 'heart'], ['financas', 'Finanças', 'chart']];
/* [área, nome, versão mínima, gatilho, horário, vezes, por que funciona] */
const LIB_HAB = [
  ['sono', 'Dormir 7 horas ou mais', 'Deitar no mesmo horário', 'Depois de escovar os dentes à noite', '22:30', 1, 'A recomendação para adultos é de 7 horas ou mais por noite, com regularidade.'],
  ['sono', 'Celular fora do quarto', 'Deixar o celular carregando na sala', 'Depois de ligar o despertador', '22:00', 1, 'Tirar a tentação do alcance custa menos força de vontade do que resistir a ela.'],
  ['sono', 'Arrumar a roupa do dia seguinte', 'Separar só a camisa', 'Depois do jantar', '21:00', 1, 'Decidir na véspera tira uma escolha da manhã, quando a pressa atrapalha.'],
  ['corpo', 'Beber água', 'Um copo ao acordar', 'Depois de levantar da cama', '', 8, 'Ligar a algo que você já faz todo dia (acordar, refeições) torna o hábito automático mais rápido.'],
  ['corpo', 'Caminhar 30 minutos', 'Calçar o tênis e sair 5 minutos', 'Depois do almoço', '', 1, 'A OMS recomenda de 150 a 300 minutos de atividade moderada por semana.'],
  ['corpo', 'Alongar', '1 alongamento de 30 segundos', 'Depois de levantar da cama', '07:00', 1, 'Começar mínimo faz a ação acontecer mesmo nos dias ruins; o resto vem junto.'],
  ['corpo', 'Comer frutas e verduras', '1 porção no almoço', 'Depois de me servir no almoço', '', 1, 'A OMS recomenda pelo menos 400 g de frutas e hortaliças por dia.'],
  ['sono', 'Luz do dia pela manhã', '5 minutos na janela ou na rua', 'Depois de tomar o café', '07:30', 1, 'A luz natural de manhã ajuda a regular o relógio do corpo e o sono da noite.'],
  ['fe', 'Agradecer por 3 coisas', 'Uma coisa só', 'Depois de deitar', '22:30', 1, 'Escrever motivos de gratidão é simples e cabe no fim do dia.'],
  ['corpo', 'Treino de força', 'Vestir a roupa de treino', 'Depois do trabalho', '18:00', 1, 'A OMS recomenda fortalecer os músculos em 2 ou mais dias por semana.'],
  ['fe', 'Ler a Bíblia', 'Ler 1 versículo', 'Depois do café da manhã', '07:00', 1, 'Um horário e um lugar fixos viram o gatilho do hábito.'],
  ['fe', 'Orar', 'Uma frase de gratidão a Deus', 'Depois de acordar', '06:30', 1, 'Pequeno e no mesmo momento todo dia é mais fácil de manter do que longo e às vezes.'],
  ['fe', 'Memorizar um versículo por semana', 'Repetir o versículo 1 vez', 'Depois de escovar os dentes', '', 1, 'Repetir e recordar ao longo dos dias fixa melhor do que reler muitas vezes num dia só.'],
  ['mente', 'Planejar o dia seguinte', 'Anotar a 1 prioridade de amanhã', 'Depois do jantar', '21:30', 1, 'Escrever quando e o que vai fazer aumenta a chance de fazer.'],
  ['mente', 'Escrever uma linha por dia', 'Uma frase sobre o dia', 'Depois de deitar', '22:30', 1, 'Pouco texto, todo dia, mantém o hábito vivo sem cansar.'],
  ['mente', 'Tempo sem celular', '10 minutos sem tela', 'Depois de chegar em casa', '', 1, 'Trocar o gatilho (a notificação) por um combinado com você mesmo.'],
  ['estudo', 'Estudar com foco', '1 bloco de 25 minutos', 'Depois do café', '19:00', 1, 'Testar-se e espaçar o estudo no tempo são as técnicas com mais evidência.'],
  ['estudo', 'Ler um livro', 'Ler 1 página', 'Depois de deitar', '22:00', 1, 'A versão mínima (1 página) faz o hábito sobreviver aos dias corridos.'],
  ['estudo', 'Revisar o que estudou', 'Responder 3 perguntas sem olhar', 'Depois de abrir o material', '', 1, 'Recordar sem consultar (testar-se) fixa mais do que reler ou grifar.'],
  ['casa', 'Louça limpa antes de dormir', 'Lavar 1 prato', 'Depois do jantar', '21:00', 1, 'Começar por pouco quebra a resistência; quase sempre você faz mais.'],
  ['casa', 'Arrumar a cama', 'Esticar o lençol', 'Depois de levantar', '07:00', 1, 'Uma vitória pequena logo cedo puxa as próximas.'],
  ['casa', 'Organizar 10 minutos', 'Guardar 3 coisas', 'Depois de chegar em casa', '', 1, 'Pouco e todo dia evita a arrumação grande e cansativa.'],
  ['relacoes', 'Ligar para alguém querido', 'Mandar uma mensagem', 'Depois do almoço de domingo', '', 1, 'Marcar o momento transforma "um dia eu ligo" em ação.'],
  ['relacoes', 'Tempo de qualidade em família', '15 minutos sem celular', 'Depois do jantar', '20:00', 1, 'Um horário combinado protege o tempo das outras demandas.'],
  ['financas', 'Anotar os gastos do dia', 'Anotar o maior gasto', 'Depois do jantar', '21:00', 1, 'Acompanhar dá retorno sobre o progresso, o que sustenta a meta.'],
  ['financas', 'Guardar um valor por semana', 'Separar qualquer valor', 'Depois de receber', '', 1, 'Automatizar ou fixar o momento tira a decisão do caminho.'],
];

/* dicas de como criar um hábito que dura (base: Lally/UCL e Tiny Habits; fontes em docs/boas-praticas.md) */
const DICAS_HAB = `<details class="guia-dicas"><summary><b>Como escolher e manter um hábito</b> <span class="tiny muted">5 dicas da pesquisa</span></summary><ol>
  <li><b>Comece mínimo.</b> Uma versão tão pequena que dá para fazer até no pior dia.</li>
  <li><b>Ligue a algo que você já faz.</b> "Depois de [rotina], eu vou [hábito]."</li>
  <li><b>Comemore na hora.</b> Um "isso!" por dentro já conta.</li>
  <li><b>Nunca falhe duas vezes.</b> Falhar um dia não estraga o hábito; o que atrapalha é deixar virar costume.</li>
  <li><b>Paciência e foco.</b> Leva em média 66 dias para ficar automático, mas varia de 18 a mais de 200. Escolha 1 a 3 por vez.</li></ol></details>`;
const temHabito = (nome) => habits().find((h) => semAcento(h.name) === semAcento(nome));

/* aba Biblioteca: os hábitos da pesquisa, todos fora do seu dia; um toque adiciona */
function bibliotecaHab(area) {
  const itens = LIB_HAB.map((x, i) => [i, ...x]).filter(([, a]) => !area || a === area), novos = activeHabits().filter((h) => h.created === today()).length;
  return `${DICAS_HAB}${novos >= 3 ? `<p class="card dica-hab tiny">${ic('sparkle', 13)} Você já adicionou ${novos} hoje. Começar com poucos ajuda a manter; dá para voltar aqui depois.</p>` : ''}
    <div class="hab-chips guia-areas"><button class="chip ${area ? '' : 'on'}" data-act="guiaArea" data-id="">Todos · ${LIB_HAB.length}</button>${AREAS_HAB.map(([k, n, i]) => `<button class="chip ${area === k ? 'on' : ''}" data-act="guiaArea" data-id="${k}">${ic(i, 13)} ${n}</button>`).join('')}</div>
    <div class="guia-lista">${itens.map(([i, a, nome, min, anc, hora, vezes, pq]) => { const h = temHabito(nome);
      return `<div class="card guia-item ${h ? 'tem' : ''}"><span class="bl-ic" style="--c:var(--brand)">${ic(AREAS_HAB.find((x) => x[0] === a)[2], 15)}</span><div class="grow"><b>${esc(nome)}</b>
        <span class="tiny"><b>Mínimo:</b> ${esc(min)}</span><span class="tiny"><b>Gatilho:</b> ${esc(anc)}${hora ? ` · ${hora}` : ''}${vezes > 1 ? ` · ${vezes}× ao dia` : ''}</span><span class="tiny muted">${esc(pq)}</span></div>
        ${h ? `<button class="btn-sm ghost" data-act="editarHabito" data-id="${h.id}">${ic('check', 13)} No seu dia</button>` : `<button class="btn-sm" data-act="bibAdd" data-id="${i}">${ic('plus', 13)} Adicionar</button>`}</div>`; }).join('')}</div>
    <button class="card guia-proprio" data-act="habTab" data-id="proprio">${ic('pen', 16)}<span class="grow"><b>Não achou o seu?</b><span class="tiny muted">Crie um hábito do seu jeito</span></span>${ic('chev', 14)}</button>`;
}
/* aba Personalizado: criar um hábito diferente */
const proprioHab = () => `<section class="card"><span class="eyebrow">Hábito personalizado</span><p class="muted">Escreva como uma receita: <b>"Depois de [algo que você já faz], eu vou [hábito]"</b>, e defina a versão mínima para os dias difíceis.</p>${formHabito()}</section>${DICAS_HAB}`;
Object.assign(ACT, {
  habTab: (k) => { S.habTab = k; S.page = 'habitos'; S.lastPage = ''; closeModal(); render(); },
  guiaHabitos: () => ACT.habTab('biblioteca'),
  guiaArea: (k) => { S.guiaArea = k; render(); },
  guiaUsar: (i) => ACT.bibAdd(i),
  bibAdd: (i) => { const [, nome, min, anc, hora, vezes, pq] = LIB_HAB[Number(i)]; if (temHabito(nome)) return; S.habTab = 'biblioteca';
    store.set('habits/' + uid(), { name: nome, minima: min, ancora: anc, time: hora, target: vezes, porque: pq, days: [], color: HCORES[habits().length % HCORES.length], created: today() });
    haptic(12); toast(`${nome} entrou no seu dia. Para ajustar horário ou dias, toque em "No seu dia".`); },
});
/* "nunca falhe duas vezes": ontem falhou e hoje ainda não fez */
const falhouOntem = (h) => { const o = addDays(today(), -1); return habitDueOn(h, o) && !hDone(h, habitsDone(o)) && (!h.created || h.created <= o); };
