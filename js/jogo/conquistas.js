// Mole.sql: conquistas. Celebram competências que o próprio jogo consegue observar
// (concluir um laboratório, prever bem a quantidade de linhas, transferir sem ajuda, revisar).
// Não liberam nada e não substituem os critérios de conclusão (GDD, seção 9).
import { L } from './i18n.js';
import { h } from './ui.js';

const doLab = (labId, cor, icone, nome, desc) => ({
  id: `lab-${labId}`, cor, icone, nome, desc,
  medir: (C, st) => {
    const lab = C.labs.find(l => l.id === labId);
    const ids = lab?.missoes || [];
    return { feitos: ids.filter(id => st.missoes[id]?.concluida).length, total: ids.length };
  },
});

export const CONQUISTAS = [
  doLab('chaves', '#A07B54', 'M7 14a4 4 0 1 1 3.5-6H21v3h-2v3h-3v-3h-5.5A4 4 0 0 1 7 14z',
    { pt: 'Guardião das chaves', en: 'Keeper of keys' },
    { pt: 'Concluiu o Laboratório 1: tabelas, NULL e chaves.', en: 'Completed Lab 1: tables, NULL and keys.' }),
  doLab('filtros', '#71856A', 'M3 5h18l-7 8v6l-4-2v-4z',
    { pt: 'Peneira fina', en: 'Fine sieve' },
    { pt: 'Concluiu o Laboratório 2: filtros e ordenação.', en: 'Completed Lab 2: filters and sorting.' }),
  doLab('relacoes', '#C79B58', 'M5 7a2 2 0 1 0 0 .1M19 17a2 2 0 1 0 0 .1M7 7h5v10h5',
    { pt: 'Construtor de túneis', en: 'Tunnel builder' },
    { pt: 'Concluiu o Laboratório 3: JOINs e cardinalidade.', en: 'Completed Lab 3: JOINs and cardinality.' }),
  doLab('resumos', '#7A5C3E', 'M4 20V10M10 20V4M16 20v-7M2 20h20',
    { pt: 'Contador de câmaras', en: 'Chamber counter' },
    { pt: 'Concluiu o Laboratório 4: GROUP BY, HAVING e totais.', en: 'Completed Lab 4: GROUP BY, HAVING and totals.' }),
  doLab('profundas', '#4F6B5A', 'M12 3v18M6 9l6-6 6 6M6 15h12',
    { pt: 'Escavador profundo', en: 'Deep digger' },
    { pt: 'Concluiu o Laboratório 5: subconsultas, CTEs e janelas.', en: 'Completed Lab 5: subqueries, CTEs and windows.' }),
  doLab('planta', '#3E6A7A', 'M3 3h18v18H3zM3 9h18M9 9v12',
    { pt: 'Arquiteto da toca', en: 'Burrow architect' },
    { pt: 'Concluiu o Laboratório 6: normalização e restrições.', en: 'Completed Lab 6: normalisation and constraints.' }),
  doLab('integridade', '#8C4F3C', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    { pt: 'Nada pela metade', en: 'Nothing halfway' },
    { pt: 'Concluiu o Laboratório 7: transações e integridade.', en: 'Completed Lab 7: transactions and integrity.' }),
  doLab('indices', '#6B5B8A', 'M4 6h16M4 12h10M4 18h6M18 14l3 3-3 3',
    { pt: 'Atalho certo', en: 'The right shortcut' },
    { pt: 'Concluiu o Laboratório 8: índices e planos de consulta.', en: 'Completed Lab 8: indexes and query plans.' }),
  doLab('alem', '#5C6E3A', 'M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
    { pt: 'Além do túnel', en: 'Beyond the tunnel' },
    { pt: 'Concluiu o Laboratório 9: JSON e busca vetorial.', en: 'Completed Lab 9: JSON and vector search.' }),
  doLab('projeto', '#514333', 'M4 4h12l4 4v12H4zM8 12h8M8 16h5M8 8h4',
    { pt: 'Acervo da comunidade', en: 'Community archive' },
    { pt: 'Entregou o projeto final: modelo, consultas e integridade.', en: 'Delivered the final project: model, queries and integrity.' }),
  {
    id: 'previsor', cor: '#8A6A9E', icone: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    nome: { pt: 'Olho de toupeira', en: 'Mole\'s eye' },
    desc: { pt: 'Acertou 10 previsões de quantas linhas a consulta ia trazer.', en: 'Got 10 predictions of how many rows a query would return right.' },
    medir: (C, st) => {
      let certas = 0;
      for (const [id, r] of Object.entries(st.missoes)) {
        const def = C.missoes[id];
        if (!def) continue;
        [...def.etapas, def.transferencia].forEach((e, i) => { if (e?.previsao && r.previsoes?.[i] === e.previsao.resposta) certas++; });
      }
      return { feitos: Math.min(certas, 10), total: 10 };
    },
  },
  {
    id: 'autonomia', cor: '#B5643C', icone: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z',
    nome: { pt: 'Por conta própria', en: 'On your own' },
    desc: { pt: 'Resolveu 3 transferências sem abrir nenhuma pista.', en: 'Solved 3 transfer tasks without opening any hint.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).filter(r => r.transf && !r.transf.pista).length, 3), total: 3 }),
  },
  {
    id: 'memoria', cor: '#5E7FA0', icone: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4M12 8v4l3 2',
    nome: { pt: 'Memória de túnel', en: 'Tunnel memory' },
    desc: { pt: 'Fez a revisão em 3 dias diferentes.', en: 'Did the review on 3 different days.' },
    medir: (C, st) => ({ feitos: Math.min((st.revisoes || []).length, 3), total: 3 }),
  },
];

export function calcularConquistas(C, st) {
  return CONQUISTAS.map(c => {
    const { feitos, total } = c.medir(C, st);
    return { ...c, feitos, total, ganha: total > 0 && feitos >= total };
  });
}
export const idsGanhas = (C, st) => new Set(calcularConquistas(C, st).filter(c => c.ganha).map(c => c.id));
export const novasDesde = (C, st, antes) => calcularConquistas(C, st).filter(c => c.ganha && !antes.has(c.id));

export function seloSVG(c, ganha = true) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'selo-svg');
  const el = (pai, tag, attrs) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); pai.append(e); return e; };
  const claro = '#F4EDE0';
  el(s, 'path', { d: 'M24 2l19 11v22L24 46 5 35V13z', fill: ganha ? c.cor : 'none', stroke: ganha ? c.cor : 'currentColor', 'stroke-width': 2, 'stroke-dasharray': ganha ? '' : '4 4', opacity: ganha ? 1 : 0.5 });
  el(s, 'path', { d: 'M24 7l15 8.7v16.6L24 41 9 32.3V15.7z', fill: 'none', stroke: ganha ? claro : 'currentColor', 'stroke-width': 1, opacity: ganha ? 0.55 : 0.3 });
  const g = el(s, 'g', { transform: 'translate(12 12)', fill: 'none', stroke: ganha ? claro : 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: ganha ? 1 : 0.5 });
  el(g, 'path', { d: c.icone });
  return s;
}

