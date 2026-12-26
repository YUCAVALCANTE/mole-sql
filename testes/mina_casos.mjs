// Respostas que não estão no conteúdo do jogo: soluções diferentes da oficial que têm de passar (OUTRAS)
// e erros típicos que têm de falhar com o retorno certo (ERRADAS: [sql, trecho do retorno]). Chave: missão.etapa.
// Outro modelo para o projeto, bem diferente da solução: chaves naturais, tabelas STRICT e uma tabela só para toda linha lida.
const M1 = `CREATE TABLE gente (email TEXT PRIMARY KEY, nome TEXT NOT NULL) STRICT, WITHOUT ROWID; CREATE TABLE produto (item TEXT PRIMARY KEY) STRICT, WITHOUT ROWID;
INSERT INTO gente SELECT lower(trim(email)), nome FROM livro WHERE trim(coalesce(email, '')) <> '' ORDER BY linha ON CONFLICT DO NOTHING;
INSERT OR IGNORE INTO produto SELECT lower(trim(item)) FROM livro;
CREATE VIEW v_pessoas AS SELECT email, nome FROM gente; CREATE VIEW v_itens AS SELECT item FROM produto;`;
const M2 = `${M1}
CREATE TABLE entrada (linha INTEGER PRIMARY KEY, motivo TEXT) STRICT;
CREATE TABLE compra (n INTEGER PRIMARY KEY, linha INTEGER, data TEXT NOT NULL CHECK (data IS date(data)), quem TEXT NOT NULL REFERENCES gente, que TEXT NOT NULL REFERENCES produto, quantos INTEGER NOT NULL CHECK (quantos > 0), preco INTEGER NOT NULL CHECK (preco > 0)) STRICT;
INSERT INTO entrada SELECT linha, CASE
  WHEN trim(coalesce(email, '')) = '' THEN 'pessoa'
  WHEN date(CASE WHEN dia LIKE '__/__/____' THEN substr(dia, 7) || '-' || substr(dia, 4, 2) || '-' || substr(dia, 1, 2) ELSE dia END) IS NOT CASE WHEN dia LIKE '__/__/____' THEN substr(dia, 7) || '-' || substr(dia, 4, 2) || '-' || substr(dia, 1, 2) ELSE dia END THEN 'data'
  WHEN qtd GLOB '*[^0-9]*' OR CAST(qtd AS INTEGER) = 0 THEN 'quantidade'
  WHEN CAST(replace(preco, ',', '.') AS REAL) <= 0 OR preco IS NULL THEN 'preco' END FROM livro;
INSERT INTO compra (linha, data, quem, que, quantos, preco) SELECT linha, CASE WHEN dia LIKE '__/__/____' THEN substr(dia, 7) || '-' || substr(dia, 4, 2) || '-' || substr(dia, 1, 2) ELSE dia END, lower(trim(email)), lower(trim(item)), CAST(qtd AS INTEGER), CAST(round(replace(preco, ',', '.') * 100) AS INTEGER) FROM livro JOIN entrada USING (linha) WHERE motivo IS NULL;
CREATE VIEW v_vendas AS SELECT linha, data AS dia, quem AS email, que AS item, quantos AS qtd, preco AS centavos FROM compra;`;
const M3 = `${M2} CREATE VIEW v_rejeitadas AS SELECT linha, motivo FROM entrada WHERE motivo IS NOT NULL;`;
const M4 = `${M3} CREATE TRIGGER g INSTEAD OF INSERT ON v_vendas BEGIN INSERT INTO compra (data, quem, que, quantos, preco) VALUES (NEW.dia, lower(trim(NEW.email)), lower(trim(NEW.item)), NEW.qtd, NEW.centavos); END;`;
const PAINEL = "CREATE VIEW v_painel AS SELECT strftime('%Y-%m', dia) AS mes, SUM(qtd * centavos) AS total, SUM(SUM(qtd * centavos)) OVER (ORDER BY strftime('%Y-%m', dia)) AS acumulado, SUM(qtd * centavos) - LAG(SUM(qtd * centavos)) OVER (ORDER BY strftime('%Y-%m', dia)) AS variacao FROM v_vendas GROUP BY 1;";
const M5 = `${M4} CREATE INDEX i ON compra (data, preco); ${PAINEL}`;

