// Mole.sql, Mina Funda: a tela de uma missão avançada. Primeiro a lição (caso, explicação, exemplo que roda), depois os exercícios.
// No computador, o pedido e o editor ficam à esquerda e o resultado ao lado; no celular, o resultado vem logo abaixo do editor.
import { t, tx, L } from '../jogo/i18n.js';
import { h, anunciar, limpar, fala, retorno, escolha, icone } from '../jogo/ui.js';
import * as E from '../jogo/estado.js';
import { Banco } from '../jogo/banco.js';
import { ev } from '../jogo/metricas.js';
import { reagir, toupeiraSVG, prepararPersonagem } from '../jogo/mascote.js';
import { som } from '../jogo/som.js';
import { cabecaFoco } from '../jogo/foco.js';
import { seloSVG } from '../jogo/conquistas.js';
import { corrigir, separar } from './corretor.js';
import { explicarErro } from './erros.js';
import { rico, par, tabela, desenharTabelas, desenharResultado } from './pecas.js';
import { codigo } from './realce.js';
import { montarEditor } from './editor.js';
import { citadas, SENTIDO } from './glossario.js';
import { AVANCADAS, daAvancada } from '../../conteudo/avancado/indice.js';
import { abertaMina, feitaMina } from './abertura.js';

const dois = n => String(n).padStart(2, '0');
export const rotuloGaleria = a => a.projeto ? L('Projeto da mina', 'Mine project') : L(`Galeria ${dois(a.n)}`, `Gallery ${dois(a.n)}`);
export const SELO_MINA = { cor: '#3E6A7A', icone: 'M4 20L13 11M9 5c4-2 9 0 11 4-3-1-5-1-7 0l-2 2-2-2c1-2 1-3 0-4zM3 21l2-2' };