const rotuloProgresso = c => c.ganha ? L('Conquistada', 'Earned') : L(`${c.feitos} de ${c.total}`, `${c.feitos} of ${c.total}`);

// Seção do mapa com todas as conquistas e quanto falta para cada uma
export function secaoConquistas(C, st) {
  const lista = calcularConquistas(C, st);
  const n = lista.filter(c => c.ganha).length;
  return h('section', { class: 'conquistas', 'aria-labelledby': 'conq-t' },
    h('div', { class: 'conq-cab' }, h('h2', { id: 'conq-t' }, L('Conquistas', 'Achievements')),
      h('p', { class: 'small' }, L(`${n} de ${lista.length}. Marcam o caminho; não liberam nada.`, `${n} of ${lista.length}. They mark the path; they don't unlock anything.`))),
    h('ul', { class: 'conq-lista' }, lista.map(c => h('li', { class: `conq ${c.ganha ? 'ganha' : ''}` },
      seloSVG(c, c.ganha),
      h('div', {}, h('b', {}, L(c.nome.pt, c.nome.en)), h('p', {}, L(c.desc.pt, c.desc.en)),
        h('p', { class: 'conq-prog' }, rotuloProgresso(c),
          c.ganha ? null : h('span', { class: 'barra', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(100 * c.feitos / c.total)}%` }))))))));
}

// Cartão que aparece quando uma conquista nova chega (fim de missão ou de revisão)
export function avisoNovas(novas) {
  if (!novas.length) return null;
  return h('div', { class: 'conq-nova', role: 'status' },
    ...novas.map(c => h('div', { class: 'conq-nova-item' }, seloSVG(c, true),
      h('div', {}, h('p', { class: 'kicker' }, L('Nova conquista', 'New achievement')), h('b', {}, L(c.nome.pt, c.nome.en)), h('p', {}, L(c.desc.pt, c.desc.en))))));
}
