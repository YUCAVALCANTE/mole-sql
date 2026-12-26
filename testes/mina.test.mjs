// Mina Funda (nível avançado), com o SQLite de verdade: toda solução passa, toda solução alternativa passa
// e toda resposta errada típica falha, com um retorno próprio. Uso: node --test testes/mina.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { corrigir, separar, intercalar } from '../js/mina/corretor.js';
import { AVANCADAS } from '../conteudo/avancado/indice.js';
import { OUTRAS, ERRADAS } from './mina_casos.mjs';
import { SENTIDO, citadas } from '../js/mina/glossario.js';
import { pedacos } from '../js/mina/realce.js';

const require = createRequire(import.meta.url);
const SQL = await require(process.env.SQLJS || 'sql.js')();
class Banco {
  async abrir(sql) { this.db?.close(); this.db = new SQL.Database(); if (sql) this.db.exec(sql); }
  async comando(sql, params) { try { return { ok: true, resultados: this.db.exec(sql, params) }; } catch (e) { return { ok: false, erro: e.message }; } }
}
const banco = new Banco(), ref = new Banco();
const julgar = (m, et, sql) => corrigir(et, m.esquema, sql, { banco, ref });
const missoes = await Promise.all(AVANCADAS.map(async a => ({ a, m: (await import(`../conteudo/avancado/${a.id}.js`)).default })));

