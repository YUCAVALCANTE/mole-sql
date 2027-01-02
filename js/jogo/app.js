// Mole.sql: entrada do jogo. Carrega o conteúdo, aplica os ajustes e troca de tela pelo endereço:
// #/ (a toca), #/mapa, #/diagnostico, #/revisao, #/certificado, #/licao/<missao>, #/missao/<missao>, #/mina e #/mina/<missao avançada>.
import './cuidados.js';
import { t, tx, L, setLang, getLang } from './i18n.js';
import { h, anunciar, limpar, retrato, svgUso, icone, escolha, retorno, cliqueSeparado } from './ui.js';
import * as E from './estado.js';
import { mostrarLicao, abrirMissao } from './motor.js';
import { nivel } from './logica.js';
import { cartaoRevisao, telaRevisao, itensDevidos } from './revisao.js';
import { secaoConquistas } from './conquistas.js';
import { iniciarConta, botaoConta, usuario, telaDeConsulta } from './conta.js';
import { iniciarMetricas } from './metricas.js';
import { telaCertificado, cursoCompleto } from './certificado.js';
import { toupeiraSVG, lumaSVG, flintSVG, reagir, prepararPersonagem, olhosSeguemPonteiro } from './mascote.js';
import { cenaToca, desenharTunel, posicionarAtores } from './cena.js';
import { som } from './som.js';
import { vozDoBicho, ligarVoz, vozLigada } from './voz.js';
import { andarNoMapa } from './caminho.js';
import { botaoSom, voltarCF, cabecaFoco, atualizarBarra } from './foco.js';
import { xpTotal, nivelJornada, sequencia, mundoDe, mundoFeito, desbloqueada, proximaMissao, temProgresso, rotuloCamara, numeroCamara } from './jornada.js';
import { telaMina, entradaNoMapa, linhaDoInicio } from '../mina/lugar.js';
import { abrirMissaoMina } from '../mina/missao.js';
import { daAvancada } from '../../conteudo/avancado/indice.js';

const raiz = document.getElementById('app');
let C = null, encerrarTela = null;
const romano = n => ['', 'I', 'II', 'III', 'IV', 'V'][n] || String(n);
const dois = n => String(n).padStart(2, '0');

async function carregarConteudo() {
  const base = new URL('../../conteudo/', import.meta.url);
  const json = async nome => (await fetch(new URL(nome, base))).json();
  const [labs, mapa, diag] = await Promise.all([json('laboratorios.json'), json('mundos.json'), json('diagnostico.json')]);
  const ids = labs.laboratorios.flatMap(l => l.missoes);
  const missoes = Object.fromEntries(await Promise.all(ids.map(async id => [id, await json(`missoes/${id}.json`)])));
  return { labs: labs.laboratorios, missoes, ordem: ids, mundos: mapa.mundos, atos: mapa.atos, diag: diag.mundos };
}

// clicar no bicho, em qualquer tela, faz ele falar
document.addEventListener('click', e => { if (e.target.closest?.('.personagem.mole')) vozDoBicho(); });
function aplicarAjustes() {
  const a = E.estado().ajustes;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ligarVoz(a.somBicho ?? a.som !== false); // quem já jogava sem som continua sem som
  document.documentElement.classList.toggle('texto-maior', !!a.textoMaior);
  document.documentElement.classList.toggle('alto-contraste', !!a.contraste);
  document.documentElement.classList.toggle('sem-movimento', a.animacoes === false || (a.animacoes == null && reduz));
}

// Idioma: ?lang= > ajuste do jogo > chave comum da Code Fauna > chave antiga do Mole > navegador
function idiomaInicial() {
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'pt' || url === 'en') return url;
  const a = E.estado().ajustes.idioma;
  if (a) return a;
  for (const k of ['code-fauna-idioma', 'mole-sql:idioma']) {
    try { const s = localStorage.getItem(k); if (s === 'pt' || s === 'en') return s; } catch { /* sem armazenamento */ }
  }
  return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
}

function trocarIdioma(l) {
  setLang(l);
  E.ajustar('idioma', l);
  try { localStorage.setItem('code-fauna-idioma', l); localStorage.setItem('mole-sql:idioma', l); } catch { /* sem armazenamento */ }
  montarTopo();
  rota();
}

