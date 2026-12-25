// Peças para escrever as missões da Mina Funda. t() junta os dois idiomas; no texto, `crase` vira código e **negrito** vira negrito.
export const t = (pt, en) => ({ pt, en });
// SQL com comentário: o mesmo comando nos dois idiomas, trocando só os trechos [pt, en].
export const comEn = (sql, ...trocas) => t(sql, trocas.reduce((s, [pt, en]) => s.replace(pt, en), sql));
// Pergunta de julgamento: opcoes = [certa?, textoPt, textoEn, retornoPt, retornoEn]. A ordem na tela é sorteada (js/jogo/ordem.js).
export const pergunta = (quem, texto, opcoes, dica) => ({ tipo: 'escolha', quem, pergunta: texto,
  opcoes: opcoes.map(([ok, pt, en, fpt, fen]) => ({ texto: t(pt, en), ok, fb: t(fpt, fen) })), dicas: [dica] });
