// Mole.sql: a jornada pela toca. XP total, nível de escavador, sequência de dias,
// em que câmara (mundo) cada missão fica, que missões já podem ser cavadas e qual é a próxima.
// Regra das travas (modelo Coral/Silk): as missões abrem em ordem; o teste "Já sei um pouco"
// pode liberar câmaras inteiras de uma vez (E.liberado = última câmara liberada).
import { L } from './i18n.js';
import * as E from './estado.js';
import { xp } from './logica.js';

export const NIVEIS = [
  { min: 0, nome: { pt: 'Aprendiz de túnel', en: 'Tunnel apprentice' } },
  { min: 60, nome: { pt: 'Escavador', en: 'Digger' } },
  { min: 140, nome: { pt: 'Catalogador', en: 'Cataloguer' } },
  { min: 240, nome: { pt: 'Guardião de chaves', en: 'Keeper of keys' } },
  { min: 350, nome: { pt: 'Mestre das câmaras', en: 'Master of the chambers' } },
  { min: 500, nome: { pt: 'Guardião da integridade', en: 'Keeper of integrity' } },
  { min: 700, nome: { pt: 'Cartógrafo das profundezas', en: 'Cartographer of the depths' } },
  { min: 950, nome: { pt: 'Sábio do acervo', en: 'Sage of the archive' } },
];

export const xpTotal = (st = E.estado()) => Object.values(st.missoes).reduce((s, r) => s + xp(r), 0);

export function nivelJornada(total = xpTotal()) {
  let i = 0;
  while (i + 1 < NIVEIS.length && total >= NIVEIS[i + 1].min) i++;
  const atual = NIVEIS[i], prox = NIVEIS[i + 1];
  const pct = prox ? Math.round(100 * (total - atual.min) / (prox.min - atual.min)) : 100;
  return { n: i + 1, nome: L(atual.nome.pt, atual.nome.en), prox: prox ? prox.min : null, falta: prox ? prox.min - total : 0, pct };
}

// Dias seguidos com atividade, terminando hoje (ou ontem: a sequência só quebra depois de um dia inteiro parado).
export function sequencia(st = E.estado()) {
  const dias = new Set(st.dias || []);
  let d = E.hoje();
  if (!dias.has(d)) d -= 1;
  let n = 0;
  while (dias.has(d)) { n++; d--; }
  return n;
}

// Como a câmara se apresenta: "Câmara 05" ou, na última, "Projeto final".
const dois = n => String(n).padStart(2, '0');
export const rotuloCamara = m => m.projeto ? L('Projeto final', 'Final project') : L(`Câmara ${dois(m.numero)}`, `Chamber ${dois(m.numero)}`);
export const numeroCamara = m => m.projeto ? '★' : dois(m.numero);

export const mundoDe = (C, id) => C.mundos.find(m => m.missoes.includes(id));
export const mundoFeito = (C, m) => m.missoes.length > 0 && m.missoes.every(id => E.estado().missoes[id]?.concluida);

export function desbloqueada(C, id) {
  const st = E.estado();
  const i = C.ordem.indexOf(id);
  if (i <= 0) return true;
  const r = st.missoes[id];
  if (r && (r.concluida || r.passo > 0 || Object.keys(r.etapas || {}).length)) return true;
  if (st.missoes[C.ordem[i - 1]]?.concluida) return true;
  const m = mundoDe(C, id), lib = st.liberado || 0;
  if (!m) return false;
  // câmaras liberadas pelo teste, e a primeira missão da câmara seguinte (é por onde a pessoa continua)
  return m.numero <= lib || (m.numero === lib + 1 && m.missoes[0] === id && lib > 0);
}

// Próxima missão a cavar: a que estava em andamento ou a primeira aberta e não concluída.
export function proximaMissao(C) {
  const st = E.estado();
  if (st.ultima && C.missoes[st.ultima] && !st.missoes[st.ultima]?.concluida) return st.ultima;
  const abertas = C.ordem.filter(id => !st.missoes[id]?.concluida && desbloqueada(C, id));
  return abertas.find(id => mundoDe(C, id).numero > (st.liberado || 0)) || abertas[0] || null;
}

export const temProgresso = (st = E.estado()) => Object.keys(st.missoes).length > 0 || Object.keys(st.licoes || {}).length > 0;
