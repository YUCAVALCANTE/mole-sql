import { t } from './_base.js';

const LIVRO = `CREATE TABLE livro (linha INTEGER PRIMARY KEY, dia TEXT, nome TEXT, email TEXT, item TEXT, qtd TEXT, preco TEXT);
INSERT INTO livro VALUES (1,'2026-01-05','Aru','aru@mina.org','Corda','2','12,50'), (2,'07/01/2026','Bela','BELA@mina.org ','corda ','1','12,50'), (3,'2026-01-20','aru','ARU@mina.org','Lampião','1','80'), (4,'2026-02-03','Caio','caio@mina.org','Balde','três','45,00'), (5,'2026-02-03','Dora',NULL,'Balde','1','45,00'), (6,'15/02/2026','Bela Rocha','bela@mina.org','Lampião','2','78,90'), (7,'ontem','Caio','caio@mina.org','Corda','1','12,50'), (8,'2026-02-28','Caio','caio@mina.org','Balde','1',''), (9,'2026-03-01','Aru','aru@mina.org','balde','0','45,00'), (10,'10/03/2026','Caio','caio@mina.org','Corda','10','12,00'), (11,'2026-03-10','Eli','eli@mina.org','Balde','-1','30'), (12,'2026-02-30','Eli','eli@mina.org','Balde','1','30');`;
const MAIS = "INSERT INTO livro VALUES (20,'31/01/2026','Fia',' FIA@mina.org','CORDA','3','0,99'), (21,'2026-01-31','Fia M.','fia@mina.org','Picareta','2','19,9'), (22,'31/04/2026','Fia','fia@mina.org','Picareta','1','10'), (23,'2026-04-02','Gil','  ','Picareta','x','10'), (24,'2026-04-02','Aru','aru@mina.org','Picareta','2 sacos','10'), (25,'2026-04-02','Aru','aru@mina.org','Picareta','1','dez');";

