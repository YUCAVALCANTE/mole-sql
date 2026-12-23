// Mole.sql: regras puras de avaliação (sem tela), testadas no Node em testes/logica.test.mjs.

// Números com até 2 casas, para 30 e 30.0 serem iguais; textos e NULL ficam como estão.
export function normalizarValor(v) {
  if (v == null) return null;
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  if (typeof v === 'bigint') return Number(v);
  return v;
}

const chaveLinha = linha => JSON.stringify(linha.map(normalizarValor));

// Compara o resultado de quem joga com o resultado da consulta de referência.
// resultado = { columns: [...], values: [[...], ...] } ou null quando o comando não devolve linhas.
// Colunas não precisam ter o mesmo nome (apelidos com AS valem); precisam ser as mesmas, na mesma ordem.
export function compararResultados(tem, quer, { ordem = false } = {}) {
  const linhasQuer = quer ? quer.values : [];
  if (!tem) return linhasQuer.length ? { ok: false, motivo: 'sem_resultado', quer: linhasQuer.length } : { ok: true };
  const colsTem = (tem.columns || []).length, colsQuer = quer?.columns ? quer.columns.length : colsTem;
  if (quer && colsTem && colsTem !== colsQuer) return { ok: false, motivo: 'colunas', tem: colsTem, quer: colsQuer, nomes: quer.columns };
  if (tem.values.length !== linhasQuer.length) return { ok: false, motivo: 'linhas', tem: tem.values.length, quer: linhasQuer.length };
  const a = tem.values.map(chaveLinha), b = linhasQuer.map(chaveLinha);
  if (ordem && a.every((x, i) => x === b[i])) return { ok: true };
  const conta = new Map();
  b.forEach(k => conta.set(k, (conta.get(k) || 0) + 1));
  for (const k of a) {
    const n = conta.get(k);
    if (!n) return { ok: false, motivo: 'valores' };
    conta.set(k, n - 1);
  }
  return ordem ? { ok: false, motivo: 'ordem' } : { ok: true };
}

// Retira comentários e textos entre aspas antes de procurar padrões de erro comuns,
// para um "= NULL" dentro de um texto não disparar o aviso.
export function semComentarios(sql) {
  return String(sql).replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:[^']|'')*'/g, "''");
}

export function padraoEncontrado(sql, padroes = []) {
  const limpo = semComentarios(sql);
  return padroes.find(p => new RegExp(p.re, 'i').test(limpo)) || null;
}

// Acompanha as transações de quem joga. Começa com a transação aberta ou fechada e lê os comandos em ordem:
// soltas = houve escrita fora de transação; blocos = transações confirmadas que escreveram algo.
const ESCREVE = /^(insert|update|delete|replace|with)\b/i;
export function lerTransacoes(sql, { aberta = false, escreveu = false } = {}) {
  let soltas = false, blocos = 0;
  for (const c of semComentarios(sql).split(';').map(x => x.trim()).filter(Boolean)) {
    if (/^begin\b/i.test(c)) { aberta = true; escreveu = false; }
    else if (/^(commit|end)\b/i.test(c)) { if (aberta && escreveu) blocos++; aberta = false; escreveu = false; }
    else if (/^rollback\b(?!.*\bto\b)/i.test(c)) { aberta = false; escreveu = false; }
    else if (ESCREVE.test(c)) { if (aberta) escreveu = true; else soltas = true; }
  }
  return { soltas, blocos, aberta, escreveu };
}

export const vazio = sql => !semComentarios(sql).replace(/[\s;]/g, '');