function bilingue(o, onde, falhas) {
  if (!o || typeof o !== 'object' || o instanceof RegExp) return;
  if (Array.isArray(o)) return o.forEach((x, i) => bilingue(x, `${onde}[${i}]`, falhas));
  if ('pt' in o || 'en' in o) {
    if (!o.pt || !o.en) falhas.push(`${onde}: falta um idioma`);
    else if (o.pt === o.en && /[a-zà-ú]{4,} [a-zà-ú]{3,}/i.test(o.pt.replace(/`[^`]*`/g, ''))) falhas.push(`${onde}: PT e EN iguais (${o.pt.slice(0, 40)})`);
    else if ((o.pt.match(/`/g) || []).length % 2 || (o.en.match(/`/g) || []).length % 2) falhas.push(`${onde}: crase sem par`);
    return;
  }
  for (const [k, v] of Object.entries(o)) bilingue(v, `${onde}.${k}`, falhas);
}

test('separar: textos, comentários e gatilhos não quebram o roteiro', () => {
  assert.deepEqual(separar("SELECT 'a;b'; -- c;\n SELECT 2 /* ; */;"), ["SELECT 'a;b'", '-- c;\n SELECT 2 /* ; */']);
  assert.equal(separar('CREATE TRIGGER g AFTER INSERT ON t BEGIN UPDATE t SET a = CASE WHEN 1 THEN 2 END; DELETE FROM u; END; SELECT 1;').length, 2);
  assert.equal(separar('BEGIN; UPDATE t SET a = 1; COMMIT;').length, 3);
  assert.deepEqual(separar(' ; -- nada\n'), []);
  assert.equal(intercalar(2, 2).length, 6);
});

test('cores do SQL: nenhuma letra se perde e cada parte tem a sua cor', () => {
  for (const { m } of missoes) for (const et of m.etapas) for (const s of [et.solucao, et.gabarito, et.inicial?.pt || et.inicial].filter(Boolean)) assert.equal(pedacos(s).map(p => p[1]).join(''), s);
  assert.deepEqual(pedacos("select 'a--b', :x -- fim").filter(p => p[0]).map(p => p[0]), ['kw', 'tx', 'pr', 'cm']);
  assert.equal(pedacos("SELECT 'aberto").at(-1)[0], 'tx');
});

test('glossário: todo nome de tabela e de coluna tem o sentido em inglês', async () => {
  const faltam = new Set();
  for (const { m } of missoes) for (const esquema of [m.esquema, ...m.etapas.map(e => e.esquema)].filter(Boolean)) {
    await banco.abrir(esquema);
    const nomes = (await banco.comando("SELECT o.name, c.name FROM sqlite_schema o, pragma_table_info(o.name) c WHERE o.type IN ('table', 'view')")).resultados[0].values.flat();
    for (const n of nomes) if (!SENTIDO[n]) faltam.add(`${m.id}: ${n}`);
  }
  assert.deepEqual([...faltam], []);
  assert.deepEqual(citadas('Use `galeria` and `qtd > 0`, then `id`.'), ['galeria', 'qtd']);
});

test('índice e missões combinam', () => {
  assert.equal(new Set(AVANCADAS.map(a => a.id)).size, AVANCADAS.length);
  const slugs = new Set();
  for (const { a, m } of missoes) {
    assert.equal(m.id, a.id); assert.deepEqual(m.titulo, a.titulo, a.id); assert.equal(m.etapas.length, a.etapas, `${a.id}: etapas`); assert.ok(a.id.length <= 18, `${a.id}: longo demais para as métricas`);
    assert.ok(!slugs.has(m.seo.slug)); slugs.add(m.seo.slug);
    for (const l of ['pt', 'en']) { assert.ok(m.seo.titulo[l].length <= 60, `${a.id}: título ${l} tem ${m.seo.titulo[l].length}`); assert.ok(m.seo.descricao[l].length >= 80 && m.seo.descricao[l].length <= 160, `${a.id}: descrição ${l} tem ${m.seo.descricao[l].length}`); }
  }
});

for (const { a, m } of missoes) {
  test(`${a.id}: textos, estrutura e exemplo`, async () => {
    const falhas = []; bilingue(m, a.id, falhas); assert.deepEqual(falhas, []);
    assert.ok(m.etapas.length >= 4 && m.etapas.length <= 7); assert.equal(m.etapas.at(-1).tipo, 'sql', 'a última é prática');
    assert.ok(m.etapas.filter(e => e.tipo === 'sql').length > m.etapas.filter(e => e.tipo === 'escolha').length, 'maioria prática');
    await banco.abrir(`PRAGMA foreign_keys = ON;\n${m.esquema}`);
    if (m.aula.exemplo.sql) for (const x of [m.aula.exemplo.sql].flatMap(q => (q.pt ? [q.pt, q.en] : [q]))) for (const c of separar(x)) { const r = await banco.comando(c); assert.ok(r.ok, `exemplo: ${r.erro}`); }
    for (const nome of Object.keys(m.tabelas)) assert.ok((await banco.comando(`SELECT * FROM ${nome}`)).ok, `tabela ${nome} descrita e inexistente`);
  });
  m.etapas.forEach((et, i) => {
    const nome = `${a.id}.${i + 1}`;
    if (et.tipo === 'escolha') { test(`${nome}: uma certa`, () => { assert.equal(et.opcoes.filter(o => o.ok).length, 1); assert.ok(et.opcoes.every(o => o.fb.pt)); assert.ok(et.opcoes.length >= 3); }); return; }
    test(`${nome}: a solução passa e os erros típicos falham`, async () => {
      assert.equal(et.dicas.length, 2, 'duas dicas antes da solução'); assert.ok(et.porque, 'explica a solução');
      const sol = et.solucao || et.gabarito, r = await julgar(m, et, sol);
      assert.ok(r.ok, `solução recusada: ${r.motivo} ${JSON.stringify(r.textos?.map(x => x.pt))} ${r.erro || ''} ${JSON.stringify(r.confronto || r.provas?.filter(p => !p.ok) || r.linha || '')}`);
      if (et.inicial && et.modo !== 'entrada') assert.ok(!(await julgar(m, et, et.inicial.pt || et.inicial)).ok, 'o texto inicial já passa');
      for (const [k, sql] of (OUTRAS[nome] || []).entries()) { const x = await julgar(m, et, sql); assert.ok(x.ok, `alternativa certa ${k + 1} recusada: ${x.motivo} ${x.erro || ''} ${x.textos?.[0]?.pt} ${JSON.stringify(x.confronto || '')}`); }
      for (const [k, e] of (et.erros || []).entries()) { const x = await julgar(m, et, e.sql); assert.ok(!x.ok, `erro ${k + 1} passou`); assert.ok(!x.erro, `erro ${k + 1} nem roda: ${x.erro}`); assert.ok(x.textos.includes(e.fb) || x.motivo === 'plano', `erro ${k + 1} sem o retorno dele: ${x.textos[0].pt}`); }
      const erradas = ERRADAS[nome] || [];
      for (const [k, [sql, diz]] of erradas.entries()) { const x = await julgar(m, et, sql); assert.ok(!x.ok, `errada ${k + 1} passou`); if (diz) assert.match(x.textos.map(y => y.pt).join(' ') + (x.erro || ''), diz, `errada ${k + 1}`); }
      assert.ok((et.erros || []).length + erradas.length >= 2, 'pelo menos duas respostas erradas testadas');
      assert.ok(!(await julgar(m, et, '   -- nada')).ok); assert.ok(!(await julgar(m, et, 'SELEC tudo')).ok);
      // projeto: cada parte pede mais do que a anterior
      if (et.continua) assert.ok(!(await julgar(m, et, m.etapas[i - 1].solucao)).ok, 'a parte anterior já passa');
      // resposta fixa: copiar o resultado da tela não pode passar
      if (!et.modo && et.casos) { const g = r.saidas.at(-1).resultado; if (g.columns) { const fixo = `VALUES ${g.values.map(l => `(${l.map(v => v == null ? 'NULL' : typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`)})`)}`; assert.ok(!(await julgar(m, et, fixo)).ok, 'resposta fixa passou'); } }
    });
  });
}
