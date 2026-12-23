// Mole.sql: revisão espaçada e meta semanal.
// As perguntas saem das missões já concluídas: a pergunta "Confira" da lição, as escolhas das etapas
// e os pedidos de consulta (rodados de novo num banco limpo, corrigidos pelo resultado).
// Caixas de Leitner: acertar empurra a pergunta para mais longe (1, 3, 7, 16 e 35 dias); errar a traz de volta.
import { t, tx, L } from './i18n.js';
import { h, icone, anunciar, limpar, fala, tabela, contaLinhas, retorno, escolha } from './ui.js';
import * as E from './estado.js';
import { Banco } from './banco.js';
import { compararResultados, traduzirErro, vazio } from './logica.js';
import { esquemaCompleto, desenharCamaras, blocoPistas } from './motor.js';
import { ev } from './metricas.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';
import { cabecaFoco, atualizarBarra } from './foco.js';
import { reagir } from './mascote.js';
import { som } from './som.js';

export const INTERV = [1, 1, 3, 7, 16, 35];
const POR_SESSAO = 5;
const diaDe = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);

// Embaralha de forma estável pela chave (a mesma sessão não muda de ordem ao redesenhar)
function semente(str) { let x = 0; for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32); }
const embaralhar = (lista, chave) => { const r = semente(chave); return lista.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]); };

export function itensDisponiveis(C) {
  const st = E.estado();
  const itens = [];
  for (const mid of C.ordem) {
    const def = C.missoes[mid], reg = st.missoes[mid];
    if (!def || !reg?.concluida) continue;
    const desde = reg.concluidaEm ? diaDe(reg.concluidaEm) : E.hoje() - 1;
    const base = { mid, def, desde };
    if (def.licao?.confira) itens.push({ ...base, id: `conf:${mid}`, tipo: 'escolha', quem: def.quem, pergunta: def.licao.confira.pergunta, opcoes: def.licao.confira.opcoes });
    [...def.etapas, { ...def.transferencia, transferencia: true }].forEach((et, i) => {
      if (et.tipo === 'escolha') itens.push({ ...base, id: `esc:${mid}:${i}`, tipo: 'escolha', quem: et.quem || def.quem, pergunta: et.pergunta, opcoes: et.opcoes });
      // só consultas corrigidas pelo resultado (as de efeito e de erro dependem do passo a passo da missão)
      else if (et.tipo === 'consulta' && !et.modo) itens.push({ ...base, id: `sql:${mid}:${i}`, tipo: 'consulta', quem: et.quem || def.quem, et });
    });
  }
  return itens;
}

export function itensDevidos(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  return itensDisponiveis(C)
    .filter(i => { const r = rev[i.id]; return r ? d - r.t >= INTERV[r.b] : d - i.desde >= 1; })
    .sort((a, b) => ((rev[a.id]?.b ?? -1) - (rev[b.id]?.b ?? -1)) || ((rev[a.id]?.t ?? a.desde) - (rev[b.id]?.t ?? b.desde)));
}

// Daqui a quantos dias vence a próxima pergunta (null se ainda não há nada para revisar)
export function proximaRevisaoEm(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  const prazos = itensDisponiveis(C).map(i => { const r = rev[i.id]; return r ? r.t + INTERV[r.b] - d : i.desde + 1 - d; });
  return prazos.length ? Math.max(0, Math.min(...prazos)) : null;
}

// Uma sessão mistura escolhas e consultas, e começa pelas mais esquecidas
function montarSessao(C) {
  const dev = itensDevidos(C);
  if (dev.length) {
    const sql = dev.filter(i => i.tipo === 'consulta'), esc = dev.filter(i => i.tipo !== 'consulta');
    const fila = [];
    while (fila.length < POR_SESSAO && (sql.length || esc.length)) {
      if (esc.length) fila.push(esc.shift());
      if (fila.length < POR_SESSAO && sql.length) fila.push(sql.shift());
      if (fila.length < POR_SESSAO && esc.length && !sql.length) fila.push(esc.shift());
    }
    return { fila, treino: false };
  }
  return { fila: embaralhar(itensDisponiveis(C), String(Date.now())).slice(0, POR_SESSAO), treino: true };
}

