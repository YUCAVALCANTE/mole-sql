// Mole.sql: textos fixos da interface em PT e EN. tx() lê os textos {pt, en} do conteúdo.
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l) { lang = l === 'en' ? 'en' : 'pt'; document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR'; }
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt, en) => lang === 'en' ? en : pt;

const T = {
  pt: {
    titulo: 'Mole.sql · Jogar', voltarMapa: 'Voltar ao mapa', ajustes: 'Ajustes', fechar: 'Fechar', idioma: 'Idioma',
    antesTitulo: 'Antes de começar', antesLead: 'Você vai ajudar uma comunidade subterrânea a recuperar seus registros, fazendo perguntas a um banco de dados de verdade. Não precisa saber programar nem instalar nada.',
    antesComo: 'Como funciona uma missão', antes1: 'Luma, Flint ou Mole trazem um pedido do arquivo.', antes2: 'Você olha as tabelas no painel das câmaras.', antes3: 'Antes de rodar, registra uma previsão: quantas linhas devem voltar?', antes4: 'Escreve a consulta em SQL e executa.', antes5: 'Compara o resultado com a previsão e entende a diferença.',
    antesDicas: 'Bom saber', antesD1: 'Errar não custa nada: cada erro vem explicado em português e você tenta de novo.', antesD2: 'As pistas vêm em degraus: primeiro uma pergunta, depois onde olhar, por fim um exemplo comentado.', antesD3: 'Seu progresso fica salvo neste navegador. Dá para sair e voltar de onde parou.', antesD4: 'Atalho: Ctrl + Enter (ou ⌘ + Enter) executa a consulta.',
    comecarZero: 'Começar do zero', jaJoguei: 'Ver o mapa', rever: 'Antes de começar',
    continuarDeOnde: 'Continuar de onde parou', etapaDe: 'etapa {a} de {b}', laboratorio: 'Laboratório {n}', emBreve: 'Em breve',
    nova: 'Nova', emAndamento: 'Em andamento', concluida: 'Concluída', nivel1: 'Reconhecer', nivel2: 'Aplicar', nivel3: 'Transferir',
    missoes: 'missões', xp: '{n} XP',
    licaoTitulo: 'Antes de começar: exemplo resolvido', licaoIdeia: 'A ideia', exemploResolvido: 'Exemplo resolvido', executarExemplo: 'Executar o exemplo', confira: 'Confira se ficou claro', comecarMissao: 'Começar a missão', pularLicao: 'Já sei isso, pular a lição', reverLicao: 'Rever a lição',
    camaras: 'Câmaras', camarasTx: 'As tabelas desta missão. PK = chave primária, FK = chave estrangeira.', registros: '{n} registros', registro1: '1 registro', semLinhas: 'nenhuma linha',
    pedido: 'Pedido', previsao: 'Sua previsão', registrarPrevisao: 'Registrar previsão', previsaoFeita: 'Previsão registrada: {n}.', previsaoPede: 'Registre uma previsão antes de executar. Errar a previsão não tira ponto: é para comparar depois.',
    consulta: 'Sua consulta', executar: 'Executar', executando: 'Executando…', restaurar: 'Restaurar o banco', restaurado: 'Banco restaurado: as tabelas voltaram ao estado inicial da missão.',
    evidencias: 'Resultado', linhasN: '{n} linhas', linhas1: '1 linha', linhas0: 'nenhuma linha', semConjunto: 'O comando rodou e não devolveu linhas.', comando: 'Comando executado.',
    pista: 'Preciso de uma pista ({a} de {b})', pistaN: 'Pista {n}', exemploComentado: 'Exemplo comentado', usarExemplo: 'Copiar o exemplo para o editor',
    responder: 'Responder', seguir: 'Seguir', ok: 'Certo!', quase: 'Quase', nao: 'Ainda não', aviso: 'Atenção',
    vazioSql: 'Escreva uma consulta antes de executar.', carregandoBanco: 'Abrindo as câmaras…', erroBanco: 'Não deu para abrir o banco neste navegador. Tente atualizar a página.',
    mColunas: 'Seu resultado tem {tem} coluna(s); o pedido pede {quer}. Releia quais informações foram pedidas.', mLinhasMais: 'Seu resultado trouxe {tem} linha(s); o pedido espera {quer}. Algum filtro está faltando ou deixando passar linhas demais.', mLinhasMenos: 'Seu resultado trouxe {tem} linha(s); o pedido espera {quer}. Algum filtro está cortando linhas que deviam aparecer.',
    mValores: 'A quantidade de linhas e colunas está certa, mas os valores não batem. Confira se escolheu as colunas certas e o filtro certo.', mOrdem: 'As linhas estão certas, mas a ordem não. Confira o ORDER BY (crescente ASC ou decrescente DESC).', mSemResultado: 'O comando rodou, mas não devolveu linhas. O pedido espera {quer} linha(s): comece com SELECT.', mTransacaoAberta: 'Os dados estão certos, mas a transação continua aberta: nada foi confirmado ainda. Rode COMMIT; para confirmar.', mTransacaoFalta: 'Os dados estão certos, mas as mudanças não foram feitas juntas numa transação só. Se algo caísse no meio, metade ficaria gravada. Use “Restaurar o banco” e refaça tudo entre BEGIN; e COMMIT;.', mSujo: 'Você alterou os dados antes. Se quiser comparar com o estado original, use “Restaurar o banco”.',
    mPrevisaoCerta: 'Sua previsão ({p}) bateu com o resultado.', mPrevisaoErrada: 'Você previu {p} e vieram {n}. Vale entender o porquê: é aí que o raciocínio se ajusta.',
    erroEsperado: 'O banco devia recusar este comando, e não recusou.',
    transfTitulo: 'Agora sem copiar', transfTx: 'Um pedido parecido, com outra pergunta. É aqui que dá para ver se a ideia ficou: tente sem abrir o exemplo completo.',
    resultadoTitulo: 'Missão concluída', nivelTitulo: 'Nível: {n}', nivelExp1: 'Você concluiu usando algum exemplo completo. Tente de novo mais tarde, sem ele, para subir de nível.', nivelExp2: 'Você resolveu as etapas sozinho. Resolva a transferência sem exemplo para chegar a Transferir.', nivelExp3: 'Você resolveu tudo e ainda aplicou a ideia num caso novo.',
    previsoesAcertos: 'Previsões certas: {a} de {b}', erroQueEnsinou: 'O erro que mais ensinou', proximaMissao: 'Próxima missão', jogarDeNovo: 'Jogar de novo', retomando: 'Você parou aqui da última vez. Continuando de onde saiu.',
    textoMaior: 'Texto maior', contraste: 'Alto contraste', animacoes: 'Animações', apagarProgresso: 'Apagar meu progresso neste aparelho', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.',
    quemMole: 'Mole, guia', quemLuma: 'Luma, arquivista', quemFlint: 'Flint, guardião', etapa: 'Etapa {a} de {b}', transferencia: 'Transferência',
    rodape: 'Mole.sql faz parte da Code Fauna. Gratuito e open source.',
  },
  en: {
    titulo: 'Mole.sql · Play', voltarMapa: 'Back to the map', ajustes: 'Settings', fechar: 'Close', idioma: 'Language',
    antesTitulo: 'Before you start', antesLead: 'You\'ll help an underground community recover its records by asking questions of a real database. No programming background or installation needed.',
    antesComo: 'How a mission works', antes1: 'Luma, Flint or Mole bring a request from the archive.', antes2: 'You look at the tables in the chambers panel.', antes3: 'Before running anything, you record a prediction: how many rows should come back?', antes4: 'You write the query in SQL and run it.', antes5: 'You compare the result with your prediction and work out the difference.',
    antesDicas: 'Good to know', antesD1: 'Mistakes cost nothing: every error is explained and you try again.', antesD2: 'Hints come in steps: first a question, then where to look, finally an annotated example.', antesD3: 'Your progress is saved in this browser. You can leave and pick up where you left off.', antesD4: 'Shortcut: Ctrl + Enter (or ⌘ + Enter) runs the query.',
    comecarZero: 'Start from scratch', jaJoguei: 'See the map', rever: 'Before you start',
    continuarDeOnde: 'Continue where you left off', etapaDe: 'step {a} of {b}', laboratorio: 'Lab {n}', emBreve: 'Coming soon',
    nova: 'New', emAndamento: 'In progress', concluida: 'Completed', nivel1: 'Recognise', nivel2: 'Apply', nivel3: 'Transfer',
    missoes: 'missions', xp: '{n} XP',
    licaoTitulo: 'Before you start: worked example', licaoIdeia: 'The idea', exemploResolvido: 'Worked example', executarExemplo: 'Run the example', confira: 'Check you got it', comecarMissao: 'Start the mission', pularLicao: 'I know this, skip the lesson', reverLicao: 'Review the lesson',
    camaras: 'Chambers', camarasTx: 'This mission\'s tables. PK = primary key, FK = foreign key.', registros: '{n} records', registro1: '1 record', semLinhas: 'no rows',
    pedido: 'Request', previsao: 'Your prediction', registrarPrevisao: 'Record prediction', previsaoFeita: 'Prediction recorded: {n}.', previsaoPede: 'Record a prediction before running. A wrong prediction costs nothing: it\'s there to compare afterwards.',
    consulta: 'Your query', executar: 'Run', executando: 'Running…', restaurar: 'Restore the database', restaurado: 'Database restored: the tables are back to the mission\'s starting state.',
    evidencias: 'Result', linhasN: '{n} rows', linhas1: '1 row', linhas0: 'no rows', semConjunto: 'The command ran and returned no rows.', comando: 'Command executed.',
    pista: 'I need a hint ({a} of {b})', pistaN: 'Hint {n}', exemploComentado: 'Annotated example', usarExemplo: 'Copy the example into the editor',
    responder: 'Answer', seguir: 'Continue', ok: 'Right!', quase: 'Almost', nao: 'Not yet', aviso: 'Heads up',
    vazioSql: 'Write a query before running.', carregandoBanco: 'Opening the chambers…', erroBanco: 'Couldn\'t open the database in this browser. Try reloading the page.',
    mColunas: 'Your result has {tem} column(s); the request asks for {quer}. Reread which information was requested.', mLinhasMais: 'Your result returned {tem} row(s); the request expects {quer}. A filter is missing or letting too many rows through.', mLinhasMenos: 'Your result returned {tem} row(s); the request expects {quer}. A filter is cutting rows that should appear.',
    mValores: 'The number of rows and columns is right, but the values don\'t match. Check you picked the right columns and the right filter.', mOrdem: 'The rows are right, but not their order. Check the ORDER BY (ascending ASC or descending DESC).', mSemResultado: 'The command ran but returned no rows. The request expects {quer} row(s): start with SELECT.', mTransacaoAberta: 'The data is right, but the transaction is still open: nothing has been confirmed yet. Run COMMIT; to confirm.', mTransacaoFalta: 'The data is right, but the changes weren\'t made together in a single transaction. If something failed halfway, half of it would be saved. Use “Restore the database” and redo it all between BEGIN; and COMMIT;.', mSujo: 'You changed the data earlier. To compare with the original state, use “Restore the database”.',
    mPrevisaoCerta: 'Your prediction ({p}) matched the result.', mPrevisaoErrada: 'You predicted {p} and got {n}. Worth working out why: that\'s where your reasoning adjusts.',
    erroEsperado: 'The database should have refused this command, and it didn\'t.',
    transfTitulo: 'Now without copying', transfTx: 'A similar request with a different question. This is where you can tell whether the idea stuck: try without opening the full example.',
    resultadoTitulo: 'Mission complete', nivelTitulo: 'Level: {n}', nivelExp1: 'You finished using a full example. Try again later without it to level up.', nivelExp2: 'You solved the steps on your own. Solve the transfer without the example to reach Transfer.', nivelExp3: 'You solved everything and applied the idea to a new case.',
    previsoesAcertos: 'Correct predictions: {a} of {b}', erroQueEnsinou: 'The mistake that taught the most', proximaMissao: 'Next mission', jogarDeNovo: 'Play again', retomando: 'You stopped here last time. Picking up where you left off.',
    textoMaior: 'Larger text', contraste: 'High contrast', animacoes: 'Animations', apagarProgresso: 'Delete my progress on this device', apagarQ: 'Are you sure? Click again to delete.', apagado: 'Progress deleted.',
    quemMole: 'Mole, guide', quemLuma: 'Luma, archivist', quemFlint: 'Flint, keeper', etapa: 'Step {a} of {b}', transferencia: 'Transfer',
    rodape: 'Mole.sql is part of Code Fauna. Free and open source.',
  },
};

export function t(chave, vars = {}) {
  const s = T[lang][chave] ?? T.pt[chave] ?? chave;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
export const chavesTextos = () => [Object.keys(T.pt), Object.keys(T.en)];