// ---------- topo ----------
function montarTopo() {
  const topo = document.getElementById('topo');
  limpar(topo).append(h('div', { class: 'envelope topo-linha' },
    voltarCF(),
    h('a', { class: 'marca', href: '#/' }, svgUso('toupeira-rosto', '0 0 124 124', 'marca-icone'), h('span', {}, 'Mole', h('b', {}, '.sql'))),
    h('nav', { class: 'menu', 'aria-label': L('Jogo', 'Game') },
      h('a', { href: '#/' }, L('Toca', 'Burrow')), h('a', { href: '#/mapa' }, L('Mapa', 'Map')), h('a', { href: '#/mina' }, L('Mina', 'Mine')), h('a', { href: '#/revisao' }, L('Revisão', 'Review'))),
    h('div', { class: 'controles' },
      botaoConta(),
      botaoSom(),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('ajustes'), onclick: abrirAjustes }, icone('ajustes'), ' ', h('span', { class: 'rot-ajustes' }, t('ajustes'))),
      h('div', { class: 'idioma', role: 'group', 'aria-label': 'Idioma / Language' },
        ['pt', 'en'].map(l => h('button', { type: 'button', 'aria-pressed': String(getLang() === l), onclick: () => trocarIdioma(l) }, l.toUpperCase()))))));
  marcarMenu();
}
function marcarMenu() {
  const tela = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || '';
  document.querySelectorAll('#topo .menu a').forEach(a => {
    const alvo = (a.getAttribute('href').match(/^#\/([\w-]+)/) || [])[1] || '';
    if (alvo === tela) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function abrirAjustes() {
  const a = E.estado().ajustes;
  const voltar = document.activeElement;
  const caixa = (rotulo, valor, aoMudar) => h('label', { class: 'ajuste' },
    h('input', { type: 'checkbox', checked: valor, onchange: e => { aoMudar(e.target.checked); aplicarAjustes(); } }), h('span', {}, rotulo));
  let confirmar = false; const separado = cliqueSeparado();
  const apagar = h('button', { class: 'btn perigo mini', type: 'button', onclick: e => {
    if (!separado(e)) return;
    if (!confirmar) { confirmar = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(usuario()?.id); anunciar(t('apagado')); fechar(); rota();
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : t('apagarProgresso'));
  const fechar = () => { dlg.close(); dlg.remove(); document.querySelectorAll('.som-botao').forEach(x => x.dispatchEvent(new Event('repintar'))); voltar?.focus?.(); };
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('fechar'), onclick: () => fechar() }, '✕')),
    caixa(L('Sons do jogo', 'Game sounds'), a.som !== false, v => { E.ajustar('somBicho', vozLigada()); E.ajustar('som', v); }),
    caixa(L('Som do bicho', 'Animal sounds'), vozLigada(), v => { E.ajustar('somBicho', v); ligarVoz(v); vozDoBicho(); }),
    caixa(t('textoMaior'), !!a.textoMaior, v => E.ajustar('textoMaior', v)),
    caixa(t('contraste'), !!a.contraste, v => E.ajustar('contraste', v)),
    caixa(t('animacoes'), !document.documentElement.classList.contains('sem-movimento'), v => E.ajustar('animacoes', v)),
    caixa(L('Métricas anônimas', 'Anonymous metrics'), a.metricas !== false, v => E.ajustar('metricas', v)),
    h('p', { class: 'small aj-nota' }, L('Contam, sem nome nem conta, em que etapa as pessoas param e que erro mais confunde, para melhorar as missões. Nada do que você digita é enviado. Com “Não rastrear” ligado no navegador, nada sai.', 'They count, with no name or account, where people stop and which mistake confuses most, to improve the missions. Nothing you type is sent. With “Do Not Track” on in your browser, nothing is sent.')),
    h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

const rodape = () => h('footer', { class: 'rodape-jogo envelope' }, h('p', {}, t('rodape'), ' ', h('a', { href: 'ementa/' }, L('Ementa completa', 'Full syllabus')), ' · ',
  h('a', { href: '/code-fauna/privacidade/' + L('', '#en') }, L('Privacidade', 'Privacy')), ' · ',
  h('a', { href: '/code-fauna/termos/' + L('', '#en') }, L('Termos de uso', 'Terms of use'))));

// ---------- placar: XP, nível e sequência ----------
function placar() {
  const total = xpTotal(), nv = nivelJornada(total), seq = sequencia();
  return h('dl', { class: 'placar' },
    h('div', { class: 'placar-item' }, h('dt', {}, 'XP'), h('dd', {}, h('b', {}, String(total)))),
    h('div', { class: 'placar-item placar-nivel' }, h('dt', {}, L(`Nível ${nv.n}`, `Level ${nv.n}`)),
      h('dd', {}, h('b', {}, nv.nome),
        h('span', { class: 'barra-nivel', role: 'img', 'aria-label': nv.prox ? L(`faltam ${nv.falta} XP para o próximo nível`, `${nv.falta} XP to the next level`) : L('nível máximo', 'top level') }, h('i', { style: `width:${nv.pct}%` })))),
    h('div', { class: 'placar-item' }, h('dt', {}, L('Sequência', 'Streak')),
      h('dd', {}, h('b', {}, String(seq)), ' ', seq === 1 ? L('dia', 'day') : L('dias', 'days'))));
}

// ---------- a toca (tela inicial) ----------
const FALAS = [
  { pt: 'Oi! Eu sou o Mole. Aqui embaixo fica o arquivo da nossa comunidade, e ele virou uma bagunça de túneis e fichas.', en: 'Hi! I\'m Mole. Down here is our community\'s archive, and it has become a mess of tunnels and record cards.' },
  { pt: 'A Luma lê os registros com a luz dela e o Flint guarda as chaves das câmaras. Falta alguém que saiba fazer as perguntas certas.', en: 'Luma reads the records by her own light and Flint keeps the chamber keys. We\'re missing someone who knows how to ask the right questions.' },
  { pt: 'Você vai aprender a perguntar em SQL, com um banco de dados de verdade. Bora cavar a primeira câmara?', en: 'You\'ll learn to ask in SQL, with a real database. Shall we dig the first chamber?' },
];

function telaInicio() {
  const st = E.estado();
  const novato = !temProgresso(st) && !st.antesVisto;
  const mole = prepararPersonagem(toupeiraSVG('ator-svg'));
  const luma = prepararPersonagem(lumaSVG('ator-svg'));
  const flint = prepararPersonagem(flintSVG('ator-svg'));
  const cutucar = (el, estado, s) => () => { reagir(el, estado); som(s); };
  const cena = h('div', { class: 'cena' }, cenaToca(),
    h('button', { class: 'ator ator-mole', type: 'button', 'aria-label': L('Cutucar o Mole', 'Poke Mole'), onclick: cutucar(mole, 'cava', 'cavar') }, mole),
    h('button', { class: 'ator ator-luma', type: 'button', 'aria-label': L('Cutucar a Luma', 'Poke Luma'), onclick: cutucar(luma, 'feliz', 'pista') }, luma),
    h('button', { class: 'ator ator-flint', type: 'button', 'aria-label': L('Cutucar o Flint', 'Poke Flint'), onclick: cutucar(flint, 'fala', 'clique') }, flint));

  let cartao;
  const primeira = C.ordem[0];
  if (novato) {
    let k = 0;
    const texto = h('p', { class: 'fala-texto', 'aria-live': 'polite' }, tx(FALAS[0]));
    const contador = h('span', { class: 'fala-cont', 'aria-hidden': 'true' }, `1/${FALAS.length}`);
    const prox = h('button', { class: 'btn alt', type: 'button', onclick: () => {
      k++; texto.textContent = tx(FALAS[k]); contador.textContent = `${k + 1}/${FALAS.length}`;
      reagir(mole, 'fala'); som('clique');
      if (k === FALAS.length - 1) { prox.hidden = true; comecar.focus(); }
    } }, L('Próxima fala', 'Next line'), ' ›');
    const comecar = h('a', { class: 'btn primario grande', href: `#/licao/${primeira}`, onclick: () => { E.marcarAntes(); som('cavar'); } }, L('Começar a jornada', 'Start the journey'));
    cartao = h('section', { class: 'inicio-cartao', 'aria-labelledby': 'ini-t' },
      h('p', { class: 'sobre' }, L('Mole.sql · curso de SQL grátis', 'Mole.sql · free SQL course')),
      h('h1', { id: 'ini-t', tabindex: '-1' }, L('A toca do Mole', 'Mole\'s burrow')),
      h('div', { class: 'balao-mole' }, h('p', { class: 'fala-quem' }, t('quemMole'), ' ', contador), texto),
      h('div', { class: 'acoes' }, comecar, prox),
      h('p', { class: 'small' }, L('Já mexeu com SQL? ', 'Used SQL before? '), h('a', { href: '#/diagnostico' }, L('Já sei um pouco', 'I know a bit')), L(': responda algumas perguntas e pule as câmaras que já domina.', ': answer a few questions and skip the chambers you already know.')), linhaDoInicio(C));
  } else {
    const prox = proximaMissao(C);
    const dev = itensDevidos(C).length;
    const destino = prox ? (st.licoes[prox] || st.missoes[prox] ? `#/missao/${prox}` : `#/licao/${prox}`) : (cursoCompleto(C) ? '#/certificado' : '#/mapa');
    const m = prox ? mundoDe(C, prox) : null;
    cartao = h('section', { class: 'inicio-cartao', 'aria-labelledby': 'ini-t' },
      h('p', { class: 'sobre' }, L('Mole.sql · curso de SQL grátis', 'Mole.sql · free SQL course')),
      h('h1', { id: 'ini-t', tabindex: '-1' }, L('De volta à toca', 'Back in the burrow')),
      placar(),
      prox
        ? h('a', { class: 'proxima', href: destino, onclick: () => som('cavar') }, retrato(C.missoes[prox].quem),
            h('span', {}, h('span', { class: 'proxima-rot' }, `${rotuloCamara(m)} · ${tx(m.nome)}`),
              h('b', {}, tx(C.missoes[prox].titulo))), h('span', { class: 'proxima-seta', 'aria-hidden': 'true' }, '›'))
        : h('p', { class: 'proxima-fim' }, cursoCompleto(C)
            ? L('Você escavou a toca inteira, do arquivo ao acervo da comunidade!', 'You dug the whole burrow, from the archive to the community archive!')
            : L('Escolha no mapa a próxima câmara.', 'Pick the next chamber on the map.')),
      h('div', { class: 'acoes' },
        h('a', { class: 'btn primario grande', href: destino, onclick: () => som('cavar') }, prox ? L('Continuar a jornada', 'Continue the journey') : cursoCompleto(C) ? L('Ver o certificado', 'See the certificate') : L('Abrir o mapa', 'Open the map')),
        prox ? null : h('a', { class: 'btn alt', href: '#/mina' }, L('Descer à Mina Funda', 'Go down the Deep Mine')),
        h('a', { class: 'btn alt', href: '#/mapa' }, L('Mapa da toca', 'Burrow map')),
        h('a', { class: 'btn alt', href: '#/revisao' }, L('Revisão do dia', 'Daily review'), dev ? h('span', { class: 'contador' }, String(Math.min(dev, 5))) : null)),
      h('p', { class: 'small' }, h('a', { href: '#/diagnostico' }, L('Já sei um pouco', 'I know a bit')), L(': pular câmaras que você já domina.', ': skip chambers you already know.')), linhaDoInicio(C));
  }
  limpar(raiz).append(h('article', { class: 'inicio' }, cena, h('div', { class: 'envelope' }, cartao)), rodape());
  const ajustar = () => posicionarAtores(cena);
  ajustar();
  const ro = new ResizeObserver(ajustar);
  ro.observe(cena);
  setTimeout(() => reagir(mole, 'chega'), 200);
  // De vez em quando alguém da toca se mexe sozinho
  const atores = [[mole, 'cava'], [luma, 'feliz'], [flint, 'fala']];
  const vivo = setInterval(() => {
    if (document.hidden || document.documentElement.classList.contains('sem-movimento')) return;
    const [el, estado] = atores[Math.floor(Math.random() * atores.length)];
    reagir(el, estado);
  }, 6500);
  return () => { clearInterval(vivo); ro.disconnect(); };
}

// ---------- o mapa: corte de terra com as câmaras ----------
function estadoMissao(id) {
  const r = E.estado().missoes[id];
  const total = C.missoes[id].etapas.length;
  if (r?.concluida) { const nv = nivel(r, total) || 1; return { classe: 'concluida', texto: `${t('concluida')} · ${t(`nivel${nv}`)}`, nv }; }
  if (!desbloqueada(C, id)) return { classe: 'trancada', texto: L('Trancada', 'Locked') };
  if (r && (r.passo > 0 || Object.keys(r.etapas || {}).length)) return { classe: 'andamento', texto: t('emAndamento') };
  return { classe: 'nova', texto: t('nova') };
}

function fichaMissao(id) {
  const s = estadoMissao(id);
  const def = C.missoes[id];
  const conteudo = [retrato(def.quem),
    h('span', { class: 'ficha-texto' }, h('b', {}, tx(def.titulo)), h('span', { class: 'ml-status' }, s.classe === 'trancada' ? icone('cadeado') : s.classe === 'concluida' ? icone('visto') : null, ' ', s.texto)),
    s.nv ? h('span', { class: 'ficha-selo', 'aria-hidden': 'true' }, [1, 2, 3].map(i => h('i', { class: i <= s.nv ? 'on' : '' }))) : null];
  if (s.classe === 'trancada') {
    const ant = C.missoes[C.ordem[C.ordem.indexOf(id) - 1]];
    return h('div', { class: 'ficha missao-link trancada' }, ...conteudo,
      h('span', { class: 'visualmente-oculto' }, L(`: conclua “${tx(ant.titulo)}” para abrir.`, `: complete “${tx(ant.titulo)}” to open it.`)));
  }
  return h('a', { class: `ficha missao-link ${s.classe}`, href: `#/missao/${id}` }, ...conteudo);
}

function telaMapa() {
  const st = E.estado();
  const prox = proximaMissao(C);
  const mundoAtual = prox ? mundoDe(C, prox).numero : 0;
  let indice = 0;
  const camara = m => {
    const lado = indice++ % 2 ? 'dir' : 'esq';
    const feita = mundoFeito(C, m);
    const aberta = m.missoes.some(id => desbloqueada(C, id));
    const atual = m.numero === mundoAtual;
    const classe = feita ? 'feita' : atual ? 'atual' : aberta ? 'aberta' : 'fechada';
    return h('li', { class: `camara ${classe} ${lado}${m.projeto ? ' projeto' : ''}`, 'data-cavado': aberta ? 'sim' : 'nao', id: `camara-${m.numero}` },
      // a sala pintada: cada câmara é um cômodo que conta o assunto dela
      h('div', { class: 'camara-forma', 'aria-hidden': 'true' },
        h('img', { src: `img/toca/camara-${dois(m.numero)}.webp`, alt: '', width: 1080, height: 618, loading: indice > 2 ? 'lazy' : null, decoding: 'async' }),
        atual ? h('span', { class: 'mapa-mole' }, prepararPersonagem(toupeiraSVG('cavando')), h('span', { class: 'terrinha' }, h('i'), h('i'), h('i'))) : null,
        aberta ? null : h('span', { class: 'camara-trava' }, icone('cadeado'))),
      h('div', { class: 'camara-lado' },
        h('div', { class: 'placa' },
          h('h3', {}, h('span', { class: 'camara-n' }, numeroCamara(m)), m.projeto ? h('span', { class: 'visualmente-oculto' }, L('Projeto final: ', 'Final project: ')) : ' ', tx(m.nome),
            atual ? h('span', { class: 'visualmente-oculto' }, L(' (você está aqui)', ' (you are here)')) : null),
          h('p', { class: 'camara-codigo' }, h('span', { lang: 'en' }, m.codigo), ` · −${m.profundidade} m`,
            feita ? h('span', { class: 'carimbo' }, L('Escavada', 'Dug out')) : null),
          h('p', { class: 'camara-tema' }, tx(m.tema)),
          feita && m.aprendeu ? h('p', { class: 'camara-aprendeu' }, h('b', {}, L('Você aprendeu: ', 'You learned: ')), tx(m.aprendeu)) : null),
        h('ul', { class: 'fichas' }, m.missoes.map(id => h('li', {}, fichaMissao(id))))));
  };
  const mapa = h('div', { class: 'toca-mapa' },
    h('svg', {}),
    h('div', { class: 'superficie', 'aria-hidden': 'true' }, h('span', { class: 'superficie-entrada' })),
    ...C.atos.map(a => h('section', { class: `ato ato-${a.numero}`, 'aria-labelledby': `ato-${a.numero}` },
      h('h2', { class: 'ato-titulo', id: `ato-${a.numero}` }, h('span', {}, L(`Ato ${romano(a.numero)}`, `Act ${romano(a.numero)}`)), ' ', tx(a.nome)),
      h('ol', { class: 'camaras' }, a.mundos.map(n => camara(C.mundos.find(m => m.numero === n)))))),
    entradaNoMapa(C));
  // o <svg> do túnel precisa existir no namespace SVG
  const svgT = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgT.setAttribute('class', 'tunel'); svgT.setAttribute('aria-hidden', 'true'); svgT.setAttribute('focusable', 'false');
  mapa.firstChild.replaceWith(svgT);

  const ult = st.ultima && C.missoes[st.ultima] && !st.missoes[st.ultima]?.concluida ? st.ultima : null;
  limpar(raiz).append(h('article', { class: 'mapa-jogo' },
    h('div', { class: 'envelope mapa-cab' },
      h('div', {}, h('p', { class: 'sobre' }, L('Mapa da toca', 'Burrow map')), h('h1', { tabindex: '-1' }, L('Para onde vamos cavar?', 'Where shall we dig?')),
        h('p', { class: 'lead' }, L('Cada câmara é um mundo do curso. Conclua as fichas de uma câmara e o túnel avança para a próxima.', 'Each chamber is a world of the course. Complete a chamber\'s record cards and the tunnel moves on to the next.'))),
      placar()),
    h('div', { class: 'envelope' },
      ult ? h('a', { class: 'continuar', href: `#/missao/${ult}` }, retrato(C.missoes[ult].quem),
        h('span', {}, h('b', {}, t('continuarDeOnde')), h('span', {}, `${tx(C.missoes[ult].titulo)} · ${t('etapaDe', { a: (st.missoes[ult].passo || 0) + 1, b: C.missoes[ult].etapas.length + 1 })}`))) : null,
      cursoCompleto(C)
        ? h('a', { class: 'continuar cert-cta', href: '#/certificado' }, svgUso('toupeira', '0 0 240 170', 'cert-cta-mole'),
            h('span', {}, h('b', {}, L('Você escavou a toca inteira!', 'You dug the whole burrow!')), h('span', {}, L('Ver e emitir o certificado', 'View and issue the certificate'))))
        : null,
      cartaoRevisao(C)),
    h('div', { class: 'envelope envelope-mapa' }, mapa),
    h('div', { class: 'envelope' }, h('div', { class: 'vitrine' }, secaoConquistas(C, st)))), rodape());
  andarNoMapa(raiz.querySelector('.mapa-mole'), [...raiz.querySelectorAll('.toca-mapa .camara[id]')].map(el => ({ id: el.id.slice(7), el: el.querySelector('.camara-forma') })), String(mundoAtual));
  const redesenhar = () => desenharTunel(mapa);
  requestAnimationFrame(redesenhar);
  const ro = new ResizeObserver(redesenhar);
  ro.observe(mapa);
  document.fonts?.ready.then(redesenhar);
  return () => ro.disconnect();
}

// ---------- "Já sei um pouco": 2 perguntas por câmara aberta ----------
function telaDiagnostico() {
  const perguntas = Object.entries(C.diag).flatMap(([n, qs]) => qs.map(q => ({ ...q, mundo: Number(n) })));
  const acertos = {};
  let i = 0;
  const cab = cabecaFoco(0);
  const palco = h('section', { class: 'foco-palco envelope-estreito' });
  const barraAcao = h('div', { class: 'barra-acao' });
  limpar(raiz).append(h('article', { class: 'foco diagnostico' }, cab, palco, barraAcao));
  const mole = prepararPersonagem(toupeiraSVG('diag-mole'));

  function mostrar() {
    atualizarBarra(cab, i / perguntas.length);
    const q = perguntas[i];
    const m = C.mundos.find(x => x.numero === q.mundo);
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'btn primario grande', type: 'button', disabled: true, onclick: () => {
      // o teste para na primeira câmara que a pessoa ainda não domina: o resto não mudaria o resultado
      i++; i < perguntas.length && !acertos[q.mundo].includes(false) ? mostrar() : resultado();
    } }, t('seguir'));
    let respondeu = false;
    const grupo = escolha(q.opcoes, (o, k, b) => {
      if (respondeu) return;
      respondeu = true;
      (acertos[q.mundo] = acertos[q.mundo] || []).push(!!o.ok);
      b.classList.add(o.ok ? 'certa' : 'errada');
      grupo.querySelectorAll('button').forEach(x => x.setAttribute('aria-disabled', 'true'));
      if (!o.ok) grupo.querySelector(`[data-op="${q.opcoes.findIndex(x => x.ok)}"]`).classList.add('certa');
      limpar(ret).append(retorno(o.ok ? 'ok' : 'nao', o.ok ? t('ok') : L('Essa não', 'Not that one'), o.ok ? '' : L('A certa está marcada. Sem problema: essa câmara fica para você cavar.', 'The right one is marked. No problem: you\'ll dig this chamber yourself.')));
      reagir(mole, o.ok ? 'feliz' : 'pensa'); som(o.ok ? 'ok' : 'erro');
      seguir.disabled = false; seguir.focus();
    });
    limpar(palco).append(h('div', { class: 'diag-cab' }, mole,
      h('div', {}, h('p', { class: 'sobre' }, L(`Pergunta ${i + 1} de ${perguntas.length} · Câmara ${dois(m.numero)}: ${tx(m.nome)}`, `Question ${i + 1} of ${perguntas.length} · Chamber ${dois(m.numero)}: ${tx(m.nome)}`)),
        h('h1', { tabindex: '-1' }, tx(q.pergunta)))), grupo, ret);
    limpar(barraAcao).append(seguir);
    palco.querySelector('h1').focus();
  }

  function resultado() {
    atualizarBarra(cab, 1);
    let n = 0;
    while (acertos[n + 1] && acertos[n + 1].length && acertos[n + 1].every(Boolean)) n++;
    if (n > 0) E.liberar(n); else E.marcarAntes();
    const prox = proximaMissao(C);
    som(n > 0 ? 'fim' : 'clique');
    limpar(palco).append(h('div', { class: 'diag-cab' }, mole,
      h('div', {}, h('p', { class: 'sobre' }, L('Resultado', 'Result')),
        h('h1', { tabindex: '-1' }, n > 0 ? L(`Câmaras de 01 a ${dois(n)} liberadas`, `Chambers 01 to ${dois(n)} unlocked`) : L('Melhor cavar desde o começo', 'Best to dig from the start')),
        h('p', { class: 'lead' }, n > 0
          ? L('Você pode jogar essas câmaras quando quiser, mas o túnel já continua daqui para a frente.', 'You can play those chambers whenever you like, but the tunnel carries on from here.')
          : L('A primeira câmara é curtinha e já começa com SQL de verdade. Nada se perde: o que você já sabe vai render XP rápido.', 'The first chamber is short and starts with real SQL. Nothing is lost: what you already know will earn XP quickly.')))));
    limpar(barraAcao).append(
      h('a', { class: 'btn primario grande', href: prox ? `#/licao/${prox}` : '#/mapa' }, prox ? L('Cavar a próxima câmara', 'Dig the next chamber') : L('Abrir o mapa', 'Open the map')),
      h('a', { class: 'btn alt', href: '#/mapa' }, L('Ver o mapa', 'See the map')));
    reagir(mole, n > 0 ? 'comemora' : 'fala');
    palco.querySelector('h1').focus();
    anunciar(palco.querySelector('h1').textContent);
  }
  mostrar();
}

// ---------- rotas ----------
const FOCO = new Set(['licao', 'missao', 'revisao', 'diagnostico']);
function rota() {
  encerrarTela?.(); encerrarTela = null;
  const [, tela, id] = (location.hash || '').match(/^#\/([\w-]+)(?:\/([\w-]+))?/) || [];
  const st = E.estado();
  document.title = t('titulo');
  const naMina = tela === 'mina' && daAvancada(id);
  document.body.classList.toggle('modo-foco', FOCO.has(tela) || !!naMina);
  // a sala da câmara aparece ao lado do título da lição e da missão
  if ((tela === 'licao' || tela === 'missao') && C.missoes[id]) document.body.dataset.camara = dois(mundoDe(C, id).numero);
  else delete document.body.dataset.camara;
  if (naMina) document.body.style.setProperty('--vista', `url("${new URL(`img/mina/${naMina.imagem}.webp`, document.baseURI)}")`);
  else document.body.style.removeProperty('--vista');
  marcarMenu();
  if (tela === 'licao' && C.missoes[id]) {
    document.title = `${tx(C.missoes[id].titulo)} · Mole.sql`;
    encerrarTela = mostrarLicao(C, id, raiz, { aoComecar: () => { location.hash = `#/missao/${id}`; } });
  } else if (tela === 'missao' && C.missoes[id]) {
    if (!st.licoes[id] && !st.missoes[id]) { location.replace(`#/licao/${id}`); return; }
    document.title = `${tx(C.missoes[id].titulo)} · Mole.sql`;
    const prox = C.ordem[C.ordem.indexOf(id) + 1];
    encerrarTela = abrirMissao(C, id, raiz, {
      aoTerminar: () => { location.hash = '#/mapa'; },
      aoProxima: prox ? () => { location.hash = st.licoes[prox] || st.missoes[prox] ? `#/missao/${prox}` : `#/licao/${prox}`; } : null,
    });
  } else if (naMina) {
    document.title = `${tx(naMina.titulo)} · Mole.sql`;
    const aqui = location.hash;
    let sair = null, saiu = false;
    encerrarTela = () => { saiu = true; sair?.(); };
    abrirMissaoMina(C, id, raiz, { continuaAqui: () => !saiu && location.hash === aqui })
      .then(f => { sair = f; if (saiu) f(); }, () => { if (!saiu) limpar(raiz).append(h('p', { class: 'envelope', role: 'alert' }, t('erroBanco'))); });
  } else if (tela === 'mina') {
    document.title = `${L('A Mina Funda', 'The Deep Mine')} · Mole.sql`;
    telaMina(C, raiz);
    raiz.append(rodape());
  } else if (tela === 'certificado') {
    document.title = `${L('Certificado', 'Certificate')} · Mole.sql`;
    telaCertificado(C, raiz);
  } else if (tela === 'revisao') {
    document.title = `${L('Revisão', 'Review')} · Mole.sql`;
    encerrarTela = telaRevisao(C, raiz);
  } else if (tela === 'diagnostico') {
    document.title = `${L('Já sei um pouco', 'I know a bit')} · Mole.sql`;
    telaDiagnostico();
  } else if (tela === 'mapa') {
    document.title = `${L('Mapa da toca', 'Burrow map')} · Mole.sql`;
    encerrarTela = telaMapa();
  } else {
    if (tela && tela !== 'antes') { location.replace('#/'); return; }
    encerrarTela = telaInicio();
  }
  const h1 = raiz.querySelector('h1');
  if (h1 && (document.activeElement === document.body || !raiz.contains(document.activeElement))) h1.focus({ preventScroll: true });
  scrollTo(0, 0);
}

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  aplicarAjustes();
  montarTopo();
  olhosSeguemPonteiro();
  try { C = await carregarConteudo(); }
  catch { limpar(raiz).append(h('p', { class: 'envelope' }, t('erroBanco'))); return; }
  addEventListener('hashchange', rota);
  rota();
  iniciarMetricas();
  // Quando a conta entra, sai ou traz progresso da nuvem: redesenha o topo e, fora de uma tela focada, a tela.
  const aoMudarConta = () => {
    montarTopo();
    if (!document.body.classList.contains('modo-foco')) rota();
  };
  // Chegou progresso da conta ou de outra aba: a tela não é refeita por baixo de quem está respondendo, escrevendo ou navegando nela.
  let quem = usuario()?.id;
  const semAtrapalhar = () => {
    const trocou = quem !== usuario()?.id, foco = document.activeElement, campos = 'input, textarea, select, [contenteditable="true"]';
    quem = usuario()?.id;
    const ocupada = raiz.contains(foco) && (trocou ? foco.matches(campos) : foco !== raiz && !foco.matches('h1'));
    if (ocupada || (!trocou && (!telaDeConsulta() || raiz.querySelector('input[type="text"], textarea, [contenteditable="true"]')))) { montarTopo(); return; }
    const y = scrollY; aoMudarConta(); if (!trocou) scrollTo(0, y);
  };
  E.quandoVierDeFora(() => { aplicarAjustes(); semAtrapalhar(); });
  iniciarConta(semAtrapalhar);
}
iniciar();
