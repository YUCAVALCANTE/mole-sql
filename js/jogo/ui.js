// Mole.sql: peças de tela.
import { t, tx, L } from './i18n.js';
import { retratoVivo } from './mascote.js';
import { ordemNaTela } from './ordem.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

export const limpar = el => { el.replaceChildren(); return el; };

// <svg><use href="#simbolo"/></svg> no namespace certo (h() cria elementos HTML)
export function svgUso(simbolo, viewBox, classe) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (classe) s.setAttribute('class', classe);
  const u = document.createElementNS(NS, 'use'); u.setAttribute('href', `#${simbolo}`); s.append(u);
  return s;
}

// Ícones a nanquim, no lugar de emoji (que muda de cara em cada aparelho)
const ICONES = {
  som: '<path d="M4 9.500l4.500-.5L13.500 5q.6 7 0 14.500L8.500 15.500 4 15z" fill="currentColor"/><path d="M16.500 9q2 3 0 6.500M19 6.500q3.500 5.500 0 11.500"/>',
  mudo: '<path d="M4 9.500l4.500-.5L13.500 5q.6 7 0 14.500L8.500 15.500 4 15z" fill="currentColor"/><path d="M17 9.500l4.500 5.500M21.500 9.500L17 15"/>',
  ajustes: '<path d="M4 7h16M4 12.500h16M4 18h16"/><circle cx="9" cy="7" r="2.600" fill="currentColor"/><circle cx="15.500" cy="12.500" r="2.600" fill="currentColor"/><circle cx="7.500" cy="18" r="2.600" fill="currentColor"/>',
  seguir: '<path d="M7 4.500Q14 8 19.500 12 14 16.500 7 19.500 7.800 12 7 4.500z" fill="currentColor"/>',
  cadeado: '<path d="M7.500 11V8.500q0-5 4.500-5t4.500 5V11"/><path d="M5 11q7-.8 14 0l-.5 9.500q-6.500.8-13 0z" fill="currentColor"/>',
  visto: '<path d="M4.500 13l5 5.500Q13 10 20 5"/>',
};
export function icone(nome) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `icone icone-${nome}`); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  s.innerHTML = ICONES[nome];
  return s;
}

// Retratos: o personagem vivo (respira, pisca, reage) dentro de um medalhão de terra.
export const retrato = (quem, classe = '') => retratoVivo(quem, classe);
export const nomeQuem = q => t(q === 'luma' ? 'quemLuma' : q === 'flint' ? 'quemFlint' : 'quemMole');

export function fala(quem, ...conteudo) {
  return h('div', { class: `fala fala-${quem}` }, retrato(quem), h('div', { class: 'fala-balao' }, h('p', { class: 'fala-quem' }, nomeQuem(quem)), ...conteudo));
}

// Tabela de resultado com NULL visível e legível por leitor de tela.
export function tabela(res, { legenda, max = 200 } = {}) {
  if (!res) return h('p', { class: 'sem-linhas' }, t('semConjunto'));
  if (!res.columns) return h('p', { class: 'sem-linhas' }, t('linhas0'));
  const n = res.values.length;
  const tab = h('table', { class: 'tab-dados' },
    legenda ? h('caption', {}, legenda) : null,
    h('thead', {}, h('tr', {}, res.columns.map(c => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, res.values.slice(0, max).map(linha => h('tr', {}, linha.map(v =>
      v == null ? h('td', { class: 'nulo' }, 'NULL') : h('td', { class: typeof v === 'number' ? 'num' : null }, typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v)))))));
  return h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': legenda || t('evidencias') }, tab,
    n === 0 ? h('p', { class: 'sem-linhas' }, t('linhas0')) : null);
}

export const contaLinhas = n => n === 0 ? t('linhas0') : n === 1 ? t('linhas1') : t('linhasN', { n });

export function retorno(tipo, titulo, ...texto) {
  return h('div', { class: `retorno retorno-${tipo}`, role: tipo === 'nao' ? 'alert' : 'status' },
    h('p', { class: 'retorno-titulo' }, titulo), ...texto.map(x => typeof x === 'string' ? h('p', {}, x) : x));
}

// Escolha acessível: um grupo de botões; cada um mostra o retorno da alternativa.
export function escolha(opcoes, aoEscolher) {
  const grupo = h('div', { class: 'opcoes', role: 'group' });
  ordemNaTela(opcoes).forEach((i, pos) => {
    const o = opcoes[i];
    const b = h('button', { class: 'opcao', type: 'button', 'data-op': i, onclick: () => aoEscolher(o, i, b) }, h('span', { class: 'opcao-letra', 'aria-hidden': 'true' }, 'ABCD'[pos]), h('span', {}, tx(o.texto)));
    grupo.append(b);
  });
  return grupo;
}

// Realce simples de SQL para exemplos (texto já escapado pelo DOM)
const PALAVRAS = /\b(SELECT|FROM|WHERE|ORDER BY|GROUP BY|HAVING|INNER JOIN|LEFT JOIN|JOIN|ON|AS|AND|OR|NOT|IS|NULL|IN|BETWEEN|LIKE|DESC|ASC|LIMIT|DISTINCT|COUNT|SUM|AVG|MIN|MAX|CREATE TABLE|INSERT INTO|VALUES|UPDATE|SET|DELETE|PRIMARY KEY|REFERENCES|INTEGER|TEXT|REAL)\b/g;
export function codigo(sql) {
  const pre = h('pre', { class: 'codigo' });
  const code = h('code');
  String(sql).split(/(--[^\n]*)/).forEach(parte => {
    if (parte.startsWith('--')) { code.append(h('span', { class: 'cm' }, parte)); return; }
    let ultimo = 0;
    parte.replace(PALAVRAS, (m, _g, pos) => { code.append(parte.slice(ultimo, pos), h('span', { class: 'kw' }, m)); ultimo = pos + m.length; return m; });
    code.append(parte.slice(ultimo));
  });
  pre.append(code);
  return pre;
}
export { L };
