# Ritmo: mapa do projeto

**Ritmo** (antes "Diário Pessoal"): PWA pessoal com hábitos, treino (musculação), leitura, devocional, escrita, dieta, saúde, metas e conquistas, tudo gamificado (sequência com escudos e
76 medalhas em 4 níveis; o XP é calculado por dentro mas não aparece na tela) e com lembretes por push. HTML + JS puro, sem build. Publicado pelo GitHub Pages.
Dados no Supabase (projeto `kvywtrdukwevesgbjghd`, São Paulo; login por e-mail e senha, tabela `docs` por usuário).
Sem `SB_URL` em `js/00-config.js`, roda em modo local. Toda a interface em português do Brasil.

| Arquivo | Responsabilidade |
|---|---|
| `js/00-config.js` | URL e chave anon do Supabase, VAPID pública (só valores públicos) |
| `js/01-base.js` | utilidades, datas, ícones `ic()`, humor `moodIc()`, estado `S`, registros `ACT`/`FORMS`/`CHG`/`VIEWS` |
| `js/02-dados.js` | `store` (cache local + fila + sync; `set(path, data, silent)`), atalhos de cada coleção |
| `js/03-jogo.js` | XP por área, nível, sequência com escudos, missão do dia, conquistas (`CONQ`), `celebrate()` |
| `js/04-efeitos.js` | XP flutuante, confete, vibração, bipe, anel `ring()`, medalha `medalSVG()`, `progressBar()` |
| `js/04a-grafico.js` | `lineChart()` gráfico de linha interativo (toque/mouse mostra o ponto), usado em Saúde e exercícios |
| `js/05-inicio.js` | Início em mosaico (`.bento` de blocos `.card.bloco`, cabeçalho `tileHead()`): o dia (anel da missão + sequência), hábitos, Top 3, água (copo), leitura (−/+), refeições, devocional com versículo, treino, humor e energia, uma linha por dia (`dia/<data>`); liga/desliga em `config/main.inicio` |
| `js/06-habitos.js` | hábitos simples e com contagem, força do hábito, % hoje/7 dias/mês, pausar/retomar; campos `ancora` (gatilho "depois de…"), `minima` (versão mínima) e `porque` |
| `js/06a-habitos-guia.js` | aba Biblioteca de Hábitos (`bibliotecaHab()`, 1 toque adiciona) e Personalizado (`proprioHab()`); assistente de hábitos (`LIB_HAB` por área, com versão mínima, gatilho e porquê), dicas de como criar hábito, `falhouOntem()` para o aviso "não deixe falhar duas vezes" |
| `js/07-treino.js` | biblioteca `EXS`, 1RM (Epley), histórico por exercício, séries por músculo, recordes, aba Treino |
| `js/07a-animacoes.js` | boneco animado (SVG) por padrão de movimento (`MOV`, `EX_MOV`) e dicas de execução |
| `js/08a-treino-mais.js` | preferências por exercício (`config/exprefs`: descanso, faixa, anotação), sugestão de carga (progressão dupla), editar treino salvo |
| `js/08-sessao.js` | treino ao vivo (`session/treino`), descanso, finalizar com recordes, fichas, atividade rápida |
| `js/09-leitura.js` | livros, cronômetro (`session/leitura`), ritmo e previsão, citações, estante |
| `js/10-biblia.js` | livros e capítulos da Bíblia, planos de leitura, versículos do dia |
| `js/11-devocional.js` | devocional SOAP, plano bíblico, grade de capítulos, pedidos de oração |
| `js/10a-ano-dados.js` | dados do plano "Bíblia em um ano" (`ANO`: 312 dias, Salmos, livros) e resumos dos 66 livros (`LIVROS`) |
| `js/11a-ano.js` | plano bíblico guiado: `plano/ano.tipo` = 'livro' (um livro de cada vez, `planoLivro(ordemLivros, caps)`, diário em `livlog/`, devocional em `devos/liv-<i>`) ou o anual (`ANO.plan`, `anolog/`); use sempre `diasPlano()`, `anoN()`, `logPre()`, `psOf()`/`pvOf()` (null no plano livro). Bíblia em um ano: datas (âncoras, domingos livres), cartão do Devocional, dia guiado (completo/curto), domingo de revisão |
| `js/11c-devo-abas.js` | abas do Devocional: Calendário, Progresso (capítulos, constância, estante), Livros, Diário e Oração |
| `js/11b-ano-acoes.js` | ações do plano anual: concluir (cria `devos/` e marca `bible/main`), reorganizar, calendário, livros |
| `js/12a-saude.js` | Saúde: peso, medidas, pressão (`medidas/`), exames de sangue com faixas de referência (`exames/`, `EXAMES`) |
| `js/12b-dieta.js` | Dieta: plano de refeições (`config/dieta`), marcar no plano/fora/pulei por dia (`dietalog/<dia>`), água, adesão (no plano 1, fora 0,5, pulei 0) |
| `js/12c-dieta-editar.js` | Dieta: folha de cada refeição (marcar, anotar, editar, apagar), nova refeição, ajustes, modo "Editar plano" (`planoEditor()`, `S.dietaEdit`: linhas editáveis com lixeira, modelos de 3 a 6 refeições `MODELOS_DIETA`) |
| `js/12d-agua.js` | Água: ml do dia em `dietalog/<dia>` (`ml`, `goles` com hora; antigo `agua` em copos de 250 ml), meta e botões rápidos em `config/dieta` (`aguaMl`, `aguaRapido`), `aguaCard()` no Início e na Dieta, desfazer, quantidade personalizada (aceita vírgula) |
| `js/12e-estudos.js` | Estudos (`VIEWS.estudos`): matérias (`materias/`), sessões (`estudo/`) com cronômetro (`session/estudo`), revisões espaçadas em 1, 3, 7, 14 e 30 dias (`revisoesHoje()`), bloco `tileEstudos()` no Início |
| `js/12f-estudos-acoes.js` | Estudos: criar matéria, começar/terminar sessão com "teste-se" (`lembrei`), marcar revisão, aviso de pausa `tickEstudo()` (chamado no relógio de 16-boot.js) |
| `js/12g-trabalho.js` | Trabalho (`VIEWS.trabalho`): frentes (`empresas/`: empresa, projeto, ministério), registros (`trabalho/`), cronômetro (`session/trabalho`), escolha do tempo `tempoChips()` (Livre, Pomodoro 25/5, 30 min a 2h; fecha sozinho no fim), relatório `relatorioTempo()` por dia/semana/mês/ano (usado em Estudos) e barras `barrasTempo()`; a página Trabalho é um painel (período no topo, 3 números `.tp-kpis`, registros e divisão por frente em `mural`); bloco `tileTrabalho()` no Início |
| `js/12h-trabalho-acoes.js` | Trabalho: criar frente, começar/parar/trocar, lançar tempo à mão, `tickTrabalho()` (fim do tempo e avisos do Pomodoro) |
| `js/12i-dieta-desvios.js` | Dieta: ao marcar fora do plano ou pulei, janela "o que foi diferente / o que aconteceu" (`dietaDetalhe`, atalhos `MOTIVOS_DIETA`, `dietalog/<dia>.motivos` e `.notas`); cartão "Onde estou escapando" (`cardDesvios()`, 30 dias) |
| `js/12j-agenda.js` | Agenda: endereços iCal secretos em `config/agenda.urls` (Ajustes → Agenda, `ajustesAgenda()`), busca pela função `agenda` do Supabase (`agendaCarregar()`, guarda 10 min em `S.agenda` e `localStorage` `dp-agenda`), bloco `tileAgenda()` no Início (só o dia; toque abre a página Agenda); tela "Tarefas feitas" (`tarefasFeitasHTML()`, desfazer) |
| `js/12k-agenda-pagina.js` | Agenda completa (`VIEWS.agenda`, na barra lateral em Hoje e no Menu): `S.agVis` dia/semana/mês e `S.agData`, detalhes do compromisso (`agVer`: horário, local com mapa, descrição), cor por agenda `AG_CORES`, "Novo no Google Agenda" e "Abrir no Google" (o endereço iCal só lê); a função busca 31 dias atrás e 62 à frente (`antes`/`depois`, `S.agenda.v === 2`) |
| `js/12l-tarefas.js` | Tarefas: etiquetas personalizadas (`config/tarefas.tags`: `id`, `nome`, `cor` de `TAG_CORES`; tarefa ganha `tag`), `tarefaLinha()`, `tagChips()` para a etiqueta da nova (`S.tfTagNova`), janela "Tarefas" (`tarefasModalHTML()`, filtro `S.tfFiltro`, editar `S.tfEdit`, gerenciar `S.tfTags`; `tfRefresh()` redesenha sem fechar). No Início só 3 tarefas (não feitas primeiro, `tarefasOrdem()`) e "Ver todas" |
| `js/12-escrita.js` | diário: humor, gratidão, pergunta do dia, contagem de palavras |
| `js/13-metas.js` | metas (repetem por semana/mês/ano), `statsOf(período)`, relatório mês a mês, barras de 6 meses |
| `js/13b-meu-ano.js` | Meu <ano> (`VIEWS.meuano`, `anoPlano()`: de novembro em diante planeja o ano seguinte): palavra do ano, áreas em bolhas (`mapaFoco`), metas do ano automáticas/número/etapas (`progressoMeta`, `FONTES`, `SUG_ANO`), 12 meses, revisão por trimestre (`planos/<ano>`) |
| `js/13c-meu-ano-acoes.js` | Meu ano: formulários e ações de áreas, metas, etapas, palavra e revisões; `numBR()` lê "78,5" e "10.000" |
| `js/13d-analises.js` | Análises (`VIEWS.analises`, Menu › Planejar): período `S.anPer` (semana, mês, trimestre, ano, personalizado `S.anDe`/`S.anAte`) e `S.anOff`, `periodoAn()` com o anterior para comparar, `analise(P)` junta tudo (hábitos um a um, dieta e motivos, água, humor/energia de `dia/`, treino, trabalho por frente, estudo por matéria, leitura, devocional, tarefas), "Em resumo" `frasesAn()` (padrão só com 3+ dias em cada grupo), mapa do período no trimestre e no ano |
| `js/13e-planejar.js` | Meu ano guiado: roda da vida (`RODA`, `planos/<ano>.roda.inicio` e `.t1`…`.t4`), visão "melhor eu possível", `proposito` e até 3 `valores` (`cardVisao()`), atalho `anoAnalises` para o ano em números; a retrospectiva ganhou `orgulho` e `quem` |
| `js/13a-semana.js` | Resumo da semana: comparação, destaques, revisão (`semana/<segunda>`) e foco da semana |
| `js/14-conquistas.js` | nível, medalhas, XP por área, recordes, mapa de atividade |
| `js/15-menu.js` | Menu (todas as áreas), Perfil (foto, nome, aniversário, frase; `avatarHTML()`) e Ajustes |
| `js/15a-extras.js` | arrastar para reordenar (`data-sort` + `data-sid` + `.drag`, campo `ord`), restaurar backup, busca em tudo |
| `js/15b-tour.js` | tour de boas-vindas (um cartão por área, `config/main.tourDone`) |
| `js/15c-conta.js` | conta: erros do login em português sem revelar se o e-mail existe (`erroAuth()`), tela de senha nova ao abrir o link de redefinir (`S.recuperar`, evento `PASSWORD_RECOVERY`), "Trocar senha" em Ajustes com opção de sair dos outros aparelhos |
| `js/15d-apagar.js` | apagar com escolha: "Apagar alguns dias" em Ajustes (período + áreas, prévia do que some, `registrosEntre()`), tocar num dia da grade do hábito marca/desmarca (`habDia`), "Limpar histórico" de um hábito |
| `js/16-boot.js` | `render()` com transição, navegação, folha de baixo, eventos, relógio de 1 s, início (sempre o último) |
| `css/base.css` · `telas.css` · `areas.css` · `motion.css` · `extras.css` · `mobile.css` · `painel.css` · `analises.css` | tokens, personalização e formulários · casca/Hábitos/Metas · demais áreas · animações · celular e tablet (< 1024 px) · mosaico do Início, Meu ano, Ajustes em seções e fonte mono · Análises, planejamento guiado, Agenda completa e etiquetas das tarefas |
| `icons/` · `docs/marca.html` | logo (`logo.svg`, PNGs do ícone) e guia da identidade visual |
| `sw.js` | offline e notificações; busca sempre perguntando ao servidor (`cache: 'no-cache'`), e 16-boot.js recarrega a tela uma vez quando uma versão nova assume (`controllerchange`, não recarrega com janela aberta) |
| `supabase/schema.sql` | tabelas e RLS |
| `supabase/functions/agenda` | lê as agendas da pessoa (só `config/agenda` dela, pela RLS) e devolve a janela pedida (`antes`/`depois` em dias, com título, local e descrição); `ics.ts` é o leitor iCal próprio (repetições, exceções, fusos), testável com `node --experimental-strip-types`; `colar-no-painel.ts` é a junção dos dois para publicar pelo painel (gere de novo se mudar) |
| `supabase/functions/lembretes` | lembretes push (pg_cron a cada 15 min); `plano.ts` tem a cópia compacta do plano anual para dizer a leitura do dia; resumo da semana no domingo 20h |