// Mensagens do SQLite traduzidas e explicadas. Cada regra devolve { pt, en }.
const ERROS = [
  [/no such table: (\S+)/i, m => ({ pt: `Não existe tabela chamada ${m[1]}. Confira o nome no painel das câmaras: letras, acentos e o _ contam.`, en: `There's no table called ${m[1]}. Check the name in the chambers panel: letters, accents and _ all count.` })],
  [/no such column: (\S+)/i, m => ({ pt: `A coluna ${m[1]} não existe nas tabelas da consulta. Veja os nomes das colunas no painel. Se era um texto, ponha entre aspas simples: '${m[1]}'.`, en: `Column ${m[1]} doesn't exist in the query's tables. Check the column names in the panel. If you meant text, put it in single quotes: '${m[1]}'.` })],
  [/incomplete input/i, () => ({ pt: 'O comando terminou no meio. Falta fechar parênteses ou aspas, ou terminar a frase depois de WHERE, FROM ou vírgula.', en: 'The command stopped halfway. A bracket or quote is missing, or the sentence ends right after WHERE, FROM or a comma.' })],
  [/near "([^"]*)": syntax error/i, m => ({ pt: `O banco não entendeu o comando perto de “${m[1]}”. Confira vírgulas, aspas e a ordem das partes: SELECT … FROM … WHERE … ORDER BY.`, en: `The database couldn't understand the command near “${m[1]}”. Check commas, quotes and the order of the parts: SELECT … FROM … WHERE … ORDER BY.` })],
  [/UNIQUE constraint failed: (\w+)\.(\w+)/i, m => ({ pt: `O valor de ${m[2]} já existe em ${m[1]}, e essa coluna não aceita repetição.`, en: `That ${m[2]} value already exists in ${m[1]}, and the column doesn't accept duplicates.` })],
  [/NOT NULL constraint failed: (\w+)\.(\w+)/i, m => ({ pt: `A coluna ${m[2]} de ${m[1]} não pode ficar vazia (NULL).`, en: `Column ${m[2]} in ${m[1]} can't be left empty (NULL).` })],
  [/table (\S+) already exists/i, m => ({ pt: `A tabela ${m[1]} já existe. Se quiser começar de novo, use “Restaurar o banco”.`, en: `Table ${m[1]} already exists. To start over, use “Restore the database”.` })],
  [/ambiguous column name: (\S+)/i, m => ({ pt: `A coluna ${m[1]} existe em mais de uma tabela da consulta. Diga de qual: tabela.${m[1]}.`, en: `Column ${m[1]} exists in more than one table in the query. Say which one: table.${m[1]}.` })],
  [/(\d+) values for (\d+) columns/i, m => ({ pt: `Há ${m[1]} valores para ${m[2]} colunas. A quantidade precisa ser a mesma.`, en: `There are ${m[1]} values for ${m[2]} columns. The counts must match.` })],
  [/table (\S+) has (\d+) columns but (\d+) values were supplied/i, m => ({ pt: `A tabela ${m[1]} tem ${m[2]} colunas, mas foram passados ${m[3]} valores.`, en: `Table ${m[1]} has ${m[2]} columns, but ${m[3]} values were given.` })],
  [/misuse of aggregate/i, () => ({ pt: 'Uma função de resumo (COUNT, SUM, AVG…) foi usada num lugar onde não cabe, como dentro do WHERE.', en: 'A summary function (COUNT, SUM, AVG…) was used where it doesn\'t fit, such as inside WHERE.' })],
  [/no such function: (\S+)/i, m => ({ pt: `O SQLite não conhece a função ${m[1]}.`, en: `SQLite doesn't know the function ${m[1]}.` })],
  [/^tempo$/, () => ({ pt: 'A consulta demorou demais e foi interrompida. Talvez falte uma condição de junção ou um filtro.', en: 'The query took too long and was stopped. A join condition or a filter may be missing.' })],
];

export function traduzirErro(msg) {
  const texto = String(msg || '');
  for (const [re, f] of ERROS) { const m = texto.match(re); if (m) return f(m); }
  return { pt: `O banco recusou o comando: ${texto}`, en: `The database refused the command: ${texto}` };
}

// Nível da missão (como no Sepia.lab, rubrica do GDD):
// 1 Reconhecer: concluiu, mas abriu algum exemplo completo; 2 Aplicar: sem exemplo completo;
// 3 Transferir: e resolveu a transferência sem exemplo completo.
export function nivel(reg, totalEtapas) {
  if (!reg || !reg.concluida) return 0;
  const etapas = Object.values(reg.etapas || {});
  if (etapas.length < totalEtapas) return 0;
  const usouDemo = etapas.some(e => e.demo);
  if (usouDemo) return 1;
  return reg.transf && !reg.transf.demo ? 3 : 2;
}

// XP: 10 por etapa, 20 pela transferência, só na primeira vez. XP não libera nada.
export function xp(reg) {
  if (!reg) return 0;
  return Object.keys(reg.etapas || {}).length * 10 + (reg.transf ? 20 : 0);
}