// ---------- cartão do mapa: revisão do dia + meta semanal ----------
const textoMeta = (meta, feitos) => meta
  ? L(`Esta semana: ${Math.min(feitos, meta)} de ${meta} dias`, `This week: ${Math.min(feitos, meta)} of ${meta} days`) + (feitos >= meta ? L(' · meta batida!', ' · goal reached!') : '')
  : L('Sem meta. Se quiser, escolha quantos dias por semana pretende cavar; ninguém cobra.', 'No goal. If you like, pick how many days a week you plan to dig; nobody keeps score.');

export function cartaoRevisao(C) {
  const disp = itensDisponiveis(C);
  const dev = itensDevidos(C);
  const st = E.estado();
  const meta = st.meta?.porSemana || 0;
  const feitos = E.diasNaSemana();
  const pontos = h('span', { class: 'meta-pontos', 'aria-hidden': 'true' });
  const txt = h('span', { class: 'meta-txt' });
  const desenharMeta = m => {
    txt.textContent = textoMeta(m, feitos);
    limpar(pontos).append(...Array.from({ length: m }, (_, i) => h('i', { class: i < feitos ? 'on' : '' })));
  };
  const sel = h('select', { id: 'meta-semana' },
    [0, 1, 2, 3, 5].map(n => h('option', { value: n, selected: n === meta }, n ? L(`${n} ${n === 1 ? 'dia' : 'dias'} por semana`, `${n} ${n === 1 ? 'day' : 'days'} a week`) : L('Sem meta', 'No goal'))));
  sel.addEventListener('change', () => { const m = Number(sel.value); E.definirMeta(m); desenharMeta(m); anunciar(txt.textContent); });
  desenharMeta(meta);

  let corpo;
  if (dev.length) {
    const n = Math.min(dev.length, POR_SESSAO);
    corpo = [h('p', {}, h('b', {}, L(`${n} ${n === 1 ? 'pergunta' : 'perguntas'} para hoje.`, `${n} ${n === 1 ? 'question' : 'questions'} for today.`)), ' ',
      L('Lembrar depois de alguns dias é o que faz o SQL ficar.', 'Remembering after a few days is what makes SQL stick.')),
    h('a', { class: 'btn primario', href: '#/revisao' }, icone('seguir'), L('Começar a revisão', 'Start the review'))];
  } else if (disp.length) {
    const em = proximaRevisaoEm(C);
    corpo = [h('p', {}, em > 0 ? L(`Nada vence hoje. A próxima pergunta volta em ${em} ${em === 1 ? 'dia' : 'dias'}.`, `Nothing is due today. The next question comes back in ${em} ${em === 1 ? 'day' : 'days'}.`) : L('Nada vence hoje.', 'Nothing is due today.')),
      h('a', { class: 'btn alt mini', href: '#/revisao' }, L('Treinar mesmo assim', 'Practise anyway'))];
  } else {
    corpo = [h('p', {}, L('Conclua uma missão: as perguntas dela voltam aqui a partir de amanhã, em intervalos cada vez maiores.', 'Complete a mission: its questions come back here from tomorrow, at growing intervals.'))];
  }
  return h('section', { class: 'revisao-cartao', 'aria-labelledby': 'rev-t' },
    h('div', { class: 'rev-corpo' }, h('h2', { id: 'rev-t' }, L('Revisão do dia', 'Daily review')), ...corpo),
    h('div', { class: 'meta-semana' }, h('label', { for: 'meta-semana' }, L('Meta semanal (opcional)', 'Weekly goal (optional)')), sel, pontos, txt));
}

