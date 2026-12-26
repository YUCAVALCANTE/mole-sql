// Mole.sql, Mina Funda: o lugar do nível avançado. Um poço embaixo da toca, com uma galeria para cada missão e o salão do projeto no fundo.
import { tx, L } from '../jogo/i18n.js';
import { h, limpar, icone } from '../jogo/ui.js';
import * as E from '../jogo/estado.js';
import { toupeiraSVG, prepararPersonagem } from '../jogo/mascote.js';
import { seloSVG } from '../jogo/conquistas.js';
import { AVANCADAS } from '../../conteudo/avancado/indice.js';
import { abertaMina, feitaMina, resolvidos, resumoMina } from './abertura.js';
import { rotuloGaleria, SELO_MINA } from './missao.js';

const dois = n => String(n).padStart(2, '0');
const NAO_MUDA = () => L('Não dá XP e não muda o certificado: o curso termina na câmara do projeto, e a mina é para quem quer ir além.', 'It gives no XP and doesn\'t change the certificate: the course ends at the project chamber, and the mine is for those who want to go further.');
const camaraDe = a => a.mundo === 11 ? L('o projeto final', 'the final project') : L(`a câmara ${dois(a.mundo)}`, `chamber ${dois(a.mundo)}`);
const abreCom = a => L(`Abre quando você concluir ${camaraDe(a)}.`, `Opens when you complete ${camaraDe(a)}.`);

function galeria(C, a, linha) {
  const aberta = abertaMina(C, a), feita = feitaMina(a), n = resolvidos(a.id);
  const estado = feita ? 'feita' : !aberta ? 'fechada' : n || E.estado().avancado?.[a.id]?.aula ? 'andamento' : 'aberta';
  const texto = { feita: L('Iluminada', 'Lit'), fechada: abreCom(a), andamento: L(`${n} de ${a.etapas} exercícios`, `${n} of ${a.etapas} exercises`), aberta: L(`${a.etapas} exercícios`, `${a.etapas} exercises`) }[estado];
  const nome = [h('span', { class: 'camara-n' }, a.projeto ? '★' : dois(a.n)), ' ', tx(a.titulo)];
  return h('li', { class: `galeria ${estado} ${a.projeto ? 'salao' : a.n % 2 ? 'dir' : 'esq'}`, id: `galeria-${a.id}`, style: `--linha:${linha}` },
    h('div', { class: 'galeria-forma', 'aria-hidden': 'true' },
      h('img', { src: `img/mina/${a.imagem}.webp`, alt: '', width: a.projeto ? 1680 : 1024, height: a.projeto ? 784 : 608, loading: a.n > 2 ? 'lazy' : null, decoding: 'async' }),
      aberta ? null : h('span', { class: 'camara-trava' }, icone('cadeado'))),
    h('div', { class: 'placa' },
      a.projeto ? h('p', { class: 'camara-codigo' }, L('Projeto da mina', 'Mine project')) : null,
      h('h2', {}, aberta ? h('a', { href: `#/mina/${a.id}` }, nome) : nome),
      h('p', { class: 'camara-tema' }, tx(a.resumo)),
      h('p', { class: 'galeria-estado' }, feita ? icone('visto') : !aberta ? icone('cadeado') : null, ' ', texto)));
}

