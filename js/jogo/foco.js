// Mole.sql: a tela focada (lição, missão, revisão e teste "Já sei um pouco").
// O topo do jogo some; fica só uma faixa com "< Code Fauna", o ✕ que volta ao mapa,
// a barra de progresso e o botão de som. O botão principal da etapa fica preso embaixo.
import { L } from './i18n.js';
import { h, icone } from './ui.js';
import * as E from './estado.js';
import { som } from './som.js';
import { ligarVoz, vozLigada } from './voz.js';

// este botão cala tudo; na roda dentada cada som tem o seu
const algumSom = () => E.estado().ajustes.som !== false || vozLigada();
export function botaoSom(classe = 'botao-icone som-botao') {
  const b = h('button', { class: classe, type: 'button' });
  const pintar = () => {
    const on = algumSom();
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', L('Sons', 'Sounds'));
    b.replaceChildren(icone(on ? 'som' : 'mudo'));
  };
  b.addEventListener('click', () => {
    const v = !algumSom(); E.ajustar('som', v); E.ajustar('somBicho', v); ligarVoz(v);
    pintar();
    som('clique');
    document.querySelectorAll('.som-botao').forEach(x => { if (x !== b) x.dispatchEvent(new Event('repintar')); });
  });
  b.addEventListener('repintar', pintar);
  pintar();
  return b;
}

export function voltarCF() {
  return h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') },
    h('span', { 'aria-hidden': 'true' }, '<'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna'));
}

// progresso: um elemento (ex.: a lista .passos da missão) ou um número de 0 a 1 para a barra simples
export function cabecaFoco(progresso, { aoSair, para = '#/mapa', rotulo } = {}) {
  const barra = typeof progresso === 'number'
    ? h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': L('Progresso', 'Progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(progresso * 100)) },
        h('i', { style: `width:${Math.round(progresso * 100)}%` }))
    : progresso;
  return h('header', { class: 'foco-cab' },
    voltarCF(),
    h('a', { class: 'foco-sair', href: para, 'aria-label': rotulo || L('Sair para o mapa', 'Leave to the map'), onclick: () => aoSair?.() }, '✕'),
    h('div', { class: 'foco-prog' }, barra),
    botaoSom());
}

export function atualizarBarra(cab, frac) {
  const b = cab.querySelector('.foco-barra');
  if (!b) return;
  b.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
  b.firstChild.style.width = `${Math.round(frac * 100)}%`;
}