// ---------- tela de revisão: uma pergunta por vez ----------
export function telaRevisao(C, raiz) {
  const { fila, treino } = montarSessao(C);
  const total = fila.length;
  const antes = idsGanhas(C, E.estado());
  let i = 0, deprimeira = 0, banco = null, ref = null;
  const encerrarBancos = () => { banco?.encerrar(); ref?.encerrar(); banco = ref = null; };

  const palco = h('div', { class: 'rev-palco' });
  const cabFoco = cabecaFoco(0, { aoSair: () => encerrarBancos() });
  // retorno com reação do personagem e som
  const retornoSom = (tipo, ...resto) => {
    reagir(palco.querySelector('.fala .personagem'), tipo === 'ok' ? 'feliz' : 'pensa');
    som(tipo === 'ok' ? 'ok' : 'erro');
    return retorno(tipo, ...resto);
  };
  limpar(raiz).append(cabFoco, h('article', { class: 'foco revisao envelope-estreito' },
    h('p', { class: 'sobre' }, treino ? L('Treino livre', 'Free practice') : L('Revisão espaçada', 'Spaced review')),
    h('h1', { tabindex: '-1' }, treino ? L('Treinar o que já foi visto', 'Practise what you have seen') : L('Revisão do dia', 'Daily review')),
    h('p', { class: 'lead' }, treino
      ? L('Nada vence hoje, então este treino não mexe nos intervalos. Perguntas sorteadas das missões concluídas.', 'Nothing is due today, so this practice does not change the intervals. Random questions from completed missions.')
      : L('Perguntas de missões que você já concluiu. Acertar sem o exemplo empurra a pergunta para mais longe; errar a traz de volta logo.', 'Questions from missions you have completed. Getting it right without the example pushes the question further away; a miss brings it back soon.')),
    palco));
  if (!total) {
    palco.append(h('p', {}, L('Ainda não há o que revisar: conclua uma missão primeiro.', 'Nothing to review yet: complete a mission first.')), h('a', { class: 'btn primario', href: '#/mapa' }, t('voltarMapa')));
    return encerrarBancos;
  }

  const registrar = (it, ok) => { if (ok) deprimeira++; if (!treino) E.responderRevisao(it.id, ok); };

  function proximo() {
    encerrarBancos();
    i++;
    if (i < total) mostrar(); else fim();
  }

  function mostrar() {
    atualizarBarra(cabFoco, i / Math.max(total, 1));
    const it = fila[i];
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'btn primario', type: 'button', hidden: true, onclick: proximo }, i + 1 < total ? L('Próxima pergunta', 'Next question') : L('Ver como foi', 'See how it went'));
    const cab = h('p', { class: 'rev-prog' }, L(`Pergunta ${i + 1} de ${total}`, `Question ${i + 1} of ${total}`), ' · ', h('span', {}, tx(it.def.titulo)));
    let primeira = true;

    if (it.tipo === 'escolha') {
      const grupo = escolha(it.opcoes, (o, k, b) => {
        if (b.classList.contains('errada') || !seguir.hidden) return;
        if (o.ok) {
          b.classList.add('certa');
          grupo.querySelectorAll('button').forEach(x => x.setAttribute('aria-disabled', 'true'));
          registrar(it, primeira);
          limpar(ret).append(retornoSom('ok', t('ok'), tx(o.fb)));
          seguir.hidden = false; seguir.focus();
        } else {
          if (primeira) registrar(it, false);
          primeira = false;
          b.classList.add('errada'); b.setAttribute('aria-disabled', 'true');
          limpar(ret).append(retornoSom('nao', t('nao'), tx(o.fb)));
        }
      });
      limpar(palco).append(h('div', { class: 'rev-escolha', 'data-item': it.id }, cab, fala(it.quem, h('p', {}, tx(it.pergunta))), grupo, ret, h('div', { class: 'acoes' }, seguir)));
      palco.querySelector('.opcao')?.focus();
      return;
    }

    // consulta: o mesmo pedido, num banco limpo, sem a previsão e sem o histórico da missão
    const et = it.et;
    banco = new Banco(); ref = new Banco();
    const b0 = banco, r0 = ref;
    const esquema = esquemaCompleto(it.def, !!et.transferencia);
    const painel = h('aside', { class: 'painel-camaras', 'aria-label': t('camaras') }, h('p', {}, t('carregandoBanco')));
    let demo = false;
    const pistas = blocoPistas(et.pistas || [], {
      aoAbrir: (n, ultimo) => { if (ultimo) demo = true; },
      aoUsarExemplo: sql => { editor.value = sql; editor.focus(); },
    });
    const editor = h('textarea', { id: `rev-sql-${i}`, class: 'editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', rows: '5', placeholder: 'SELECT …', 'aria-describedby': `rev-atalho-${i}` });
    const evid = h('div', { class: 'evidencias', 'aria-live': 'polite' });
    const executar = h('button', { class: 'btn primario', type: 'button' }, icone('seguir'), t('executar'));
    const recarregar = () => desenharCamaras(painel, b0, it.def).catch(() => {});

    async function rodar() {
      if (!seguir.hidden) return;
      const sql = editor.value;
      if (vazio(sql)) { limpar(ret).append(retorno('info', t('aviso'), t('vazioSql'))); editor.focus(); return; }
      executar.disabled = true;
      try {
        const r = await b0.executar(sql);
        if (b0.sujo) { await b0.restaurar(); }
        await recarregar();
        if (!r.ok) {
          limpar(evid).append(h('p', { class: 'erro-bruto' }, h('code', {}, r.erro)));
          limpar(ret).append(retornoSom('nao', L('O banco recusou o comando', 'The database refused the command'), tx(traduzirErro(r.erro))));
          return;
        }
        await r0.abrir(esquema);
        const quer = (await r0.executar(et.gabarito)).resultado;
        const tem = r.resultado;
        limpar(evid).append(tem?.columns ? h('p', { class: 'contagem' }, contaLinhas(tem.values.length)) : '', tabela(tem, { legenda: t('evidencias') }));
        const cmp = compararResultados(tem, quer, { ordem: !!et.ordem });
        if (cmp.ok) {
          registrar(it, !demo);
          limpar(ret).append(retornoSom('ok', t('ok'), demo ? L('Resolvido com o exemplo: esta pergunta volta logo para você tentar sem ele.', 'Solved with the example: this question comes back soon so you can try without it.') : L('De memória. Esta pergunta só volta daqui a mais tempo.', 'From memory. This question will not come back for a while.')));
          seguir.hidden = false; seguir.focus();
          return;
        }
        const msg = {
          colunas: () => t('mColunas', cmp),
          linhas: () => t(cmp.tem > cmp.quer ? 'mLinhasMais' : 'mLinhasMenos', cmp),
          valores: () => t('mValores'), ordem: () => t('mOrdem'), sem_resultado: () => t('mSemResultado', cmp),
        }[cmp.motivo]();
        limpar(ret).append(retorno(cmp.motivo === 'ordem' ? 'quase' : 'nao', cmp.motivo === 'ordem' ? t('quase') : t('nao'), msg));
      } catch {
        limpar(ret).append(retornoSom('nao', t('nao'), t('erroBanco')));
      } finally { executar.disabled = false; }
    }
    executar.addEventListener('click', rodar);
    editor.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); } });

    limpar(palco).append(h('div', { class: 'missao-grade', 'data-item': it.id },
      h('section', { class: 'bancada' }, cab, fala(it.quem, h('p', {}, tx(et.pedido))),
        h('div', { class: 'editor-bloco' },
          h('label', { for: `rev-sql-${i}`, class: 'editor-rotulo' }, t('consulta')), editor,
          h('p', { id: `rev-atalho-${i}`, class: 'small' }, L('Ctrl + Enter executa. Nada do que você rodar aqui muda o banco da missão.', 'Ctrl + Enter runs. Nothing you run here changes the mission database.')),
          h('div', { class: 'acoes esq' }, executar)),
        ret, h('section', { class: 'evid-bloco', 'aria-label': t('evidencias') }, h('h2', { class: 'evid-titulo' }, t('evidencias')), evid), pistas, h('div', { class: 'acoes' }, seguir)),
      painel));
    editor.focus();
    b0.abrir(esquema).then(recarregar).catch(() => limpar(painel).append(retorno('nao', t('nao'), t('erroBanco'))));
  }

  function fim() {
    if (!treino) E.concluirRevisao(); else { E.registrarAtividade(); E.salvar(); }
    ev('treino', { acertou: deprimeira === total, detalhe: `${deprimeira}/${total}${treino ? ':livre' : ''}` });
    const novas = novasDesde(C, E.estado(), antes);
    const em = proximaRevisaoEm(C);
    limpar(palco).append(h('div', { class: 'resultado' },
      h('h2', { tabindex: '-1' }, L('Revisão feita', 'Review done')),
      h('p', { class: 'nivel' }, L(`De memória: ${deprimeira} de ${total}`, `From memory: ${deprimeira} of ${total}`)),
      h('p', {}, deprimeira === total
        ? L('Tudo de memória. As próximas voltas ficam mais espaçadas.', 'All from memory. The next rounds will be further apart.')
        : L('O que escapou volta amanhã. Não é castigo: é assim que a memória firma.', 'What slipped comes back tomorrow. It is not a penalty: that is how memory sets.')),
      em != null ? h('p', { class: 'small' }, em > 0 ? L(`Próxima revisão em ${em} ${em === 1 ? 'dia' : 'dias'}.`, `Next review in ${em} ${em === 1 ? 'day' : 'days'}.`) : L('Ainda há perguntas vencidas para hoje.', 'There are still questions due today.')) : null,
      avisoNovas(novas),
      h('div', { class: 'acoes' }, h('a', { class: 'btn primario', href: '#/mapa' }, t('voltarMapa')))));
    palco.querySelector('h2').focus();
    anunciar(L('Revisão feita', 'Review done'));
  }

  mostrar();
  return encerrarBancos;
}