export function telaMina(C, raiz) {
  const r = resumoMina(C), completa = r.feitas === r.total;
  const elevador = h('div', { class: 'elevador', 'aria-hidden': 'true' }, h('div', { class: 'gaiola' }, h('img', { src: 'img/mina/gaiola.webp', alt: '', width: 300, height: 380 }), prepararPersonagem(toupeiraSVG('gaiola-mole'))));
  limpar(raiz).append(h('article', { class: 'mina' },
    h('div', { class: 'envelope mina-cab' },
      h('div', {}, h('p', { class: 'sobre' }, L('Nível avançado', 'Advanced level')), h('h1', { tabindex: '-1' }, L('A Mina Funda', 'The Deep Mine')),
        h('p', { class: 'lead' }, L('Embaixo da última câmara há um poço. Cada galeria traz um problema de SQL como os do trabalho, com o banco de verdade e dados teimosos. Entre na que quiser, na ordem que quiser.', 'Below the last chamber there\'s a shaft. Each gallery holds an SQL problem like the ones at work, with a real database and stubborn data. Go into any you like, in any order.')),
        r.proxima ? h('p', { class: 'acoes' }, h('a', { class: 'btn primario grande', href: `#/mina/${r.proxima.id}` }, `${rotuloGaleria(r.proxima)}: ${tx(r.proxima.titulo)}`, ' ›')) : null),
      h('div', { class: 'mina-conta' }, seloSVG(SELO_MINA, completa),
        h('div', {}, h('p', { class: 'mina-n' }, h('b', {}, String(r.feitas)), L(` de ${r.total} galerias iluminadas`, ` of ${r.total} galleries lit`)),
          h('p', {}, completa ? L('Selo “Nível avançado” conquistado.', '“Advanced level” badge earned.') : r.abertas === r.total ? L('Todas abertas. Com todas iluminadas, o selo “Nível avançado” é seu.', 'All open. Light them all and the “Advanced level” badge is yours.') : L(`${r.abertas} ${r.abertas === 1 ? 'aberta' : 'abertas'}. Cada câmara concluída na toca abre as galerias do mesmo assunto.`, `${r.abertas} open. Each chamber completed in the burrow opens the galleries on the same subject.`)),
          h('p', { class: 'small' }, NAO_MUDA())))),
    h('div', { class: 'envelope envelope-mapa' }, h('div', { class: 'mina-corte' },
      h('img', { class: 'mina-boca', src: 'img/mina/boca.webp', alt: '', width: 1170, height: 546 }),
      h('div', { class: 'mina-poco' }, elevador, h('ol', { class: 'galerias' }, AVANCADAS.map((a, i) => galeria(C, a, i + 1)))))),
    h('p', { class: 'envelope mina-volta' }, h('a', { class: 'btn alt', href: '#/mapa' }, L('Subir para o mapa da toca', 'Back up to the burrow map')))));
}

// A boca do poço no fim do mapa: aparece sempre, com o que falta para abrir
export function entradaNoMapa(C) {
  const r = resumoMina(C), primeira = AVANCADAS.reduce((x, a) => a.mundo < x.mundo ? a : x);
  return h('section', { class: 'mapa-mina', 'aria-labelledby': 'mapa-mina-t' },
    h('img', { src: 'img/mina/boca.webp', alt: '', width: 1170, height: 546, loading: 'lazy', decoding: 'async' }),
    h('div', { class: 'placa' }, h('p', { class: 'camara-codigo' }, L('Nível avançado', 'Advanced level')), h('h2', { id: 'mapa-mina-t' }, L('A Mina Funda', 'The Deep Mine')),
      h('p', { class: 'camara-tema' }, L(`${r.total} missões depois do curso: janelas, recursão, concorrência, migração, segurança, consultas lentas e um projeto aberto.`, `${r.total} missions after the course: windows, recursion, concurrency, migrations, security, slow queries and an open project.`)),
      h('p', { class: 'galeria-estado' }, r.feitas ? L(`${r.feitas} de ${r.total} galerias iluminadas.`, `${r.feitas} of ${r.total} galleries lit.`) : r.abertas ? L(`${r.abertas} de ${r.total} galerias abertas.`, `${r.abertas} of ${r.total} galleries open.`) : [icone('cadeado'), ' ', L(`A primeira galeria abre quando você concluir ${camaraDe(primeira)}. Dá para espiar.`, `The first gallery opens when you complete ${camaraDe(primeira)}. You can take a peek.`)]),
      h('a', { class: 'btn primario', href: '#/mina' }, r.abertas ? L('Descer à mina', 'Go down the mine') : L('Espiar o poço', 'Peek down the shaft'))));
}

export function linhaDoInicio(C) {
  const r = resumoMina(C);
  return h('a', { class: 'linha-mina', href: '#/mina' }, h('img', { src: 'img/mina/boca.webp', alt: '', width: 1170, height: 546, decoding: 'async' }),
    h('span', {}, h('span', { class: 'proxima-rot' }, L('Nível avançado', 'Advanced level')), h('b', {}, L('A Mina Funda', 'The Deep Mine')),
      h('span', { class: 'linha-mina-n' }, r.abertas ? L(`${r.feitas} de ${r.total} galerias iluminadas`, `${r.feitas} of ${r.total} galleries lit`) : L(`${r.total} missões que abrem conforme você conclui as câmaras`, `${r.total} missions that open as you complete the chambers`))),
    h('span', { class: 'proxima-seta', 'aria-hidden': 'true' }, '›'));
}
