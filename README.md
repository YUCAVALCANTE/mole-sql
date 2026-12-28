# Mole.sql

> **Dig deeper. Find answers.**

Jogo gratuito e open source da [Code Fauna](https://yucavalcante.com/code-fauna/) para aprender bancos de dados e SQL. Uma comunidade subterrânea conserva registros em câmaras conectadas; ao lado da toupeira Mole, você recupera informações perdidas, organiza acervos e cria relações confiáveis entre registros.

*A free, open source Code Fauna game for learning databases and SQL, in Portuguese and English.*

## Situação

Completo. O endereço principal, [yucavalcante.com/mole-sql/](https://yucavalcante.com/mole-sql/), abre o jogo; a ementa (10 mundos em 4 atos) fica em [`/ementa/`](https://yucavalcante.com/mole-sql/ementa/) e o endereço antigo `/jogar/` redireciona para o jogo. Os 10 mundos do GDD e o projeto final estão jogáveis: **19 missões + 15 avançadas**. As 19 do curso ficam em 10 laboratórios (tabelas e chaves; filtros e ordenação; JOINs e cardinalidade; GROUP BY e HAVING; subconsultas, CTEs e janelas; normalização e restrições; transações e integridade; índices e planos; JSON e busca vetorial; projeto final "O acervo da comunidade").

## Como o jogo funciona

- **SQL de verdade no navegador:** SQLite compilado para WebAssembly ([sql.js](https://github.com/sql-js/sql.js), MIT), rodando num Web Worker. Uma consulta pesada não trava a página: passou de 4 segundos, o worker é recriado com o banco da missão.
- **Correção pelo resultado:** a consulta de quem joga é comparada com uma consulta de referência rodada num banco limpo. Vale qualquer solução que traga as mesmas linhas e colunas (apelidos com `AS` valem); a ordem só conta quando o pedido fala em ordenar.
- **Missão:** pedido de um personagem, painel das câmaras (tabelas, colunas, chaves e dados), previsão antes de rodar, editor, resultado, retorno explicado e pistas em três degraus (pergunta, onde olhar, exemplo comentado). Toda missão termina com uma transferência: um pedido parecido, sem copiar.
- **A toca (tela inicial):** um corte de terra com a câmara do arquivo, onde Mole, Luma e Flint vivem: respiram, piscam, olham para o ponteiro e reagem quando alguém os cutuca. Na primeira visita, o Mole fala três frases curtas e o botão "Começar a jornada" leva direto à primeira lição; depois, a toca mostra XP, nível de escavador, sequência de dias e a próxima missão.
- **Mapa da toca:** cada mundo do curso é uma câmara, cada vez mais funda (−2 m a −22 m), agrupada nos quatro atos do GDD. Um túnel liga a superfície às câmaras já abertas, o Mole aparece cavando na câmara atual, as missões são fichas e a última câmara, marcada com uma estrela, é o projeto final. As missões abrem em ordem; o "Já sei um pouco" faz 2 perguntas por câmara e para na primeira que a pessoa ainda não domina.
- **"Já sei um pouco":** oito perguntas (duas por câmara). Acertar as duas de uma câmara libera a câmara inteira, até o primeiro erro.
- **Tela focada:** lição, missão, revisão e o teste acima tomam a tela inteira, com "< Code Fauna", ✕ para o mapa, barra de progresso, botão de som e o botão principal preso embaixo. Ao fechar a última missão de uma câmara, o Mole comemora e mostra o que a pessoa aprendeu.
- **Sons:** curtos, sintetizados no navegador (Web Audio, nenhum arquivo baixado), só tocam depois do primeiro clique e desligam no botão de som ou nos ajustes.
- **Revisão espaçada:** as perguntas e os pedidos de consulta das missões concluídas voltam no mapa a partir do dia seguinte, em caixas de Leitner (1, 3, 7, 16 e 35 dias). Acertar de memória espaça a pergunta; usar o exemplo ou errar a traz de volta logo. Até 5 perguntas por dia; sem nada vencido, dá para treinar livre sem mexer nos intervalos.
- **Meta semanal opcional:** quantos dias por semana a pessoa quer jogar (1, 2, 3 ou 5), contados de segunda a domingo. Ninguém cobra.
- **Conquistas:** uma por laboratório, mais prever bem as linhas (10 previsões certas), transferir sem pista (3 vezes) e revisar em 3 dias diferentes. Marcam competências; não liberam nada.
- **Progresso** no `localStorage`, com retomada da etapa em que a pessoa parou.
- **Conta opcional da Code Fauna** (Google, GitHub ou Microsoft, pelo Supabase com PKCE): a mesma dos outros jogos. Salva o progresso na tabela `progresso_sql` (esquema em [`supabase/esquema.sql`](supabase/esquema.sql)) e permite baixar os dados ou apagar a conta. A biblioteca do Supabase só carrega quando a pessoa abre "Entrar" ou já tem sessão: quem não entra não faz nenhuma requisição de conta.
- **Certificado** ao concluir as 19 missões (as 18 das câmaras e o projeto final). Com a conta, sai com código `CF-MSQ-…` e QR code, emitido pelo banco depois de conferir o progresso (base comum do hub, `docs/certificados.md`), e qualquer pessoa confere em yucavalcante.com/code-fauna/validar/. Sem conta, pode ser impresso, mas sem código.
- **Nível avançado, a Mina Funda** (`#/mina`): um poço embaixo da última câmara, com 14 galerias e um salão de projeto. São 15 missões e 72 exercícios de trabalho de verdade: janelas com moldura, CTE recursiva, ausência e `NULL`, agregação condicional, ilhas e sessões, fusão de duplicados, modelagem e restrições, índices e planos, transações concorrentes, migração segura, views, injeção de SQL, permissão mínima, consulta lenta e um projeto aberto. Cada galeria abre quando a câmara do mesmo assunto termina (ou foi liberada pelo teste de nível), em qualquer ordem. É opcional: tem contagem e selo próprios, não dá XP e não muda travas nem certificado; só o dia de estudo conta para a sequência.
- **Correção na mina:** sempre pelo comportamento. A consulta roda também em bancos com outros dados; o roteiro passa por provas (inserir o que tem de ser recusado, rodar duas vezes, parar no meio); o índice é julgado pelo plano; e o exercício de concorrência roda duas sessões em todas as ordens possíveis. O texto avisa quando o comportamento é do SQLite e outro banco faz diferente.
- **Métricas anônimas e opcionais** (tabela `eventos`, jogo `sql`): início, etapas certas ou erradas e o tipo de erro, para melhorar as missões. Sem nome, conta, IP ou identificador, e nunca o SQL digitado. Desligadas no localhost, com "Não rastrear" ou Global Privacy Control, ou pelo ajuste "Métricas anônimas".

## Estrutura do jogo

```
index.html                o jogo (CSP sem nada de fora); jogar/ só redireciona para cá
css/jogo.css              visual do jogo (alto contraste, texto maior, sem animação)
css/fontes.css, fontes/   Inter Tight e JetBrains Mono servidas pelo próprio site (OFL)
js/jogo/app.js            entrada e rotas: #/ (toca), #/mapa, #/diagnostico, #/revisao, #/certificado, #/licao/<id>, #/missao/<id>, #/mina, #/mina/<id>
js/jogo/cena.js           a cena da toca e o túnel do mapa (SVG)
js/jogo/mascote.js        Mole (toupeira), Luma (vaga-lume) e Flint (tatu) em SVG, com animações e reações
js/jogo/jornada.js        XP, nível, sequência, travas das missões e próxima missão
js/jogo/foco.js           cabeçalho da tela focada e botão de som
js/jogo/som.js            sons (Web Audio)
js/jogo/motor.js          lição e fluxo da missão
js/jogo/banco.js          SQLite num Web Worker, com limite de tempo e inspeção das tabelas
js/jogo/logica.js         regras puras: comparar resultados, erros do SQLite explicados, níveis
js/jogo/estado.js         progresso e ajustes no navegador
js/jogo/revisao.js        revisão espaçada (caixas de Leitner) e meta semanal opcional
js/jogo/conquistas.js     conquistas: marcos de competência, sem liberar nada
js/jogo/conta.js          conta opcional (Supabase), sincronização e emissão do certificado
js/jogo/certificado.js    tela do certificado, com código e QR quando emitido pela conta
js/jogo/metricas.js       métricas anônimas e opcionais
js/mina/                  a Mina Funda: lugar.js (o poço), missao.js (a tela da missão), corretor.js (consultas, roteiros, plano, sessões),
                          abertura.js (o que abre), pecas.js e erros.js
                          editor.js e realce.js (cores e números de linha), glossario.js (os nomes em português, explicados na versão em inglês)
css/mina.css, img/mina/   visual da mina; as imagens saem de ferramentas/arte/gerar_mina.cjs
conteudo/avancado/        as 15 missões avançadas (módulos .js) e o índice delas
supabase/esquema.sql      tabela progresso_sql e cadastro do certificado MSQ
aulas/<slug>/             uma página estática por missão, do curso e da mina (SEO), gerada pelo script abaixo
ferramentas/gerar-paginas.mjs  gera as aulas, o JSON-LD Course da página inicial e o sitemap; rode após mudar o conteúdo
js/jogo/i18n.js, ui.js    textos PT/EN e peças de tela
js/vendor/sqljs/          sql.js 1.17.0 (worker e wasm)
conteudo/                 laboratórios, missões, câmaras (mundos.json) e o teste "Já sei um pouco" (diagnostico.json), em PT e EN
testes/                   regras (node --test), conteúdo com SQLite real e ponta a ponta (Playwright)
```

Para criar uma missão, copie um arquivo de `conteudo/missoes/`, liste o id em `conteudo/laboratorios.json` e rode os testes: eles conferem as duas línguas, as três pistas, se a consulta de referência roda, se a previsão bate e se o exemplo comentado resolve a etapa.

Para mexer numa missão avançada, edite o módulo em `conteudo/avancado/` (o `indice.js` guarda ordem, câmara e número de exercícios) e rode `node --test testes/mina.test.mjs`: a solução e as alternativas de `testes/mina_casos.mjs` têm de passar, e cada erro típico tem de falhar com o retorno dele. O progresso fica em `estado.avancado`, fora das missões do curso.

## Ementa

| # | Mundo | Competência |
|---|-------|-------------|
| 01 | Archive | Dados, registros, tipos e valores ausentes |
| 02 | Chambers | Tabelas, chaves primárias e estrangeiras |
| 03 | Search | SELECT, WHERE, ORDER BY e projeção |
| 04 | Relations | JOINs, cardinalidade e correspondências |
| 05 | Aggregate | GROUP BY, agregações e HAVING |
| 06 | Deep Query | Subqueries, CTEs e funções de janela |
| 07 | Blueprint | Modelagem e normalização |
| 08 | Integrity | Transações, ACID e concorrência |
| 09 | Index | Índices e planos de consulta |
| 10 | Beyond SQL | Modelos não relacionais e busca vetorial |

A referência oficial é o GDD do Mole.sql, no repositório [code-fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/mole-sql.md).

## Estrutura

```
ementa/index.html     página da ementa (textos PT/EN em data-pt / data-en)
404.html              página de erro
css/estilo.css        visual: paleta do GDD, cena subterrânea e animações
js/i18n.js            título, descrição e textos gerados por script
js/site.js            idioma, pausa de animações, terminal, profundímetro, mapa/tabela
img/                  favicon, ícones e imagem de compartilhamento
manifest.webmanifest  instalação como app
testes/verificar.mjs  verificação usada no CI
```

## Rodar localmente

Não há build. Sirva a pasta:

```sh
python3 -m http.server 8765        # e abra http://localhost:8765/
node testes/verificar.mjs
npm i --no-save sql.js@1.17.0 playwright
node --test testes/logica.test.mjs testes/conteudo.test.mjs
node testes/e2e/toca.cjs           # com o servidor rodando
node testes/e2e/missoes.cjs
node testes/e2e/transacoes.cjs
node --test testes/mina_estado.test.mjs testes/mina.test.mjs   # nível avançado
node testes/e2e/mina.cjs
TELAS=mina node testes/e2e/acessibilidade.cjs                  # precisa de axe-core
```

## Acessibilidade

Teste automático com axe (WCAG 2.2 AA) em todas as telas, no computador, no celular e em 320 px, no CI; detalhes em [ACESSIBILIDADE.md](ACESSIBILIDADE.md) e a revisão de experiência em [AUDITORIA-UIUX.md](AUDITORIA-UIUX.md). Navegação por teclado com foco visível, animações que param com "reduzir movimento" ou no ajuste, sons desligáveis e nenhuma informação só por cor.

## Contribuir

Veja [Como contribuir](CONTRIBUTING.md): onde ficam as missões, as regras do conteúdo e os testes.

## Publicação

GitHub Pages, branch `main`, pasta raiz, em `https://yucavalcante.com/mole-sql/`.

## Licenças

O Mole.sql é gratuito e open source, e quer continuar assim ([decisão 0009 da Code Fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/decisoes/0009-licencas-da-colecao.md)):

- **Código** (página, scripts e testes): [AGPL-3.0](LICENSE). Quem copiar ou modificar, mesmo só hospedando num site, precisa manter o código aberto sob a mesma licença.
- **Conteúdo** (ementa, missões, textos, personagens e arte): [CC BY-NC-SA 4.0](LICENSE-CONTEUDO). Pode usar em aulas e projetos sem fins lucrativos, citando a fonte; não pode vender.
- **Nomes e logos**: não são abertos. Veja a [política de marca](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).

Terceiros: sql.js (MIT, `js/vendor/sqljs/LICENSE-sql.js.txt`); supabase-js (MIT, `js/vendor/LICENSE-supabase-js.txt`); fontes Inter Tight e JetBrains Mono (SIL Open Font License, `fontes/`).