export async function abrirMissaoMina(C, id, raiz, { continuaAqui }) {
  const a = daAvancada(id);
  limpar(raiz).append(h('p', { class: 'envelope carregando', role: 'status' }, L('Descendo à galeria…', 'Going down to the gallery…')));
  const def = (await import(`../../conteudo/avancado/${id}.js`)).default;
  if (!continuaAqui()) return () => {};
  const banco = new Banco(), ref = new Banco(), vitrine = new Banco();
  const total = def.etapas.length, reg = E.avancada(id);
  const largo = matchMedia('(min-width: 1000px)');
  let ajeitar = null, encerrada = false;
  ev('licao_inicio', { licao: id, detalhe: reg.passo > 0 ? 'retomou' : '' });

  const progresso = h('ol', { class: 'passos', 'aria-label': L('Partes da missão', 'Mission parts') });
  const rever = h('button', { class: 'btn alt mini rever', type: 'button', onclick: () => aula() }, L('Rever a lição', 'Review the lesson'));
  const topo = h('header', { class: 'missao-topo' }, h('div', { class: 'topo-placa' }, h('p', { class: 'sobre' }, `${L('Mina Funda', 'The Deep Mine')} · ${rotuloGaleria(a)}`), h('h1', { tabindex: '-1' }, tx(def.titulo))), rever);
  const area = h('div', { class: 'mina-area' });
  const barra = h('div', { class: 'barra-acao' });
  const sair = () => { encerrada = true; largo.removeEventListener('change', mudouLargura); [banco, ref, vitrine].forEach(b => b.encerrar()); };
  const mudouLargura = () => ajeitar?.();
  largo.addEventListener('change', mudouLargura);
  limpar(raiz).append(h('div', { class: 'foco missao mina-missao' }, cabecaFoco(progresso, { para: '#/mina', rotulo: L('Sair para a Mina Funda', 'Leave to the Deep Mine') }), topo, area, barra));

  const feito = i => !!E.avancada(id).etapas[i];
  const pintarPassos = atual => limpar(progresso).append(...[-1, ...def.etapas.keys()].map(i => h('li', { class: i === atual ? 'atual' : i < 0 ? 'feito' : feito(i) ? 'feito' : '', 'aria-current': i === atual ? 'step' : null },
    h('span', { class: 'visualmente-oculto' }, i < 0 ? L('Lição', 'Lesson') : L(`Exercício ${i + 1} de ${total}`, `Exercise ${i + 1} of ${total}`) + (feito(i) ? L(', resolvido', ', solved') : '')))));
  const trocarTela = (atual, curto) => { ajeitar = null; topo.classList.toggle('curto', curto); rever.hidden = !curto; pintarPassos(atual); limpar(area); limpar(barra); scrollTo(0, 0); };
  const falhouAbrir = () => retorno('nao', t('nao'), t('erroBanco'));

  // ---------- a lição ----------
  function aula() {
    const m = E.avancada(id), A = def.aula;
    trocarTela(-1, false);
    const saida = h('div', { class: 'exemplo-saida', 'aria-live': 'polite' });
    const rodarExemplo = async e => {
      const b = e.currentTarget; b.disabled = true;
      try {
        await vitrine.abrir(`PRAGMA foreign_keys = ON;\n${def.esquema}`);
        limpar(saida);
        let n = 0;
        for (const c of separar(tx(A.exemplo.sql))) {
          const r = await vitrine.comando(c);
          if (!r.ok) { saida.append(retorno('nao', L('O banco recusou', 'The database refused'), tx(explicarErro(r.erro)))); break; }
          const ult = r.resultados[r.resultados.length - 1];
          if (ult) saida.append(tabela(ult, { legenda: L(`Resultado do exemplo, tabela ${++n}`, `Example result, table ${n}`), max: 12 }));
        }
        som('clique'); anunciar(L('O exemplo rodou.', 'The example ran.'));
      } catch { limpar(saida).append(falhouAbrir()); }
      b.disabled = false;
    };
    const cartao = (tipo, titulo, ...filhos) => h('section', { class: `cartao ${tipo}` }, h('h2', {}, titulo), ...filhos);
    limpar(area).append(h('div', { class: 'mina-aula' },
      h('div', { class: 'aula-texto' }, fala(def.quem, par(def.caso)),
        ...A.secoes.map(s => cartao('folha', tx(s.titulo), ...s.texto.map(x => par(x)), s.sql ? codigo(tx(s.sql)) : null))),
      h('div', { class: 'aula-lado' },
        cartao('lousa', L('Exemplo que roda', 'A working example'), codigo(tx(A.exemplo.sql)), h('button', { class: 'btn alt mini', type: 'button', onclick: rodarExemplo }, icone('seguir'), L('Executar o exemplo', 'Run the example')), saida, par(A.exemplo.texto)),
        cartao('tabua', L('Em outros bancos', 'In other databases'), par(A.bancos)),
        cartao('tabua', L('No trabalho', 'At work'), par(A.trabalho))),
      h('nav', { class: 'mina-exs', 'aria-label': L('Exercícios desta missão', 'Exercises in this mission') }, h('h2', {}, L('Exercícios', 'Exercises')),
        h('ol', {}, def.etapas.map((e, i) => h('li', {}, h('button', { type: 'button', class: feito(i) ? 'feito' : '', onclick: () => { som('cavar'); mostrar(i); } },
          h('span', { 'aria-hidden': 'true' }, feito(i) ? '✓' : String(i + 1)), h('span', { class: 'visualmente-oculto' }, L(`Exercício ${i + 1}`, `Exercise ${i + 1}`) + (feito(i) ? L(', resolvido', ', solved') : ''))))))))) ;
    const alvo = m.passo > 0 && m.passo <= total ? m.passo - 1 : Math.max(0, def.etapas.findIndex((e, i) => !feito(i)));
    limpar(barra).append(h('button', { class: 'btn primario grande', type: 'button', onclick: () => { som('cavar'); mostrar(alvo); } },
      m.concluida || alvo > 0 ? L(`Ir para o exercício ${alvo + 1}`, `Go to exercise ${alvo + 1}`) : L('Começar os exercícios', 'Start the exercises'), ' ›'));
    topo.querySelector('h1').focus({ preventScroll: true });
  }

  const depoisDe = i => { const ordem = [...def.etapas.keys()]; return [...ordem.slice(i + 1), ...ordem.slice(0, i)].find(k => !feito(k)); };
  const inicialDe = (et, i) => {
    if (et.continua) return E.rascunho(`${id}.${i - 1}`) || def.etapas[i - 1].solucao;
    return et.inicial ? tx(et.inicial) : '';
  };

  // só em inglês: o que significam as palavras em português citadas no pedido
  const palavras = texto => {
    const lista = L([], citadas(texto.en));
    return lista.length ? h('p', { class: 'glossas' }, h('span', {}, L('', 'Portuguese words here:')), ' ', lista.flatMap((n, k) => [k ? ', ' : '', h('code', { lang: 'pt-BR' }, n), ` ${SENTIDO[n]}`]), '.') : null;
  };

  // ---------- um exercício ----------
  function mostrar(i) {
    const et = def.etapas[i], chave = `${id}.${i}`;
    trocarTela(i, true);
    E.passoAvancada(id, i + 1);
    let pistaMax = 0, demo = false, resolvida = false;
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const titulo = h('h2', { class: 'etapa-rotulo', tabindex: '-1' }, L(`Exercício ${i + 1} de ${total}`, `Exercise ${i + 1} of ${total}`), feito(i) ? h('span', { class: 'carimbo' }, L('Resolvido', 'Solved')) : null);
    const seguir = h('button', { class: 'btn primario grande', type: 'button', hidden: true, onclick: () => { som('cavar'); const p = depoisDe(i); p == null ? terminar() : mostrar(p); } });
    const reage = (estado, s) => { reagir(area.querySelector('.fala .personagem'), estado); if (s) som(s); };
    const acertou = (nos = []) => {
      E.registrarAvancada(id, i, { pista: pistaMax, demo });
      ev('resposta', { licao: id, exercicio: `${id}.${i + 1}`, acertou: true, detalhe: demo ? 'exemplo' : `pistas:${pistaMax}` });
      resolvida = true;
      limpar(ret).append(retorno('ok', t('ok'), ...nos));
      seguir.textContent = `${depoisDe(i) == null ? L('Concluir a missão', 'Finish the mission') : t('seguir')} ›`;
      seguir.hidden = false; seguir.focus({ preventScroll: true });
      pintarPassos(i); reage('feliz', 'ok');
    };
    const errou = motivo => { ev('resposta', { licao: id, exercicio: `${id}.${i + 1}`, acertou: false, detalhe: motivo }); setTimeout(() => reage('pensa', 'erro'), 30); };

    // dicas em degraus: duas dicas e, por fim, uma solução comentada
    const solucao = et.solucao || et.gabarito;
    const degraus = [...et.dicas.map(d => ({ d })), ...(solucao ? [{ solucao }] : [])];
    const listaDicas = h('ol', { class: 'pistas-lista' });
    const maisDica = h('button', { class: 'btn alt mini', type: 'button', onclick: () => {
      const g = degraus[pistaMax++], item = h('li', { class: `pista${g.solucao ? ' exemplo' : ''}`, tabindex: '-1' });
      if (g.solucao) {
        if (!resolvida) demo = true;
        item.append(h('p', { class: 'pista-rotulo' }, L('Uma solução', 'One solution')), codigo(g.solucao), par(et.porque),
          h('button', { class: 'btn alt mini', type: 'button', onclick: () => { campo.value = g.solucao; campo.dispatchEvent(new Event('input')); campo.focus(); } }, L('Copiar para o editor', 'Copy to the editor')));
      } else item.append(h('p', { class: 'pista-rotulo' }, L(`Dica ${pistaMax}`, `Hint ${pistaMax}`)), par(g.d));
      listaDicas.append(item); rotuloDica(); som('pista'); reage('fala'); item.focus({ preventScroll: true });
    } });
    const rotuloDica = () => { maisDica.hidden = pistaMax >= degraus.length; maisDica.textContent = degraus[pistaMax]?.solucao ? L('Ver uma solução', 'See one solution') : L(`Quero uma dica (${pistaMax + 1} de ${et.dicas.length})`, `Give me a hint (${pistaMax + 1} of ${et.dicas.length})`); };
    rotuloDica();
    const dicas = h('div', { class: 'pistas' }, listaDicas, maisDica);

    if (et.tipo === 'escolha') {
      const grupo = escolha(et.opcoes, (o, k, b) => {
        if (b.getAttribute('aria-disabled') === 'true') return;
        if (o.ok) {
          b.classList.add('certa'); grupo.querySelectorAll('button').forEach(x => x.setAttribute('aria-disabled', 'true'));
          acertou([par(o.fb)]);
        } else { b.classList.add('errada'); b.setAttribute('aria-disabled', 'true'); errou(`escolha:${'ABCD'[k]}`); limpar(ret).append(retorno('nao', t('nao'), par(o.fb))); }
      });
      grupo.querySelectorAll('.opcao').forEach(b => b.lastChild.replaceChildren(rico(et.opcoes[b.dataset.op].texto)));
      limpar(area).append(h('div', { class: 'mina-escolha' }, h('div', {}, titulo, fala(et.quem || def.quem, par(et.pergunta)), palavras(et.pergunta)), h('div', {}, grupo, ret, dicas)));
      limpar(barra).append(seguir);
      titulo.focus({ preventScroll: true });
      return;
    }

    // ---------- exercício com SQL ----------
    const entrada = et.modo === 'entrada';
    const campo = entrada
      ? h('input', { id: `mina-${i}`, class: 'editor editor-linha', type: 'text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': `nota-${i}` })
      : h('textarea', { id: `mina-${i}`, class: 'editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', rows: '1', 'aria-describedby': `nota-${i}` });
    campo.value = E.rascunho(chave) ?? inicialDe(et, i);
    const moldura = entrada ? campo : montarEditor(campo);
    campo.addEventListener('input', () => E.guardarRascunho(chave, campo.value));
    // no celular, quem chega ao editor pelo teclado vê o editor inteiro, e não só a linha do cursor atrás da barra
    campo.addEventListener('focus', () => { if (!largo.matches) moldura.scrollIntoView({ block: 'nearest' }); });
    const executar = h('button', { class: 'btn primario grande', type: 'button', onclick: () => rodar() }, icone('seguir'), h('span', {}, t('executar')));
    const voltarTexto = h('button', { class: 'btn alt mini', type: 'button', onclick: () => { campo.value = inicialDe(et, i); campo.dispatchEvent(new Event('input')); campo.focus(); } }, '↺ ', L('Voltar ao texto inicial', 'Back to the initial text'));
    const valores = p => Object.entries(p).map(([k, v]) => h('li', {}, h('code', {}, `${k} = ${typeof v === 'string' ? `'${v}'` : v}`)));
    const parametros = et.params ? h('div', { class: 'mina-params' }, h('span', {}, L('Parâmetros nesta tela:', 'Parameters on this screen:')), h('ul', {}, valores(et.params)))
      : et.sessoes ? h('div', { class: 'mina-params' }, ...['A', 'B'].map((q, k) => h('div', {}, h('span', {}, L(`Sessão ${q}:`, `Session ${q}:`)), h('ul', {}, valores(et.sessoes[k].params))))) : null;
    const nota = et.modo === 'sessoes' ? L('As duas sessões rodam este mesmo texto, em todas as ordens possíveis.', 'Both sessions run this same text, in every possible order.')
      : entrada ? L('O que você digitar é colado no lugar marcado da consulta.', 'Whatever you type is pasted into the marked place in the query.')
        : L('Cada execução começa com o banco novo: escreva tudo o que precisa rodar.', 'Every run starts with a fresh database: write everything that needs to run.');
    const pedido = h('div', { class: 'mina-pedido' }, titulo, fala(et.quem || def.quem, par(et.pedido)),
      entrada ? h('pre', { class: 'codigo' }, h('code', {}, et.modelo.split('{entrada}')[0], h('mark', {}, L('texto digitado', 'typed text')), et.modelo.split('{entrada}')[1])) : null, parametros, palavras(et.pedido));
    const editor = h('div', { class: 'editor-bloco' }, h('label', { for: campo.id, class: 'editor-rotulo' }, entrada ? L('Texto digitado na portaria', 'Text typed at the gatehouse') : et.modo ? L('Seu roteiro', 'Your script') : t('consulta')), moldura,
      h('p', { id: `nota-${i}`, class: 'small' }, nota, ' ', entrada ? L('Enter executa.', 'Enter runs.') : L('Ctrl + Enter executa.', 'Ctrl + Enter runs.')),
      entrada ? null : h('div', { class: 'acoes esq' }, voltarTexto));
    const resultado = h('div', { class: 'mina-res' }, h('h2', {}, t('evidencias')), h('div', { class: 'res-corpo' }, h('p', { class: 'res-vazio' }, L('O que o banco responder aparece aqui.', 'Whatever the database answers appears here.'))));
    const tabelas = h('section', { class: 'mina-tabelas', 'aria-label': L('Tabelas do exercício', 'Exercise tables') }, h('p', { class: 'tab-desc' }, t('carregandoBanco')));
    const esq = h('div', { class: 'mina-esq' }), dir = h('div', { class: 'mina-dir', tabindex: '0', role: 'region', 'aria-label': L('Resultado e tabelas', 'Result and tables') });
    ajeitar = () => {
      const foco = document.activeElement;
      if (largo.matches) { esq.replaceChildren(pedido, editor, dicas); dir.replaceChildren(ret, resultado, tabelas); dir.hidden = false; }
      else { dir.hidden = true; dir.replaceChildren(); esq.replaceChildren(pedido, tabelas, editor, ret, resultado, dicas); }
      if (foco && area.contains(foco)) foco.focus({ preventScroll: true });
    };
    ajeitar();
    limpar(area).append(h('div', { class: 'mina-bancada' }, esq, dir));
    limpar(barra).append(executar, seguir);
    const esquema = et.esquema ?? def.esquema;
    vitrine.abrir(esquema).then(() => tabelas.isConnected && desenharTabelas(tabelas, vitrine, def, { aberto: largo.matches })).catch(() => { if (!encerrada) limpar(tabelas).append(falhouAbrir()); });

    let rodando = false;
    async function rodar() {
      if (rodando) return;
      rodando = true; executar.disabled = true; executar.lastChild.textContent = t('executando');
      try {
        const r = await corrigir(et, def.esquema, campo.value, { banco, ref });
        if (encerrada || !resultado.isConnected) return;
        const corpo = resultado.querySelector('.res-corpo');
        if (r.motivo === 'vazio') { limpar(ret).append(retorno('info', t('aviso'), par(r.textos[0]))); campo.focus(); return; }
        desenharResultado(corpo, r, et);
        dir.scrollTop = 0;
        // o banco como o roteiro o deixou
        if (et.modo === 'roteiro' && !r.erro) await desenharTabelas(tabelas, banco, def, { depois: true, aberto: largo.matches });
        if (r.ok) {
          const extra = r.conferidos > 1 ? L(`Conferida também com outros dados (${r.conferidos} rodadas ao todo).`, `Checked with other data too (${r.conferidos} rounds in all).`) : r.ordens ? L(`A regra valeu nas ${r.ordens} ordens possíveis.`, `The rule held in all ${r.ordens} possible orders.`) : null;
          acertou([extra ? h('p', { class: 'small-escuro' }, extra) : '', demo ? '' : par(et.porque)]);
          executar.classList.add('secundario');
        } else {
          const onde = r.onde ? L(` (comando ${r.onde.n} de ${r.onde.total})`, ` (command ${r.onde.n} of ${r.onde.total})`) : '';
          errou(r.erro ? `sqlite:${String(r.erro).split(':')[0].slice(0, 60)}` : r.motivo);
          limpar(ret).append(retorno(r.tipo === 'quase' ? 'quase' : 'nao', r.erro ? L('O banco recusou o comando', 'The database refused the command') + onde : r.tipo === 'quase' ? t('quase') : t('nao'),
            r.caso ? h('p', {}, L('Com os dados da tela está certo. ', 'With the data on screen it\'s right. '), L('Mas a sua resposta também roda com outros dados: ', 'But your answer also runs with other data: '), h('strong', {}, rico(r.caso)), '.') : '', ...r.textos.map(x => par(x))));
        }
        if (!largo.matches) ret.scrollIntoView({ block: 'center', behavior: document.documentElement.classList.contains('sem-movimento') ? 'auto' : 'smooth' });
      } catch (e) { if (!encerrada) { limpar(ret).append(falhouAbrir()); console.error(e); } }
      finally { rodando = false; executar.disabled = false; executar.lastChild.textContent = t('executar'); }
    }
    campo.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || entrada)) { e.preventDefault(); rodar(); } });
    titulo.focus({ preventScroll: true });
  }

  // ---------- fim ----------
  function terminar() {
    E.concluirAvancada(id);
    const r = E.avancada(id), sozinho = Object.values(r.etapas).filter(x => !x.demo).length;
    ev('licao_fim', { licao: id, acertou: sozinho === total, detalhe: `${sozinho}/${total}` });
    trocarTela(null, true);
    const todas = AVANCADAS.every(feitaMina), prox = AVANCADAS.find(x => !feitaMina(x) && abertaMina(C, x));
    const mole = prepararPersonagem(toupeiraSVG('festa-mole'));
    const roteiro = def.projeto ? E.rascunho(`${id}.${total - 1}`) : null;
    const copiar = roteiro ? h('button', { class: 'btn alt', type: 'button', onclick: async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(roteiro); b.textContent = L('Roteiro copiado', 'Script copied'); } catch { b.textContent = L('Não deu para copiar', 'Couldn\'t copy'); } } }, L('Copiar o meu roteiro', 'Copy my script')) : null;
    const h2 = h('h2', { tabindex: '-1' }, todas ? L('A mina inteira está iluminada', 'The whole mine is lit') : def.projeto ? L('A obra está de pé', 'The work is standing') : L('Galeria iluminada', 'Gallery lit'));
    limpar(area).append(h('div', { class: 'resultado mina-fim' },
      h('div', { class: 'festa' }, h('div', { class: 'festa-cena', 'aria-hidden': 'true' }, mole, h('span', { class: 'confete' }, ...Array.from({ length: 14 }, () => h('i')))),
        h('div', {}, h('p', { class: 'sobre' }, rotuloGaleria(a)), h2, h('p', {}, tx(a.resumo)),
          h('p', { class: 'nivel' }, L(`${sozinho} de ${total} exercícios resolvidos sem abrir a solução.`, `${sozinho} of ${total} exercises solved without opening the solution.`)))),
      todas ? h('div', { class: 'conq-nova-item' }, seloSVG(SELO_MINA, true), h('div', {}, h('p', { class: 'kicker' }, L('Selo do nível avançado', 'Advanced level badge')), h('b', {}, L('Nível avançado', 'Advanced level')), h('p', {}, L(`As ${AVANCADAS.length} missões da Mina Funda.`, `All ${AVANCADAS.length} missions of the Deep Mine.`)))) : null,
      h('p', { class: 'small' }, L('O nível avançado tem contagem própria: não muda o XP nem o certificado do curso.', 'The advanced level has its own count: it doesn\'t change the course\'s XP or certificate.')),
      copiar ? h('div', { class: 'acoes' }, copiar) : null));
    limpar(barra).append(...[
      prox ? h('a', { class: 'btn primario grande', href: `#/mina/${prox.id}` }, prox.projeto ? L('Descer ao salão do projeto', 'Go down to the project hall') : L('Próxima galeria', 'Next gallery'), ' ›') : null,
      h('a', { class: prox ? 'btn alt' : 'btn primario grande', href: '#/mina' }, L('Voltar ao poço', 'Back to the shaft'))].filter(Boolean));
    h2.focus({ preventScroll: true });
    anunciar(h2.textContent); som(todas || def.projeto ? 'fim' : 'conquista');
    setTimeout(() => reagir(mole, 'comemora'), 100);
  }

  reg.passo > 0 && !reg.concluida ? mostrar(Math.min(reg.passo, total) - 1) : aula();
  return sair;
}
