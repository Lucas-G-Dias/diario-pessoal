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

/* tela do assistente */
function guiaHabitos(area) {
  const ja = new Set(habits().map((h) => semAcento(h.name))), itens = LIB_HAB.map((x, i) => [i, ...x]).filter(([, a]) => !area || a === area);
  return `<div class="guia-hab"><div class="guia-dicas"><b>Como criar um hábito que dura</b><ol>
      <li><b>Comece mínimo.</b> Uma versão tão pequena que dá para fazer até no pior dia.</li>
      <li><b>Ligue a algo que você já faz.</b> "Depois de [rotina], eu vou [hábito]."</li>
      <li><b>Comemore na hora.</b> Um "isso!" por dentro já conta.</li>
      <li><b>Nunca falhe duas vezes.</b> Falhar um dia não estraga o hábito; o que atrapalha é deixar virar costume.</li>
      <li><b>Paciência.</b> Leva em média 66 dias para ficar automático, mas varia de 18 a mais de 200. Escolha 1 a 3 por vez.</li></ol></div>
    <div class="hab-chips guia-areas"><button class="chip ${area ? '' : 'on'}" data-act="guiaArea" data-id="">Todos</button>${AREAS_HAB.map(([k, n, i]) => `<button class="chip ${area === k ? 'on' : ''}" data-act="guiaArea" data-id="${k}">${ic(i, 13)} ${n}</button>`).join('')}</div>
    <div class="guia-lista">${itens.map(([i, , nome, min, anc, , , pq]) => `<div class="guia-item"><div class="grow"><b>${esc(nome)}</b><span class="tiny"><b>Mínimo:</b> ${esc(min)} · <b>Gatilho:</b> ${esc(anc)}</span><span class="tiny muted">${esc(pq)}</span></div>
      ${ja.has(semAcento(nome)) ? `<span class="tag ok">${ic('check', 12)} já tem</span>` : `<button class="btn-sm" data-act="guiaUsar" data-id="${i}">${ic('plus', 13)} Usar</button>`}</div>`).join('')}</div>
    <button class="btn ghost wide" data-act="novoHabito">${ic('plus', 14)} Criar um hábito do meu jeito</button></div>`;
}
Object.assign(ACT, {
  guiaHabitos: () => openModal('Escolher hábitos', guiaHabitos(S.guiaArea || '')),
  guiaArea: (k) => { S.guiaArea = k; openModal('Escolher hábitos', guiaHabitos(k)); },
  guiaUsar: (i) => { const [, nome, min, anc, hora, vezes, pq] = LIB_HAB[Number(i)];
    openModal('Novo hábito', formHabito({ name: nome, minima: min, ancora: anc, time: hora, target: vezes, porque: pq })); },
});
/* "nunca falhe duas vezes": ontem falhou e hoje ainda não fez */
const falhouOntem = (h) => { const o = addDays(today(), -1); return habitDueOn(h, o) && !hDone(h, habitsDone(o)) && (!h.created || h.created <= o); };