## Identidade
- Estilo Apple + painel em mosaico: fundo neutro, cartões de vidro (`.card` com `backdrop-filter`), cantos de 22px, Inter para o texto, JetBrains Mono (`--mono`) para rótulos (`.eyebrow`, `.bl-l`) e Newsreader itálico só para versículos, citações e escrita. Bloco feito (`.feito`) ganha brilho brasa.
- Marca: gradiente brasa (`--grad`). Cada área tem uma cor fixa em `AREAS` (03-jogo.js) e nos tokens; não invente cores novas.
- Celular e tablet (< 1024 px, `mobile.css`): cartões sólidos e barra de abas fixa com o + quadrado, no estilo do Diário do Bebê. Computador (≥1024px): barra lateral de vidro (`sidebar()` em 16-boot.js) e páginas em grade de 2 colunas (`.pg-<página>`).
- Tema: automático, claro ou escuro (`data-theme` no `<html>`), em Ajustes ou no botão de tema (barra lateral e topo).
- Barra lateral recolhível (`S.sideMini`, salvo em `localStorage` `dp-side`): só ícones, abre ao passar o mouse.
- Personalizar (Ajustes): `config/main.accent` (cor de destaque, `data-accent`), `fonte` (`data-fs`), `areas` (liga/desliga leitura, treino, devocional, escrita; use `areaOn(k)`), `inicio` (cartões do Início).
- Recomeçar (Ajustes): `RESET` em 15-menu.js lista os prefixos apagados por área; usa `store.delPrefixes()`.
- Capa do livro: foto reduzida para 300×450 em `covers/<id>`; `bookCover()` usa a foto se existir. Leitura mostra a estante por situação.
- Perfil: `config/main` (`name`, `birth`, `lema`) e foto reduzida para 320 px em `config/foto`.

