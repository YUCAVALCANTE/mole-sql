// Mole.sql, Mina Funda: a correção do nível avançado. Sem tela: recebe um banco e devolve o que aconteceu.
// Nada aqui compara texto de SQL com texto de SQL. Cada exercício é julgado pelo que o banco faz:
//  - consulta:  o resultado precisa bater com o da consulta de referência, nos dados da tela e em outros dados (casos);
//  - roteiro:   o script roda num banco novo e as provas mexem nele (inserem, repetem, leem o plano);
//  - sessoes:   os comandos de duas pessoas são intercalados em todas as ordens possíveis, e a regra tem de valer em todas;
//  - entrada:   o que a pessoa digita é colado dentro de uma consulta mal escrita, e roda.
// O banco precisa de abrir(sql) e comando(sql, params) → { ok, resultados, erro }. No jogo é js/jogo/banco.js; no teste, o sql.js direto.
import { compararResultados, padraoEncontrado, semComentarios, vazio } from '../jogo/logica.js';
import { explicarErro } from './erros.js';

const LIGA_FK = 'PRAGMA foreign_keys = ON;';

// Separa um roteiro em comandos, respeitando textos, comentários e o BEGIN … END dos gatilhos.
export function separar(sql) {
  const re = /'(?:[^']|'')*'?|"(?:[^"]|"")*"?|`[^`]*`?|\[[^\]]*\]?|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|;|[A-Za-z_]\w*|[\s\S]/g;
  const saida = []; let ini = 0, palavras = [], nivel = 0, m;
  const fechar = ate => { const c = sql.slice(ini, ate).trim(); if (!vazio(c)) saida.push(c); ini = ate + 1; palavras = []; nivel = 0; };
  while ((m = re.exec(sql))) {
    const p = m[0];
    if (/^[A-Za-z_]/.test(p)) {
      const u = p.toUpperCase();
      if (palavras.length < 4) palavras.push(u);
      const gatilho = palavras[0] === 'CREATE' && palavras.slice(1, 3).includes('TRIGGER');
      if (gatilho && (u === 'BEGIN' || u === 'CASE')) nivel++;
      else if (gatilho && u === 'END') nivel--;
    } else if (p === ';' && nivel <= 0) fechar(m.index);
  }
  fechar(sql.length);
  return saida;
}

