// Mole.sql: a lição "Antes de começar" e o fluxo de uma missão
// (contexto → etapas → transferência → resultado), com o painel das câmaras ao lado.
import { t, tx, L } from './i18n.js';
import { h, icone, anunciar, limpar, fala, tabela, contaLinhas, retorno, escolha, codigo } from './ui.js';
import * as E from './estado.js';
import { Banco } from './banco.js';
import { ev } from './metricas.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';
import { compararResultados, padraoEncontrado, traduzirErro, nivel, xp, vazio } from './logica.js';
import { gestoDeEspera } from './espera.js';
import { reagir, toupeiraSVG, prepararPersonagem } from './mascote.js';
import { som } from './som.js';
import { vozDoBicho } from './voz.js';
import { cabecaFoco } from './foco.js';
import { mundoDe, mundoFeito, rotuloCamara } from './jornada.js';

// Reação do personagem que está falando na etapa (o retrato do balão) + som
// Quem fala na tela dá um oi para quem fica parado.
const oiDeQuemEspera = onde => { const el = onde.querySelector('.fala'); if (el) gestoDeEspera(el, undefined, () => reagir(el, 'fala')); };
const reage = (area, estado, s) => { reagir(area.querySelector('.fala .personagem'), estado); if (s) som(s); };

export const esquemaCompleto = (def, ate) => [def.esquema, ate && def.transferencia?.esquema].filter(Boolean).join('\n');

// ---------- painel das câmaras ----------
export async function desenharCamaras(el, banco, def) {
  const tabelas = await banco.inspecionar();
  limpar(el).append(
    h('h2', { class: 'painel-titulo' }, t('camaras')),
    h('p', { class: 'painel-ajuda' }, t('camarasTx')),
    ...tabelas.map(tb => {
      const n = tb.resultado.values.length;
      return h('details', { class: 'camara-tab', open: matchMedia('(min-width: 961px)').matches },
        h('summary', {}, h('span', { class: 'tab-nome' }, tb.nome), h('span', { class: 'tab-n' }, n === 1 ? t('registro1') : t('registros', { n }))),
        def.tabelas?.[tb.nome] ? h('p', { class: 'tab-desc' }, tx(def.tabelas[tb.nome])) : null,
        h('ul', { class: 'colunas', 'aria-label': L(`Colunas de ${tb.nome}`, `Columns of ${tb.nome}`) },
          tb.colunas.map(c => h('li', {}, h('code', {}, c.nome), h('span', { class: 'tipo' }, c.tipo || '—'),
            c.pk ? h('span', { class: 'chave pk', title: L('chave primária', 'primary key') }, 'PK') : null,
            c.fk ? h('span', { class: 'chave fk', title: L('chave estrangeira', 'foreign key') }, `FK → ${c.fk}`) : null,
            c.notnull && !c.pk ? h('span', { class: 'chave nn' }, 'NOT NULL') : null))),
        tabela(tb.resultado, { legenda: L(`Dados de ${tb.nome}`, `Data in ${tb.nome}`) }));
    }));
}

// ---------- pistas em degraus ----------
export function blocoPistas(pistas, { aoAbrir, aoUsarExemplo }) {
  let abertas = 0;
  const lista = h('ol', { class: 'pistas-lista' });
  const botao = h('button', { class: 'btn alt mini', type: 'button' });
  const atualizar = () => {
    botao.textContent = t('pista', { a: Math.min(abertas + 1, pistas.length), b: pistas.length });
    botao.hidden = abertas >= pistas.length;
  };
  botao.addEventListener('click', () => {
    const i = abertas++;
    const ultimo = i === pistas.length - 1;
    const texto = tx(pistas[i]);
    const item = h('li', { class: ultimo ? 'pista exemplo' : 'pista' }, h('p', { class: 'pista-rotulo' }, ultimo ? t('exemploComentado') : t('pistaN', { n: i + 1 })));
    if (ultimo && aoUsarExemplo && /\b(SELECT|INSERT|CREATE|UPDATE|DELETE|WITH)\b/i.test(texto)) {
      item.append(codigo(texto), h('button', { class: 'btn alt mini', type: 'button', onclick: () => aoUsarExemplo(texto.split('--')[0].trim()) }, t('usarExemplo')));
    } else item.append(h('p', {}, texto));
    lista.append(item);
    aoAbrir(abertas, ultimo);
    som('pista');
    atualizar();
    anunciar(texto);
    (botao.hidden ? item : botao).focus?.();
  });
  atualizar();
  return h('div', { class: 'pistas' }, lista, botao);
}

