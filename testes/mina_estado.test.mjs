// Mina Funda: a chave do nível avançado fica fora do curso. Estados antigos (concluídos, no meio e novos) abrem iguais,
// XP, travas e certificado não olham para ela, e a conta junta os dois lados sem perder nada.
// Uso: node --test testes/mina_estado.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const guarda = new Map();
globalThis.localStorage = { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, String(v)), removeItem: k => guarda.delete(k) };
const E = await import('../js/jogo/estado.js');
const J = await import('../js/jogo/jornada.js');
const { abertaMina, resumoMina } = await import('../js/mina/abertura.js');
const { AVANCADAS } = await import('../conteudo/avancado/indice.js');
const ler = f => JSON.parse(readFileSync(new URL(`../conteudo/${f}`, import.meta.url), 'utf8'));
const { mundos } = ler('mundos.json'), ordem = ler('laboratorios.json').laboratorios.flatMap(l => l.missoes);
const C = { mundos, ordem, missoes: Object.fromEntries(ordem.map(id => [id, ler(`missoes/${id}.json`)])) };

const reg = { etapas: { 0: { pista: 1, demo: false, em: 5 } }, transf: { pista: 0, demo: false, em: 6 }, concluida: true, concluidaEm: 7, passo: 0, previsoes: { 0: 3 }, erros: [] };
// como o jogo gravava antes de existir o nível avançado
const antigo = (n, extra = {}) => ({ v: 1, ajustes: { idioma: 'pt', som: false }, missoes: Object.fromEntries(ordem.slice(0, n).map(id => [id, structuredClone(reg)])), licoes: { [ordem[0]]: true }, dias: [100, 101], meta: { porSemana: 3 }, revisao: { x: { b: 2, t: 9 } }, revisoes: [101], antesVisto: true, liberado: 0, ...extra });
const abrir = st => { guarda.clear(); guarda.set('mole-sql:v1', JSON.stringify(st)); return E.carregar(); };
const curso = () => { const { avancado, ...resto } = E.progresso(); return structuredClone(resto); };
beforeEach(() => abrir(antigo(0)));

for (const [nome, n] of [['novo', 0], ['no meio', 8], ['concluído', ordem.length]]) {
  test(`estado antigo ${nome}: abre igual e o avançado não mexe no curso`, () => {
    const st = antigo(n); abrir(st);
    const antes = curso(), { ajustes, ...semAjustes } = st;
    assert.deepEqual(antes, semAjustes, 'nada do estado antigo mudou ao abrir');
    assert.equal(E.estado().ajustes.som, false);
    const xp = J.xpTotal(), prox = J.proximaMissao(C), abertas = ordem.filter(id => J.desbloqueada(C, id));
    for (const a of AVANCADAS) { E.passoAvancada(a.id, 1); for (let i = 0; i < a.etapas; i++) E.registrarAvancada(a.id, i, {}); E.concluirAvancada(a.id); }
    assert.equal(J.xpTotal(), xp, 'XP'); assert.equal(J.proximaMissao(C), prox, 'próxima missão'); assert.deepEqual(ordem.filter(id => J.desbloqueada(C, id)), abertas, 'travas');
    const depois = curso(); assert.deepEqual({ ...depois, dias: 0 }, { ...antes, dias: 0 }, 'só os dias de estudo mudam');
    assert.equal(resumoMina(C).feitas, AVANCADAS.length);
  });
}

test('abertura: cada galeria com a sua câmara, todas no fim do curso, e o teste de nível também abre', () => {
  assert.equal(resumoMina(C).abertas, 0);
  abrir(antigo(ordem.length)); assert.equal(resumoMina(C).abertas, AVANCADAS.length);
  for (const m of mundos) {
    abrir({ ...antigo(0), missoes: Object.fromEntries(m.missoes.map(id => [id, structuredClone(reg)])) });
    assert.deepEqual(AVANCADAS.filter(a => abertaMina(C, a)).map(a => a.id), AVANCADAS.filter(a => a.mundo === m.numero).map(a => a.id), `câmara ${m.numero}`);
  }
  abrir(antigo(0, { liberado: 6 })); assert.ok(AVANCADAS.every(a => abertaMina(C, a) === a.mundo <= 6));
  for (const a of AVANCADAS) assert.ok(mundos.some(m => m.numero === a.mundo && m.missoes.length), `${a.id}: câmara inexistente`);
});

test('conta: junta o avançado dos dois lados e aceita nuvem antiga, sem a chave', () => {
  E.registrarAvancada('amonite', 0, { pista: 2 }); E.passoAvancada('amonite', 2);
  E.juntarProgresso({ v: 1, missoes: {}, dias: [] });
  assert.equal(Object.keys(E.estado().avancado.amonite.etapas).length, 1, 'nuvem antiga não apaga');
  E.juntarProgresso({ v: 1, missoes: {}, avancado: {
    amonite: { etapas: { 0: { pista: 0, em: 1 }, 1: { pista: 0, em: 2 } }, aula: true, concluida: true, concluidaEm: 50, passo: 0 },
    'chave-certa': { etapas: { 0: { pista: 0, em: 3 } }, aula: true, concluida: false, passo: 2 } } });
  const a = E.estado().avancado;
  assert.equal(a.amonite.etapas[0].pista, 2, 'o deste aparelho vale'); assert.ok(a.amonite.etapas[1]); assert.equal(a.amonite.concluida, true); assert.equal(a.amonite.concluidaEm, 50); assert.equal(a.amonite.passo, 0);
  assert.equal(a['chave-certa'].passo, 2);
  assert.deepEqual(E.progresso().avancado, a, 'vai para a nuvem');
  assert.deepEqual(JSON.parse(guarda.get('mole-sql:v1')).avancado, a, 'fica no aparelho');
});

test('resolver sem a solução tira a marca de quem abriu a solução, e nunca o contrário', () => {
  E.registrarAvancada('amonite', 0, { demo: true }); E.registrarAvancada('amonite', 0, { demo: false });
  assert.equal(E.avancada('amonite').etapas[0].demo, false);
  E.registrarAvancada('amonite', 0, { demo: true }); assert.equal(E.avancada('amonite').etapas[0].demo, false);
});

test('apagar o progresso leva os rascunhos junto', () => {
  E.guardarRascunho('amonite.0', 'SELECT 1'); E.registrarAvancada('amonite', 0); assert.equal(E.rascunho('amonite.0'), 'SELECT 1');
  E.limparProgresso(); assert.equal(E.rascunho('amonite.0'), undefined); assert.deepEqual(E.estado().avancado, {});
});

test('certificado: o curso continua com 19 missões e a tela do certificado não cita o avançado', () => {
  assert.equal(ordem.length, 19);
  assert.ok(!ordem.some(id => AVANCADAS.some(a => a.id === id)), 'nenhuma missão avançada na ordem do curso');
  assert.match(readFileSync(new URL('../supabase/esquema.sql', import.meta.url), 'utf8'), /'concluida', 19\)/);
  assert.doesNotMatch(readFileSync(new URL('../js/jogo/certificado.js', import.meta.url), 'utf8'), /avancad/i);
});