## Padrões
- **Sempre responsivo**: toda tela precisa funcionar de 360 px (celular pequeno) a 1440 px (monitor), passando por tablet. Use `minmax(0, 1fr)` em grades, nada de largura fixa que vaze, e rode `node tests/responsivo.cjs` (com `python3 -m http.server 8765` aberto) antes de publicar: ele tem de dizer "nenhum vazamento".
- Início no computador largo (≥ 1280 px): `equilibrarInicio()` (05-inicio.js, chamado no fim de `render()` e ao redimensionar) mede cada bloco e põe na coluna mais curta, na ordem do número do `mural`.
- Cartões de alturas diferentes lado a lado no computador: use `mural([[1, htmlA], [3, htmlC]], [[2, htmlB], [4, htmlD]])` (01-base.js), duas colunas independentes sem buraco; o número é a ordem no celular. Devocional e Saúde usam colunas CSS em `.dev-body`.
- Testes antes de publicar: `node tests/responsivo.cjs` ("nenhum vazamento") **e** `node tests/sobreposicao.cjs` ("nenhuma sobreposição"). O de sobreposição também acusa cartões colados, botão ou texto que sai do próprio cartão e barra lateral que não cabe na altura (testa 1024×680 e 1280×720). Cartão de página no computador: a regra `.page[class*=pg-] > .card` zera a margem, então o espaço vem do `gap` da grade; não troque `display` da página para `block`.
- Boas práticas (hábitos, metas, estudos, saúde, leitura bíblica) e as fontes ficam em `docs/boas-praticas.md`; siga-as ao criar recursos novos.
- Respiro: no computador as páginas são grade com `gap: 20px` (não use margem nos cartões); formulários com `label` 16px e `.form-actions` 20px.
- Navegação: Progresso = Semana · Metas · Medalhas e Corpo = Dieta e água · Saúde (abas no topo, `AREA_GRUPO`/`GRUPO_ABAS` em 16-boot.js); Devocional com 3 abas (Hoje, Plano, Oração e diário); Ajustes em seções `details.ajs` (`S.ajOpen`).
- Sem XP na tela: não mostre "+N XP" nem nível; `floatXP()` só vibra. O que aparece é sequência e medalhas.
- Nome novo no escopo global: antes de criar `const`/`function`, confira que o nome não existe em outro arquivo (todos dividem o mesmo escopo; repetir quebra o app inteiro).
- Personalização, perfil e recomeçar valem igual no celular e no computador (mesmos dados, mesmo `config/main`).
- Caminhos: `config/main`, `config/seen`, `books/`, `quotes/`, `reading/<data>`, `habits/`, `habitlog/<data>`, `workouts/`, `routines/`,
  `exercises/`, `session/treino`, `session/leitura`, `goals/`, `devos/`, `bible/main`, `prayers/`, `journal/`, `covers/`, `config/foto`,
  `plano/ano`, `anolog/<dia>`, `anodom/<data>`, `session/ano`, `config/exprefs`, `medidas/`, `exames/`, `semana/<segunda>`, `config/dieta`, `dietalog/<dia>`, `dia/<data>`, `planos/<ano>` (com `retro`, `roda`, `visao`, `proposito`, `valores` e metas com `porque`, `obstaculo`, `seEntao`, `passo`, `tri`), `livlog/<i>`, `materias/`, `estudo/`, `session/estudo`, `empresas/`, `trabalho/`, `session/trabalho`, `config/agenda`, `config/tarefas` (etiquetas), `tarefas/` (outras tarefas abaixo do Top 3: `t`, `criado`, `feito`, `tag`; a não feita passa para o dia seguinte, `tarefasDoDia()` em 05-inicio.js).
