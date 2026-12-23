// Confere o conteúdo: as duas línguas em todo texto, 3 pistas por etapa, uma resposta certa por escolha
// e, com o SQLite de verdade (sql.js), que toda consulta de referência roda, que a previsão bate
// e que o exemplo comentado da última pista resolve a etapa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compararResultados, semComentarios } from '../js/jogo/logica.js';

const require = createRequire(import.meta.url);
const initSqlJs = require(process.env.SQLJS || 'sql.js');
const SQL = await initSqlJs();
const ler = f => JSON.parse(readFileSync(new URL(`../conteudo/${f}`, import.meta.url), 'utf8'));
const labs = ler('laboratorios.json').laboratorios;
const ids = labs.flatMap(l => l.missoes);

function textosBilingues(o, caminho, falhas) {
  if (Array.isArray(o)) return o.forEach((x, i) => textosBilingues(x, `${caminho}[${i}]`, falhas));
  if (o && typeof o === 'object') {
    if ('pt' in o || 'en' in o) { if (!o.pt || !o.en) falhas.push(caminho); return; }
    for (const [k, v] of Object.entries(o)) textosBilingues(v, `${caminho}.${k}`, falhas);
  }
}

function rodar(esquema, sql) {
  const db = new SQL.Database();
  try {
    db.exec(esquema);
    const r = db.exec(sql);
    return { ok: true, resultado: r.length ? r[r.length - 1] : { columns: null, values: [] }, db };
  } catch (e) { return { ok: false, erro: e.message, db }; }
}

test('laboratórios apontam para missões que existem', () => {
  for (const id of ids) assert.ok(existsSync(new URL(`../conteudo/missoes/${id}.json`, import.meta.url)), id);
});

for (const id of ids) {
  const def = ler(`missoes/${id}.json`);
  test(`${id}: textos em PT e EN`, () => {
    const falhas = []; textosBilingues(def, id, falhas);
    assert.deepEqual(falhas, []);
  });
  const etapas = [...def.etapas.map((e, i) => [e, `etapa ${i + 1}`]), [{ ...def.transferencia, transferencia: true }, 'transferência']];
  for (const [et, nome] of etapas) {
    test(`${id} · ${nome}: estrutura e solução`, () => {
      assert.equal(et.pistas?.length, 3, 'três pistas');
      const esquema = [def.esquema, et.transferencia && et.esquema].filter(Boolean).join('\n');
      if (et.tipo === 'escolha') {
        assert.equal(et.opcoes.filter(o => o.ok).length, 1, 'uma alternativa certa');
        return;
      }
      assert.equal(et.tipo, 'consulta');
      const g = rodar(esquema, et.gabarito);
      if (et.modo === 'erro') { assert.equal(g.ok, false); assert.match(g.erro, new RegExp(et.erroEsperado)); return; }
      assert.ok(g.ok, `gabarito roda: ${g.erro}`);
      const exemplo = semComentarios(et.pistas[2].pt).trim() ? et.pistas[2].pt.split('--')[0].trim() : '';
      if (et.modo === 'efeito') {
        const v = g.db.exec(et.verificar);
        assert.ok(v.length && v[0].values.length, 'verificação acha o efeito');
        for (const outra of et.alternativas || []) {
          const o = rodar(esquema, outra);
          assert.ok(o.ok, `alternativa roda: ${o.erro}`);
          assert.ok(o.db.exec(et.verificar)[0].values.length, 'verificação acha o efeito da alternativa');
        }
        const e2 = rodar(esquema, exemplo);
        assert.ok(e2.ok);
        assert.ok(compararResultados(e2.db.exec(et.verificar)[0], v[0], { ordem: true }).ok, 'exemplo resolve');
        return;
      }
      if (et.previsao) assert.equal(g.resultado.values.length, et.previsao.resposta, 'previsão bate com o resultado');
      const e = rodar(esquema, exemplo);
      assert.ok(e.ok, `exemplo roda: ${e.erro}`);
      assert.ok(compararResultados(e.resultado, g.resultado, { ordem: !!et.ordem }).ok, 'exemplo comentado resolve a etapa');
      for (const p of et.padroes || []) new RegExp(p.re, 'i');
    });
  }
}

test('SEO: cada missão tem slug único, título e descrição no tamanho certo', () => {
  const slugs = new Set();
  for (const id of ids) {
    const s = ler(`missoes/${id}.json`).seo;
    assert.ok(s, `${id}: falta o campo seo`);
    assert.match(s.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${id}: slug inválido`);
    assert.ok(!slugs.has(s.slug), `${id}: slug repetido`); slugs.add(s.slug);
    for (const l of ['pt', 'en']) {
      assert.ok(s.titulo[l].length <= 60, `${id}: título ${l} passa de 60 caracteres`);
      assert.ok(s.descricao[l].length >= 80 && s.descricao[l].length <= 160, `${id}: descrição ${l} fora de 80 a 160 caracteres`);
    }
  }
});