// ---------- lição ----------
export function mostrarLicao(C, id, raiz, { aoComecar, aoVoltar }) {
  const def = C.missoes[id];
  const L0 = def.licao;
  const saida = h('div', { class: 'exemplo-saida', 'aria-live': 'polite' });
  let banco = null;
  const rodar = async b => {
    b.disabled = true;
    try {
      banco = banco || new Banco();
      await banco.abrir(def.esquema);
      const r = await banco.executar(L0.exemplo.sql);
      limpar(saida).append(r.ok ? tabela(r.resultado, { legenda: t('evidencias') }) : retorno('nao', t('nao'), tx(traduzirErro(r.erro))));
      if (r.ok) { anunciar(contaLinhas(r.resultado?.values.length || 0)); som('clique'); }
    } catch { limpar(saida).append(retorno('nao', t('nao'), t('erroBanco'))); }
    b.disabled = false;
  };
  const confRet = h('div', { 'aria-live': 'polite' });
  const sair = fn => () => { banco?.encerrar(); E.marcarLicao(id); fn(); };
  const m = mundoDe(C, id);
  limpar(raiz).append(h('article', { class: 'foco licao' },
    cabecaFoco(0.05, { aoSair: () => banco?.encerrar() }),
    h('div', { class: 'foco-palco envelope-estreito' },
    h('header', { class: 'licao-cab' },
      h('p', { class: 'sobre' }, m ? `${rotuloCamara(m)} · ${tx(m.nome)} · ` : '', t('licaoTitulo')),
      h('h1', { tabindex: '-1' }, tx(def.titulo))),
    h('section', { class: 'cartao' }, h('h2', {}, t('licaoIdeia')), fala(def.quem, h('p', {}, tx(L0.ideia)))),
    h('section', { class: 'cartao' }, h('h2', {}, t('exemploResolvido')), codigo(L0.exemplo.sql),
      h('button', { class: 'btn alt', type: 'button', onclick: e => rodar(e.currentTarget) }, icone('seguir'), t('executarExemplo')), saida,
      h('p', {}, tx(L0.exemplo.explicacao))),
    h('section', { class: 'cartao' }, h('h2', {}, t('confira')), h('p', {}, tx(L0.confira.pergunta)),
      escolha(L0.confira.opcoes, (o, i, b) => {
        b.classList.add(o.ok ? 'certa' : 'errada');
        limpar(confRet).append(retorno(o.ok ? 'ok' : 'nao', o.ok ? t('ok') : t('nao'), tx(o.fb)));
        reage(raiz, o.ok ? 'feliz' : 'pensa', o.ok ? 'ok' : 'erro');
      }), confRet)),
    h('div', { class: 'barra-acao' },
      h('button', { class: 'btn primario grande', type: 'button', onclick: () => { som('cavar'); sair(aoComecar)(); } }, t('comecarMissao')),
      h('button', { class: 'btn alt', type: 'button', onclick: sair(aoComecar) }, t('pularLicao')))));
  raiz.querySelector('h1').focus();
  oiDeQuemEspera(raiz);
  return () => banco?.encerrar();
}

// ---------- missão ----------
// Frase da comemoração ao fechar uma câmara (ou ao entregar o projeto final).
const celebra = m => m.projeto ? L('Projeto final entregue!', 'Final project delivered!') : L(`Câmara ${String(m.numero).padStart(2, '0')} escavada!`, `Chamber ${String(m.numero).padStart(2, '0')} dug out!`);