const F1 = `CREATE TABLE pessoas (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, nome TEXT NOT NULL);
CREATE TABLE itens (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE);

INSERT INTO pessoas (email, nome)
SELECT lower(trim(email)), nome FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY lower(trim(email)) ORDER BY linha) AS n
  FROM livro WHERE trim(email) <> '')
WHERE n = 1;
INSERT INTO itens (nome) SELECT DISTINCT lower(trim(item)) FROM livro WHERE trim(item) <> '';

CREATE VIEW v_pessoas AS SELECT email, nome FROM pessoas;
CREATE VIEW v_itens AS SELECT nome AS item FROM itens;`;
const F2 = `${F1}

CREATE TABLE vendas (
  id INTEGER PRIMARY KEY,
  linha INTEGER UNIQUE REFERENCES livro(linha),
  pessoa_id INTEGER NOT NULL REFERENCES pessoas(id),
  item_id INTEGER NOT NULL REFERENCES itens(id),
  dia TEXT NOT NULL CHECK (dia IS date(dia)),
  qtd INTEGER NOT NULL CHECK (typeof(qtd) = 'integer' AND qtd > 0),
  centavos INTEGER NOT NULL CHECK (typeof(centavos) = 'integer' AND centavos > 0)
);
-- o livro lido uma vez; o que não se entende fica nulo
CREATE TEMP TABLE lido AS
WITH d AS (
  SELECT *, CASE WHEN dia GLOB '[0-9][0-9]/[0-9][0-9]/[0-9][0-9][0-9][0-9]'
    THEN substr(dia, 7) || '-' || substr(dia, 4, 2) || '-' || substr(dia, 1, 2) ELSE dia END AS iso,
    replace(trim(preco), ',', '.') AS p
  FROM livro
)
SELECT linha,
  (SELECT id FROM pessoas WHERE email = lower(trim(d.email))) AS pessoa_id,
  (SELECT id FROM itens WHERE nome = lower(trim(d.item))) AS item_id,
  CASE WHEN iso = date(iso) THEN iso END AS dia,
  CASE WHEN trim(qtd) NOT GLOB '*[^0-9]*' AND CAST(qtd AS INTEGER) > 0 THEN CAST(qtd AS INTEGER) END AS qtd,
  CASE WHEN p GLOB '[0-9]*' AND p NOT GLOB '*[^0-9.]*' AND CAST(p AS REAL) > 0 THEN CAST(round(CAST(p AS REAL) * 100) AS INTEGER) END AS centavos
FROM d;

INSERT INTO vendas (linha, pessoa_id, item_id, dia, qtd, centavos)
SELECT linha, pessoa_id, item_id, dia, qtd, centavos FROM lido
WHERE pessoa_id IS NOT NULL AND dia IS NOT NULL AND qtd IS NOT NULL AND centavos IS NOT NULL;

CREATE VIEW v_vendas AS
SELECT v.linha, v.dia, p.email, i.nome AS item, v.qtd, v.centavos
FROM vendas v JOIN pessoas p ON p.id = v.pessoa_id JOIN itens i ON i.id = v.item_id;`;
const F3 = `${F2}

CREATE TABLE rejeitadas (
  linha INTEGER PRIMARY KEY REFERENCES livro(linha),
  motivo TEXT NOT NULL CHECK (motivo IN ('pessoa', 'data', 'quantidade', 'preco'))
);
INSERT INTO rejeitadas
SELECT linha, CASE WHEN pessoa_id IS NULL THEN 'pessoa' WHEN dia IS NULL THEN 'data' WHEN qtd IS NULL THEN 'quantidade' ELSE 'preco' END
FROM lido WHERE linha NOT IN (SELECT linha FROM vendas);
CREATE VIEW v_rejeitadas AS SELECT linha, motivo FROM rejeitadas;`;
const F4 = `${F3}

CREATE TRIGGER vender INSTEAD OF INSERT ON v_vendas
BEGIN
  INSERT INTO vendas (dia, pessoa_id, item_id, qtd, centavos) VALUES (
    NEW.dia,
    (SELECT id FROM pessoas WHERE email = lower(trim(NEW.email))),
    (SELECT id FROM itens WHERE nome = lower(trim(NEW.item))),
    NEW.qtd, NEW.centavos);
END;`;
const F5 = `${F4}

CREATE INDEX vendas_dia ON vendas (dia);
CREATE VIEW v_painel AS
WITH m AS (
  SELECT substr(dia, 1, 7) AS mes, SUM(qtd * centavos) AS total FROM vendas GROUP BY 1
)
SELECT mes, total,
  SUM(total) OVER (ORDER BY mes) AS acumulado,
  total - LAG(total) OVER (ORDER BY mes) AS variacao
FROM m;`;

