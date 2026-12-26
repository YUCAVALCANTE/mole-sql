// Mole.sql, Mina Funda: mensagens do SQLite que só aparecem no nível avançado. O que não está aqui cai na lista do curso (logica.js).
import { traduzirErro } from '../jogo/logica.js';

const REGRAS = [
  [/^tempo$/, () => ({ pt: 'Passou de 4 segundos e a consulta foi interrompida. Procure uma recursão que não termina, uma junção sem condição ou uma subconsulta que roda de novo para cada linha.', en: 'It went past 4 seconds and the query was stopped. Look for a recursion that never ends, a join with no condition or a subquery that runs again for every row.' })],
  [/FOREIGN KEY constraint failed/i, () => ({ pt: 'A chave estrangeira recusou: ou o registro aponta para alguém que não existe, ou ainda há quem aponte para o registro que você quer apagar.', en: 'The foreign key refused: either the record points to something that doesn\'t exist, or something still points to the record you want to delete.' })],
  [/CHECK constraint failed: ?(.*)/i, m => ({ pt: `A regra CHECK recusou o valor (${m[1]}).`, en: `The CHECK rule refused the value (${m[1]}).` })],
  [/UNIQUE constraint failed: index '([^']+)'/i, m => ({ pt: `O índice único ${m[1]} recusou: já existe uma linha com esse valor.`, en: `The unique index ${m[1]} refused: a row with that value already exists.` })],
  [/UNIQUE constraint failed: (.+)/i, m => ({ pt: `Já existe uma linha com esse valor em ${m[1]}, e a combinação é única.`, en: `A row with that value in ${m[1]} already exists, and the combination is unique.` })],
  [/cannot store (\w+) value in (\w+) column (\S+)/i, m => ({ pt: `A tabela é STRICT: a coluna ${m[3]} é ${m[2]} e não guarda um valor ${m[1]}.`, en: `The table is STRICT: column ${m[3]} is ${m[2]} and won't store a ${m[1]} value.` })],
  [/misuse of window function (\S+)/i, m => ({ pt: `${m[1]} é função de janela e só pode ficar no SELECT ou no ORDER BY. Para filtrar pelo valor dela, calcule numa CTE e filtre por fora.`, en: `${m[1]} is a window function and can only go in SELECT or ORDER BY. To filter by its value, compute it in a CTE and filter outside.` })],
  [/recursive reference in a subquery: (\S+)/i, m => ({ pt: `${m[1]} não pode aparecer dentro de uma subconsulta. Na parte recursiva, ela entra no FROM, uma vez só.`, en: `${m[1]} can't appear inside a subquery. In the recursive part it goes in the FROM, just once.` })],
  [/multiple references to recursive table: (\S+)/i, m => ({ pt: `${m[1]} aparece duas vezes na parte recursiva. Só pode aparecer uma.`, en: `${m[1]} appears twice in the recursive part. It can only appear once.` })],
  [/circular reference: (\S+)/i, m => ({ pt: `${m[1]} se refere a si mesma antes de ter um começo. Falta a primeira parte (a âncora) antes do UNION ALL.`, en: `${m[1]} refers to itself before it has a start. The first part (the anchor) is missing before UNION ALL.` })],
  [/SELECTs to the left and right of (UNION ALL|UNION|EXCEPT|INTERSECT) do not have the same number/i, m => ({ pt: `Os dois lados do ${m[1]} precisam ter a mesma quantidade de colunas.`, en: `Both sides of ${m[1]} need the same number of columns.` })],
  [/cannot commit - no transaction/i, () => ({ pt: 'COMMIT sem transação aberta. Falta o BEGIN antes.', en: 'COMMIT with no open transaction. The BEGIN is missing before it.' })],
  [/cannot start a transaction within a transaction/i, () => ({ pt: 'Já havia uma transação aberta quando o BEGIN rodou.', en: 'A transaction was already open when BEGIN ran.' })],
  [/Cannot add a NOT NULL column with default value NULL/i, () => ({ pt: 'Coluna nova NOT NULL sem DEFAULT: as linhas que já existem ficariam sem valor. Dê um DEFAULT ou crie a coluna aceitando NULL e preencha depois.', en: 'New NOT NULL column with no DEFAULT: the existing rows would have no value. Give it a DEFAULT, or add it as nullable and fill it in later.' })],
  [/cannot modify (\S+) because it is a view/i, m => ({ pt: `${m[1]} é uma view, e no SQLite view não recebe escrita. Só com um gatilho INSTEAD OF.`, en: `${m[1]} is a view, and in SQLite views don't accept writes. Only with an INSTEAD OF trigger.` })],
  [/ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/i, () => ({ pt: 'O ON CONFLICT precisa citar colunas que tenham PRIMARY KEY ou UNIQUE. Sem isso o banco não sabe o que é conflito.', en: 'ON CONFLICT must name columns that have a PRIMARY KEY or UNIQUE. Without it the database doesn\'t know what a conflict is.' })],
  [/there is already an? (?:index|table) named|(?:index|view) (\S+) already exists/i, () => ({ pt: 'Já existe um objeto com esse nome neste banco.', en: 'An object with that name already exists in this database.' })],
  [/table (\S+) already exists/i, m => ({ pt: `A tabela ${m[1]} já existe quando o seu roteiro começa. Use outro nome, ou renomeie a antiga antes.`, en: `Table ${m[1]} already exists when your script starts. Use another name, or rename the old one first.` })],
  [/no such index: (\S+)/i, m => ({ pt: `Não existe índice chamado ${m[1]}.`, en: `There's no index called ${m[1]}.` })],
  [/error in (view|trigger) (\S+).*?: (.*)/i, m => ({ pt: `A mudança quebraria ${m[1] === 'view' ? 'a view' : 'o gatilho'} ${m[2]}: ${m[3]}.`, en: `The change would break the ${m[1]} ${m[2]}: ${m[3]}.` })],
  [/no such module|not authorized/i, () => ({ pt: 'Este SQLite foi compilado sem esse recurso.', en: 'This SQLite was compiled without that feature.' })],
];

export function explicarErro(msg) {
  const texto = String(msg || '');
  for (const [re, f] of REGRAS) { const m = texto.match(re); if (m) return f(m); }
  return traduzirErro(texto);
}
