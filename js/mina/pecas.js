// Mole.sql, Mina Funda: peças de tela da bancada (texto com código, tabelas, plano, provas e linha do tempo das sessões).
import { tx, L, t } from '../jogo/i18n.js';
import { h, limpar, tabela as tabelaDoJogo, contaLinhas, icone } from '../jogo/ui.js';
import { codigo } from './realce.js';
import { sentido } from './glossario.js';

// `código`, **negrito** e *termo em inglês*, sempre como nós do DOM: nada do conteúdo vira HTML.
export function rico(texto) {
  const f = document.createDocumentFragment(), s = tx(texto);
  let ultimo = 0;
  for (const m of s.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*)\*/g)) {
    f.append(s.slice(ultimo, m.index), m[1] ? h('code', {}, m[1]) : m[2] ? h('strong', {}, rico(m[2])) : h('em', { lang: 'en' }, m[3]));
    ultimo = m.index + m[0].length;
  }
  f.append(s.slice(ultimo));
  return f;
}
export const par = (texto, attrs = {}) => h('p', attrs, rico(texto));

// A tabela do jogo, com duas ajudas: o cabeçalho de número acompanha os números, e a coluna sem apelido
// (cujo nome é a expressão inteira) aparece numa linha só, com um aviso de como lhe dar nome.
export function tabela(res, opcoes) {
  const el = tabelaDoJogo(res, opcoes);
  if (!res?.columns) return el;
  el.querySelectorAll('th').forEach((th, k) => {
    if (typeof res.values.find(l => l[k] != null)?.[k] === 'number') th.classList.add('num');
    if (res.columns[k].length > 24) th.title = res.columns[k];
  });
  if (!res.columns.some(c => /[(*/+]|\s-\s|\bCASE\b/i.test(c))) return el;
  return h('div', {}, el, h('p', { class: 'tab-aviso' }, rico({ pt: 'Coluna sem nome mostra a conta inteira. Com `AS nome`, ela ganha um.', en: 'A column with no name shows the whole expression. `AS name` gives it one.' })));
}

// ---------- tabelas do exercício ----------
const emIngles = nome => { const s = L(null, sentido(nome)); return s ? h('span', { class: 'sentido' }, s) : null; };
const nomeSql = n => `"${n.replace(/"/g, '""')}"`, txtSql = n => `'${n.replace(/'/g, "''")}'`;
const linhasDe = async (banco, sql) => { const r = await banco.comando(sql); return r.ok ? r.resultados[0]?.values || [] : []; };

export async function desenharTabelas(el, banco, def, { depois = false, aberto = true } = {}) {
  const objetos = await linhasDe(banco, "SELECT name, type FROM sqlite_schema WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, rowid");
  const blocos = [];
  for (const [nome, tipo] of objetos) {
    const cols = await linhasDe(banco, `SELECT name, type, pk, "notnull" FROM pragma_table_info(${txtSql(nome)}) ORDER BY cid`);
    const fks = Object.fromEntries((await linhasDe(banco, `SELECT "from", "table", "to" FROM pragma_foreign_key_list(${txtSql(nome)})`)).map(([de, tab, para]) => [de, `${tab}.${para || 'id'}`]));
    const n = tipo === 'table' ? (await linhasDe(banco, `SELECT COUNT(*) FROM ${nomeSql(nome)}`))[0]?.[0] ?? 0 : null;
    const r = await banco.comando(`SELECT * FROM ${nomeSql(nome)} LIMIT 20`), dados = r.ok ? r.resultados[0] : null;
    blocos.push(h('details', { class: 'camara-tab', open: aberto && blocos.length < 3 },
      h('summary', {}, h('span', { class: 'tab-nome' }, nome), emIngles(nome), h('span', { class: 'tab-n' }, tipo === 'view' ? 'view' : n === 1 ? t('registro1') : t('registros', { n: n.toLocaleString(L('pt-BR', 'en-GB')) }))),
      def.tabelas?.[nome] ? par(def.tabelas[nome], { class: 'tab-desc' }) : null,
      h('ul', { class: 'colunas', 'aria-label': L(`Colunas de ${nome}`, `Columns of ${nome}`) }, cols.map(([c, tp, pk, nn]) => h('li', {}, h('code', {}, c), emIngles(c), tp ? h('span', { class: 'tipo' }, tp) : null,
        pk > 0 ? h('span', { class: 'chave pk' }, 'PK') : null, fks[c] ? h('span', { class: 'chave fk' }, `FK → ${fks[c]}`) : null, nn && !pk ? h('span', { class: 'chave nn' }, 'NOT NULL') : null))),
      dados ? tabela(dados, { legenda: L(`Dados de ${nome}`, `Data in ${nome}`) }) : r.ok ? h('p', { class: 'tab-desc' }, L('Sem linhas.', 'No rows.')) : null,
      n > 20 ? h('p', { class: 'tab-desc' }, L('Aqui aparecem só as 20 primeiras.', 'Only the first 20 are shown here.')) : null));
  }
  const extras = await linhasDe(banco, "SELECT type, name, sql FROM sqlite_schema WHERE type IN ('index','trigger') AND sql IS NOT NULL ORDER BY type, rowid");
  limpar(el).append(
    h('h3', { class: 'painel-titulo' }, depois ? L('O banco depois do seu roteiro', 'The database after your script') : L('Tabelas', 'Tables')),
    L(null, true) ? h('p', { class: 'tab-desc' }, L('', 'Names and data are in Portuguese, just as the miners wrote them. The English meaning sits next to each name.')) : '', ...blocos,
    extras.length ? h('details', { class: 'camara-tab' }, h('summary', {}, h('span', { class: 'tab-nome' }, L('índices e gatilhos', 'indexes and triggers')), h('span', { class: 'tab-n' }, String(extras.length))), ...extras.map(x => codigo(x[2]))) : '');
}

// ---------- o que aconteceu ----------
export function desenharPlano(passos) {
  const filhos = pai => passos.filter(p => p.pai === pai);
  const ids = new Set(passos.map(p => p.id));
  const classe = s => /AUTOMATIC|CORRELATED|TEMP B-TREE|^SCAN(?! .*COVERING)/.test(s) ? 'caro' : /SEARCH|COVERING/.test(s) ? 'bom' : '';
  const lista = ps => h('ul', {}, ps.map(p => h('li', { class: classe(p.texto) }, h('code', {}, p.texto), filhos(p.id).length ? lista(filhos(p.id)) : null)));
  return h('div', { class: 'plano' }, h('h3', {}, L('Plano da consulta', 'Query plan')), lista(passos.filter(p => !ids.has(p.pai))));
}

export function desenharProvas(provas) {
  const n = provas.filter(p => p.ok).length;
  return h('div', { class: 'provas' }, h('h3', {}, L(`Provas: ${n} de ${provas.length}`, `Checks: ${n} of ${provas.length}`)),
    h('ul', {}, provas.map(p => h('li', { class: p.ok ? 'passou' : 'falhou' }, h('span', { class: 'prova-marca', 'aria-hidden': 'true' }, p.ok ? '✓' : '✕'),
      h('span', {}, h('span', { class: 'visualmente-oculto' }, p.ok ? L('Passou: ', 'Passed: ') : L('Falhou: ', 'Failed: ')), rico(p.nome))))));
}

export function desenharLinha(linha, sessoes) {
  const rot = q => Object.entries(sessoes[q === 'A' ? 0 : 1].params).map(([k, v]) => `${k} = ${v}`).join(', ');
  return h('div', { class: 'linha-tempo' }, h('h3', {}, L('A ordem que quebrou a regra', 'The order that broke the rule')),
    h('ol', {}, linha.map(p => h('li', { class: `sessao-${p.q}${p.queda ? ' queda' : ''}` },
      h('span', { class: 'sessao-nome' }, h('b', {}, p.q), ' ', h('span', {}, rot(p.q))),
      p.queda ? h('p', {}, L('A luz cai aqui. O que não foi confirmado se desfaz.', 'The power goes out here. Whatever wasn\'t committed is undone.')) : [h('code', {}, p.c),
        p.erro ? h('p', { class: 'efeito' }, p.erro) : p.linhas ? h('p', { class: 'efeito' }, L('leu ', 'read '), h('code', {}, p.linhas)) : p.mudou != null ? h('p', { class: 'efeito' }, p.mudou ? L('gravou', 'wrote') : L('não mudou nenhuma linha', 'changed no row')) : null]))));
}

const comTitulo = (titulo, res) => h('div', { class: 'res-bloco' }, h('h3', {}, titulo), tabela(res, { legenda: titulo }));
export function desenharResultado(el, r, et) {
  const nos = [];
  if (r.montada) {
    const [antes, depois] = et.modelo.split('{entrada}'), meio = r.montada.slice(antes.length, r.montada.length - depois.length);
    nos.push(h('div', { class: 'res-bloco' }, h('h3', {}, L('A consulta que o programa montou', 'The query the program assembled')), h('pre', { class: 'codigo' }, h('code', {}, antes, h('mark', {}, meio), depois))));
  }
  if (r.provas) nos.push(desenharProvas(r.provas));
  if (r.linha?.length) nos.push(desenharLinha(r.linha, et.sessoes));
  if (r.erro) nos.push(h('p', { class: 'erro-bruto' }, L('Mensagem original: ', 'Original message: '), h('code', { lang: 'en' }, r.erro)));
  if (r.confronto) nos.push(h('div', { class: 'confronto' }, comTitulo(r.caso ? L(`O seu, ${tx(r.caso)}`, `Yours, ${tx(r.caso)}`) : L('Como ficou', 'How it turned out'), r.confronto.tem), comTitulo(L('O esperado', 'What was expected'), r.confronto.quer)));
  const saidas = r.saidas || [], ultima = saidas[saidas.length - 1];
  if (ultima && !(r.confronto && !r.caso)) {
    const res = ultima.resultado, n = res.values.length;
    nos.push(h('div', { class: 'res-bloco' }, h('h3', {}, r.confronto ? L('O seu, com os dados da tela', 'Yours, with the data on screen') : L('O que voltou', 'What came back')), h('p', { class: 'contagem' }, contaLinhas(n)), tabela(res, { legenda: L('Resultado', 'Result'), max: 60 }),
      n > 60 ? h('p', { class: 'small' }, L('Aqui aparecem só as 60 primeiras.', 'Only the first 60 are shown here.')) : null));
  }
  if (saidas.length > 1) nos.push(h('details', { class: 'mais-saidas' }, h('summary', {}, L(`Os outros resultados do roteiro (${saidas.length - 1})`, `The script's other results (${saidas.length - 1})`)), ...saidas.slice(0, -1).map(s => h('div', { class: 'res-bloco' }, codigo(s.comando), tabela(s.resultado, { legenda: L('Resultado', 'Result'), max: 20 })))));
  if (r.plano?.length) nos.push(desenharPlano(r.plano));
  if (!nos.length) nos.push(h('p', { class: 'res-vazio' }, r.ok ? t('comando') : L('Nenhum comando chegou a devolver linhas.', 'No command got as far as returning rows.')));
  limpar(el).append(...nos);
}
export { icone };