const colunas = (view, lista) => ({ nome: t(`\`${view}\` tem as colunas combinadas`, `\`${view}\` has the agreed columns`), consulta: `SELECT group_concat(name, ',' ORDER BY cid) FROM pragma_table_info('${view}')`, espera: [[lista]], fb: t(`A view \`${view}\` precisa existir com as colunas ${lista.split(',').map(c => `\`${c}\``).join(', ')}, nessa ordem. É por ela que a obra é conferida; as tabelas por baixo são suas.`, `The view \`${view}\` must exist with the columns ${lista.split(',').map(c => `\`${c}\``).join(', ')}, in that order. The work is checked through it; the tables underneath are yours.`) });

const P1 = [
  colunas('v_pessoas', 'email,nome'),
  { nome: t("Uma pessoa por e-mail", "One person per email"), consulta: "SELECT email, nome FROM v_pessoas", espera: [['aru@mina.org', 'Aru'], ['bela@mina.org', 'Bela'], ['caio@mina.org', 'Caio'], ['eli@mina.org', 'Eli']], fb: t("São quatro pessoas, com e-mail em minúsculas e sem espaços, e o nome da **primeira** linha em que aparecem. Dora não tem e-mail e fica de fora.", "There are four people, with the email in lowercase and no spaces, and the name from the **first** line where they appear. Dora has no email and stays out.") },
  colunas('v_itens', 'item'),
  { nome: t("Itens sem repetição", "Items without repeats"), consulta: "SELECT item FROM v_itens", espera: [['corda'], ['lampião'], ['balde']], fb: t("`Corda`, `corda ` e `CORDA` são o mesmo item: minúsculas, sem espaços nas pontas, uma vez cada.", "`Corda`, `corda ` and `CORDA` are the same item: lowercase, no surrounding spaces, once each.") },
  { nome: t("Pessoas e itens de outro livro", "People and items from another book"), dados: MAIS, consulta: "SELECT email, nome FROM v_pessoas WHERE email LIKE 'fia%' UNION ALL SELECT item, '' FROM v_itens WHERE item LIKE 'p%' UNION ALL SELECT COUNT(*), 'pessoas' FROM v_pessoas", espera: [['fia@mina.org', 'Fia'], ['picareta', ''], [5, 'pessoas']], fb: t("Com outro livro, o cadastro não saiu certo. Um e-mail só com espaços (o do Gil) é o mesmo que nenhum, e nada pode ser citado pelo valor.", "With another book, the register came out wrong. An email made only of spaces (Gil's) is the same as none, and nothing may be named by value.") },
  { nome: t("O livro continua intacto", "The book is untouched"), consulta: "SELECT COUNT(*), SUM(length(coalesce(email, '')) + length(coalesce(item, ''))) FROM livro", espera: [[12, 204]], fb: t("`livro` mudou. Ele é o original: leia dele, e grave nas suas tabelas.", "`livro` changed. It's the original: read from it, and write to your own tables.") },
];
const P2 = [
  colunas('v_vendas', 'linha,dia,email,item,qtd,centavos'),
  { nome: t("As vendas que se entendem", "The sales that make sense"), consulta: "SELECT linha, dia, email, item, qtd, centavos FROM v_vendas", espera: [[1, '2026-01-05', 'aru@mina.org', 'corda', 2, 1250], [2, '2026-01-07', 'bela@mina.org', 'corda', 1, 1250], [3, '2026-01-20', 'aru@mina.org', 'lampião', 1, 8000], [6, '2026-02-15', 'bela@mina.org', 'lampião', 2, 7890], [10, '2026-03-10', 'caio@mina.org', 'corda', 10, 1200]], fb: t("Cinco linhas do livro são vendas válidas: 1, 2, 3, 6 e 10. A data sai como `2026-01-07`, e o preço de cada unidade vira centavos inteiros: `78,90` é 7890.", "Five lines in the book are valid sales: 1, 2, 3, 6 and 10. The date comes out as `2026-01-07`, and the unit price becomes whole cents: `78,90` is 7890.") },
  { nome: t("Números de verdade", "Real numbers"), consulta: "SELECT DISTINCT typeof(qtd), typeof(centavos) FROM v_vendas", espera: [['integer', 'integer']], fb: t("`qtd` e `centavos` têm de ser inteiros. Dinheiro em ponto flutuante perde centavo na soma.", "`qtd` and `centavos` must be integers. Money in floating point loses cents when added up.") },
  { nome: t("Vendas de outro livro", "Sales from another book"), dados: MAIS, consulta: "SELECT linha, dia, item, qtd, centavos FROM v_vendas WHERE linha >= 20", espera: [[20, '2026-01-31', 'corda', 3, 99], [21, '2026-01-31', 'picareta', 2, 1990]], fb: t("Com outro livro a leitura escapou: `19,9` são 1990 centavos, `31/04` não existe, `2 sacos` não é um número, e `dez` não é um preço.", "With another book the reading slipped: `19,9` is 1990 cents, `31/04` doesn't exist, `2 sacos` isn't a number, and `dez` isn't a price.") },
];
const P3 = [
  colunas('v_rejeitadas', 'linha,motivo'),
  { nome: t("Cada recusa com o seu motivo", "Each refusal with its reason"), consulta: "SELECT linha, motivo FROM v_rejeitadas", espera: [[4, 'quantidade'], [5, 'pessoa'], [7, 'data'], [8, 'preco'], [9, 'quantidade'], [11, 'quantidade'], [12, 'data']], fb: t("Motivos possíveis: `pessoa`, `data`, `quantidade`, `preco`; vale o primeiro que se aplica, nessa ordem. Repare na linha 12: `date('2026-02-30')` não dá erro, dá 2 de março.", "Possible reasons: `pessoa`, `data`, `quantidade`, `preco`; the first that applies counts, in that order. Look at line 12: `date('2026-02-30')` raises no error, it gives 2 March.") },
  { nome: t("Nenhuma linha se perde", "No line gets lost"), dados: MAIS, consulta: "SELECT (SELECT COUNT(*) FROM livro), (SELECT COUNT(*) FROM v_vendas) + (SELECT COUNT(*) FROM v_rejeitadas), (SELECT COUNT(*) FROM v_vendas JOIN v_rejeitadas USING (linha))", espera: [[18, 18, 0]], fb: t("Toda linha do livro tem de estar em `v_vendas` **ou** em `v_rejeitadas`, e nunca nas duas. Com outro livro a conta não fechou.", "Every line in the book must be in `v_vendas` **or** in `v_rejeitadas`, and never in both. With another book it didn't add up.") },
  { nome: t("Motivos em outro livro", "Reasons in another book"), dados: MAIS, consulta: "SELECT linha, motivo FROM v_rejeitadas WHERE linha >= 20", espera: [[22, 'data'], [23, 'pessoa'], [24, 'quantidade'], [25, 'preco']], fb: t("Em outro livro o motivo saiu trocado. A linha 23 tem dois problemas, e o primeiro da lista é `pessoa`.", "In another book the reason came out wrong. Line 23 has two problems, and the first on the list is `pessoa`.") },
];
const venda = (dia, email, item, qtd, c) => `INSERT INTO v_vendas (dia, email, item, qtd, centavos) VALUES (${dia}, ${email}, ${item}, ${qtd}, ${c})`;
const boa = venda("'2026-04-01'", "'ARU@mina.org'", "'Corda'", 2, 1300);
const P4 = [
  { nome: t("Aceita uma venda nova", "Accepts a new sale"), antes: `${boa}; ${boa};`, consulta: "SELECT dia, email, item, qtd, centavos FROM v_vendas WHERE dia = '2026-04-01'", espera: [['2026-04-01', 'aru@mina.org', 'corda', 2, 1300], ['2026-04-01', 'aru@mina.org', 'corda', 2, 1300]], fb: t("Uma venda correta gravada em `v_vendas` não apareceu. É preciso um gatilho `INSTEAD OF INSERT`, e ele deve entender `ARU@mina.org` e `Corda`. Duas vendas iguais no mesmo dia são válidas.", "A correct sale written to `v_vendas` didn't show up. You need an `INSTEAD OF INSERT` trigger, and it must understand `ARU@mina.org` and `Corda`. Two equal sales on the same day are valid.") },
  { nome: t("Recusa pessoa desconhecida", "Refuses an unknown person"), recusa: venda("'2026-04-01'", "'ze@mina.org'", "'corda'", 1, 1000), fb: t("A venda para `ze@mina.org` não deu erro. Se o gatilho usa `INSERT … SELECT`, zero linhas passam caladas; com uma subconsulta em `VALUES`, o nulo bate no `NOT NULL`.", "The sale to `ze@mina.org` raised no error. If the trigger uses `INSERT … SELECT`, zero rows go by silently; with a subquery in `VALUES`, the null hits the `NOT NULL`.") },
  { nome: t("Recusa item desconhecido", "Refuses an unknown item"), recusa: venda("'2026-04-01'", "'aru@mina.org'", "'dragão'", 1, 1000), fb: t("Venderam um dragão. O item precisa existir em `v_itens`.", "Someone sold a dragon. The item must exist in `v_itens`.") },
  { nome: t("Recusa data que não existe", "Refuses a date that doesn't exist"), recusa: venda("'2026-02-30'", "'aru@mina.org'", "'corda'", 1, 1000), fb: t("30 de fevereiro entrou. `CHECK (dia IS date(dia))` compara a data com ela mesma depois de normalizada.", "30 February got in. `CHECK (dia IS date(dia))` compares the date with itself after normalising.") },
  { nome: t("Recusa quantidade zero", "Refuses zero quantity"), recusa: venda("'2026-04-01'", "'aru@mina.org'", "'corda'", 0, 1000), fb: t("Entrou uma venda de zero unidades.", "A sale of zero units got in.") },
  { nome: t("Recusa preço em branco", "Refuses a blank price"), recusa: venda("'2026-04-01'", "'aru@mina.org'", "'corda'", 1, 'NULL'), fb: t("Entrou uma venda sem preço: `CHECK` deixa passar o nulo. Junte `NOT NULL`.", "A sale with no price got in: `CHECK` lets null through. Add `NOT NULL`.") },
  { nome: t("Recusa meio centavo", "Refuses half a cent"), recusa: venda("'2026-04-01'", "'aru@mina.org'", "'corda'", 1, 10.5), fb: t("10.5 centavos entraram. Tabela `STRICT`, ou `CHECK (typeof(centavos) = 'integer')`.", "10.5 cents got in. A `STRICT` table, or `CHECK (typeof(centavos) = 'integer')`.") },
  { nome: t("Toda tabela sua tem chave primária", "Every table of yours has a primary key"), consulta: "SELECT COUNT(*) FROM sqlite_schema s WHERE s.type = 'table' AND s.name <> 'livro' AND s.name NOT LIKE 'sqlite_%' AND NOT EXISTS (SELECT 1 FROM pragma_table_info(s.name) WHERE pk > 0)", espera: [[0]], fb: t("Há tabela sem chave primária. `CREATE TABLE … AS SELECT` cria sem chave nenhuma; se for só rascunho, use `CREATE TEMP TABLE`.", "There's a table with no primary key. `CREATE TABLE … AS SELECT` creates one with no key at all; if it's only scratch, use `CREATE TEMP TABLE`.") },
  { nome: t("As ligações estão declaradas", "The links are declared"), consulta: "SELECT COUNT(*) >= 2, (SELECT COUNT(*) FROM pragma_foreign_key_check) FROM sqlite_schema s, pragma_foreign_key_list(s.name) f WHERE s.type = 'table' AND s.name <> 'livro' AND f.\"table\" <> 'livro'", espera: [[1, 0]], fb: t("A venda precisa de chave estrangeira para a pessoa e para o item. Sem elas, alguém apaga a Bela e as vendas dela ficam sem dona.", "A sale needs a foreign key to the person and to the item. Without them, someone deletes Bela and her sales have no owner.") },
];
const P5 = [
  colunas('v_painel', 'mes,total,acumulado,variacao'),
  { nome: t("O painel do livro", "The book's dashboard"), consulta: "SELECT mes, total, acumulado, variacao FROM v_painel", espera: [['2026-01', 11750, 11750, null], ['2026-02', 15780, 27530, 4030], ['2026-03', 12000, 39530, -3780]], fb: t("Janeiro soma 11750 centavos (quantidade × preço). `acumulado` soma os meses até ali; `variacao` é a diferença para o mês anterior da lista, nula no primeiro.", "January adds up to 11750 cents (quantity × price). `acumulado` adds the months so far; `variacao` is the difference from the previous month in the list, null for the first.") },
  { nome: t("Acompanha a venda nova", "Follows a new sale"), antes: boa, consulta: "SELECT mes, total, acumulado, variacao FROM v_painel WHERE mes = '2026-04'", espera: [['2026-04', 2600, 42130, -9400]], fb: t("Uma venda nova em abril não chegou ao painel, ou chegou errada.", "A new sale in April didn't reach the dashboard, or reached it wrong.") },
  { nome: t("Buscar um mês não varre as vendas", "Searching a month doesn't scan the sales"), plano: "SELECT * FROM v_vendas WHERE dia >= '2026-02-01' AND dia < '2026-03-01'", tem: />\? AND \S+<\?/, fb: t("Quem filtra `v_vendas` por um mês ainda varre tudo. Crie um índice na coluna da data, e deixe a view mostrá-la sem função em volta.", "Filtering `v_vendas` by a month still scans everything. Create an index on the date column, and let the view show it with no function around it.") },
];

const cresce = { tipo: 'sql', modo: 'roteiro', quem: 'mole', continua: true };
export default {
  id: 'a-obra-grande', quem: 'mole', projeto: true, titulo: t("A obra grande", "The great work"),
  seo: { slug: 'projeto-modelagem-limpeza-dados-sql', titulo: t("Projeto de SQL: do livro sujo ao banco com regras", "SQL project: from a messy ledger to a sound database"), descricao: t("Projeto aberto: modele as suas tabelas, limpe um livro de vendas, registre as recusas, proteja a escrita e entregue o painel do mês. Conferido por provas.", "An open project: model your own tables, clean a sales ledger, record what was refused, guard the writes and deliver the monthly dashboard. Checked by tests.") },
  caso: t("No fundo do poço há um salão vazio e um livro de vendas de verdade: datas escritas de dois jeitos, a mesma pessoa com três e-mails, quantidade “três”, preço em branco. A cooperativa quer um banco no lugar dele. **Ninguém vai dizer que tabelas criar.** Combina-se só por onde a obra será vista: cinco janelas, com nomes e colunas acertados.",
    "At the bottom of the shaft there's an empty hall and a real sales ledger: dates written two ways, the same person with three emails, a quantity of “três”, a blank price. The cooperative wants a database in its place. **Nobody will tell you which tables to create.** All that's agreed is how the work will be seen: five windows, with set names and columns."),
  aula: { secoes: [
    { titulo: t("Como a obra é conferida", "How the work is checked"), texto: [
      t("As tabelas são suas: quantas, com que nomes, com que chaves. A prova olha para as **views** combinadas e tenta usar o banco: grava uma venda, tenta estragar, lê o plano, e repete tudo com outro livro. Dois modelos bem diferentes podem passar.", "The tables are yours: how many, with what names, with what keys. The test looks at the agreed **views** and tries to use the database: it writes a sale, tries to break things, reads the plan, and repeats it all with another ledger. Two quite different models can pass."),
      t("É **um roteiro só**, que cresce. Cada parte começa com o texto que passou na anterior, e as provas antigas continuam valendo. Mudar de ideia sobre o modelo na terceira parte é permitido, e acontece com todo mundo.", "It's **a single script** that grows. Each part starts with the text that passed the previous one, and the old tests still apply. Changing your mind about the model in part three is allowed, and it happens to everyone.") ] },
    { titulo: t("Antes de escrever", "Before you write"), texto: [
      t("Leia o livro inteiro, linha por linha; são doze. Anote os assuntos (quem compra, o que se vende, cada venda) e o que identifica cada um. Depois anote os defeitos. Um bom começo é ler o livro uma vez para uma tabela temporária em que o que não se entende vira nulo: as vendas e as recusas saem dela.", "Read the whole ledger, line by line; there are twelve. Note the subjects (who buys, what's sold, each sale) and what identifies each one. Then note the flaws. A good start is reading the ledger once into a temporary table where whatever isn't understood becomes null: the sales and the refusals come out of it.") ],
      sql: "v_pessoas    (email, nome)\nv_itens      (item)\nv_vendas     (linha, dia, email, item, qtd, centavos)\nv_rejeitadas (linha, motivo)\nv_painel     (mes, total, acumulado, variacao)" } ],
    exemplo: { sql: "SELECT linha, dia, date(dia) AS lida, dia = date(dia) AS confere FROM livro;", texto: t("`date()` devolve nulo para `ontem` e para `07/01/2026`, que ainda precisa ser virada. E 30 de fevereiro vira 2 de março sem reclamar: só a comparação com o original denuncia.", "`date()` returns null for `ontem` and for `07/01/2026`, which still needs turning round. And 30 February becomes 2 March without complaint: only comparing with the original gives it away.") },
    bancos: t("No PostgreSQL, `'2026-02-30'::date` dá erro e derruba a carga inteira, por isso a tabela de entrada costuma ser toda em `text`, como este livro. O tipo `date` de lá dispensa o `CHECK`, e `numeric(10,2)` guarda dinheiro com exatidão; o SQLite não tem nenhum dos dois, e centavos inteiros resolvem.", "In PostgreSQL, `'2026-02-30'::date` raises an error and brings down the whole load, which is why the landing table is usually all `text`, like this ledger. The `date` type there makes the `CHECK` unnecessary, and `numeric(10,2)` stores money exactly; SQLite has neither, and whole cents do the job."),
    trabalho: t("Guarde este roteiro: é uma peça de portfólio. Escreva junto três frases, uma sobre uma escolha do modelo, outra sobre o que você recusou e por quê, e outra sobre o que faria com um livro de dez milhões de linhas. É sobre isso que perguntam numa entrevista.", "Keep this script: it's a portfolio piece. Write three sentences to go with it, one on a modelling choice, one on what you refused and why, and one on what you'd do with a ledger of ten million lines. That's what interviews ask about.") },
  tabelas: { livro: t("o livro de vendas, tudo em texto; não mexa nele", "the sales ledger, all text; don't change it") },
  esquema: LIVRO,
  etapas: [
    { ...cresce, continua: false, pedido: t("**Parte 1: quem e o quê.** Crie as suas tabelas de pessoas e de itens, carregue-as do `livro` e mostre-as em `v_pessoas (email, nome)` e `v_itens (item)`. E-mail e item em minúsculas, sem espaços nas pontas; o nome é o da primeira linha da pessoa. Quem não tem e-mail fica de fora.", "**Part 1: who and what.** Create your own tables for people and items, load them from `livro` and show them in `v_pessoas (email, nome)` and `v_itens (item)`. Email and item in lowercase with no surrounding spaces; the name is the one from the person's first line. Anyone without an email stays out."),
      inicial: t("-- 1. as suas tabelas\n\n-- 2. a carga, a partir de livro\n\n-- 3. as janelas\n-- CREATE VIEW v_pessoas AS …\n-- CREATE VIEW v_itens AS …\n", "-- 1. your tables\n\n-- 2. the load, from livro\n\n-- 3. the windows\n-- CREATE VIEW v_pessoas AS …\n-- CREATE VIEW v_itens AS …\n"),
      solucao: F1, provas: P1,
      dicas: [t("O que identifica uma pessoa neste livro? O nome muda (`Bela`, `Bela Rocha`); o e-mail normalizado, não.", "What identifies a person in this ledger? The name changes (`Bela`, `Bela Rocha`); the normalised email doesn't."), t("Uma pessoa por e-mail com o primeiro nome: `ROW_NUMBER() OVER (PARTITION BY lower(trim(email)) ORDER BY linha)` e fique com o 1.", "One person per email with the first name: `ROW_NUMBER() OVER (PARTITION BY lower(trim(email)) ORDER BY linha)` and keep number 1.")],
      porque: t("Esta é **uma** solução. Chave natural (o próprio e-mail) também passa; o `id` protege do dia em que alguém troca de e-mail.", "This is **one** solution. A natural key (the email itself) passes too; the `id` protects you on the day someone changes email.") },
    { ...cresce, pedido: t("**Parte 2: as vendas.** Crie a sua tabela de vendas e carregue as linhas que se entendem. Mostre-as em `v_vendas (linha, dia, email, item, qtd, centavos)`: `dia` como `2026-01-07`, `qtd` inteira maior que zero, `centavos` é o preço da unidade, inteiro e maior que zero. Precisa ter pessoa com e-mail.", "**Part 2: the sales.** Create your sales table and load the lines that make sense. Show them in `v_vendas (linha, dia, email, item, qtd, centavos)`: `dia` as `2026-01-07`, `qtd` a whole number above zero, `centavos` the unit price, whole and above zero. There must be a person with an email."),
      solucao: F2, provas: [...P1, ...P2],
      dicas: [t("Separe em dois passos: ler (cada campo vira um valor bom ou nulo) e gravar (só as linhas sem nulo).", "Split it into two steps: reading (each field becomes a good value or null) and writing (only the rows with no null)."), t("Data: vire `07/01/2026` com `substr` e aceite só se `iso = date(iso)`. Quantidade: `trim(qtd) NOT GLOB '*[^0-9]*'`. Preço: troque a vírgula por ponto, multiplique por 100 e use `round`.", "Date: turn `07/01/2026` round with `substr` and accept it only if `iso = date(iso)`. Quantity: `trim(qtd) NOT GLOB '*[^0-9]*'`. Price: swap the comma for a point, multiply by 100 and use `round`.")],
      porque: t("O texto sujo é interpretado num lugar só, a tabela `lido`. Quando aparecer um terceiro formato de data, muda uma linha.", "The messy text is interpreted in a single place, the `lido` table. When a third date format turns up, one line changes.") },
    { ...cresce, pedido: t("**Parte 3: o que ficou de fora.** Mostre em `v_rejeitadas (linha, motivo)` toda linha do livro que não virou venda. Motivo: o primeiro que se aplica, nesta ordem: `pessoa`, `data`, `quantidade`, `preco`.", "**Part 3: what was left out.** Show in `v_rejeitadas (linha, motivo)` every line of the ledger that didn't become a sale. Reason: the first that applies, in this order: `pessoa`, `data`, `quantidade`, `preco`."),
      solucao: F3, provas: [...P1, ...P2, ...P3],
      dicas: [t("Se a sua leitura deixou nulo o que não entendeu, o motivo é o primeiro nulo.", "If your reading left null whatever it didn't understand, the reason is the first null."), t("`CASE WHEN pessoa_id IS NULL THEN 'pessoa' WHEN dia IS NULL THEN 'data' …`, para as linhas que não estão nas vendas.", "`CASE WHEN pessoa_id IS NULL THEN 'pessoa' WHEN dia IS NULL THEN 'data' …`, for the lines that aren't in the sales.")],
      porque: t("Vendas mais recusas dá o livro inteiro. Essa conta é a diferença entre “limpei os dados” e “sei exatamente o que tirei”.", "Sales plus refusals make the whole ledger. That sum is the difference between “I cleaned the data” and “I know exactly what I removed”.") },
    { ...cresce, quem: 'flint', pedido: t("**Parte 4: a porta de entrada.** Vendas novas chegam por `INSERT INTO v_vendas (dia, email, item, qtd, centavos)`. Uma venda correta tem de aparecer; pessoa ou item desconhecido, data que não existe, quantidade ou preço errados têm de dar **erro**. Toda tabela com chave primária, e as ligações declaradas.", "**Part 4: the way in.** New sales arrive through `INSERT INTO v_vendas (dia, email, item, qtd, centavos)`. A correct sale must show up; an unknown person or item, a date that doesn't exist, a wrong quantity or price must raise an **error**. Every table with a primary key, and the links declared."),
      solucao: F4, provas: [...P1, ...P2, ...P3, ...P4],
      dicas: [t("O gatilho traduz a venda; quem recusa são as regras da tabela. Não repita as regras nos dois lugares.", "The trigger translates the sale; the table's rules do the refusing. Don't repeat the rules in both places."), t("`CREATE TRIGGER … INSTEAD OF INSERT ON v_vendas BEGIN INSERT INTO … VALUES (NEW.dia, (SELECT id FROM … WHERE email = lower(trim(NEW.email))), …); END;`", "`CREATE TRIGGER … INSTEAD OF INSERT ON v_vendas BEGIN INSERT INTO … VALUES (NEW.dia, (SELECT id FROM … WHERE email = lower(trim(NEW.email))), …); END;`")],
      porque: t("As mesmas regras valem para a carga do livro e para a porta de entrada, porque estão na tabela. Se a carga da parte 2 tivesse deixado passar um erro, o banco teria avisado ali.", "The same rules apply to the ledger load and to the way in, because they live in the table. Had the load in part 2 let an error through, the database would have said so there.") },
    { ...cresce, pedido: t("**Parte 5: o painel.** Entregue `v_painel (mes, total, acumulado, variacao)`, com `mes` como `2026-01` e valores em centavos. E quem filtrar `v_vendas` por um intervalo de `dia` não pode varrer todas as vendas. Todas as provas anteriores continuam valendo.", "**Part 5: the dashboard.** Deliver `v_painel (mes, total, acumulado, variacao)`, with `mes` as `2026-01` and amounts in cents. And whoever filters `v_vendas` by a range of `dia` mustn't scan every sale. All the earlier tests still apply."),
      solucao: F5, provas: [...P1, ...P2, ...P3, ...P4, ...P5],
      dicas: [t("Primeiro um total por mês; depois as janelas, em cima dele.", "First a total per month; then the windows, on top of it."), t("`SUM(total) OVER (ORDER BY mes)`, `total - LAG(total) OVER (ORDER BY mes)` e um índice na coluna da data.", "`SUM(total) OVER (ORDER BY mes)`, `total - LAG(total) OVER (ORDER BY mes)` and an index on the date column.")],
      porque: t("Modelo, limpeza, recusas, regras, painel e índice: é o caminho inteiro de um banco de verdade, e cada pedaço foi provado por comportamento. O salão está de pé.", "Model, cleaning, refusals, rules, dashboard and index: it's the whole road of a real database, and each piece was proven by behaviour. The hall is standing.") },
  ],
};
