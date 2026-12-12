import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compararResultados, padraoEncontrado, traduzirErro, nivel, vazio } from '../js/jogo/logica.js';

const r = (columns, values) => ({ columns, values });

test('resultado igual em outra ordem vale quando a ordem não importa', () => {
  assert.equal(compararResultados(r(['n'], [['a'], ['b']]), r(['nome'], [['b'], ['a']])).ok, true);
});
test('ordem importa quando pedida', () => {
  assert.equal(compararResultados(r(['n'], [['a'], ['b']]), r(['n'], [['b'], ['a']]), { ordem: true }).motivo, 'ordem');
});
test('colunas a mais ou a menos', () => {
  const v = compararResultados(r(['a', 'b'], [[1, 2]]), r(['a'], [[1]]));
  assert.deepEqual([v.motivo, v.tem, v.quer], ['colunas', 2, 1]);
});
test('linhas a mais', () => {
  assert.equal(compararResultados(r(['a'], [[1], [2]]), r(['a'], [[1]])).motivo, 'linhas');
});
test('30 e 30.0 são o mesmo valor; duplicatas contam', () => {
  assert.equal(compararResultados(r(['v'], [[30], [30]]), r(['v'], [[30.0], [30.0]])).ok, true);
  assert.equal(compararResultados(r(['v'], [[30], [12]]), r(['v'], [[30], [30]])).motivo, 'valores');
});
test('comando sem linhas quando se esperava resultado', () => {
  assert.equal(compararResultados(null, r(['a'], [[1]])).motivo, 'sem_resultado');
});
test('padrões ignoram comentários e textos', () => {
  const p = [{ re: '=\\s*NULL', fb: {} }];
  assert.ok(padraoEncontrado('SELECT * FROM t WHERE peso = NULL', p));
  assert.equal(padraoEncontrado("SELECT * FROM t WHERE n = '= NULL' -- = NULL", p), null);
});
test('erros do SQLite viram explicação', () => {
  assert.match(traduzirErro('no such table: amostra').pt, /Não existe tabela chamada amostra/);
  assert.match(traduzirErro('UNIQUE constraint failed: habitantes.id').en, /already exists in habitantes/);
  assert.match(traduzirErro('algo novo').pt, /algo novo/);
});
test('níveis', () => {
  assert.equal(nivel({ concluida: true, etapas: { 0: {}, 1: { demo: true } }, transf: {} }, 2), 1);
  assert.equal(nivel({ concluida: true, etapas: { 0: {}, 1: {} } }, 2), 2);
  assert.equal(nivel({ concluida: true, etapas: { 0: {}, 1: {} }, transf: { demo: false } }, 2), 3);
});
test('consulta vazia', () => {
  assert.equal(vazio('  -- só comentário\n ;'), true);
  assert.equal(vazio('SELECT 1'), false);
});
test('SELECT sem linhas compara como zero linhas', () => {
  assert.deepEqual(compararResultados({ columns: null, values: [] }, r(['n'], [['a'], ['b']])), { ok: false, motivo: 'linhas', tem: 0, quer: 2 });
  assert.equal(compararResultados({ columns: null, values: [] }, r(['n'], [])).ok, true);
});