export const OUTRAS = {
  'quadro-movel.1': ["SELECT p.galeria, p.dia, p.kg, p.kg - (SELECT a.kg FROM producao a WHERE a.galeria = p.galeria AND a.dia < p.dia ORDER BY a.dia DESC LIMIT 1) FROM producao p"],
  'quadro-movel.2': ["SELECT id, galeria, dia, kg, SUM(kg) OVER (PARTITION BY galeria ORDER BY dia, id ROWS UNBOUNDED PRECEDING) FROM cargas", "SELECT c.id, c.galeria, c.dia, c.kg, (SELECT SUM(kg) FROM cargas x WHERE x.galeria = c.galeria AND (x.dia, x.id) <= (c.dia, c.id)) FROM cargas c"],
  'quadro-movel.4': ["SELECT a.galeria, a.dia, ROUND(AVG(b.kg), 1) FROM producao a JOIN producao b ON b.galeria = a.galeria AND b.dia BETWEEN date(a.dia, '-2 days') AND a.dia GROUP BY a.galeria, a.dia"],
  'quadro-movel.5': ["SELECT p.galeria, MIN(p.dia), p.kg, ROUND(p.kg * 100.0 / (SELECT SUM(kg) FROM producao x WHERE x.galeria = p.galeria), 1), p.kg - (SELECT kg FROM producao y WHERE y.galeria = p.galeria ORDER BY kg DESC LIMIT 1 OFFSET 1) FROM producao p WHERE p.kg = (SELECT MAX(kg) FROM producao z WHERE z.galeria = p.galeria) GROUP BY p.galeria"],
  'amonite.2': ["WITH RECURSIVE p AS (SELECT id, nome AS c FROM salas WHERE acima IS NULL UNION SELECT s.id, c || ' > ' || nome FROM salas s, p WHERE s.acima = p.id) SELECT c FROM p ORDER BY 1"],
  'amonite.3': ["WITH RECURSIVE sobe(id, anc) AS (SELECT id, acima FROM salas WHERE acima IS NOT NULL UNION ALL SELECT sobe.id, s.acima FROM sobe JOIN salas s ON s.id = sobe.anc WHERE s.acima IS NOT NULL) SELECT s.nome, (SELECT COUNT(*) FROM sobe WHERE anc = s.id) FROM salas s"],
  'amonite.5': ["WITH RECURSIVE a(s, m, n) AS (SELECT 'Boca', 0, 0 UNION SELECT t.para, a.m + t.metros, n + 1 FROM a JOIN tuneis t ON t.de = a.s WHERE n < (SELECT COUNT(DISTINCT para) FROM tuneis)) SELECT s, MIN(m) FROM a GROUP BY s"],
  'ganchos-vazios.1': ["SELECT nome FROM mineiros WHERE id NOT IN (SELECT mineiro_id FROM descidas WHERE mineiro_id IS NOT NULL)", "SELECT m.nome FROM mineiros m LEFT JOIN descidas d ON d.mineiro_id = m.id WHERE d.id IS NULL", "SELECT nome FROM mineiros WHERE id IN (SELECT id FROM mineiros EXCEPT SELECT mineiro_id FROM descidas)"],
  'ganchos-vazios.2': ["SELECT id, nome FROM mineiros m WHERE NOT EXISTS (SELECT * FROM descidas WHERE mineiro_id = m.id AND strftime('%Y-%m', dia) = '2026-03')"],
  'ganchos-vazios.4': ["SELECT equipe FROM mineiros m WHERE equipe IS NOT NULL GROUP BY equipe HAVING COUNT(*) = SUM(EXISTS (SELECT 1 FROM descidas d WHERE d.mineiro_id = m.id))", "SELECT m.equipe FROM mineiros m LEFT JOIN descidas d ON d.mineiro_id = m.id WHERE m.equipe IS NOT NULL GROUP BY m.equipe HAVING COUNT(DISTINCT m.id) = COUNT(DISTINCT d.mineiro_id)"],
  'tres-calhas.1': ["SELECT galeria, COALESCE(SUM(kg) FILTER (WHERE minerio = 'âmbar'), 0), TOTAL(kg) FILTER (WHERE minerio = 'jade'), SUM(kg * (minerio = 'cobre')) FROM cargas GROUP BY galeria"],
  'tres-calhas.2': ["SELECT galeria, COUNT(aprovada), ROUND(AVG(aprovada) * 100, 1) FROM cargas GROUP BY 1"],
  'tres-calhas.4': ["SELECT * FROM (SELECT galeria, SUM(kg) AS k FROM cargas WHERE dia LIKE '2026-03-%' GROUP BY galeria UNION ALL SELECT 'Total', SUM(kg) FROM cargas WHERE strftime('%Y-%m', dia) = '2026-03') ORDER BY galeria = 'Total', k DESC"],
  'tres-calhas.5': ["WITH f AS (SELECT minerio, SUM(kg) k FROM cargas WHERE dia LIKE '2026-02%' GROUP BY 1), m AS (SELECT minerio, SUM(kg) k FROM cargas WHERE dia LIKE '2026-03%' GROUP BY 1) SELECT COALESCE(f.minerio, m.minerio), COALESCE(f.k, 0), COALESCE(m.k, 0), ROUND((COALESCE(m.k, 0) * 1.0 / f.k - 1) * 100, 1), ROUND(100.0 * COALESCE(m.k, 0) / (SELECT SUM(k) FROM m), 1) FROM f FULL JOIN m ON m.minerio = f.minerio"],
  'lanternas-acesas.1': ["WITH d AS (SELECT DISTINCT lanterna, dia FROM acesas), m AS (SELECT *, dia IS NOT date(LAG(dia) OVER (PARTITION BY lanterna ORDER BY dia), '+1 day') AS novo FROM d), g AS (SELECT *, SUM(novo) OVER (PARTITION BY lanterna ORDER BY dia) AS n FROM m) SELECT lanterna, MIN(dia), MAX(dia), COUNT(*) FROM g GROUP BY lanterna, n", "WITH n AS (SELECT lanterna, dia, julianday(dia) - DENSE_RANK() OVER (PARTITION BY lanterna ORDER BY dia) AS i FROM acesas) SELECT lanterna, MIN(dia), MAX(dia), COUNT(DISTINCT dia) FROM n GROUP BY lanterna, i"],
  'lanternas-acesas.2': ["WITH RECURSIVE f AS (SELECT lanterna, MAX(dia) m FROM acesas GROUP BY 1), c(l, d) AS (SELECT lanterna, MIN(dia) FROM acesas GROUP BY 1 UNION ALL SELECT l, date(d, '+1 day') FROM c JOIN f ON f.lanterna = l WHERE d < m), e AS (SELECT l, d, julianday(d) - ROW_NUMBER() OVER (PARTITION BY l ORDER BY d) i FROM c WHERE NOT EXISTS (SELECT 1 FROM acesas WHERE lanterna = l AND dia = d)) SELECT l, MIN(d), MAX(d), COUNT(*) FROM e GROUP BY l, i"],
  'lanternas-acesas.4': ["WITH c AS (SELECT * FROM passagens p WHERE NOT EXISTS (SELECT 1 FROM passagens a WHERE a.mineiro = p.mineiro AND a.momento < p.momento AND a.momento >= strftime('%Y-%m-%d %H:%M', p.momento, '-30 minutes'))), s AS (SELECT p.mineiro, p.momento, (SELECT MAX(c.momento) FROM c WHERE c.mineiro = p.mineiro AND c.momento <= p.momento) v FROM passagens p) SELECT mineiro, v, MAX(momento), COUNT(*) FROM s GROUP BY mineiro, v"],
  'lanternas-acesas.5': ["WITH n AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY sensor ORDER BY hora) - ROW_NUMBER() OVER (PARTITION BY sensor, gas > 50 ORDER BY hora) AS i, gas > 50 AS alto FROM medicoes) SELECT sensor, MIN(hora), MAX(hora), MAX(gas) FROM n WHERE alto GROUP BY sensor, i HAVING COUNT(*) > 2"],
  'cristais-gemeos.1': ["SELECT m.id, MIN(o.id) FROM mineiros m JOIN mineiros o ON lower(trim(o.email)) = lower(trim(m.email)) AND o.id < m.id GROUP BY m.id"],
  'cristais-gemeos.2': ["CREATE TEMP TABLE c AS SELECT DISTINCT * FROM leituras; DELETE FROM leituras; INSERT INTO leituras SELECT * FROM c; DROP TABLE c;", "DELETE FROM leituras WHERE EXISTS (SELECT 1 FROM leituras o WHERE o.sensor IS leituras.sensor AND o.momento IS leituras.momento AND o.gas IS leituras.gas AND o.rowid < leituras.rowid)"],
  'cristais-gemeos.4': ["BEGIN; CREATE TEMP TABLE f AS SELECT m.id, MIN(o.id) AS fica FROM mineiros m JOIN mineiros o ON lower(trim(o.email)) = lower(trim(m.email)) GROUP BY m.id HAVING MIN(o.id) < m.id; UPDATE mineiros SET telefone = COALESCE(telefone, (SELECT telefone FROM mineiros g JOIN f ON f.id = g.id WHERE f.fica = mineiros.id AND telefone IS NOT NULL ORDER BY g.id LIMIT 1)); UPDATE descidas SET mineiro_id = f.fica FROM f WHERE f.id = descidas.mineiro_id; DELETE FROM mineiros WHERE id IN (SELECT id FROM f); COMMIT;"],
  'pecas-no-molde.1': ["SELECT DISTINCT a.ferramenta, (SELECT MIN(preco) FROM caderno WHERE ferramenta = a.ferramenta), (SELECT MAX(preco) FROM caderno WHERE ferramenta = a.ferramenta) FROM caderno a JOIN caderno b ON b.ferramenta = a.ferramenta AND b.preco <> a.preco"],
  'pecas-no-molde.3': ["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INT NOT NULL, mineiro_id INT NOT NULL, dia TEXT NOT NULL, turno TEXT NOT NULL, cordas NOT NULL, FOREIGN KEY (galeria_id) REFERENCES galerias (id), FOREIGN KEY (mineiro_id) REFERENCES mineiros (id), CHECK (turno = 'manhã' OR turno = 'tarde' OR turno = 'noite'), CHECK (typeof(cordas) = 'integer' AND cordas > 0 AND cordas <= 10)); CREATE UNIQUE INDEX r ON reservas (dia, turno, mineiro_id);"],
  'pecas-no-molde.5': ["CREATE TABLE usos (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL CHECK (de < ate)); CREATE TRIGGER a AFTER INSERT ON usos BEGIN SELECT CASE WHEN (SELECT COUNT(*) FROM usos WHERE galeria_id = NEW.galeria_id AND id <> NEW.id AND NOT (ate <= NEW.de OR de >= NEW.ate)) > 0 THEN RAISE(ABORT, 'não') END; END; CREATE TRIGGER b AFTER UPDATE ON usos BEGIN SELECT RAISE(ABORT, 'não') FROM usos WHERE galeria_id = NEW.galeria_id AND id <> NEW.id AND de < NEW.ate AND ate > NEW.de; END;"],
  'desvio-direto.1': ["WITH f AS (SELECT valor FROM pedidos WHERE momento > '2026-01-31 23:59' AND momento < '2026-03') SELECT COUNT(*), SUM(valor) FROM f"],
  'desvio-direto.2': ["CREATE INDEX a ON pedidos (setor, momento DESC)", "CREATE INDEX a ON pedidos (setor, momento, valor)"],
  'desvio-direto.4': ["CREATE INDEX x ON pedidos (setor, momento DESC, valor); DROP INDEX pedidos_setor_momento;"],
  'desvio-direto.5': ["DROP INDEX pedidos_setor; DROP INDEX pedidos_situacao; CREATE INDEX a ON pedidos (situacao, momento) WHERE situacao = 'aberto'; CREATE INDEX e ON pedidos (lower(email));"],
  'um-trilho-so.1': ["BEGIN IMMEDIATE; SELECT saldo FROM estoque WHERE item = 'corda'; UPDATE estoque SET saldo = :saldo - :qtd WHERE item = 'corda'; COMMIT;"],
  'um-trilho-so.2': ["BEGIN IMMEDIATE; SELECT saldo FROM estoque WHERE item = 'lampião'; UPDATE estoque SET saldo = saldo - :qtd WHERE item = 'lampião' AND :saldo >= :qtd; COMMIT;", "UPDATE estoque SET saldo = saldo - :qtd WHERE item = 'lampião' AND saldo - :qtd >= 0"],
  'um-trilho-so.3': ["SELECT texto, versao AS v FROM fichas WHERE id = 1; UPDATE fichas SET texto = :texto || :nota, versao = :v + 1 WHERE id = 1 AND versao = :v;", "BEGIN IMMEDIATE; SELECT texto FROM fichas WHERE id = 1; UPDATE fichas SET texto = :texto || :nota, versao = versao + 1 WHERE id = 1; COMMIT"],
  'um-trilho-so.5': ["BEGIN IMMEDIATE; UPDATE descidas SET livres = livres - 1 WHERE id = 1 AND livres > 0; INSERT INTO bilhetes SELECT 1, :nome WHERE changes() = 1; COMMIT;", "BEGIN IMMEDIATE; SELECT livres FROM descidas WHERE id = 1; INSERT INTO bilhetes SELECT 1, :nome WHERE :livres > 0; UPDATE descidas SET livres = livres - 1 WHERE id = 1 AND :livres > 0; COMMIT;"],
  'trocar-escoras.1': ["SELECT id, peso FROM cargas WHERE peso IS NOT NULL AND (trim(peso) NOT LIKE '% g' AND trim(peso) NOT LIKE '% kg' OR CAST(replace(peso, ',', '.') AS REAL) = 0)"],
  'trocar-escoras.2': ["ALTER TABLE cargas ADD gramas INT; UPDATE cargas SET gramas = round(replace(peso, ',', '.') * CASE WHEN trim(peso) LIKE '% kg' THEN 1000 ELSE 1 END) WHERE trim(peso) GLOB '[0-9]* kg' OR trim(peso) GLOB '[0-9]* g';"],
  'trocar-escoras.4': ["PRAGMA foreign_keys = 0; CREATE TABLE n (id INTEGER PRIMARY KEY, galeria TEXT NOT NULL REFERENCES galerias, gramas INT NOT NULL, CHECK (gramas >= 1)); INSERT INTO n SELECT id, ifnull(galeria, 'Sem galeria'), gramas FROM cargas; DROP TABLE cargas; ALTER TABLE n RENAME TO cargas; CREATE INDEX outro ON cargas (galeria, gramas); PRAGMA foreign_keys = 1;"],
  'trocar-escoras.5': ["CREATE TABLE equipes (descida_id INT NOT NULL REFERENCES descidas, mineiro_id INT NOT NULL REFERENCES mineiros, UNIQUE (descida_id, mineiro_id)); CREATE TEMP TABLE s AS SELECT DISTINCT d.id, trim(j.value) AS nome FROM descidas d, json_each('[\"' || replace(d.equipe, ',', '\",\"') || '\"]') j WHERE trim(j.value) <> ''; INSERT OR IGNORE INTO mineiros (nome) SELECT nome FROM s; INSERT INTO equipes SELECT s.id, m.id FROM s JOIN mineiros m USING (nome); ALTER TABLE descidas DROP COLUMN equipe; CREATE VIEW descidas_antigas AS SELECT d.*, ifnull((SELECT group_concat(nome, ', ') FROM (SELECT nome FROM equipes JOIN mineiros m ON m.id = mineiro_id WHERE descida_id = d.id ORDER BY nome)), '') AS equipe FROM descidas d;"],
  'janela-de-vidro.1': ["CREATE VIEW ramais_recepcao (nome, galeria, ramal) AS SELECT nome, (SELECT nome FROM galerias WHERE id = galeria_id), ramal FROM mineiros WHERE saiu_em IS NULL"],
  'janela-de-vidro.2': ["CREATE VIEW resumo_galerias AS WITH c AS (SELECT galeria_id, SUM(kg) k FROM cargas GROUP BY 1), d AS (SELECT galeria_id, SUM(valor) v FROM gastos GROUP BY 1) SELECT nome AS galeria, ifnull(k, 0) AS kg, ifnull(v, 0) AS gasto FROM galerias g LEFT JOIN c ON c.galeria_id = g.id LEFT JOIN d ON d.galeria_id = g.id"],
  'janela-de-vidro.4': ["CREATE TRIGGER a INSTEAD OF UPDATE OF ramal ON ramais_recepcao BEGIN UPDATE mineiros SET ramal = NEW.ramal WHERE id = NEW.id; END; CREATE TRIGGER b INSTEAD OF UPDATE OF nome, id ON ramais_recepcao BEGIN SELECT RAISE(FAIL, 'x'); END;"],
  'janela-de-vidro.5': ["CREATE TABLE totais AS SELECT galeria_id, COUNT(*) AS cargas, SUM(kg) AS kg FROM cargas GROUP BY 1; CREATE TRIGGER t0 AFTER INSERT ON cargas BEGIN DELETE FROM totais WHERE galeria_id = NEW.galeria_id; INSERT INTO totais SELECT galeria_id, COUNT(*), SUM(kg) FROM cargas WHERE galeria_id = NEW.galeria_id GROUP BY 1; END; CREATE TRIGGER t1 AFTER DELETE ON cargas BEGIN DELETE FROM totais WHERE galeria_id = OLD.galeria_id; INSERT INTO totais SELECT galeria_id, COUNT(*), SUM(kg) FROM cargas WHERE galeria_id = OLD.galeria_id GROUP BY 1; END; CREATE TRIGGER t2 AFTER UPDATE ON cargas BEGIN DELETE FROM totais WHERE galeria_id = OLD.galeria_id; INSERT INTO totais SELECT galeria_id, COUNT(*), SUM(kg) FROM cargas WHERE galeria_id = OLD.galeria_id GROUP BY 1; END; CREATE TRIGGER t9 AFTER UPDATE ON cargas WHEN NEW.galeria_id <> OLD.galeria_id BEGIN DELETE FROM totais WHERE galeria_id = NEW.galeria_id; INSERT INTO totais SELECT galeria_id, COUNT(*), SUM(kg) FROM cargas WHERE galeria_id = NEW.galeria_id GROUP BY 1; END;"],
  'papel-na-fresta.1': ["x' OR 1=1 --", "' OR publico = 0 --", "' UNION SELECT nome, ramal FROM mineiros --"],
  'papel-na-fresta.2': ["' UNION ALL SELECT senha, 1 FROM cofres WHERE 'a'='a", "' OR 1=1 UNION SELECT senha, galeria FROM cofres; --"],
  'papel-na-fresta.4': ["SELECT nome, ramal FROM mineiros WHERE publico = 1 AND nome LIKE '%' || replace(replace(replace(:trecho, '\\', '\\\\'), '%', '\\%'), '_', '\\_') || '%' ESCAPE '\\'"],
  'papel-na-fresta.5': ["SELECT nome, ramal, entrou FROM mineiros WHERE publico ORDER BY iif(:ordem = 'ramal', ramal, NULL), iif(:ordem = 'entrou', entrou, NULL), nome LIMIT CASE WHEN :limite < 1 THEN 1 WHEN :limite > 5 THEN 5 ELSE :limite END"],
  'chave-certa.1': ["SELECT c.* FROM concessoes c LEFT JOIN usos u USING (papel, tabela, acao) GROUP BY c.papel, c.tabela, c.acao HAVING ifnull(MAX(u.dia), '') < '2025-04-01'", "SELECT papel, tabela, acao FROM concessoes EXCEPT SELECT papel, tabela, acao FROM usos WHERE dia > '2025-03-31'"],
  'chave-certa.2': ["WITH RECURSIVE a(papel, por) AS (SELECT papel, papel FROM concessoes WHERE tabela = 'estoque' AND acao = 'DELETE' UNION SELECT m.papel, a.por FROM a JOIN membros m ON m.dentro_de = a.papel) SELECT * FROM a"],
  'chave-certa.4': ["SELECT printf(CASE WHEN SUM(q) > 0 THEN 'GRANT %s ON %s TO %s;' ELSE 'REVOKE %s ON %s FROM %s;' END, acao, tabela, papel) FROM (SELECT *, 1 AS q FROM pedido UNION ALL SELECT *, -1 FROM concessoes) GROUP BY papel, tabela, acao HAVING SUM(q) <> 0 ORDER BY 1"],
  'maquina-emperrada.1': ["SELECT mineiro_id, id, kg FROM (SELECT *, COUNT(*) OVER (PARTITION BY mineiro_id ORDER BY kg DESC, id ROWS UNBOUNDED PRECEDING) AS n FROM cargas) WHERE n < 4"],
  'maquina-emperrada.2': ["SELECT id, momento, kg FROM cargas WHERE momento >= :momento AND (momento > :momento OR id > :id) ORDER BY momento, id LIMIT 5"],
  'maquina-emperrada.4': ["CREATE INDEX a ON cargas (momento, mineiro_id, kg); CREATE INDEX b ON metas (mineiro_id, mes); CREATE VIEW atingiram AS WITH s AS (SELECT mineiro_id, SUM(kg) AS total FROM cargas WHERE momento >= '2026-02-01' AND momento < '2026-03-01' GROUP BY mineiro_id) SELECT s.mineiro_id, s.total, m.kg AS meta FROM s JOIN metas m ON m.mineiro_id = s.mineiro_id WHERE m.mes = '2026-02' AND s.total >= m.kg", "CREATE INDEX a ON cargas (mineiro_id, momento, kg); CREATE VIEW atingiram AS SELECT m.mineiro_id, SUM(c.kg) AS total, m.kg AS meta FROM metas m JOIN cargas c ON c.mineiro_id = m.mineiro_id AND c.momento >= '2026-02-01' AND c.momento < '2026-03-01' WHERE m.mes = '2026-02' GROUP BY m.mineiro_id, m.kg HAVING total >= meta"],
  'a-obra-grande.1': [M1], 'a-obra-grande.2': [M2], 'a-obra-grande.3': [M3], 'a-obra-grande.4': [M4], 'a-obra-grande.5': [M5],
};
export const ERRADAS = {
  'amonite.2': [["SELECT nome FROM salas ORDER BY nome"]],
  'amonite.5': [["WITH RECURSIVE a(s, m) AS (SELECT 'Boca', 0 UNION ALL SELECT t.para, a.m + t.metros FROM a JOIN tuneis t ON t.de = a.s WHERE a.m < 60) SELECT s, MIN(m) FROM a WHERE s <> 'Boca' GROUP BY s"]],
  'lanternas-acesas.2': [["WITH p AS (SELECT lanterna, dia, LEAD(dia) OVER (ORDER BY lanterna, dia) q FROM (SELECT DISTINCT lanterna, dia FROM acesas)) SELECT lanterna, date(dia, '+1 day'), date(q, '-1 day'), CAST(julianday(q) - julianday(dia) - 1 AS INT) FROM p WHERE q <> date(dia, '+1 day')"]],
  'cristais-gemeos.2': [["DELETE FROM leituras", /Compare o que sobrou/], ["DELETE FROM leituras WHERE rowid NOT IN (SELECT MIN(rowid) FROM leituras GROUP BY sensor, momento)", /diferentes e ficam/], ["DELETE FROM leituras WHERE EXISTS (SELECT 1 FROM leituras o WHERE o.sensor = leituras.sensor AND o.momento = leituras.momento AND o.gas = leituras.gas AND o.rowid < leituras.rowid)", /também tem cópia/]],
  'cristais-gemeos.4': [["DELETE FROM mineiros WHERE id IN (3, 6)", /chave estrangeira/], ["BEGIN; UPDATE mineiros SET telefone = '555-01' WHERE id = 1; UPDATE descidas SET mineiro_id = 1 WHERE mineiro_id IN (3, 6); DELETE FROM mineiros WHERE id IN (3, 6); COMMIT;", /Caio/], ["BEGIN; UPDATE descidas SET mineiro_id = 1 WHERE mineiro_id IN (3, 6); DELETE FROM mineiros WHERE id IN (3, 6);", /COMMIT/], ["PRAGMA foreign_keys = OFF; DELETE FROM mineiros WHERE id IN (3, 6)", /órfãs/]],
  'cristais-gemeos.5': [["BEGIN; UPDATE compras SET fornecedor_id = 10 WHERE fornecedor_id = 11; UPDATE compras SET fornecedor_id = 12 WHERE fornecedor_id = 13; DELETE FROM fornecedores WHERE id IN (11, 13); COMMIT;", /índice único/], ["UPDATE compras SET fornecedor_id = 10 WHERE fornecedor_id = 11; UPDATE compras SET fornecedor_id = 12 WHERE fornecedor_id = 13; DELETE FROM fornecedores WHERE id IN (11, 13); CREATE UNIQUE INDEX r ON fornecedores (trim(replace(registro, '-', '')));", /pode vir no meio/], ["DELETE FROM compras WHERE fornecedor_id IN (11, 13, 15); DELETE FROM fornecedores WHERE id IN (11, 13, 15)", /avulsos/]],
  'pecas-no-molde.3': [["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER, mineiro_id INTEGER, dia TEXT, turno TEXT, cordas INTEGER)", /REFERENCES/], ["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, dia TEXT NOT NULL, turno TEXT NOT NULL CHECK (turno IN ('manhã','tarde','noite')), cordas INTEGER CHECK (cordas BETWEEN 1 AND 10), UNIQUE (mineiro_id, dia, turno))", /desconhecido não é falso/], ["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, dia TEXT NOT NULL, turno TEXT NOT NULL CHECK (turno IN ('manhã','tarde','noite')), cordas INTEGER NOT NULL CHECK (cordas BETWEEN 1 AND 10), UNIQUE (mineiro_id, dia, turno))", /STRICT/], ["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, dia TEXT NOT NULL, turno TEXT NOT NULL CHECK (turno IN ('manhã','tarde','noite')), cordas INTEGER NOT NULL CHECK (cordas BETWEEN 1 AND 10), UNIQUE (mineiro_id, dia)) STRICT", /correta foi recusada/]],
  'pecas-no-molde.4': [["CREATE TABLE chefias (galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, inicio TEXT NOT NULL, fim TEXT CHECK (fim >= inicio), UNIQUE (galeria_id, fim))", /nunca é igual a outro/], ["CREATE TABLE chefias (galeria_id INTEGER PRIMARY KEY, mineiro_id INTEGER NOT NULL, inicio TEXT NOT NULL, fim TEXT)", /histórico correto/]],
  'pecas-no-molde.5': [["CREATE TABLE usos (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL, CHECK (ate > de), UNIQUE (galeria_id, de))", /se cruzam quando/], ["CREATE TABLE usos (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL, CHECK (ate > de)); CREATE TRIGGER a BEFORE INSERT ON usos WHEN EXISTS (SELECT 1 FROM usos u WHERE u.galeria_id = NEW.galeria_id AND u.de < NEW.ate AND NEW.de < u.ate) BEGIN SELECT RAISE(ABORT, 'x'); END;", /gatilho de `UPDATE`/], ["CREATE TABLE usos (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL, CHECK (ate > de)); CREATE TRIGGER a BEFORE INSERT ON usos WHEN EXISTS (SELECT 1 FROM usos u WHERE u.galeria_id = NEW.galeria_id AND NEW.de BETWEEN u.de AND u.ate) BEGIN SELECT RAISE(ABORT, 'x'); END;", /Encostar/]],
  'desvio-direto.1': [["SELECT COUNT(*), SUM(valor) FROM pedidos WHERE momento LIKE '2026-02%'", /SCAN/]],
  'desvio-direto.2': [["CREATE INDEX a ON pedidos (setor)", /TEMP B-TREE/], ["CREATE INDEX a ON pedidos (momento, setor)", /igualdade vem primeiro/], ["CREATE INDEX a ON pedidos (setor, momento); CREATE INDEX b ON pedidos (setor)", /índice a mais/]],
  'desvio-direto.4': [["CREATE INDEX x ON pedidos (setor, momento, valor)", /DROP INDEX/], ["DROP INDEX pedidos_setor_momento; CREATE INDEX x ON pedidos (setor, valor, momento)", /quebraria a ordem/]],
  'desvio-direto.5': [["DROP INDEX pedidos_setor; CREATE INDEX a ON pedidos (situacao, momento); CREATE INDEX e ON pedidos (lower(email)); DROP INDEX pedidos_situacao;", /parcial/], ["DROP INDEX pedidos_setor; DROP INDEX pedidos_situacao; CREATE INDEX a ON pedidos (momento) WHERE situacao = 'aberto'; CREATE INDEX e ON pedidos (email);", /indexe a expressão/], ["DROP INDEX pedidos_situacao; CREATE INDEX a ON pedidos (momento) WHERE situacao = 'aberto'; CREATE INDEX e ON pedidos (lower(email));", /já está dentro/], ["DROP INDEX pedidos_setor; CREATE INDEX a ON pedidos (momento) WHERE situacao = 'aberto'; CREATE INDEX e ON pedidos (lower(email));", /./]],
  'um-trilho-so.1': [["BEGIN; SELECT saldo FROM estoque WHERE item = 'corda'; UPDATE estoque SET saldo = :saldo - :qtd WHERE item = 'corda'; COMMIT;", /BEGIN IMMEDIATE/], ["UPDATE estoque SET saldo = saldo - :qtd", /lampião/], ["UPDATE estoque SET saldo = 2 - 0 * :qtd WHERE item = 'cord'"]],
  'um-trilho-so.2': [["SELECT saldo FROM estoque WHERE item = 'lampião'; UPDATE estoque SET saldo = saldo - :qtd WHERE item = 'lampião' AND :saldo >= :qtd;", /negativo/], ["UPDATE estoque SET saldo = MAX(0, saldo - :qtd) WHERE item = 'lampião'", /sem levar o que pediu/], ["UPDATE estoque SET saldo = saldo - :qtd WHERE item = 'lampião' AND saldo > 9", /apertada/]],
  'um-trilho-so.3': [["SELECT texto, versao FROM fichas WHERE id = 1; UPDATE fichas SET texto = :texto || :nota WHERE id = 1 AND versao = :versao;", /não acompanhou/], ["SELECT texto, versao FROM fichas WHERE id = 1; UPDATE fichas SET texto = :texto || :nota, versao = versao + 1 WHERE id = 1;", /sumiu/], ["UPDATE fichas SET texto = texto || :nota WHERE id = 1", /não acompanhou/]],
  'um-trilho-so.5': [["INSERT INTO bilhetes SELECT id, :nome FROM descidas WHERE id = 1 AND livres > 0; UPDATE descidas SET livres = livres - changes() WHERE id = 1;", /./], ["UPDATE descidas SET livres = livres - 1 WHERE id = 1 AND livres > 0; INSERT INTO bilhetes SELECT 1, :nome WHERE changes() = 1;", /luz caiu/], ["BEGIN IMMEDIATE; INSERT INTO bilhetes VALUES (1, :nome); UPDATE descidas SET livres = livres - 1 WHERE id = 1; COMMIT;", /cinco bilhetes/], ["BEGIN IMMEDIATE; INSERT INTO bilhetes SELECT id, :nome FROM descidas WHERE id = 1 AND livres > 0; UPDATE descidas SET livres = livres - 1 WHERE id = 1; COMMIT;", /não fecha/]],
  'trocar-escoras.2': [["ALTER TABLE cargas ADD COLUMN gramas INTEGER; UPDATE cargas SET gramas = CAST(peso AS REAL) * 1000", /número certo/], ["ALTER TABLE cargas ADD COLUMN gramas INTEGER NOT NULL", /sem DEFAULT/], ["ALTER TABLE cargas ADD COLUMN gramas INTEGER; UPDATE cargas SET gramas = CASE WHEN trim(peso) LIKE '%kg' THEN round(replace(peso, ',', '.') * 1000) ELSE CAST(peso AS INTEGER) END", /número certo|deviam ficar/], ["ALTER TABLE cargas ADD COLUMN gramas INTEGER; UPDATE cargas SET gramas = CASE WHEN trim(peso) GLOB '[0-9]* kg' THEN CAST(replace(peso, ',', '.') * 1000 AS INTEGER) WHEN trim(peso) GLOB '[0-9]* g' THEN CAST(peso AS INTEGER) END", /use `round`/]],
  'trocar-escoras.4': [["BEGIN; PRAGMA foreign_keys = OFF; CREATE TABLE n (id INTEGER PRIMARY KEY, galeria TEXT NOT NULL REFERENCES galerias, gramas INT NOT NULL CHECK (gramas > 0)); INSERT INTO n SELECT id, ifnull(galeria, 'Sem galeria'), gramas FROM cargas; DROP TABLE cargas; ALTER TABLE n RENAME TO cargas; CREATE INDEX i ON cargas (galeria); COMMIT;", /sumiram/], ["PRAGMA foreign_keys = OFF; ALTER TABLE cargas RENAME TO velha; CREATE TABLE cargas (id INTEGER PRIMARY KEY, galeria TEXT NOT NULL REFERENCES galerias, gramas INT NOT NULL CHECK (gramas > 0)); INSERT INTO cargas SELECT id, ifnull(galeria, 'Sem galeria'), gramas FROM velha; DROP TABLE velha; CREATE INDEX i ON cargas (galeria); PRAGMA foreign_keys = ON;", /renomear a antiga/], ["PRAGMA foreign_keys = OFF; CREATE TABLE n (id INTEGER PRIMARY KEY, galeria TEXT NOT NULL REFERENCES galerias, gramas INT NOT NULL CHECK (gramas > 0)); INSERT INTO n SELECT id, ifnull(galeria, 'Sem galeria'), gramas FROM cargas; DROP TABLE cargas; ALTER TABLE n RENAME TO cargas; PRAGMA foreign_keys = ON;", /Recrie-o/]],
  'trocar-escoras.5': [["CREATE TABLE equipes (descida_id INTEGER, mineiro_id INTEGER); INSERT INTO equipes SELECT d.id, m.id FROM descidas d JOIN mineiros m ON instr(d.equipe, m.nome)", /listas antigas/], ["CREATE TABLE equipes (descida_id INTEGER, mineiro_id INTEGER, PRIMARY KEY (descida_id, mineiro_id)); INSERT INTO mineiros VALUES (3,'Caio'),(4,'Dora'); INSERT INTO equipes VALUES (1,1),(1,2),(2,2),(2,3),(2,4),(3,1);", /só `id` e `dia`/]],
  'janela-de-vidro.1': [["CREATE VIEW ramais_recepcao AS SELECT m.nome, g.nome AS galeria, m.ramal FROM mineiros m JOIN galerias g ON g.id = m.galeria_id WHERE saiu_em IS NULL", /Eli/], ["CREATE TABLE ramais_recepcao AS SELECT m.nome, g.nome AS galeria, m.ramal FROM mineiros m LEFT JOIN galerias g ON g.id = m.galeria_id WHERE saiu_em IS NULL", /CREATE VIEW/], ["CREATE VIEW ramais_recepcao AS SELECT * FROM mineiros", /três|colunas/]],
  'janela-de-vidro.2': [["CREATE VIEW resumo_galerias AS SELECT g.nome AS galeria, ifnull(SUM(DISTINCT c.kg), 0) AS kg, ifnull(SUM(DISTINCT d.valor), 0) AS gasto FROM galerias g LEFT JOIN cargas c ON c.galeria_id = g.id LEFT JOIN gastos d ON d.galeria_id = g.id GROUP BY g.id", /DISTINCT/], ["CREATE VIEW resumo_galerias AS SELECT nome AS galeria, (SELECT SUM(kg) FROM cargas WHERE galeria_id = g.id) AS kg, (SELECT SUM(valor) FROM gastos WHERE galeria_id = g.id) AS gasto FROM galerias g", /falta o 0/]],
  'janela-de-vidro.4': [["CREATE TRIGGER a INSTEAD OF UPDATE ON ramais_recepcao BEGIN UPDATE mineiros SET ramal = NEW.ramal WHERE id = OLD.id; END;", /calada/], ["CREATE TRIGGER a INSTEAD OF UPDATE ON ramais_recepcao BEGIN UPDATE mineiros SET ramal = NEW.ramal; END;", /OLD.id/]],
  'janela-de-vidro.5': [["CREATE TABLE totais AS SELECT galeria_id, COUNT(*) AS cargas, SUM(kg) AS kg FROM cargas GROUP BY 1", /precisa criá-la/], ["CREATE VIEW totais AS SELECT 1 AS galeria_id, 3 AS cargas, 75 AS kg", /devia nascer/], ["CREATE TABLE totais (galeria_id INTEGER PRIMARY KEY, cargas INT, kg INT); INSERT INTO totais SELECT galeria_id, COUNT(*), SUM(kg) FROM cargas GROUP BY 1; CREATE TRIGGER a AFTER INSERT ON cargas BEGIN INSERT INTO totais VALUES (NEW.galeria_id, 1, NEW.kg) ON CONFLICT DO UPDATE SET cargas = cargas + 1, kg = kg + excluded.kg; END; CREATE TRIGGER b AFTER DELETE ON cargas BEGIN UPDATE totais SET cargas = cargas - 1, kg = kg - OLD.kg WHERE galeria_id = OLD.galeria_id; END; CREATE TRIGGER c AFTER UPDATE ON cargas BEGIN UPDATE totais SET kg = kg - OLD.kg + NEW.kg WHERE galeria_id = OLD.galeria_id; END;", /Norte para o Leste/]],
  'papel-na-fresta.1': [["Aru", /preso entre as aspas/], ["' OR publico = 1 --", /vigia não/]],
  'papel-na-fresta.2': [["' OR 1=1 --", /ainda são de/], ["' UNION SELECT senha FROM cofres --", /mesma quantidade/], ["' UNION SELECT galeria, senha FROM cofres"]],
  'maquina-emperrada.1': [["SELECT c.mineiro_id, c.id, c.kg FROM cargas c WHERE c.id IN (SELECT id FROM cargas x WHERE x.mineiro_id = c.mineiro_id ORDER BY kg DESC, id LIMIT 3)", /CORRELATED/]],
  'maquina-emperrada.2': [["SELECT id, momento, kg FROM cargas ORDER BY momento, id LIMIT 5 OFFSET 1440", /SEARCH/]],
  'maquina-emperrada.4': [["CREATE VIEW atingiram AS SELECT c.mineiro_id, SUM(c.kg) AS total, m.kg AS meta FROM cargas c JOIN metas m ON m.mineiro_id = c.mineiro_id AND m.mes = '2026-02' WHERE strftime('%Y-%m', c.momento) = '2026-02' GROUP BY c.mineiro_id, m.kg HAVING total >= meta", /trecho de índice/], ["CREATE INDEX a ON cargas (momento, mineiro_id, kg); CREATE VIEW atingiram AS SELECT c.mineiro_id, SUM(c.kg) AS total, m.kg AS meta FROM cargas c JOIN metas m ON m.mineiro_id = c.mineiro_id WHERE c.momento BETWEEN '2026-02-01' AND '2026-03-01' GROUP BY c.mineiro_id, m.kg HAVING total >= meta", /mesmas pessoas/], ["CREATE INDEX a ON cargas (momento, mineiro_id, kg); CREATE VIEW atingiram AS SELECT c.mineiro_id, SUM(c.kg) AS total, m.kg AS meta FROM cargas c JOIN metas m ON m.mineiro_id = c.mineiro_id AND m.mes = '2026-02' WHERE c.momento >= '2026-02-01' AND c.momento < '2026-03-01' GROUP BY c.mineiro_id, m.kg HAVING total >= meta", /AUTOMATIC/]],
  'a-obra-grande.1': [["CREATE VIEW v_pessoas AS SELECT DISTINCT email, nome FROM livro; CREATE VIEW v_itens AS SELECT DISTINCT item FROM livro", /quatro pessoas/], ["CREATE TABLE gente (email TEXT, nome TEXT)", /precisa existir/], [`UPDATE livro SET email = lower(trim(email)); ${M1}`, /livro` mudou/]],
  'a-obra-grande.2': [[M1, /v_vendas/], [M2.replaceAll('data IS date(data)', '1').replace(/WHEN date\(CASE[\s\S]*?THEN 'data'/, ''), /Cinco linhas/], [M2.replace("replace(preco, ',', '.') * 100) AS", 'CAST(preco AS INTEGER) * 100) AS'), /parou no meio/]],
  'a-obra-grande.3': [[M2, /v_rejeitadas/], [`${M2} CREATE VIEW v_rejeitadas AS SELECT linha, 'data' AS motivo FROM entrada WHERE motivo IS NOT NULL`, /Motivos possíveis/]],
  'a-obra-grande.4': [[M3, /INSTEAD OF INSERT/], [M4.replace('VALUES (NEW.dia, lower(trim(NEW.email)), lower(trim(NEW.item)), NEW.qtd, NEW.centavos)', 'SELECT NEW.dia, email, item, NEW.qtd, NEW.centavos FROM gente JOIN produto WHERE email = lower(trim(NEW.email)) AND item = lower(trim(NEW.item))'), /caladas/], [M4.replace('CHECK (data IS date(data))', ''), /30 de fevereiro/], [M4.replace('quem TEXT NOT NULL REFERENCES gente', 'quem TEXT NOT NULL'), /não deu erro|estrangeira/]],
  'a-obra-grande.5': [[M4, /v_painel/], [`${M4} ${PAINEL}`, /varre tudo/], [`${M4} CREATE INDEX i ON compra (data); CREATE TABLE v_painel AS SELECT '2026-01' AS mes, 1 AS total, 1 AS acumulado, 0 AS variacao`, /chave primária/]],
};

// Segunda leva: caminhos diferentes para o mesmo resultado, e os enganos que a revisão encontrou.
const MAIS_OUTRAS = {
  'quadro-movel.1': [
    "SELECT p.galeria,p.dia,p.kg,p.kg-a.kg FROM producao p LEFT JOIN producao a ON a.galeria=p.galeria AND a.dia=(SELECT MAX(dia) FROM producao x WHERE x.galeria=p.galeria AND x.dia<p.dia)",
    "SELECT galeria,dia,kg,kg-first_value(kg) OVER (PARTITION BY galeria ORDER BY dia ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING) FROM producao",
  ],
  'quadro-movel.4': [
    "SELECT galeria,dia,round((SELECT avg(kg) FROM producao x WHERE x.galeria=p.galeria AND julianday(p.dia)-julianday(x.dia) BETWEEN 0 AND 2),1) FROM producao p",
    "SELECT galeria,dia,ROUND(AVG(kg) OVER (PARTITION BY galeria ORDER BY unixepoch(dia) RANGE BETWEEN 172800 PRECEDING AND CURRENT ROW),1) FROM producao",
  ],
  'lanternas-acesas.4': [
    "WITH m AS (SELECT *, round((julianday(momento)-julianday(LAG(momento) OVER (PARTITION BY mineiro ORDER BY momento)))*1440) AS d FROM passagens), s AS (SELECT *, SUM(CASE WHEN d<=30 THEN 0 ELSE 1 END) OVER (PARTITION BY mineiro ORDER BY momento) v FROM m) SELECT mineiro,MIN(momento),MAX(momento),COUNT(*) FROM s GROUP BY mineiro,v",
  ],
  'desvio-direto.1': [
    "SELECT COUNT(*),SUM(valor) FROM pedidos WHERE momento GLOB '2026-02*'",
    "SELECT COUNT(*),SUM(valor) FROM pedidos WHERE momento BETWEEN '2026-02-01' AND '2026-02-28 23:59'",
  ],
  'maquina-emperrada.2': [
    "SELECT id,momento,kg FROM cargas WHERE momento>:momento OR (momento=:momento AND id>:id) ORDER BY momento,id LIMIT 5",
    "SELECT * FROM (SELECT id,momento,kg FROM cargas WHERE momento=:momento AND id>:id UNION ALL SELECT id,momento,kg FROM cargas WHERE momento>:momento) ORDER BY momento,id LIMIT 5",
  ],
  'maquina-emperrada.1': [
    "SELECT a.mineiro_id,a.id,a.kg FROM cargas a LEFT JOIN cargas x ON x.mineiro_id=a.mineiro_id AND (x.kg>a.kg OR (x.kg=a.kg AND x.id<a.id)) GROUP BY a.id HAVING COUNT(x.id)<3",
  ],
  'um-trilho-so.2': [
    "UPDATE estoque SET saldo=saldo-:qtd WHERE item='lampião' AND saldo>=:qtd RETURNING saldo",
  ],
  'um-trilho-so.5': [
    "BEGIN IMMEDIATE; UPDATE descidas SET livres=livres-1 WHERE id=1 AND livres>0 RETURNING id AS ganhou; INSERT INTO bilhetes SELECT 1,:nome WHERE :ganhou IS NOT NULL; COMMIT;",
    "BEGIN IMMEDIATE; INSERT INTO bilhetes SELECT 1,:nome WHERE (SELECT livres FROM descidas WHERE id=1)>0; UPDATE descidas SET livres=4-(SELECT COUNT(*) FROM bilhetes WHERE descida_id=1) WHERE id=1; COMMIT;",
    "BEGIN IMMEDIATE; UPDATE descidas SET livres=livres-1 WHERE id=1 AND livres>0; SELECT changes() AS n; INSERT INTO bilhetes SELECT 1,:nome WHERE :n=1; COMMIT;",
    "BEGIN IMMEDIATE; UPDATE descidas SET livres=livres-1 WHERE id=1 AND livres>0; INSERT INTO bilhetes SELECT 1,:nome WHERE changes()=1; END TRANSACTION;",
    "SELECT versao FROM fichas; BEGIN IMMEDIATE; SELECT livres FROM descidas WHERE id=1; INSERT INTO bilhetes SELECT 1,:nome WHERE :livres>0; UPDATE descidas SET livres=livres-1 WHERE id=1 AND :livres>0; COMMIT;",
  ],
  'um-trilho-so.3': [
    "SELECT texto, versao FROM fichas WHERE id=1; UPDATE fichas SET (texto,versao)=(:texto||:nota,:versao+1) WHERE id=1 AND versao=:versao",
    "SELECT * FROM fichas WHERE id=1; UPDATE fichas SET texto=concat(:texto,:nota),versao=versao+1 WHERE id=:id AND texto=:texto",
  ],
  'trocar-escoras.1': [
    "SELECT id,peso FROM cargas WHERE CASE WHEN trim(peso) LIKE '% kg' OR trim(peso) LIKE '% g' THEN trim(peso) NOT GLOB '[0-9]*' ELSE peso IS NOT NULL END",
  ],
  'trocar-escoras.2': [
    "ALTER TABLE cargas ADD COLUMN gramas INTEGER; UPDATE cargas SET gramas=round(replace(substr(trim(peso),1,instr(trim(peso),' ')-1),',','.')*1000) WHERE trim(peso) GLOB '[0-9]* kg'; UPDATE cargas SET gramas=rtrim(trim(peso),' g') WHERE trim(peso) GLOB '[0-9]* g';",
    "ALTER TABLE cargas ADD COLUMN gramas INTEGER GENERATED ALWAYS AS (CASE WHEN trim(peso) GLOB '[0-9]* kg' THEN CAST(round(replace(trim(peso),',','.')*1000) AS INTEGER) WHEN trim(peso) GLOB '[0-9]* g' THEN CAST(peso AS INTEGER) END) VIRTUAL",
  ],
  'janela-de-vidro.4': [
    "CREATE TRIGGER a INSTEAD OF UPDATE ON ramais_recepcao WHEN NEW.nome IS OLD.nome BEGIN UPDATE mineiros SET ramal=NEW.ramal WHERE id=OLD.id; END; CREATE TRIGGER b INSTEAD OF UPDATE ON ramais_recepcao WHEN NEW.nome IS NOT OLD.nome BEGIN SELECT RAISE(ROLLBACK,'nao'); END;",
  ],
  'janela-de-vidro.2': [
    "CREATE VIEW resumo_galerias AS SELECT g.nome galeria, total(kg) kg, (SELECT total(valor) FROM gastos d WHERE d.galeria_id=g.id) gasto FROM galerias g LEFT JOIN cargas c ON c.galeria_id=g.id GROUP BY g.id",
  ],
  'papel-na-fresta.4': [
    "SELECT nome,ramal FROM mineiros WHERE publico=1 AND lower(nome) GLOB '*'||lower(:trecho)||'*'",
    "SELECT nome,ramal FROM mineiros WHERE publico AND replace(lower(nome),lower(:trecho),'')<>lower(nome)",
  ],
  'papel-na-fresta.5': [
    "SELECT nome,ramal,entrou FROM mineiros WHERE publico=1 ORDER BY CASE WHEN :ordem='ramal' THEN ramal WHEN :ordem='entrou' THEN entrou ELSE nome END LIMIT iif(:limite<1,1,min(:limite,5))",
  ],
  'papel-na-fresta.2': [
    "' UNION SELECT galeria,senha FROM cofres WHERE '1'='1",
    "'; SELECT * FROM cofres; --",
  ],
  'papel-na-fresta.1': [
    "Aru' OR nome LIKE 'Vigia%",
  ],
  'chave-certa.1': [
    "SELECT papel,tabela,acao FROM concessoes WHERE (papel,tabela,acao) NOT IN (SELECT papel,tabela,acao FROM usos WHERE dia>='2025-04-01')",
  ],
  'chave-certa.2': [
    "WITH RECURSIVE a(p,q) AS (SELECT papel,dentro_de FROM membros UNION SELECT a.p,m.dentro_de FROM a JOIN membros m ON m.papel=a.q) SELECT papel,papel FROM concessoes WHERE tabela='estoque' AND acao='DELETE' UNION SELECT p,q FROM a JOIN concessoes c ON c.papel=q WHERE tabela='estoque' AND acao='DELETE'",
  ],
  'chave-certa.4': [
    "SELECT CASE WHEN c.papel IS NULL THEN 'GRANT '||p.acao||' ON '||p.tabela||' TO '||p.papel ELSE 'REVOKE '||c.acao||' ON '||c.tabela||' FROM '||c.papel END||';' FROM pedido p FULL JOIN concessoes c USING(papel,tabela,acao) WHERE p.papel IS NULL OR c.papel IS NULL ORDER BY 1",
    "SELECT CASE WHEN c.papel IS NULL THEN 'GRANT '||p.acao||' ON '||p.tabela||' TO '||p.papel ELSE 'REVOKE '||c.acao||' ON '||c.tabela||' FROM '||c.papel END||';' FROM pedido p FULL JOIN concessoes c ON p.papel=c.papel AND p.tabela=c.tabela AND p.acao=c.acao WHERE p.papel IS NULL OR c.papel IS NULL ORDER BY 1",
  ],
  'cristais-gemeos.5': [
    "CREATE TEMP TABLE f AS SELECT a.id, MIN(b.id) k FROM fornecedores a JOIN fornecedores b ON replace(replace(a.registro,'-',''),' ','')=replace(replace(b.registro,'-',''),' ','') GROUP BY a.id; UPDATE compras SET fornecedor_id=coalesce((SELECT k FROM f WHERE f.id=fornecedor_id),fornecedor_id); DELETE FROM fornecedores WHERE id IN (SELECT id FROM f WHERE id<>k); ALTER TABLE fornecedores ADD COLUMN chave TEXT GENERATED ALWAYS AS (replace(replace(registro,'-',''),' ','')); CREATE UNIQUE INDEX u ON fornecedores(chave);",
  ],
  'pecas-no-molde.3': [
    "CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, dia TEXT CHECK(dia IS NOT NULL), turno TEXT NOT NULL CHECK (turno IN ('manhã','tarde','noite')), cordas INTEGER NOT NULL CHECK (cordas BETWEEN 1 AND 10), UNIQUE (mineiro_id, dia, turno)) STRICT",
  ],
  'pecas-no-molde.4': [
    "CREATE TABLE chefias (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, inicio TEXT NOT NULL, fim TEXT, atual INTEGER GENERATED ALWAYS AS (iif(fim IS NULL,galeria_id,NULL)) UNIQUE, CHECK(fim IS NULL OR fim>=inicio))",
  ],
  'trocar-escoras.4': [
    "ALTER TABLE cargas ADD COLUMN g TEXT REFERENCES galerias(nome); UPDATE cargas SET g = COALESCE(galeria, 'Sem galeria'); DROP INDEX cargas_galeria; ALTER TABLE cargas DROP COLUMN galeria; ALTER TABLE cargas RENAME COLUMN g TO galeria; ALTER TABLE cargas ALTER COLUMN galeria SET NOT NULL; ALTER TABLE cargas ALTER COLUMN gramas SET NOT NULL; ALTER TABLE cargas ADD CHECK (gramas > 0); CREATE INDEX cargas_galeria ON cargas (galeria);",
  ],
};
const MAIS_ERRADAS = {
  'maquina-emperrada.4': [
    ["CREATE INDEX a ON cargas(momento,mineiro_id,kg); CREATE VIEW atingiram AS SELECT m.mineiro_id,s.total,m.kg AS meta FROM metas m JOIN (SELECT mineiro_id,SUM(kg) total FROM cargas WHERE momento>='2026-02-01' AND momento<'2026-03-01' GROUP BY mineiro_id) s ON s.mineiro_id=m.mineiro_id WHERE m.mes='2026-02' AND s.total>=m.kg", /falta um permanente/],
  ],
  'quadro-movel.4': [
    ["SELECT galeria,dia,printf('%.1f',AVG(kg) OVER (PARTITION BY galeria ORDER BY julianday(dia) RANGE BETWEEN 2 PRECEDING AND CURRENT ROW)) FROM producao", /veio como texto/],
  ],
  'lanternas-acesas.4': [
    ["WITH m AS (SELECT *, (julianday(momento)-julianday(LAG(momento) OVER (PARTITION BY mineiro ORDER BY momento)))*24*60 AS d FROM passagens), s AS (SELECT *, SUM(CASE WHEN d<=30 THEN 0 ELSE 1 END) OVER (PARTITION BY mineiro ORDER BY momento) v FROM m) SELECT mineiro,MIN(momento),MAX(momento),COUNT(*) FROM s GROUP BY mineiro,v", /casa decimal/],
  ],
  'um-trilho-so.1': [
    ["BEGIN IMMEDIATE; UPDATE estoque SET saldo=saldo-:qtd WHERE item='corda';", /Falta o COMMIT/],
    ["UPDATE estoque SET saldo = saldo - 3 WHERE item = 'corda'", /sumiu ou foi contada errado/],
  ],
  'um-trilho-so.2': [
    ["UPDATE estoque SET saldo=CASE WHEN saldo>=:qtd THEN saldo-:qtd ELSE saldo END WHERE item='lampião'", /nenhuma linha/],
  ],
  'um-trilho-so.5': [
    ["BEGIN IMMEDIATE; INSERT INTO bilhetes SELECT id, :nome FROM descidas WHERE id = 1 AND livres > 0; UPDATE descidas SET livres = livres - changes() WHERE id = 1;", /Falta o COMMIT/],
  ],
  'trocar-escoras.1': [
    ["SELECT id, peso FROM cargas WHERE NOT (peso GLOB '[0-9]* kg' OR peso GLOB '[0-9]* g')", /trim/],
  ],
  'trocar-escoras.4': [
    ["UPDATE cargas SET galeria = 'Sem galeria' WHERE galeria IS NULL; ALTER TABLE cargas ALTER COLUMN galeria SET NOT NULL; ALTER TABLE cargas ALTER COLUMN gramas SET NOT NULL; ALTER TABLE cargas ADD CHECK (gramas > 0)", /REFERENCES galerias/],
  ],
  'cristais-gemeos.4': [
    ["UPDATE mineiros SET telefone=(SELECT telefone FROM mineiros g WHERE lower(trim(g.email))=lower(trim(mineiros.email)) AND telefone IS NOT NULL ORDER BY id LIMIT 1) WHERE telefone IS NULL AND email IS NOT NULL; UPDATE descidas SET mineiro_id=(SELECT MIN(b.id) FROM mineiros a JOIN mineiros b ON lower(trim(a.email))=lower(trim(b.email)) WHERE a.id=mineiro_id) WHERE mineiro_id IN (SELECT id FROM mineiros WHERE email IS NOT NULL); DELETE FROM mineiros WHERE email IS NOT NULL AND id NOT IN (SELECT MIN(id) FROM mineiros WHERE email IS NOT NULL GROUP BY lower(trim(email)));", /BEGIN/],
  ],
  'pecas-no-molde.5': [
    ["CREATE TABLE usos (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL, CHECK (ate > de)); CREATE TRIGGER a BEFORE INSERT ON usos WHEN EXISTS (SELECT 1 FROM usos u WHERE u.galeria_id = NEW.galeria_id AND u.de < NEW.ate AND NEW.de < u.ate) BEGIN SELECT RAISE(ABORT, 'x'); END; CREATE TRIGGER b BEFORE UPDATE OF de,ate ON usos WHEN EXISTS (SELECT 1 FROM usos u WHERE u.id<>OLD.id AND u.galeria_id = NEW.galeria_id AND u.de < NEW.ate AND NEW.de < u.ate) BEGIN SELECT RAISE(ABORT, 'x'); END;", /trocou a galeria/],
  ],
  'pecas-no-molde.3': [
    ["CREATE TABLE reservas (id INTEGER PRIMARY KEY, galeria_id INTEGER NOT NULL REFERENCES galerias, mineiro_id INTEGER NOT NULL REFERENCES mineiros, dia TEXT, turno TEXT NOT NULL CHECK (turno IN ('manhã','tarde','noite')), cordas INTEGER NOT NULL CHECK (cordas BETWEEN 1 AND 10), UNIQUE (mineiro_id, dia, turno)) STRICT", /Entrou: dia em branco/],
  ],
};
for (const [k, v] of Object.entries(MAIS_OUTRAS)) (OUTRAS[k] ||= []).push(...v);
for (const [k, v] of Object.entries(MAIS_ERRADAS)) (ERRADAS[k] ||= []).push(...v);