const primeira = c => (semComentarios(c).match(/[A-Za-z]+/) || [''])[0].toUpperCase();
const devolveLinhas = c => /^(SELECT|WITH|VALUES|PRAGMA|EXPLAIN)$/.test(primeira(c)) || /\bRETURNING\b/i.test(semComentarios(c));
const escreve = c => /^(INSERT|UPDATE|DELETE|REPLACE|WITH)$/.test(primeira(c)) && /\b(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(semComentarios(c));

async function preparar(banco, ...partes) {
  await banco.abrir([LIGA_FK, ...partes].filter(Boolean).join('\n'));
}

// Roda um roteiro comando por comando. Para no primeiro erro.
export async function rodar(banco, sql, params) {
  const saidas = [];
  const comandos = separar(sql);
  for (let i = 0; i < comandos.length; i++) {
    const c = comandos[i], r = await banco.comando(c, params);
    if (!r.ok) return { ok: false, erro: r.erro, onde: i + 1, total: comandos.length, comando: c, saidas };
    const ultimo = r.resultados[r.resultados.length - 1];
    if (ultimo) saidas.push({ comando: c, resultado: ultimo });
    else if (devolveLinhas(c) && !escreve(c)) saidas.push({ comando: c, resultado: { columns: null, values: [] } });
  }
  return { ok: true, saidas, comandos, ultimo: comandos.length && saidas.length && saidas[saidas.length - 1].comando === comandos[comandos.length - 1] ? saidas[saidas.length - 1].resultado : null };
}

async function lerPlano(banco, sql, params) {
  const r = await banco.comando(`EXPLAIN QUERY PLAN ${sql}`, params);
  return r.ok ? (r.resultados[0]?.values || []).map(v => ({ id: v[0], pai: v[1], texto: v[3] })) : [];
}
const falhaPlano = (passos, regra) => {
  const texto = passos.map(p => p.texto).join('\n');
  return [].concat(regra.tem || []).some(re => !re.test(texto)) || [].concat(regra.sem || []).some(re => re.test(texto));
};

const erroSql = (r, padrao) => ({ ok: false, motivo: 'erro_sql', tipo: 'recusa', erro: r.erro, onde: r.total > 1 ? { n: r.onde, total: r.total } : null, textos: [explicarErro(r.erro), padrao?.fb].filter(Boolean), saidas: r.saidas });
const ultimoComando = sql => { const c = separar(sql); return c[c.length - 1]; };

// ---------- consulta ----------
const FRASES = {
  sem_resultado: () => ({ pt: 'O roteiro rodou, mas o último comando não devolve linhas. Termine com a consulta pedida.', en: 'The script ran, but its last command returns no rows. End with the query that was asked for.' }),
  colunas: c => ({ pt: `Vieram ${c.tem} coluna(s) e o pedido tem ${c.quer}. Confira quais são e em que ordem.`, en: `You returned ${c.tem} column(s) and the request has ${c.quer}. Check which ones and in what order.` }),
  linhas: c => c.tem > c.quer
    ? { pt: `Vieram ${c.tem} linhas e deviam ser ${c.quer}. Alguma junção multiplica linhas ou falta uma condição.`, en: `You got ${c.tem} rows and there should be ${c.quer}. A join is multiplying rows or a condition is missing.` }
    : { pt: `Vieram ${c.tem} linhas e deviam ser ${c.quer}. Algum filtro ou junção está descartando linhas.`, en: `You got ${c.tem} rows and there should be ${c.quer}. A filter or join is dropping rows.` },
  texto: () => ({ pt: 'Os valores parecem certos, mas algum número veio como texto. `printf`, `format` e `||` devolvem texto: para arredondar sem perder o número, use `ROUND`.', en: 'The values look right, but some number came back as text. `printf`, `format` and `||` return text: to round and still have a number, use `ROUND`.' }),
  valores: () => ({ pt: 'O número de linhas e de colunas está certo, mas algum valor não bate com o pedido.', en: 'The number of rows and columns is right, but some value doesn\'t match the request.' }),
  ordem: () => ({ pt: 'As linhas estão certas e a ordem não. Releia como o pedido quer a ordenação, inclusive no empate.', en: 'The rows are right and the order isn\'t. Reread how the request wants them sorted, ties included.' }),
};

// "12.0" (texto) e 12 (número) viram o mesmo valor: serve para reconhecer número entregue como texto
const emNumero = t => ({ columns: t.columns, values: t.values.map(l => l.map(v => (typeof v === 'string' && v.trim() && !Number.isNaN(Number(v)) ? Number(v) : v))) });

async function corrigirConsulta(et, base, sql, banco, ref) {
  const casos = [{ params: et.params }, ...(et.casos || [])];
  const padrao = padraoEncontrado(sql, et.padroes);
  let primeiro = null, plano = null;
  for (let i = 0; i < casos.length; i++) {
    const caso = casos[i], params = caso.params || et.params;
    await preparar(banco, base, caso.dados);
    // o plano vem antes: numa consulta que varreria tudo, ele acusa sem esperar o tempo estourar
    if (!i && (et.plano || et.mostrarPlano)) {
      const comandos = separar(sql);
      for (const c of comandos.slice(0, -1)) await banco.comando(c, params);
      plano = comandos.length ? await lerPlano(banco, comandos[comandos.length - 1], params) : [];
      if (comandos.length > 1) await preparar(banco, base, caso.dados);
      if (et.plano && plano.length && falhaPlano(plano, et.plano)) {
        // mesmo reprovada pelo plano, a consulta roda para a pessoa ver o que saiu (se couber no tempo)
        const r = et.plano.semRodar ? null : await rodar(banco, sql, params);
        if (r && !r.ok) return { ...erroSql(r, padrao), plano };
        return { ok: false, motivo: 'plano', textos: [et.plano.fb, padrao?.fb].filter(Boolean), saidas: r ? r.saidas : [], plano };
      }
    }
    const r = await rodar(banco, sql, params);
    if (!r.ok) return i ? { ...erroSql(r, padrao), caso: caso.nome, saidas: primeiro.saidas, plano } : { ...erroSql(r, padrao), plano };
    if (!i) primeiro = r;
    await preparar(ref, base, caso.dados);
    const g = await rodar(ref, et.gabarito, params);
    if (!g.ok) throw new Error(`gabarito: ${g.erro}`);
    const cmp = r.ultimo ? compararResultados(r.ultimo, g.ultimo, { ordem: !!et.ordem }) : { ok: false, motivo: 'sem_resultado' };
    if (cmp.ok) continue;
    // o erro é um dos conhecidos? Quem diz é o resultado: a consulta errada típica dá a mesma tabela.
    if (cmp.motivo === 'valores' && compararResultados(emNumero(r.ultimo), emNumero(g.ultimo), { ordem: false }).ok) cmp.motivo = 'texto';
    let conhecido = null;
    for (const e of et.erros || []) {
      if (!r.ultimo || !e.sql) continue;
      await preparar(ref, base, caso.dados);
      const x = await rodar(ref, e.sql, params);
      if (x.ok && x.ultimo && compararResultados(r.ultimo, x.ultimo, { ordem: !!et.ordem && cmp.motivo === 'ordem' }).ok) { conhecido = e.fb; break; }
    }
    return {
      ok: false, motivo: cmp.motivo, tipo: cmp.motivo === 'ordem' ? 'quase' : 'nao', caso: i ? caso.nome : null,
      textos: conhecido ? [conhecido] : padrao ? [padrao.fb, FRASES[cmp.motivo](cmp)] : [FRASES[cmp.motivo](cmp)],
      saidas: primeiro.saidas, plano, confronto: i ? { tem: r.ultimo, quer: g.ultimo } : null,
    };
  }
  return { ok: true, saidas: primeiro.saidas, plano, conferidos: casos.length };
}

// ---------- roteiro ----------
const ABERTA = { pt: 'O roteiro terminou com uma transação aberta: nada foi confirmado. Falta o COMMIT.', en: 'The script ended with an open transaction: nothing was confirmed. The COMMIT is missing.' };

async function provar(p, base, sql, banco) {
  await preparar(banco, base, p.dados);
  for (let k = 0; k < (p.repetir ? 2 : 1); k++) {
    const r = await rodar(banco, sql);
    if (!r.ok) return { ok: false, erro: r.erro, parou: true };
  }
  if (p.antes) { const a = await rodar(banco, p.antes); if (!a.ok) return { ok: false, erro: a.erro }; }
  if (p.plano) { const passos = await lerPlano(banco, p.plano); return { ok: passos.length > 0 && !falhaPlano(passos, p), plano: passos }; }
  // várias tentativas parecidas numa prova só: cada uma num banco novo, e nenhuma pode entrar
  if (p.recusaCada) {
    for (const [nome, tentativa] of p.recusaCada) {
      const r = await rodar(banco, tentativa);
      if (r.ok) return { ok: false, detalhe: { pt: `Entrou: ${nome.pt}.`, en: `Got in: ${nome.en}.` } };
      await preparar(banco, base, p.dados); await rodar(banco, sql);
    }
    return { ok: true };
  }
  if (p.aceita || p.recusa) {
    const r = await rodar(banco, p.aceita || p.recusa);
    if (p.aceita) return r.ok ? { ok: true } : { ok: false, erro: r.erro };
    return { ok: !r.ok && (!p.motivo || p.motivo.test(r.erro)), erro: r.ok ? null : r.erro };
  }
  const r = await rodar(banco, p.consulta);
  if (!r.ok) return { ok: false, erro: r.erro };
  return { ok: compararResultados(r.ultimo, { columns: null, values: p.espera }, { ordem: !!p.ordem }).ok, tem: r.ultimo, quer: { columns: r.ultimo?.columns || null, values: p.espera } };
}

// Tudo ou nada: se a luz cair depois de qualquer comando, o banco tem de estar como no começo ou como no fim.
async function retrato(banco) {
  const esq = (await banco.comando("SELECT name, type, sql FROM sqlite_schema ORDER BY type, name")).resultados[0]?.values || [];
  const partes = [JSON.stringify(esq)];
  for (const [nome, tipo] of esq) if (tipo === 'table') partes.push(JSON.stringify((await banco.comando(`SELECT * FROM "${nome.replace(/"/g, '""')}"`)).resultados[0]?.values.map(l => JSON.stringify(l)).sort() || []));
  return partes.join('\n');
}
async function ficouPelaMetade(base, comandos, banco) {
  const parar = async k => {
    await preparar(banco, base);
    for (const c of comandos.slice(0, k)) if (!(await banco.comando(c)).ok) break;
    await banco.comando('ROLLBACK');
    return retrato(banco);
  };
  const comeco = await parar(0), fim = await parar(comandos.length);
  for (let k = 1; k < comandos.length; k++) { const r = await parar(k); if (r !== comeco && r !== fim) return true; }
  return false;
}

async function corrigirRoteiro(et, base, sql, banco) {
  const padrao = padraoEncontrado(sql, et.padroes);
  await preparar(banco, base);
  const r = await rodar(banco, sql);
  if (!r.ok) return erroSql(r, padrao);
  const b = await banco.comando('BEGIN');
  if (!b.ok && /within a transaction/i.test(b.erro)) return { ok: false, motivo: 'transacao_aberta', textos: [ABERTA], saidas: r.saidas };
  if (b.ok) await banco.comando('ROLLBACK');
  const provas = [];
  for (const p of et.provas) provas.push({ nome: p.nome, fb: p.fb, ...await provar(p, base, sql, banco) });
  if (et.tudoOuNada) provas.push({ ...et.tudoOuNada, ok: !await ficouPelaMetade(base, separar(sql), banco) });
  const falhas = provas.filter(p => !p.ok);
  // deixa o banco como o roteiro o deixou, para o painel das tabelas mostrar o resultado
  await preparar(banco, base); await rodar(banco, sql);
  if (!falhas.length) return { ok: true, provas, saidas: r.saidas };
  const f = falhas[0];
  return { ok: false, motivo: 'prova', textos: [f.parou ? { pt: `Na prova “${f.nome.pt}”, o roteiro parou no meio.`, en: `In the check “${f.nome.en}”, the script stopped halfway.` } : f.fb, f.detalhe, f.erro && !f.quer ? { pt: `O banco disse: ${explicarErro(f.erro).pt}`, en: `The database said: ${explicarErro(f.erro).en}` } : null, padrao?.fb].filter(Boolean), provas, saidas: r.saidas, confronto: f.quer && !f.erro ? { tem: f.tem, quer: f.quer } : null };
}

// ---------- duas sessões ao mesmo tempo ----------
// Cada comando fora de transação é uma transação própria. BEGIN IMMEDIATE segura a trava de escrita: a outra sessão espera.
export function intercalar(a, b) {
  if (!a) return ['B'.repeat(b)];
  if (!b) return ['A'.repeat(a)];
  return [...intercalar(a - 1, b).map(x => 'A' + x), ...intercalar(a, b - 1).map(x => 'B' + x)];
}
const MUDOU = /\bchanges\s*\(\s*\)/gi;
const COMECA = /^\s*BEGIN\b/i, ACABA = /^\s*(COMMIT|END|ROLLBACK)\b/i;

async function encenar(et, base, comandos, ordem, banco, cair = false) {
  await preparar(banco, base);
  const s = { A: { i: 0, v: { ...et.sessoes[0].params }, ok: 0, espera: 0 }, B: { i: 0, v: { ...et.sessoes[1].params }, ok: 0, espera: 0 } };
  const linha = []; let dono = null;
  const passo = async q => {
    const x = s[q], c = comandos[x.i++];
    // changes() é de cada conexão, e aqui as duas sessões dividem uma: cada uma lê a sua conta guardada
    const r = await banco.comando(c.replace(MUDOU, ':mudou'), { ...x.v, ':mudou': x.n || 0 });
    if (!r.ok) { linha.push({ q, c, erro: r.erro }); if (dono === q) { await banco.comando('ROLLBACK'); dono = null; } return false; }
    const linhas = r.resultados[r.resultados.length - 1];
    if (COMECA.test(semComentarios(c))) dono = q;
    if (ACABA.test(semComentarios(c))) dono = null;
    if (escreve(c)) { x.n = (await banco.comando('SELECT changes()')).resultados[0].values[0][0]; x.ok = x.n > 0 ? 1 : 0; }
    if (linhas?.values.length) linhas.columns.forEach((n, k) => { x.v[`:${n}`] = linhas.values[0][k]; });
    linha.push({ q, c, linhas: linhas?.values.length ? linhas.columns.map((n, k) => `${n} = ${linhas.values[0][k]}`).join(', ') : null, mudou: escreve(c) ? x.ok : null });
    return true;
  };
  for (const q of ordem) {
    if (dono && dono !== q) { s[q].espera++; continue; }
    if (!await passo(q)) return { linha, falhou: true };
    // soltou a trava: quem esperava anda, e pode devolver a vez para quem ficou esperando por ele
    for (let w; (w = ['A', 'B'].find(k => s[k].espera && (!dono || dono === k)));) { s[w].espera--; if (!await passo(w)) return { linha, falhou: true }; }
  }
  if (dono && !cair) return { linha, aberta: true };
  if (cair) await banco.comando('ROLLBACK');
  const p = { ':ok_a': s.A.ok, ':ok_b': s.B.ok };
  const regras = [];
  for (const g of et.regras) { const r = await rodar(banco, g.consulta, p); regras.push({ nome: g.nome, fb: g.fb, ok: r.ok && Number(r.ultimo?.values[0]?.[0]) === 1 }); }
  return { linha, regras };
}

async function corrigirSessoes(et, base, sql, banco) {
  const comandos = separar(sql), padrao = padraoEncontrado(sql, et.padroes);
  if (comandos.length > 6) return { ok: false, motivo: 'comandos', textos: [{ pt: 'Use no máximo 6 comandos por sessão: a bancada experimenta todas as ordens possíveis.', en: 'Use at most 6 commands per session: the bench tries every possible order.' }], saidas: [] };
  if (comandos.some(c => COMECA.test(semComentarios(c)) && !/IMMEDIATE|EXCLUSIVE/i.test(c))) return { ok: false, motivo: 'begin_deferred', textos: [{ pt: 'BEGIN sozinho, no SQLite, só pega a trava na primeira escrita. Duas sessões leem juntas e uma delas recebe SQLITE_BUSY ao tentar gravar. Para ler já com a trava na mão, use BEGIN IMMEDIATE.', en: 'In SQLite a plain BEGIN only takes the lock at the first write. Two sessions read together and one of them gets SQLITE_BUSY when it tries to write. To read with the lock already in hand, use BEGIN IMMEDIATE.' }], saidas: [] };
  const n = comandos.length, provas = [], ordens = intercalar(n, n);
  let ruim = null;
  for (const ordem of ordens) {
    const r = await encenar(et, base, comandos, ordem, banco);
    if (r.falhou) { const u = r.linha[r.linha.length - 1]; return { ...erroSql({ erro: u.erro, saidas: [] }, padrao), linha: r.linha }; }
    if (r.aberta) return { ok: false, motivo: 'transacao_aberta', textos: [ABERTA], linha: r.linha, saidas: [] };
    r.regras.forEach((g, k) => { provas[k] = provas[k] || { nome: g.nome, fb: g.fb, ok: true }; if (!g.ok) { provas[k].ok = false; if (!ruim) ruim = { linha: r.linha, fb: g.fb }; } });
    if (ruim) break;
  }
  if (ruim) return { ok: false, motivo: 'corrida', textos: [ruim.fb, padrao?.fb].filter(Boolean), provas, linha: ruim.linha, saidas: [] };
  // queda de luz: a sessão A morre depois de cada comando. O que não foi confirmado se desfaz; o resto fica.
  if (et.quedas) {
    let cortada = null;
    for (let k = 1; k < n && !cortada; k++) {
      const r = await encenar({ ...et, sessoes: [et.sessoes[0], { params: {} }], regras: et.quedas.regras }, base, comandos.slice(0, k), 'A'.repeat(k), banco, true);
      if (r.regras.some(g => !g.ok)) cortada = r;
    }
    provas.push({ nome: et.quedas.nome, fb: et.quedas.fb, ok: !cortada });
    if (cortada) return { ok: false, motivo: 'queda', textos: [et.quedas.fb], provas, linha: [...cortada.linha, { q: 'A', queda: true }], saidas: [] };
  }
  return { ok: true, provas, ordens: ordens.length, saidas: [] };
}

// ---------- entrada colada na consulta ----------
async function corrigirEntrada(et, base, texto, banco) {
  const montada = et.modelo.replace('{entrada}', () => texto);
  await preparar(banco, base);
  const r = await rodar(banco, montada);
  if (!r.ok) return { ...erroSql(r), montada };
  await preparar(banco, base);
  const alvo = await rodar(banco, et.alvo);
  const linhas = r.saidas.flatMap(s => s.resultado.values), tem = new Set(linhas.flat().map(String));
  const ok = alvo.ultimo.values.every(l => l.every(v => tem.has(String(v))));
  return { ok, motivo: ok ? null : 'entrada', textos: ok ? [] : [linhas.length > (et.normal ?? 1) ? et.quase : et.longe], saidas: r.saidas, montada };
}

export async function corrigir(et, esquema, texto, { banco, ref }) {
  if (vazio(texto) && et.modo !== 'entrada') return { ok: false, motivo: 'vazio', tipo: 'info', textos: [{ pt: 'O editor está vazio. Escreva o comando antes de executar.', en: 'The editor is empty. Write the command before running.' }], saidas: [] };
  const base = et.esquema ?? esquema;
  if (et.modo === 'roteiro') return corrigirRoteiro(et, base, texto, banco);
  if (et.modo === 'sessoes') return corrigirSessoes(et, base, texto, banco);
  if (et.modo === 'entrada') return corrigirEntrada(et, base, texto, banco);
  return corrigirConsulta(et, base, texto, banco, ref);
}
export { ultimoComando };