- Número digitado pela pessoa (litros, quilos): campo `type="text" inputmode="decimal"` e troca de vírgula por ponto, porque no Brasil se digita "0,4".
- Dieta: refeição nova guarda `desde` (só conta a partir do dia em que entrou); apagar guarda `ate` (some do plano, histórico continua); dia na dieta = adesão de 80% ou mais.
- Plano anual "na ordem" (padrão; `plano/ano.ordem === false` mantém as datas): a primeira leitura não feita que ficou para trás vira a de hoje (`anoAncoras()` calcula âncoras virtuais, nada é gravado); `lembretes/index.ts` faz a mesma conta.
- Dias anteriores: `habDia()` é o dia que a tela mostra (`S.habDia`, até 30 dias atrás), com o seletor `diaNavBar()` (06-habitos.js) em Início, Hábitos e Dieta; vale para hábitos, refeições, água, leitura, Top 3, humor, uma linha, escrita e devocional novos. Volta para hoje ao sair dessas telas. Grave sempre em `habDia()`, não em `today()`, nesses registros. Leitura e Estudos têm campo "Dia" no formulário; Saúde, Treino e Trabalho já tinham data. De madrugada (antes das 5h) os Próximos passos oferecem "Fechar o dia de ontem".
- Plano anual: `bible/main.plan === 'ano'` ativa o cartão guiado; concluir um dia gera `devos/ano-<i>` (conta na missão e no XP).
- Ao mudar o plano anual (js/10a-ano-dados.js), regenere `supabase/functions/lembretes/plano.ts` e publique a função de novo.
- Gravar sempre por `store.set/merge/del`. Campo digitado no meio de uma tela: `store.set(path, data, true)` (não redesenha).
- Hábito com contagem: `target > 1`, valor no `habitlog` é número; use sempre `hDone(h, log)` / `hVal(h, log)`.
- Hábito pausado: `paused: true` + `pauses: [{from, to}]`; não conta nos dias pausados (`habitDueOn`).
- Botão: `data-act` + `ACT.nome=(id,el)=>{}`. Formulário: `data-form` + `FORMS.nome`. Campo: `data-chg` (change) ou `data-inp` (input) + `CHG.nome(el)`.
- Página nova: `VIEWS.nome`; se for sub-página do Menu, incluir em `SUB` e `NAV_DE` (16-boot.js) e em `menuTiles()`.
- XP novo: tabela `XP` e `totals()` (03-jogo.js). Conquista nova: uma linha em `CONQ`.
- Animação: sempre dentro de `prefers-reduced-motion: no-preference` (motion.css); efeitos JS checam `calmo()`.
- Arquivo novo: incluir em `index.html` **e** em `SHELL` de `sw.js`, e subir `CACHE`. `VERSAO` (16-boot.js, aparece na tela de login) tem o mesmo número do `CACHE`.
- Login: o cliente Supabase roda sem a trava de sessão do navegador (`lock` em 02-dados.js, ela podia travar o "Entrar" em silêncio) e todo pedido de login tem limite de 15 s (`comLimite`).
- Texto do usuário sempre por `esc()`. Nenhum arquivo passa de 350 linhas.
- Segredos (service role, VAPID privada, segredo do cron) só no Supabase.