export function abrirMissao(C, id, raiz, { aoTerminar, aoProxima }) {
  const def = C.missoes[id];
  const etapas = [...def.etapas, { ...def.transferencia, transferencia: true }];
  const total = def.etapas.length;
  const banco = new Banco(), ref = new Banco();
  const reg = E.missao(id);
  let passo = reg.passo > 0 && reg.passo < etapas.length ? reg.passo : 0;
  const retomou = passo > 0;
  const conquistasAntes = idsGanhas(C, E.estado());
  const exercicio = i => `${id}.${i < total ? i + 1 : 'T'}`;
  ev('licao_inicio', { licao: id, detalhe: retomou ? 'retomou' : '' });

  const painel = h('aside', { class: 'painel-camaras', 'aria-label': t('camaras') }, h('p', {}, t('carregandoBanco')));
  const progresso = h('ol', { class: 'passos', 'aria-label': L('Etapas da missão', 'Mission steps') });
  const area = h('section', { class: 'bancada', 'aria-live': 'off' });
  const barra = h('div', { class: 'barra-acao' });
  const mundo = mundoDe(C, id);
  limpar(raiz).append(h('div', { class: 'foco missao' },
    cabecaFoco(progresso, { aoSair: () => encerrar() }),
    h('header', { class: 'missao-topo' },
      h('p', { class: 'sobre' }, mundo ? `${rotuloCamara(mundo)} · ${tx(mundo.nome)}` : ''),
      h('h1', { tabindex: '-1' }, tx(def.titulo))),
    h('div', { class: 'missao-grade' }, area, painel),
    barra));

  const atualizarPassos = () => {
    limpar(progresso).append(...etapas.map((e, i) => h('li', {
      class: i < passo ? 'feito' : i === passo ? 'atual' : '', 'aria-current': i === passo ? 'step' : null,
    }, h('span', { class: 'visualmente-oculto' }, e.transferencia ? t('transferencia') : t('etapa', { a: i + 1, b: total })),
      h('span', { 'aria-hidden': 'true' }, e.transferencia ? 'T' : String(i + 1)))));
  };
  const recarregarPainel = () => desenharCamaras(painel, banco, def).catch(() => {});

  async function iniciar() {
    try {
      await banco.abrir(esquemaCompleto(def, passo >= total));
    } catch {
      limpar(area).append(retorno('nao', t('nao'), t('erroBanco')));
      return;
    }
    await recarregarPainel();
    mostrar(passo);
    if (retomou) anunciar(t('retomando'));
  }

  async function mostrar(i) {
    const et = etapas[i];
    // A transferência com esquema próprio reabre o banco. Isso acontece antes de trocar a etapa:
    // enquanto o banco reabre, a etapa anterior sai da tela, e nada dela pode ser executado no banco novo.
    if (et.transferencia && et.esquema && !banco.esquema.includes(et.esquema)) {
      limpar(barra);
      limpar(area).append(h('p', { class: 'small', role: 'status' }, t('carregandoBanco')));
      await banco.abrir(esquemaCompleto(def, true));
      await recarregarPainel();
    }
    passo = i;
    E.salvarPasso(id, i);
    atualizarPassos();
    let pistaMax = 0, demo = false;
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'btn primario grande', type: 'button', hidden: true, onclick: () => { som('cavar'); i + 1 < etapas.length ? mostrar(i + 1) : terminar(); } }, t('seguir'), ' ›');
    const falhou = detalhe => { ev('resposta', { licao: id, exercicio: exercicio(i), acertou: false, detalhe }); setTimeout(() => reage(area, 'pensa', 'erro'), 30); };
    const resolver = (extra = []) => {
      E.registrarEtapa(id, i, { pista: pistaMax, demo, transf: !!et.transferencia });
      ev('resposta', { licao: id, exercicio: exercicio(i), acertou: true, detalhe: demo ? 'exemplo' : `pistas:${pistaMax}` });
      limpar(ret).append(retorno('ok', t('ok'), ...extra, et.concluir ? tx(et.concluir) : ''));
      seguir.hidden = false;
      seguir.focus();
      reage(area, 'feliz', 'ok');
    };
    const pistas = blocoPistas(et.pistas || [], {
      aoAbrir: (n, ultimo) => { pistaMax = n; if (ultimo) demo = true; reage(area, 'fala'); },
      aoUsarExemplo: et.tipo === 'consulta' ? sql => { const ed = area.querySelector('textarea'); if (ed) { ed.value = sql; ed.focus(); } } : null,
    });

    const cabeca = [];
    if (i === 0) cabeca.push(h('p', { class: 'abertura' }, tx(def.abertura)));
    if (et.transferencia) cabeca.push(h('div', { class: 'transf-aviso' }, h('h2', {}, t('transfTitulo')), h('p', {}, t('transfTx'))));
    const rotulo = h('p', { class: 'etapa-rotulo' }, et.transferencia ? t('transferencia') : t('etapa', { a: i + 1, b: total }));

    if (et.tipo === 'escolha') {
      const grupo = escolha(et.opcoes, (o, k, b) => {
        if (b.classList.contains('errada') || !seguir.hidden) return;
        if (o.ok) {
          b.classList.add('certa');
          grupo.querySelectorAll('button').forEach(x => { x.setAttribute('aria-disabled', 'true'); });
          resolver([tx(o.fb)]);
        } else {
          b.classList.add('errada'); b.setAttribute('aria-disabled', 'true');
          E.registrarErro(id, JSON.stringify(o.fb));
          falhou(`escolha:${'ABCD'[k]}`);
          limpar(ret).append(retorno('nao', t('nao'), tx(o.fb)));
        }
      });
      limpar(area).append(...cabeca, rotulo, fala(et.quem || def.quem, h('p', {}, tx(et.pergunta))), grupo, ret, pistas);
      limpar(barra).append(seguir);
      oiDeQuemEspera(area);
      area.querySelector('.opcao')?.focus();
      return;
    }

    // consulta
    let previsto = reg.previsoes?.[i];
    const blocoPrev = et.previsao ? (() => {
      const inp = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', id: `prev-${i}`, value: previsto ?? '' });
      const msg = h('p', { class: 'small', 'aria-live': 'polite' }, previsto != null ? t('previsaoFeita', { n: previsto }) : '');
      const b = h('button', { class: 'btn alt mini', type: 'button', onclick: () => {
        if (inp.value === '') { inp.focus(); return; }
        previsto = Number(inp.value);
        E.registrarPrevisao(id, i, previsto);
        msg.textContent = t('previsaoFeita', { n: previsto });
        area.querySelector('textarea')?.focus();
      } }, t('registrarPrevisao'));
      return h('div', { class: 'previsao' }, h('label', { for: `prev-${i}` }, tx(et.previsao.pergunta)), h('div', { class: 'linha' }, inp, b), msg);
    })() : null;

    const editor = h('textarea', { id: `sql-${i}`, class: 'editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', rows: '5',
      placeholder: 'SELECT …', 'aria-describedby': `atalho-${i}` });
    const evid = h('div', { class: 'evidencias', 'aria-live': 'polite' });
    const executar = h('button', { class: 'btn primario grande', type: 'button' }, icone('seguir'), t('executar'));
    const restaurar = h('button', { class: 'btn alt mini', type: 'button', onclick: async () => {
      await banco.restaurar(); await recarregarPainel(); limpar(ret).append(retorno('info', t('aviso'), t('restaurado'))); anunciar(t('restaurado'));
    } }, '↺ ', t('restaurar'));

    async function rodar() {
      const sql = editor.value;
      if (vazio(sql)) { limpar(ret).append(retorno('info', t('aviso'), t('vazioSql'))); editor.focus(); return; }
      if (et.previsao && previsto == null) { limpar(ret).append(retorno('info', t('previsao'), t('previsaoPede'))); blocoPrev.querySelector('input').focus(); return; }
      executar.disabled = true; executar.lastChild.textContent = t('executando');
      try { await avaliar(sql); } catch { limpar(ret).append(retorno('nao', t('nao'), t('erroBanco'))); } finally { executar.disabled = false; executar.lastChild.textContent = t('executar'); }
    }

    async function esperado(sqlVerif, gabarito = et.gabarito) {
      await ref.abrir(esquemaCompleto(def, et.transferencia));
      const g = await ref.executar(gabarito);
      if (!sqlVerif) return g.resultado;
      return (await ref.executar(sqlVerif)).resultado;
    }

    async function avaliar(sql) {
      const r = await (et.modo === 'efeito' ? banco.executarEtapa(sql) : banco.executar(sql));
      const padrao = padraoEncontrado(sql, et.padroes);
      await recarregarPainel();
      if (et.modo === 'erro') {
        if (!r.ok && r.erro.includes(et.erroEsperado)) {
          limpar(evid).append(retorno('info', L('O banco respondeu', 'The database replied'), tx(traduzirErro(r.erro))));
          return resolver();
        }
        const fb = !r.ok ? tx(traduzirErro(r.erro)) : tx(et.semErro) || t('erroEsperado');
        E.registrarErro(id, JSON.stringify(!r.ok ? traduzirErro(r.erro) : et.semErro || {}));
        falhou(!r.ok ? `sqlite:${r.erro.split(':')[0]}` : 'sem_erro');
        limpar(evid);
        return limpar(ret).append(retorno('nao', t('nao'), fb));
      }
      if (!r.ok) {
        const tr = traduzirErro(r.erro);
        E.registrarErro(id, JSON.stringify(tr));
        falhou(`sqlite:${r.erro.split(':')[0]}`);
        limpar(evid).append(h('p', { class: 'erro-bruto' }, h('code', {}, r.erro)));
        return limpar(ret).append(retorno('nao', L('O banco recusou o comando', 'The database refused the command'), tx(tr), padrao ? tx(padrao.fb) : ''));
      }
      let cmp, mostrar = r.resultado;
      if (et.modo === 'efeito') {
        const quer = await esperado(et.verificar);
        const tem = (await banco.executar(et.verificar)).resultado;
        mostrar = null;
        limpar(evid).append(h('p', {}, t('comando')));
        if (!tem || !tem.values.length) { falhou('efeito_vazio'); limpar(ret).append(retorno('nao', t('nao'), tx(et.vazio))); return; }
        cmp = compararResultados(tem, quer, { ordem: true });
        // algumas etapas têm mais de um final certo
        for (const outra of et.alternativas || []) {
          if (cmp.ok) break;
          const c = compararResultados(tem, await esperado(et.verificar, outra), { ordem: true });
          if (c.ok) cmp = c;
        }
        // os dados certos ainda não bastam: a transação precisa estar fechada e, quando o pedido manda, conter tudo
        if (cmp.ok) {
          const tr = banco.transacoes;
          const falta = await banco.transacaoAberta() ? 'transacao_aberta' : et.transacao && (tr.soltas || tr.blocos !== 1) ? 'transacao_falta' : null;
          if (falta) {
            falhou(falta);
            limpar(ret).append(retorno('quase', t('quase'), t(falta === 'transacao_aberta' ? 'mTransacaoAberta' : 'mTransacaoFalta')));
            return;
          }
        }
        if (!cmp.ok) { limpar(evid).append(h('p', {}, t('comando')), tabela(tem, { legenda: L('Como ficou', 'How it turned out') })); }
      } else {
        const quer = await esperado();
        limpar(evid).append(mostrar?.columns ? h('p', { class: 'contagem' }, contaLinhas(mostrar.values.length)) : '', tabela(mostrar, { legenda: t('evidencias') }));
        cmp = compararResultados(mostrar, quer, { ordem: !!et.ordem });
      }
      if (cmp.ok) {
        const extra = [];
        if (et.previsao && mostrar) {
          const n = mostrar.values.length;
          extra.push(previsto === n ? t('mPrevisaoCerta', { p: previsto }) : t('mPrevisaoErrada', { p: previsto, n }));
        }
        return resolver(extra);
      }
      const msg = {
        colunas: () => t('mColunas', cmp),
        linhas: () => t(cmp.tem > cmp.quer ? 'mLinhasMais' : 'mLinhasMenos', cmp),
        valores: () => t('mValores'), ordem: () => t('mOrdem'), sem_resultado: () => t('mSemResultado', cmp),
      }[cmp.motivo]();
      E.registrarErro(id, JSON.stringify({ pt: msg, en: msg, motivo: cmp.motivo }));
      falhou(padrao ? `padrao:${cmp.motivo}` : cmp.motivo);
      limpar(ret).append(retorno(cmp.motivo === 'ordem' ? 'quase' : 'nao', cmp.motivo === 'ordem' ? t('quase') : t('nao'), padrao ? tx(padrao.fb) : msg, padrao ? msg : '', banco.sujo ? t('mSujo') : ''));
    }

    executar.addEventListener('click', rodar);
    editor.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); } });
    limpar(area).append(...cabeca, rotulo, fala(et.quem || def.quem, h('p', {}, tx(et.pedido))), ...(blocoPrev ? [blocoPrev] : []),
      h('div', { class: 'editor-bloco' },
        h('label', { for: `sql-${i}`, class: 'editor-rotulo' }, t('consulta')), editor,
        h('p', { id: `atalho-${i}`, class: 'small' }, L('Ctrl + Enter executa.', 'Ctrl + Enter runs.')),
        h('div', { class: 'acoes esq' }, restaurar)),
      ret, h('section', { class: 'evid-bloco', 'aria-label': t('evidencias') }, h('h2', { class: 'evid-titulo' }, t('evidencias')), evid), pistas);
    oiDeQuemEspera(area);
    limpar(barra).append(executar, seguir);
    // depois de resolver, o botão principal passa a ser "Seguir"
    new MutationObserver(() => { executar.classList.toggle('secundario', !seguir.hidden); }).observe(seguir, { attributes: true, attributeFilter: ['hidden'] });
    (blocoPrev && previsto == null ? blocoPrev.querySelector('input') : editor).focus();
  }

  function terminar() {
    E.concluirMissao(id);
    const r = E.missao(id);
    const nv = nivel(r, total);
    ev('licao_fim', { licao: id, acertou: nv >= 2, detalhe: `nivel${nv || 1}` });
    const prevs = etapas.map((e, i) => e.previsao ? [r.previsoes?.[i], e.previsao.resposta] : null).filter(Boolean);
    const acertos = prevs.filter(([p, q]) => p === q).length;
    let erro = null;
    try { erro = r.erros?.length ? JSON.parse(r.erros[0]) : null; } catch { erro = null; }
    atualizarPassos();
    const fimDeMundo = mundo && mundoFeito(C, mundo) && mundo.missoes[mundo.missoes.length - 1] === id;
    const moleFesta = prepararPersonagem(toupeiraSVG('festa-mole'));
    limpar(area).append(h('div', { class: `resultado ${fimDeMundo ? 'fim-de-mundo' : ''}` },
      fimDeMundo
        ? h('div', { class: 'festa' }, h('div', { class: 'festa-cena', 'aria-hidden': 'true' }, moleFesta, h('span', { class: 'confete' }, ...Array.from({ length: 14 }, () => h('i')))),
            h('div', {}, h('p', { class: 'sobre' }, celebra(mundo)),
              mundo.aprendeu ? h('p', { class: 'festa-aprendeu' }, h('b', {}, L('Você aprendeu: ', 'You learned: ')), tx(mundo.aprendeu)) : null))
        : h('div', { class: 'festa festa-pequena', 'aria-hidden': 'true' }, moleFesta),
      h('h2', { tabindex: '-1' }, t('resultadoTitulo')),
      h('p', { class: 'nivel' }, t('nivelTitulo', { n: t(`nivel${nv || 1}`) }), ' · ', t('xp', { n: xp(r) })),
      h('p', {}, t(`nivelExp${nv || 1}`)),
      prevs.length ? h('p', {}, t('previsoesAcertos', { a: acertos, b: prevs.length })) : null,
      erro && (erro.pt || erro.en) ? h('div', { class: 'cartao' }, h('h3', {}, t('erroQueEnsinou')), h('p', {}, tx(erro))) : null,
      avisoNovas(novasDesde(C, E.estado(), conquistasAntes)),
      h('p', { class: 'small' }, L('As perguntas desta missão voltam na revisão do dia a partir de amanhã.', 'This mission\'s questions come back in the daily review from tomorrow.'))));
    limpar(barra).append(
      aoProxima ? h('button', { class: 'btn primario grande', type: 'button', onclick: () => { som('cavar'); encerrar(); aoProxima(); } }, t('proximaMissao'), ' ›') : null,
      h('button', { class: 'btn alt', type: 'button', onclick: () => { encerrar(); aoTerminar(); } }, t('voltarMapa')),
      h('button', { class: 'btn alt', type: 'button', onclick: async () => { passo = 0; await banco.abrir(esquemaCompleto(def, false)); await recarregarPainel(); mostrar(0); } }, t('jogarDeNovo')));
    area.querySelector('h2').focus();
    anunciar(fimDeMundo ? `${celebra(mundo)} ${t('resultadoTitulo')}` : t('resultadoTitulo'));
    som(fimDeMundo ? 'fim' : 'conquista');
    setTimeout(() => reagir(moleFesta, 'comemora'), 100);
    setTimeout(() => { if (moleFesta.isConnected) vozDoBicho(); }, 2000); // depois da música, o bicho comemora
  }

  function encerrar() { banco.encerrar(); ref.encerrar(); }
  raiz.querySelector('h1').focus();
  iniciar();
  return encerrar;
}
